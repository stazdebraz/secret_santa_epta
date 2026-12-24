// Партия на экране. Ведущий меняет состояние по rules.js и рассылает его;
// у каждого оно проигрывается с анимацией. Кто отстал, сразу видит последнее.
(() => {
  const $ = (id) => document.getElementById(id);
  const KEY = "ssl-2", ROOM = "ssl-room", PREFS = "ssl-prefs", ME = "ssl-me";
  const main = $("main"), minor = $("minor");
  const t = (key, ...args) => {
    const text = STRINGS.ru[key];
    return typeof text === "function" ? text(...args) : text;
  };
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* играем без сохранения */ } },
  };

  const guestRoom = new URLSearchParams(location.hash.slice(1)).get("room");
  const isHost = !guestRoom;
  let state = null;           // правда: у ведущего своя, у гостя — последняя присланная
  let view = null;            // то, что сейчас на экране
  let me = null;              // моё имя
  let online = [];            // имена тех, кто на связи
  let net = null, room = null, linked = false, busy = false;

  // ---- кто я и что мне можно ----
  const myIndex = () => { const i = state ? state.names.indexOf(me) : -1; return i < 0 ? null : i; };
  const nameOf = (i) => view.names[i];
  const indexes = () => online.map((n) => state.names.indexOf(n)).filter((i) => i >= 0);
  // "mine" — мой ход, "proxy" — ведущий может нажать за другого, null — только смотрю.
  function access() {
    const who = Rules.current(view);
    if (who !== null && who === myIndex()) return "mine";
    if (!isHost) return null;
    return room && who !== null ? "proxy" : "mine";
  }
  function send(action, x) {
    if (!isHost) return net.send({ t: "act", a: action, x });
    if (Rules.act(state, { person: myIndex(), host: true }, action, x, indexes())) commit();
  }

  // ---- ведущий ----
  function commit() {
    store.set(KEY, state);
    broadcast();
    enqueue(structuredClone(state));
  }
  function broadcast() {
    if (!room || !net) return;
    const s = Rules.forGuests(state);
    for (const g of net.guests) if (g.token) net.send(g, { t: "state", s, online, you: g.name });
  }
  function presence() {
    online = [me, ...[...(net?.guests || [])].map((g) => g.name)].filter(Boolean);
    // Кто-то отвалился посреди голосования: не ждём его.
    if (state.phase === "card" && Object.keys(state.votes).length && Rules.settle(state, indexes())) { state.seq++; return commit(); }
    broadcast();
    refresh();
  }
  function setNames(names) {
    const seq = state?.seq ?? 0;
    state = Rules.fresh(names);
    state.seq = seq + 1;
    if (!names.includes(me)) me = null;
    for (const g of net?.guests || []) if (!names.includes(g.name)) g.name = null;
    online = online.filter((n) => names.includes(n));
    commit();
  }
  const clean = (name) => (typeof name === "string" ? name.replace(/\s+/g, " ").trim().slice(0, 40) : "");
  // Занять имя из списка или вписать новое. Возвращает ошибку или "".
  function claim(name, taken) {
    name = clean(name);
    if (!name) return "Впиши имя";
    const known = state.names.find((n) => n.toLocaleLowerCase() === name.toLocaleLowerCase());
    if (known) return taken.includes(known) ? "Это имя уже занято" : { name: known };
    if (state.phase !== "title") return "Игра уже идёт. Выбери своё имя из списка";
    if (state.names.length >= Rules.MAX) return "Мест больше нет";
    return { name, added: true };
  }
  function onGuest(guest, data) {
    if (data.t === "open") return;
    if (data.t === "hello") {
      guest.token = String(data.token).slice(0, 40);
      // Та же вкладка вернулась после обрыва: старое соединение больше не нужно.
      for (const g of [...net.guests]) if (g !== guest && g.token === guest.token) { g.name = null; net.drop(g); }
      if (data.name) onGuest(guest, { t: "claim", name: data.name, quiet: true });
      return presence();
    }
    if (!guest.token) return;
    if (data.t === "claim") {
      const others = [me, ...[...net.guests].filter((g) => g !== guest).map((g) => g.name)];
      const got = claim(data.name, others);
      if (typeof got === "string") return data.quiet || net.send(guest, { t: "no", why: got });
      guest.name = got.name;
      if (got.added) { const names = [...state.names, got.name]; presenceNames(); setNames(names); }
      return presence();
    }
    if (data.t === "act") {
      const person = state.names.indexOf(guest.name);
      if (Rules.act(state, { person: person < 0 ? null : person, host: false }, data.a, data.x, indexes())) commit();
    }
  }
  function presenceNames() { online = [me, ...[...net.guests].map((g) => g.name)].filter(Boolean); }
  function openRoom(id) {
    room = id;
    store.set(ROOM, id);
    net = Net.host(id, {
      open() { linked = true; refresh(); },
      fail(why) { linked = false; note(why === "busy" ? "Комната уже открыта в другой вкладке" : "Нет связи с сервером комнат. Проверь интернет и обнови страницу"); },
      message: onGuest,
      change: presence,
    });
    refresh();
  }

  // ---- гость ----
  function joinRoom() {
    let token;
    try { token = sessionStorage.getItem("ssl-token") || Net.newRoom(); sessionStorage.setItem("ssl-token", token); } catch { token = Net.newRoom(); }
    room = guestRoom;
    note("Подключаюсь к комнате…");
    net = Net.join(room, {
      open() { net.send({ t: "hello", token, name: me || store.get(ME) }); },
      message(data) {
        if (data.t === "no") { $("who-error").textContent = data.why; return; }
        if (data.t !== "state") return;
        linked = true;
        note("");
        const changed = !state || data.s.seq !== state.seq;
        state = data.s;
        online = data.online;
        me = data.you;
        if (me) store.set(ME, me);
        if (changed) enqueue(state); else refresh();
      },
      lost() { linked = false; note("Связь пропала. Подключаюсь заново…"); },
    });
  }

  function note(text) { $("net-note").textContent = text; $("net-note").hidden = !text; }

  // ---- очередь показа ----
  const queue = [];
  let working = false;
  async function enqueue(s) {
    queue.push(s);
    if (working) return;
    working = true;
    while (queue.length) {
      const last = queue.length > 3 || document.hidden;
      const next = last ? queue.splice(0).at(-1) : queue.shift();
      const prev = view;
      view = next;
      try {
        const animated = prev && !last && next.seq === prev.seq + 1 && next.phase !== "title";
        if (animated) await animate(prev); else still();
      } catch (e) { console.error(e); still(); }
      setBusy(false);
      refresh();
    }
    working = false;
  }
  function setBusy(on) {
    busy = on;
    document.body.classList.toggle("busy", on);
  }

  // Экран для текущего состояния, без анимации.
  function still() {
    const { waiting, unopened, chains } = Rules.standing(view);
    const opened = [...chains.keys()], total = view.names.length;
    $("tickets").replaceChildren();
    document.body.dataset.phase = view.phase;
    drawRail(view.phase === "reveal" ? 1 : 0);
    Scene.stockShelves(total, opened);
    Scene.rest();
    Scene.setClock(total ? opened.length / total : 0);
    if (view.phase === "title") {
      Scene.load([], [], 2, false);
      Scene.setCorks(false);
    } else {
      const out = view.phase === "choice" ? view.turn.person : Rules.displaced(view);
      Scene.load(unopened, waiting.filter((p) => p !== out), total, false);
      Scene.setCorks(true);
    }
    Wardrobe.dress($("santa"), "santa");
    if (view.phase === "reveal") { showTicket(false); costumeForReveal(); }
    if (view.phase === "done") { Wardrobe.dress($("santa"), "finale"); Scene.cheer(); }
    Party.still(view);
  }
  function costumeForReveal() {
    const stolen = view.verse.kind === "steal";
    Wardrobe.dress($("santa"), Wardrobe.pick(stolen ? "steal" : ""));
    $("tickets").classList.toggle("low", stolen); // чтобы билет не закрывал деда-вора
  }

  async function animate(prev) {
    const { waiting, unopened, chains } = Rules.standing(view), total = view.names.length;
    const move = view.log.at(-1);
    if (["vote", "timer"].includes(view.did)) return Party.minor(view);
    setBusy(true);
    refresh();
    Voice.hush();
    $("santa-says").hidden = true;
    if (prev.phase === "reveal") await clipToRail();
    document.body.dataset.phase = view.phase === "reveal" ? "ready" : view.phase;
    if (view.did === "start") { drawRail(); Scene.stockShelves(total, []); await Scene.fill(unopened, waiting, total); }
    if (view.did === "open") { await Scene.shake(); await Scene.pop({ person: move.person, present: move.present }); }
    if (view.did === "name") {
      await Scene.shake([Scene.names]);
      await Scene.pop({ person: view.turn.person });
      Voice.say(nameLine(view.turn.person));
    }
    if (view.did === "gift") { await Scene.shake([Scene.numbers]); await Scene.pop({ present: move.present }); }
    if (view.phase === "reveal") {
      if (move.from === null) Scene.takeGift(move.present);
      Scene.setClock(chains.size / total);
      costumeForReveal();
      await showTicket(true);
      document.body.dataset.phase = "reveal";
      const verse = JOKES[view.verse.kind][view.verse.i];
      Voice.say(nameLine(move.person, `${nameOf(move.person)}, подарок ${move.present + 1}!`),
        { file: `${view.verse.kind}-${view.verse.i + 1}`, text: verse });
      return;
    }
    if (prev.phase === "reveal") Wardrobe.dress($("santa"), "santa");
    await Party.animate(view);
    if (view.phase === "done") {
      drawRail();
      Wardrobe.dress($("santa"), "finale");
      Voice.say({ file: "finale-1", text: JOKES.finale[0] });
      await Scene.cheer();
    }
  }
  const nameLine = (i, text = `${nameOf(i)}!`) => ({ file: Voice.slug(nameOf(i)), text });

  // ---- результаты сверху ----
  function drawRail(skip = 0) {
    const shown = { ...view, log: view.log.slice(0, view.log.length - skip) };
    $("rail").replaceChildren(...[...Rules.chains(shown)].map(([present, chain]) => {
      const li = document.createElement("li"), number = document.createElement("b");
      li.dataset.present = present;
      number.textContent = present + 1;
      li.append(number, ...chain.map((person, i) => {
        const el = document.createElement(i < chain.length - 1 ? "s" : "span");
        el.textContent = nameOf(person);
        return el;
      }));
      return li;
    }));
  }

  // ---- билет ----
  function fitName(ticket) {
    const name = ticket.querySelector("span");
    const space = ticket.clientHeight * 0.9 - ticket.querySelector("small").offsetHeight;
    let size = Math.min(ticket.clientHeight * 0.55, 190);
    do name.style.fontSize = size + "px";
    while ((name.scrollWidth > name.clientWidth || name.offsetHeight > space) && (size *= 0.94) > 14);
  }
  addEventListener("resize", () => [...$("tickets").children].forEach(fitName));
  async function showTicket(animated) {
    const { person, present, from } = view.log.at(-1);
    // Шрифт грузится по алфавитам: дождёмся нужных букв, прежде чем мерить.
    if (animated) await document.fonts.load("900 40px Sofia", nameOf(person)).catch(() => {});
    const ticket = $("ticket").content.firstElementChild.cloneNode(true);
    ticket.querySelector("span").textContent = nameOf(person);
    ticket.querySelector("small").textContent = from === null ? t("opens") : t("takesFrom", nameOf(from));
    ticket.querySelector(".ticket-number").textContent = present + 1;
    $("tickets").replaceChildren(ticket);
    fitName(ticket);
    if (!animated) document.fonts.ready.then(() => { if (ticket.isConnected) fitName(ticket); });
    $("live").textContent = from === null ? t("saidOpens", nameOf(person), present + 1) : t("saidTakes", nameOf(person), present + 1, nameOf(from));
    if (animated && !Scene.calm) await ticket.animate(
      [{ transform: "scale(.12) rotate(-14deg)" }, { transform: "scale(1.06) rotate(1deg)", offset: 0.7 }, { transform: "none" }],
      { duration: 480, easing: "cubic-bezier(.2,.8,.3,1)" }).finished;
  }
  async function clipToRail() {
    const ticket = $("tickets").firstElementChild;
    drawRail();
    const slot = $("rail").querySelector(`[data-present="${view.log.at(-1).present}"]`);
    if (ticket && slot && !Scene.calm) {
      slot.classList.add("pending");
      const a = ticket.getBoundingClientRect(), b = slot.getBoundingClientRect();
      const dx = b.x + b.width / 2 - a.x - a.width / 2, dy = b.y + b.height / 2 - a.y - a.height / 2;
      await ticket.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(${b.width / a.width})` }],
        { duration: 420, easing: "ease-in", fill: "forwards" }).finished;
      slot.classList.remove("pending");
    }
    $("tickets").replaceChildren();
  }

  // ---- кнопки и подписи ----
  function refresh() {
    if (!view) return;
    const { phase } = view, who = Rules.current(view), can = access(), owed = Rules.displaced(view);
    const lobby = phase === "title";
    const label = {
      title: view.names.length < 2 ? "" : "Начать игру",
      ready: owed !== null ? t("shakeFor", nameOf(owed)) : view.log.length ? t("drawName") : t("shake"),
      choice: t("shakeNew"),
      reveal: view.spins ? "К рулетке!" : t("drawName"),
    }[phase] || "";
    const allowed = lobby ? isHost : can;
    main.textContent = label;
    main.hidden = !label || !allowed || busy;
    main.classList.toggle("proxy", can === "proxy" && !lobby);
    minor.hidden = !isHost || busy;
    minor.textContent = t(lobby ? "editNames" : "startOver");
    $("moves-open").hidden = !view.log.length;
    $("turn").textContent = busy ? "" : lobby ? (isHost ? (view.names.length < 2 ? "Нужно хотя бы два участника" : "") : "Ждём, когда ведущий начнёт игру")
      : phase === "done" ? "" : who === null ? (isHost ? "" : "Ход ведущего")
      : who === myIndex() && room ? "Твой ход!" : can === "proxy" ? `Ход: ${nameOf(who)}. Можешь нажать за гостя` : can ? "" : `Ход: ${nameOf(who)}`;
    const says = phase === "reveal" ? JOKES[view.verse.kind][view.verse.i] : phase === "done" ? JOKES.finale[0] : "";
    $("santa-says").textContent = says;
    $("santa-says").hidden = !says || busy;
    drawLobby(lobby);
    drawChoice(phase === "choice" && !busy, can);
    Party.refresh(view, { can, isHost, room, me: myIndex(), online: indexes(), busy });
    askWho();
  }
  function drawLobby(lobby) {
    $("lobby").hidden = !lobby;
    if (!lobby) return;
    $("room-open").hidden = !isHost || !!room;
    $("room-link").hidden = !isHost || !room;
    $("room-copy").disabled = !linked;
    $("room-copy").textContent = linked ? "Скопировать ссылку для гостей" : "Открываю комнату…";
    $("players").replaceChildren(...view.names.map((name, i) => {
      const li = document.createElement("li");
      li.textContent = `${i + 1}. ${name}`;
      li.classList.toggle("on", !!room && online.includes(name));
      li.classList.toggle("me", name === me);
      return li;
    }));
  }
  function drawChoice(on, can) {
    $("choice").hidden = !on;
    if (!on) return;
    $("choice-name").textContent = nameOf(view.actor);
    $("choice-hint").textContent = can ? t("choiceHint") : "Выбирает: отжать чужой подарок или тянуть новый";
    $("choice-list").replaceChildren(...[...Rules.standing(view).chains].sort((a, b) => a[0] - b[0]).map(([present, chain]) => {
      const left = swapsLeft(chain), owner = nameOf(chain.at(-1));
      const li = document.createElement("li"), button = document.createElement("button");
      const number = document.createElement("b"), name = document.createElement("span"), swaps = document.createElement("small");
      number.textContent = present + 1;
      name.textContent = owner;
      swaps.textContent = t("swapsLeft")[left];
      button.type = "button";
      button.disabled = !can;
      button.classList.toggle("locked", !left);
      button.setAttribute("aria-label", t("takeLabel", present + 1, owner, swaps.textContent));
      button.append(number, name, swaps);
      button.onclick = () => {
        if (left) return send("take", present);
        $("warning-h").textContent = t("lockedTitle", present + 1);
        $("warning-text").textContent = t("lockedText", owner);
        $("warning").showModal();
      };
      li.append(button);
      return li;
    }));
  }

  // ---- «Кто ты?» ----
  let skipped = false;
  function askWho() {
    const dialog = $("who");
    const need = room && linked && !me && !skipped && $("adult").open === false;
    if (!need) { if (dialog.open) dialog.close(); return; }
    const free = state.names.filter((n) => !online.includes(n));
    $("who-list").replaceChildren(...free.map((name) => {
      const li = document.createElement("li"), b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.onclick = () => pickName(name);
      li.append(b);
      return li;
    }));
    $("who-new").hidden = state.phase !== "title";
    if (!dialog.open) { $("who-error").textContent = ""; dialog.showModal(); }
  }
  function pickName(name) {
    if (!isHost) return net.send({ t: "claim", name });
    const got = claim(name, online);
    if (typeof got === "string") { $("who-error").textContent = got; return; }
    me = got.name;
    store.set(ME, me);
    if (got.added) { presenceNames(); setNames([...state.names, me]); }
    presence();
  }
  $("who-new").onsubmit = (e) => { e.preventDefault(); pickName($("who-name").value); };
  $("who-skip").onclick = () => { skipped = true; $("who").close(); };
  $("who").addEventListener("cancel", (e) => e.preventDefault());

  // ---- нажатия ----
  main.onclick = () => {
    if (busy || !view) return;
    send({ title: "start", choice: "shake" }[view.phase] || "go");
  };
  Party.connect(send, nameLine);
  $("room-open").onclick = () => {
    if (location.protocol === "file:") return note("Чтобы звать гостей, сайт нужно выложить в интернет. Из файла можно играть только на одном экране");
    // Имена-заглушки гостям не нужны: каждый впишет своё.
    if (state.names.join() === PLAYERS.join() && PLAYERS.every((n) => /^Person \d+$/.test(n))) { state.names = []; setNames([]); }
    openRoom(Net.newRoom());
  };
  $("room-copy").onclick = async () => {
    const link = `${location.origin}${location.pathname}#room=${room}`;
    try { await navigator.clipboard.writeText(link); $("room-copy").textContent = "Скопировано! Кидай в чат"; }
    catch { prompt("Ссылка для гостей:", link); }
  };
  $("moves-open").onclick = () => {
    $("moves-list").replaceChildren(...view.log.map(({ person, present, from }) => {
      const li = document.createElement("li");
      li.textContent = from === null ? t("movedOpen", nameOf(person), present + 1) : t("movedTake", nameOf(person), present + 1, nameOf(from));
      return li;
    }));
    if (view.trade) {
      const li = document.createElement("li");
      li.textContent = `Финальный обмен: ${nameOf(view.trade.a)} ⇄ ${nameOf(view.trade.b)}`;
      $("moves-list").append(li);
    }
    $("moves").showModal();
  };

  // ---- чем трясём: у каждого своё ----
  const prefs = { container: "jar", ...store.get(PREFS) };
  if (!CONTAINERS[prefs.container]) prefs.container = "jar";
  for (const [name, c] of Object.entries(CONTAINERS)) {
    const label = document.createElement("label");
    label.innerHTML = `<input type="radio" name="container" value="${name}"><span><svg viewBox="-112 -346 224 356" aria-hidden="true">${c.back}${c.front}${c.lid || ""}</svg><em>${t(name)}</em></span>`;
    $("containers").firstElementChild.append(label);
  }
  $("containers").elements.container.value = prefs.container;
  $("containers").onchange = (e) => {
    prefs.container = e.target.value;
    store.set(PREFS, prefs);
    Scene.setContainer(prefs.container);
  };

  // ---- список имён у ведущего ----
  const rows = $("rows");
  function renumber() {
    [...rows.children].forEach((li, i) => {
      li.querySelector("b").textContent = i + 1;
      li.querySelector("input").setAttribute("aria-label", t("rowLabel", i + 1));
      li.querySelector("button").setAttribute("aria-label", t("removeLabel", i + 1));
    });
    $("add").hidden = rows.children.length >= Rules.MAX;
  }
  function addRow(value = "") {
    const li = document.createElement("li");
    li.innerHTML = `<b></b><input maxlength="40" autocomplete="off"><button type="button">${t("remove")}</button>`;
    const input = li.querySelector("input");
    input.value = value;
    li.querySelector("button").onclick = () => { li.remove(); renumber(); };
    input.onkeydown = (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      if (!li.nextElementSibling && rows.children.length < Rules.MAX) addRow();
      li.nextElementSibling?.querySelector("input").focus();
    };
    input.onpaste = (e) => {
      const list = e.clipboardData.getData("text").split(/\r?\n/).map(clean).filter(Boolean);
      if (list.length < 2) return;
      e.preventDefault();
      // Список, вставленный в первое поле, заменяет всё; в другое — продолжает вниз.
      const start = [...rows.children].indexOf(li);
      while (rows.children.length > start) rows.lastChild.remove();
      list.forEach(addRow);
      $("error").textContent = rows.children.length > Rules.MAX ? t("tooMany", Rules.MAX) : "";
    };
    rows.append(li);
    renumber();
    return input;
  }
  function problemWith(names) {
    if (names.length < 2 && !room) return t("tooFew");
    if (names.length > Rules.MAX) return t("tooMany", Rules.MAX);
    const blank = names.indexOf("");
    if (blank >= 0) return t("blank", blank + 1);
    const seen = names.map((n) => n.toLocaleLowerCase());
    const repeated = names.find((n, i) => seen.indexOf(seen[i]) !== i);
    return repeated ? t("twice", repeated) : "";
  }
  $("add").onclick = () => addRow().focus();
  $("setup").querySelector("form").onsubmit = (e) => {
    const names = [...rows.querySelectorAll("input")].map((i) => clean(i.value));
    const problem = problemWith(names);
    $("error").textContent = problem;
    if (problem) return e.preventDefault();
    setNames(names);
    presence();
  };
  const restart = () => $("reset").showModal();
  $("party-reset").onclick = restart;
  minor.onclick = () => {
    if (state.phase !== "title") return restart();
    // Пока окно открыто, гость мог добавиться сам: берём свежий список.
    rows.replaceChildren();
    state.names.forEach((n) => addRow(n));
    $("error").textContent = "";
    $("setup").showModal();
  };
  $("reset-yes").onclick = () => { $("reset").close(); Voice.hush(); setNames(state.names); };
  document.querySelectorAll("[data-close]").forEach((b) => { b.onclick = () => b.closest("dialog").close(); });

  // ---- вход 18+ ----
  function adult(then) {
    if (store.get("ssl-adult")) return then();
    $("adult").addEventListener("cancel", (e) => e.preventDefault());
    $("adult").showModal();
    $("adult-yes").onclick = () => { store.set("ssl-adult", true); $("adult").close(); then(); };
    $("adult-no").onclick = () => { $("adult-text").textContent = "Тогда иди делать уроки. Дед подождёт."; $("adult-yes").hidden = $("adult-no").hidden = true; };
  }

  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  document.title = t("title");
  Scene.setContainer(prefs.container);
  addEventListener("hashchange", () => location.reload());
  adult(() => {
    if (!isHost) return joinRoom();
    const saved = store.get(KEY);
    // Правка players.js заменяет сохранённую партию.
    const source = PLAYERS.join("\n");
    const usable = saved?.v === 2 && store.get("ssl-source") === source;
    store.set("ssl-source", source);
    state = usable ? saved : Rules.fresh(PLAYERS);
    const old = usable && store.get(ROOM);
    if (old) { const mine = store.get(ME); if (state.names.includes(mine)) { me = mine; online = [me]; } }
    enqueue(structuredClone(state));
    if (old) openRoom(old);
  });
})();
