// Партия на экране: состояние меняет rules.js, здесь оно показывается с анимацией и сохраняется.
(() => {
  const $ = (id) => document.getElementById(id);
  const KEY = "ssl-2", PREFS = "ssl-prefs";
  const main = $("main"), minor = $("minor");
  const t = (key, ...args) => {
    const text = STRINGS.ru[key];
    return typeof text === "function" ? text(...args) : text;
  };
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* играем без сохранения */ } },
  };

  let state = null;           // правда
  let view = null;            // то, что сейчас на экране
  let previous = null;       // партия, сохранённая до открытия страницы
  let busy = false;
  const nameOf = (i) => view.names[i];
  const numberOf = (i) => view.nums[i];

  function send(action, x) {
    if (!busy && Rules.act(state, action, x)) commit();
  }
  function commit() {
    store.set(KEY, state);
    enqueue(structuredClone(state));
  }
  // list: [{ name, num, host }], num — номер подарка, который принёс этот гость, host — ведущий.
  function setPlayers(list) {
    const seq = state?.seq ?? 0;
    const host = list.findIndex((p) => p.host);
    state = Rules.fresh(list.map((p) => p.name), list.map((p) => p.num), host < 0 ? null : host);
    state.seq = seq + 1;
    commit();
  }
  const players = () => state.names.map((name, i) => ({ name, num: state.nums[i], host: i === state.host }));
  const clean = (name) => (typeof name === "string" ? name.replace(/\s+/g, " ").trim().slice(0, 40) : "");
  const freeNumber = (list) => { let n = 1; while (list.some((p) => p.num === n)) n++; return n; };
  // «Бек 7», «Бек - 7», «Бек №7» → имя и номер. Без номера num = null.
  function parse(text) {
    const [, name, num] = clean(text).match(/^(.*?\S)(?:\s*[-–—:№#.]\s*|\s+)№?(\d{1,3})$/) || [];
    return name ? { name: clean(name), num: +num } : { name: clean(text), num: null };
  }
  // Что не так со списком. Пустая строка — всё хорошо.
  function problemWith(list) {
    if (list.length > Rules.MAX) return t("tooMany", Rules.MAX);
    if (list.some((p) => !p.name)) return t("blank");
    const badNumber = list.find((p) => !Number.isInteger(p.num) || p.num < 1 || p.num > Rules.MAX_NUMBER);
    if (badNumber) return t("badNumber", badNumber.name, Rules.MAX_NUMBER);
    const seen = list.map((p) => p.name.toLocaleLowerCase());
    const again = list.find((p, i) => seen.indexOf(seen[i]) !== i);
    if (again) return t("twice", again.name);
    const clash = list.find((p, i) => list.findIndex((q) => q.num === p.num) !== i);
    return clash ? t("sameNumber", clash.num, list.find((q) => q.num === clash.num).name) : "";
  }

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
    Scene.setNumbers(view.nums);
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
      Scene.load(unopened, waiting, total, false);
      Scene.setCorks(true);
    }
    Wardrobe.host("santa");
    if (view.phase === "reveal") { showTicket(false); costumeForReveal(); }
    if (view.phase === "done") { Wardrobe.host("finale"); Scene.cheer(); }
    Party.still(view);
  }
  function costumeForReveal() {
    const stolen = view.verse.kind === "steal";
    Wardrobe.host(Wardrobe.pick(stolen ? "steal" : ""));
    $("tickets").classList.toggle("low", stolen); // чтобы билет не закрывал деда-вора
  }

  async function animate(prev) {
    if (view.did === "timer") return Party.timer(view);
    const { waiting, unopened, chains } = Rules.standing(view), total = view.names.length;
    setBusy(true);
    refresh();
    Voice.hush();
    $("santa-says").hidden = true;
    if (prev.phase === "reveal") {
      await clipToRail();
      Wardrobe.host("santa");
      Scene.load(unopened, waiting, total, false);
      Scene.setCorks(true);
      await Scene.rest();
    }
    document.body.dataset.phase = view.phase === "reveal" ? "ready" : view.phase;
    if (view.did === "start") { drawRail(); Scene.stockShelves(total, []); await Scene.fill(unopened, waiting, total); }
    await Party.animate(view);
    if (view.phase === "reveal") {
      const { person, present, from } = view.log.at(-1);
      await Scene.pop(from === null ? { person, present } : { person });
      if (from === null) Scene.takeGift(present);
      Scene.setClock(chains.size / total);
      costumeForReveal();
      await showTicket(true);
      document.body.dataset.phase = "reveal";
      Voice.say(nameLine(person),
        { file: `${view.verse.kind}-${view.verse.i + 1}` });
    }
    if (view.phase === "done") {
      drawRail();
      Wardrobe.host("finale");
      Voice.say({ file: "finale-1" });
      await Scene.cheer();
    }
  }
  const nameLine = (i) => ({ file: Voice.slug(nameOf(i)) });

  // ---- результаты сверху ----
  function drawRail(skip = 0) {
    const shown = { ...view, log: view.log.slice(0, view.log.length - skip) };
    $("rail").replaceChildren(...[...Rules.standing(shown).chains].map(([present, chain]) => {
      const li = document.createElement("li"), number = document.createElement("b");
      li.dataset.present = present;
      number.textContent = numberOf(present);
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
    ticket.querySelector(".ticket-number").textContent = numberOf(present);
    $("tickets").replaceChildren(ticket);
    fitName(ticket);
    if (!animated) document.fonts.ready.then(() => { if (ticket.isConnected) fitName(ticket); });
    $("live").textContent = from === null ? t("saidOpens", nameOf(person), numberOf(present)) : t("saidTakes", nameOf(person), numberOf(present), nameOf(from));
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
    const { phase } = view, lobby = phase === "title";
    const label = lobby ? (view.names.length < 2 ? "" : "Начать игру") : phase !== "reveal" ? ""
      : !Rules.standing(view).waiting.length ? "Финал!" : Rules.hostTurn(view) ? "Последний подарок — ведущему!" : view.log.at(-1).from === null ? "Крутить следующий подарок" : `Дальше: подарок ${numberOf(view.gift)} ещё ничей`;
    main.textContent = label;
    main.hidden = !label || busy;
    minor.hidden = busy;
    minor.textContent = t(lobby ? "editNames" : "startOver");
    $("resume").hidden = busy || !lobby || !previous || view.names.length > 0;
    $("moves-open").hidden = !view.log.length;
    $("turn").textContent = !busy && lobby && view.names.length < 2 ? "Добавь игроков: имя и номер подарка" : "";
    const says = phase === "reveal" ? JOKES[view.verse.kind][view.verse.i] : phase === "done" ? JOKES.finale[0] : "";
    $("santa-says").textContent = says;
    $("santa-says").hidden = !says || busy;
    drawLobby(lobby);
    Party.refresh(view, busy);
  }
  function drawLobby(lobby) {
    $("lobby").hidden = !lobby;
    if (!lobby) return;
    $("add-player").hidden = view.names.length >= Rules.MAX;
    if (document.activeElement !== $("player-number")) $("player-number").value = freeNumber(players());
    $("host-pick").hidden = view.names.length < 2;
    $("host").replaceChildren(new Option("не выбран", ""), ...view.names.map((name, i) => new Option(name, i)));
    $("host").value = view.host ?? "";
    $("players").replaceChildren(...view.names.map((name, i) => {
      const li = document.createElement("li"), x = document.createElement("button");
      li.textContent = `${i === view.host ? "👑 " : ""}${name} — подарок ${numberOf(i)}`;
      x.type = "button";
      x.textContent = "×";
      x.setAttribute("aria-label", `Убрать: ${name}`);
      x.onclick = () => setPlayers(players().filter((p) => p.name !== name));
      li.append(x);
      return li;
    }));
  }

  // ---- нажатия ----
  main.onclick = () => send(view.phase === "title" ? "start" : "go");
  $("resume").onclick = () => { state = previous; commit(); };
  Party.connect(send, nameLine);
  // ---- быстрое добавление; список можно вставить через запятую или с новой строки: «Бек 7, Валера 3» ----
  function addPlayers(text) {
    const list = players(), added = text.split(/[,;\n]/).map(parse).filter((p) => p.name);
    if (added.length === 1 && added[0].num === null) added[0].num = Number($("player-number").value);
    // Сначала занимаем указанные номера, потом раздаём свободные.
    const all = [...list, ...added];
    for (const p of added) if (p.num === null) p.num = freeNumber(all);
    const problem = added.length ? problemWith(all) : "Впиши имя";
    $("player-error").textContent = problem;
    if (problem) return false;
    $("player-number").blur();
    setPlayers(all);
    return true;
  }
  $("add-player").onsubmit = (e) => {
    e.preventDefault();
    if (addPlayers($("player-name").value)) $("player-name").value = "";
    $("player-name").focus();
  };
  $("host").onchange = (e) => setPlayers(players().map((p, i) => ({ ...p, host: String(i) === e.target.value })));
  $("player-name").onpaste = (e) => {
    const text = e.clipboardData.getData("text");
    if (!/\n/.test(text.trim())) return;
    e.preventDefault();
    addPlayers(text);
  };
  $("moves-open").onclick = () => {
    $("moves-list").replaceChildren(...view.log.map(({ person, present, from }) => {
      const li = document.createElement("li");
      li.textContent = from === null ? t("movedOpen", nameOf(person), numberOf(present)) : t("movedTake", nameOf(person), numberOf(present), nameOf(from));
      return li;
    }));
    $("moves").showModal();
  };

  // ---- посуда деда ----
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

  // ---- список имён и номеров ----
  const rows = $("rows");
  const rowPlayers = () => [...rows.children].map((li) => {
    const [name, num] = li.querySelectorAll("input");
    return { name: clean(name.value), num: Number(num.value), host: li.dataset.host === "true" };
  });
  function addRow(player = { name: "", num: freeNumber(rowPlayers()) }) {
    const li = document.createElement("li");
    li.dataset.host = Boolean(player.host);
    li.innerHTML = `<input maxlength="40" autocomplete="off" aria-label="${t("rowLabel")}"><input class="number" type="number" min="1" max="${Rules.MAX_NUMBER}" aria-label="${t("numberLabel")}"><button type="button">${t("remove")}</button>`;
    const [name, num] = li.querySelectorAll("input");
    name.value = player.name;
    num.value = player.num;
    const count = () => { $("add").hidden = rows.children.length >= Rules.MAX; };
    li.querySelector("button").onclick = () => { li.remove(); count(); };
    rows.append(li);
    count();
    return name;
  }
  $("add").onclick = () => addRow().focus();
  $("setup").querySelector("form").onsubmit = (e) => {
    const list = rowPlayers(), problem = problemWith(list);
    $("error").textContent = problem;
    if (problem) return e.preventDefault();
    setPlayers(list);
  };
  const restart = () => $("reset").showModal();
  $("party-reset").onclick = restart;
  minor.onclick = () => {
    if (state.phase !== "title") return restart();
    rows.replaceChildren();
    players().forEach((p) => addRow(p));
    $("error").textContent = "";
    $("setup").showModal();
  };
  $("reset-yes").onclick = () => { $("reset").close(); Voice.hush(); setPlayers(players()); };
  document.querySelectorAll("[data-close]").forEach((b) => { b.onclick = () => b.closest("dialog").close(); });

  const placeholders = (names) => names.length > 0 && names.every((n) => /^Person \d+$/.test(n));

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
  adult(() => {
    // Всегда начинаем с пустого списка. Прошлую партию возвращает отдельная кнопка.
    const saved = store.get(KEY);
    const names = Array.isArray(saved?.names) && !placeholders(saved.names) ? saved.names : [];
    // Партия из старой версии игры не подходит, но имена, номера и ведущего из неё берём.
    const same = names.length > 0 && Array.isArray(saved.nums) && saved.nums.length === names.length;
    if (names.length) previous = saved.v === 5 ? saved : Rules.fresh(names, same ? saved.nums : undefined, same ? saved.host ?? null : null);
    state = Rules.fresh([]);
    enqueue(structuredClone(state));
  });
})();
