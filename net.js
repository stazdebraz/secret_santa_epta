// Комната по ссылке. Браузер ведущего хранит партию, гости подключаются к нему напрямую (WebRTC).
// Находят они друг друга через бесплатный сервер PeerJS: он видит номер комнаты, но не ход игры.
const Net = (() => {
  const PREFIX = "tainy-santa-";
  const BEAT = 4000, DEAD = 20000;
  const OPTIONS = { serialization: "json", reliable: true };

  // Ведущий. on: { open(), fail(text), message(guest, data), change() }
  function host(room, on) {
    const guests = new Set(); // { conn, token, name, seen }
    let peer, tries = 0, opened = false;
    function start() {
      peer = new Peer(PREFIX + room);
      peer.on("open", () => { tries = 0; opened = true; on.open(); });
      peer.on("connection", (conn) => {
        const guest = { conn, token: null, name: null, seen: Date.now() };
        conn.on("open", () => { guests.add(guest); on.message(guest, { t: "open" }); });
        conn.on("data", (data) => {
          guest.seen = Date.now();
          if (data && typeof data === "object" && data.t !== "beat") on.message(guest, data);
        });
        conn.on("close", () => drop(guest));
        conn.on("error", () => drop(guest));
      });
      peer.on("disconnected", () => { if (!peer.destroyed) setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000); });
      peer.on("error", (e) => {
        if (e.type === "peer-unavailable" || e.type === "webrtc") return;
        // После обновления страницы сервер ещё несколько секунд считает старую вкладку живой.
        if (++tries > 8) return on.fail(e.type === "unavailable-id" ? "busy" : "offline");
        if (!opened || peer.destroyed || e.type === "unavailable-id") { peer.destroy(); setTimeout(start, 3000); }
      });
    }
    function drop(guest) {
      if (!guests.delete(guest)) return;
      guest.conn.close();
      on.change();
    }
    start();
    setInterval(() => {
      for (const g of guests) {
        if (Date.now() - g.seen > DEAD) drop(g);
        else if (g.conn.open) g.conn.send({ t: "beat" });
      }
    }, BEAT);
    return { guests, drop, send: (guest, data) => { if (guest.conn.open) guest.conn.send(data); } };
  }

  // Гость. on: { open(), message(data), lost() }. Переподключается сам, пока открыта вкладка.
  function join(room, on) {
    let peer, conn, seen = 0, timer;
    function dial() {
      clearTimeout(timer);
      seen = Date.now();
      if (!peer || peer.destroyed) {
        peer = new Peer();
        peer.on("open", dial);
        peer.on("error", () => retry());
        return;
      }
      if (peer.disconnected) { peer.destroy(); return retry(); }
      if (!peer.open) return;
      const mine = conn = peer.connect(PREFIX + room, OPTIONS);
      conn.on("open", () => { seen = Date.now(); on.open(); });
      conn.on("data", (data) => {
        if (mine !== conn) return;
        seen = Date.now();
        if (data.t !== "beat") on.message(data);
      });
      conn.on("close", () => { if (mine === conn) retry(); });
      conn.on("error", () => { if (mine === conn) retry(); });
    }
    function retry() {
      const old = conn;
      conn = null;
      old?.close();
      on.lost();
      clearTimeout(timer);
      timer = setTimeout(dial, 3000);
    }
    dial();
    setInterval(() => {
      if (conn?.open) conn.send({ t: "beat" });
      if (Date.now() - seen > DEAD) { peer?.destroy(); peer = null; seen = Date.now(); retry(); }
    }, BEAT);
    return { send: (data) => { if (conn?.open) conn.send(data); } };
  }

  const newRoom = () => [...crypto.getRandomValues(new Uint8Array(10))].map((n) => "abcdefghjkmnpqrstuvwxyz23456789"[n % 31]).join("");
  return { host, join, newRoom };
})();
