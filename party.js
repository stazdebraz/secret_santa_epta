// Окно хода: колесо подарков, колесо имён, выбор «играть или красть», вопрос и ответ.
const Party = (() => {
  const $ = (id) => document.getElementById(id);
  const KINDS = {
    meme: { icon: "🤡", label: "Вопрос за подарок", seconds: 20 },
    hard: { icon: "🥷", label: "Сложный вопрос за кражу подарка", seconds: 30 },
  };
  const PHASES = ["gift", "name", "choice", "card", "verdict"];
  const COLORS = [["#d9352b", "#fff"], ["#f7c437", "#0b2e33"], ["#2f8f86", "#fff"], ["#f7f7f2", "#0b2e33"], ["#e58a3c", "#0b2e33"]];
  const LETTERS = ["А", "Б", "В", "Г"];
  const dialog = $("party"), wheel = $("wheel"), stage = $("party-card");
  const wear = Wardrobe.portrait($("santa"), $("party-santa"));
  let send = () => {}, nameLine, timer = null, drawn = "";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  const itemOf = (card) => JOKES[card.kind][card.i];

  // ---- колесо: сектор на каждый подарок или на каждого гостя ----
  let labels = [];
  function drawWheel(s) {
    const items = Rules.onWheel(s), n = items.length, step = 360 / n;
    labels = items;
    const at = (deg, r) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)].map((v) => v.toFixed(2)).join(" ");
    wheel.replaceChildren();
    wheel.setAttribute("transform", "rotate(0)");
    const svg = (tag, attrs, text) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      if (text !== undefined) node.textContent = text;
      return node;
    };
    items.forEach((id, i) => {
      // Соседние секторы, включая первый и последний, всегда разного цвета.
      const c = i === n - 1 && n % COLORS.length === 1 ? 2 : i % COLORS.length, [fill, ink] = COLORS[c];
      const g = svg("g", { transform: `rotate(${i * step})` });
      g.append(n === 1 ? svg("circle", { r: 200, fill })
        : svg("path", { d: `M0 0 L${at(-step / 2, 200)} A200 200 0 ${step > 180 ? 1 : 0} 1 ${at(step / 2, 200)}Z`, fill, stroke: "#0b2e33", "stroke-width": 3 }));
      if (s.phase === "gift") {
        const size = Math.min(64, 620 / n);
        g.append(svg("text", { y: -176 + size * 0.75, "font-size": size, fill: ink }, s.nums[id]));
      } else {
        // Имя идёт вдоль радиуса, от края к центру.
        const name = s.names[id].length > 14 ? s.names[id].slice(0, 13) + "…" : s.names[id];
        const size = Math.min(40, 1000 / n, 205 / name.length);
        g.append(svg("text", { x: 174, y: size * 0.34, transform: "rotate(-90)", style: "text-anchor: end", "font-size": size, fill: ink }, name));
      }
      wheel.append(g);
    });
    wheel.append(svg("circle", { r: 40, fill: "#0b2e33" }), svg("text", { y: 16, "font-size": 44 }, s.phase === "gift" ? "🎁" : "🎅"));
  }
  async function spinTo({ slot, jitter }) {
    const step = 360 / labels.length;
    const turn = 360 * 6 - slot * step + (labels.length > 1 ? jitter * step * 0.8 : 0);
    const ms = Scene.calm ? 1 : 4200, began = performance.now(), notch = Math.max(step, 15);
    let last = -1;
    await new Promise((done) => {
      (function frame() {
        const p = Math.min(1, (performance.now() - began) / ms), now = turn * (1 - (1 - p) ** 4);
        wheel.setAttribute("transform", `rotate(${now})`);
        const passed = Math.floor(now / notch);
        if (passed !== last) { last = passed; Voice.tick(); }
        p < 1 ? requestAnimationFrame(frame) : done();
      })();
    });
    if (!Scene.calm) await new Promise((done) => setTimeout(done, 900));
  }

  // Слева либо колесо, либо дед в костюме.
  function showLeft(s, animated) {
    const spinning = s.phase === "gift" || s.phase === "name";
    dialog.dataset.left = spinning ? "wheel" : "santa";
    if (spinning) return drawWheel(s);
    const asked = s.phase === "card" || s.phase === "verdict";
    wear(asked ? Wardrobe.pick(s.card.kind, itemOf(s.card)) : "santa");
    $("party-santa").dataset.mood = s.phase !== "verdict" ? "" : s.result.ok ? "happy" : "sad";
    if (animated && !Scene.calm) $("party-santa").animate(
      [{ transform: "translateY(60%) scale(.5) rotate(-8deg)", opacity: 0 }, { transform: "translateY(-4%) scale(1.05) rotate(2deg)", opacity: 1, offset: 0.65 }, { transform: "none" }],
      { duration: 550, easing: "ease-out" });
  }

  function speakPhase(s) {
    if (s.phase === "name" && s.did === "spin") Voice.say({ file: `gift-number-${s.nums[s.gift]}` });
    if (s.phase === "choice") Voice.say(nameLine(s.actor), { file: `call-${s.call + 1}` });
    if (s.phase === "card") {
      Voice.say({ file: `${s.card.kind}-${s.card.i + 1}` });
    }
    if (s.phase === "verdict") {
      const { ok, line } = s.result;
      ok ? Voice.fanfare() : Voice.fart();
      Voice.say({ file: `${line.kind}-${line.i + 1}` });
    }
  }

  // ---- таймер ----
  function stopTimer() { clearInterval(timer); timer = null; }
  function startTimer(seconds) {
    stopTimer();
    const end = Date.now() + seconds * 1000;
    let shown = null;
    timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (left === shown) return;
      shown = left;
      $("clock").textContent = left || "Время вышло, блядь!";
      if (left && left <= 5) Voice.tick();
      if (!left) { stopTimer(); Voice.fart(); }
    }, 100);
  }

  // ---- карточка ----
  function picture(item, n) {
    const img = el("img");
    img.src = memeFile(item.pics[n]);
    img.alt = "";
    return img;
  }
  // Верный ответ: картинка с подписью или фраза.
  function drawAnswer(item, n) {
    if (!item.pics) return el("p", "said", item.options[n]);
    const box = el("figure", "said-pic");
    box.append(picture(item, n), el("figcaption", "", item.options[n]));
    return box;
  }
  const present = (s, i) => `Подарок ${s.nums[i]}`;
  const ownerOf = (s, i) => s.names[Rules.standing(s).chains.get(i).at(-1)];
  function drawCard(s) {
    if (s.phase === "gift" && Rules.hostTurn(s)) return [el("p", "party-kind", "👑 Последний подарок"), el("h2", "party-name", s.names[s.host]), el("p", "", "Ведущему — самое вкусное. Забирай, блядь!")];
    if (s.phase === "gift") return [el("h2", "", "Крутим подарок"), el("p", "", `Ещё на столе: ${Rules.standing(s).unopened.length}`)];
    if (s.phase === "name") {
      const parts = [el("p", "party-kind", "🎁 Разыгрываем"), el("h2", "party-name", present(s, s.gift)), el("p", "", "Кому повезёт? Крутим имя.")];
      const idle = Rules.standing(s).waiting.filter((i) => !labels.includes(i) && i !== s.host);
      const own = idle.includes(s.gift) ? s.names[s.gift] : "", rest = idle.filter((i) => i !== s.gift).map((i) => s.names[i]);
      if (own) parts.push(el("p", "party-note", `Свой подарок не достанется: ${own}`));
      if (rest.length) parts.push(el("p", "party-note", `Пока ждут: ${rest.join(", ")}`));
      if (s.host != null) parts.push(el("p", "party-note", `👑 Последний подарок заберёт ${s.names[s.host]}`));
      return parts;
    }
    if (s.phase === "choice") return [el("p", "party-kind", JOKES.call[s.call]), el("h2", "party-name", s.names[s.actor]),
      el("p", "", Rules.stealable(s).length ? `Отвечай на вопрос за подарок ${s.nums[s.gift]} или попробуй украсть чужой. За кражу вопрос сложнее!` : "Ответишь на вопрос — подарок твой. Ошибёшься — ждёшь дальше.")];
    const { kind, target } = s.card, item = itemOf(s.card), prize = target === null ? s.gift : target;
    if (s.phase === "verdict") {
      const { ok, accepted, line } = s.result;
      const parts = [el("p", "party-kind", JOKES[line.kind][line.i]), el("h2", "party-name", s.names[s.actor]),
        el("p", ok ? "answer" : "answer bad", !ok ? "Мимо! Ждёт дальше" : target === null ? `${present(s, prize)} твой!` : `${present(s, prize)} украден!`)];
      const right = [item.right].flat(), given = s.card.answer;
      if (accepted) parts.push(el("p", "", "👑 Ведущий засчитал ответ"), drawAnswer(item, given));
      else {
        if (!ok) parts.push(el("p", "", right.length > 1 ? "Подходило любое:" : "Надо было так:"));
        parts.push(...(ok && right.includes(given) ? [given] : right).map((n) => drawAnswer(item, n)));
      }
      return parts;
    }
    const parts = [el("p", "party-kind", `${KINDS[kind].icon} ${s.names[s.actor]}. ${KINDS[kind].label} ${s.nums[prize]}`)];
    if (item.emoji) parts.push(el("div", "meme-emoji", item.emoji));
    parts.push(el("h2", "question", item.q));
    if (item.pics) parts.push(el("p", "party-hint", "Выбери картинку!"));
    return parts;
  }

  function button(label, action, x, className = "strong") {
    const b = el("button", className, label);
    b.type = "button";
    b.onclick = () => send(action, x);
    return b;
  }

  function refresh(s, busy) {
    if (!PHASES.includes(s.phase)) { if (dialog.open && !busy) dialog.close(); return; }
    // Пока крутится колесо, ничего нового не показываем.
    if (busy) { $("spin").hidden = true; $("party-buttons").replaceChildren(); return; }
    if (!dialog.open) { dialog.showModal(); dialog.focus(); }
    const key = [s.seq - (s.card?.timer ? 1 : 0), s.phase].join();
    if (key !== drawn && !(timer && s.phase === "card")) { drawn = key; stage.replaceChildren(...drawCard(s)); }
    const buttons = [], asking = s.phase === "card";
    $("spin").hidden = !["gift", "name"].includes(s.phase);
    $("spin").textContent = s.phase === "gift" && Rules.hostTurn(s) ? "Забрать подарок!" : s.phase === "gift" ? "Крутить подарок!" : "Крутить имя!";
    $("clock").hidden = !(asking && s.card.timer);
    if (s.phase === "choice") {
      buttons.push(button(`🎁 Играть за подарок ${s.nums[s.gift]}`, "play", undefined, "strong play"));
      buttons.push(...Rules.stealable(s).map((i) => button(`🥷 Украсть подарок ${s.nums[i]}: ${ownerOf(s, i)}`, "steal", i, "strong theft")));
    }
    if (asking) {
      const { seconds } = KINDS[s.card.kind];
      if (!s.card.timer) buttons.push(button(`⏱ Таймер ${seconds} сек`, "timer", undefined, "timer"));
      const item = itemOf(s.card);
      buttons.push(...item.options.map((o, n) => {
        const b = button(`${LETTERS[n]}. ${o}`, "answer", n, item.pics ? "strong option pic" : "strong option");
        if (item.pics) b.prepend(picture(item, n));
        return b;
      }));
    }
    if (s.phase === "verdict") buttons.push(button(s.result.ok ? "Забрать подарок!" : "Крутить имя дальше", "go"));
    if (s.phase === "verdict" && !s.result.ok) buttons.push(button("👑 Засчитать", "accept", undefined, "strong accept"));
    $("party-buttons").replaceChildren(...buttons);
    $("party-buttons").classList.toggle("quiz", asking);
    dialog.classList.toggle("pics", asking && Boolean(itemOf(s.card).pics));
  }

  function showMute() {
    $("mute").textContent = Voice.muted() ? "🔇 Звук выключен" : "🔊 Звук включён";
    $("mute").setAttribute("aria-pressed", !Voice.muted());
  }
  showMute();
  // Картинки грузим заранее, чтобы они не появлялись с задержкой.
  [...JOKES.meme, ...JOKES.hard].forEach((item) => item.pics?.forEach((_, n) => picture(item, n)));
  $("spin").onclick = () => send("spin");
  $("mute").onclick = () => { Voice.toggle(); showMute(); };
  dialog.addEventListener("cancel", (e) => e.preventDefault());

  return {
    connect(act, line) { send = act; nameLine = line; },
    refresh,
    // Сразу показать состояние, без анимации.
    still(s) {
      stopTimer();
      drawn = "";
      $("clock").textContent = "";
      if (PHASES.includes(s.phase)) showLeft(s, false); else if (dialog.open) dialog.close();
    },
    async animate(s) {
      stopTimer();
      $("clock").textContent = "";
      if (s.did === "spin") await spinTo(s.spin);
      if (!PHASES.includes(s.phase)) { if (dialog.open) dialog.close(); return; }
      showLeft(s, s.phase !== "verdict");
      speakPhase(s);
    },
    timer(s) { Voice.hush(); startTimer(KINDS[s.card.kind].seconds); },
  };
})();
