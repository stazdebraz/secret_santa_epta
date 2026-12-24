// Окно рулетки: колесо, дед в костюме, задание, голосование, очки и финальный обмен.
const Party = (() => {
  const $ = (id) => document.getElementById(id);
  const KINDS = {
    meme: { label: "Мем", icon: "🤡", color: "#f7c437", ink: "#0b2e33", hint: "Изобрази этот мем на камеру!" },
    contest: { label: "Конкурс", icon: "🎤", color: "#d9352b", ink: "#fff" },
    poem: { label: "Стих", icon: "📜", color: "#f7f7f2", ink: "#0b2e33", title: "Стих на табуретке", hint: "Повтори за Сантой с выражением!" },
    fine: { label: "Штраф", icon: "💩", color: "#74351f", ink: "#fff" },
    all: { label: "Все!", icon: "🔥", color: "#2f8f86", ink: "#fff" },
    jackpot: { label: "Джекпот", icon: "👑", color: "#e0a23b", ink: "#0b2e33" },
  };
  const PHASES = ["wheel", "card", "verdict", "tie", "swap"];
  const STEP = 360 / SECTORS.length;
  const dialog = $("party"), wheel = $("wheel"), stage = $("party-card");
  const santa = Wardrobe.clone($("santa"), $("party-santa"));
  let send = () => {}, nameLine, angle = 0, timer = null, drawn = "";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function drawWheel() {
    const at = (deg, r) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)].map((n) => n.toFixed(2)).join(" ");
    wheel.innerHTML = SECTORS.map((kind, i) => {
      const k = KINDS[kind];
      return `<g transform="rotate(${i * STEP})">
        <path d="M0 0 L${at(-STEP / 2, 200)} A200 200 0 0 1 ${at(STEP / 2, 200)}Z" fill="${k.color}" stroke="#0b2e33" stroke-width="3"/>
        <text y="-150" font-size="34">${k.icon}</text>
        <text y="-122" font-size="17" fill="${k.ink}">${k.label}</text></g>`;
    }).join("") + '<circle r="46" fill="#0b2e33"/><text y="17" font-size="50">🎅</text>';
  }
  async function spinTo({ sector, jitter }) {
    const from = angle, target = -sector * STEP + jitter * STEP * 0.8;
    angle = from + 360 * 6 + ((((target - from) % 360) + 360) % 360);
    const ms = Scene.calm ? 1 : 4800, began = performance.now();
    let last = -1;
    await new Promise((done) => {
      (function frame() {
        const p = Math.min(1, (performance.now() - began) / ms);
        const now = from + (angle - from) * (1 - (1 - p) ** 4);
        wheel.setAttribute("transform", `rotate(${now})`);
        const passed = Math.floor(now / STEP);
        if (passed !== last) { last = passed; Voice.tick(); }
        p < 1 ? requestAnimationFrame(frame) : done();
      })();
    });
    angle %= 360;
    if (!Scene.calm) await new Promise((done) => setTimeout(done, 700));
  }

  const itemOf = (card) => JOKES[card.kind][card.i];
  function costume(s) {
    if (s.phase === "card" || s.phase === "verdict") return Wardrobe.pick(s.card.kind, itemOf(s.card));
    return s.phase === "tie" || s.phase === "swap" ? "king" : "santa";
  }
  // Слева либо колесо, либо дед в новом костюме.
  function showSanta(s, animated) {
    const wheelTurn = s.phase === "wheel";
    dialog.dataset.left = wheelTurn ? "wheel" : "santa";
    if (wheelTurn) return;
    Wardrobe.dress(santa, costume(s));
    if (animated && !Scene.calm) $("party-santa").animate(
      [{ transform: "translateY(60%) scale(.5) rotate(-8deg)", opacity: 0 }, { transform: "translateY(-4%) scale(1.05) rotate(2deg)", opacity: 1, offset: 0.65 }, { transform: "none" }],
      { duration: 550, easing: "ease-out" });
  }

  function speakPhase(s) {
    if (s.phase === "wheel") Voice.say(nameLine(s.actor), { file: `call-${s.call + 1}`, text: JOKES.call[s.call] });
    if (s.phase === "card") {
      const { kind, i } = s.card, item = itemOf(s.card);
      const text = kind === "meme" ? `${item.top}. ${item.bottom}` : kind === "poem" ? item : `${item.title}. ${item.text}`;
      Voice.say({ file: `${kind}-${i + 1}`, text });
      if (kind === "jackpot") Voice.fanfare();
    }
    if (s.phase === "verdict") {
      const { winners, line } = s.result;
      winners.length ? Voice.fanfare() : Voice.fart();
      Voice.say({ file: `${line.kind}-${line.i + 1}`, text: JOKES[line.kind][line.i] });
    }
  }

  // ---- таймер: у всех стартует одновременно ----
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
  function drawCard(s) {
    const nameOf = (i) => s.names[i];
    if (s.phase === "wheel") return [el("h2", "party-name", nameOf(s.actor)), el("p", "party-call", JOKES.call[s.call])];
    if (s.phase === "verdict") {
      const { winners, line } = s.result;
      return [el("h2", "party-name", winners.map(nameOf).join(", ") || "💩"), el("p", "party-call", JOKES[line.kind][line.i])];
    }
    if (s.phase === "tie") return [el("h2", "", "Ничья, блядь!"), el("p", "", `${Rules.leaders(s).map(nameOf).join(", ")}: камень, ножницы, пиздец! Кто победит, тот и король.`)];
    if (s.phase === "swap") return [el("p", "party-kind", "👑 Король вечера"), el("h2", "party-name", nameOf(s.champ)),
      el("p", "", "Можно один раз обменяться подарком с любым гостем. Кто выбил джекпот, тех трогать нельзя.")];
    const { kind } = s.card, k = KINDS[kind], item = itemOf(s.card);
    const parts = [el("p", "party-kind", `${k.icon} ${kind === "all" ? "Играют все" : nameOf(s.actor)}`)];
    if (kind === "meme") {
      const meme = el("figure", "meme");
      let picture = el("div", "meme-emoji", item.emoji);
      if (item.img) {
        picture = el("img");
        picture.src = item.img;
        picture.alt = "";
      }
      meme.append(el("b", "", item.top), picture, el("b", "", item.bottom));
      parts.push(meme);
    } else parts.push(el("h2", "", item.title || k.title), el("p", kind === "poem" ? "poem" : "", kind === "poem" ? item : item.text));
    if (k.hint) parts.push(el("p", "party-hint", k.hint));
    return parts;
  }

  function button(label, action, x, className = "strong") {
    const b = el("button", className, label);
    b.type = "button";
    b.onclick = () => send(action, x);
    return b;
  }

  function refresh(s, { can, isHost, room, me, online, busy }) {
    const on = PHASES.includes(s.phase) && !(busy && !dialog.open);
    if (!on) { if (dialog.open && !busy) dialog.close(); return; }
    if (!dialog.open) dialog.showModal();
    // Пока крутится колесо, ничего нового не показываем.
    if (busy) { $("spin").hidden = true; $("party-buttons").replaceChildren(); $("party-votes").textContent = ""; return; }
    const key = [s.seq - Object.keys(s.votes).length, s.phase, s.card?.kind, s.card?.i, s.names.length].join();
    if (key !== drawn && !(timer && s.phase === "card")) { drawn = key; stage.replaceChildren(...drawCard(s)); }
    const nameOf = (i) => s.names[i], buttons = [];
    let status = "";
    const plain = can === "proxy" ? "strong proxy" : "strong";
    $("spin").hidden = !(s.phase === "wheel" && can);
    $("spin").classList.toggle("proxy", can === "proxy");
    $("clock").hidden = !(s.phase === "card" && s.card.timer);

    if (s.phase === "card") {
      const { kind, refused, timer: started } = s.card, item = itemOf(s.card);
      const voters = online.filter((i) => Rules.canVote(s, i));
      if (kind === "jackpot") {
        status = "+3 очка, а подарок защищён от финального обмена";
        if (can) buttons.push(button("Дальше", "go", undefined, plain));
      } else {
        if (item.seconds && !started && can) buttons.push(button(`⏱ Таймер ${item.seconds} сек`, "timer", undefined, "timer"));
        const list = kind === "all" ? [...s.names.map((n, i) => [n, i]), ["Никто", -1]] : [["Зачёт! +1", true], ["Хуйня, не засчитано", false]];
        if (room && Rules.canVote(s, me)) {
          for (const [label, x] of list) if (kind !== "all" || x !== me) buttons.push(button(label, "vote", x, s.votes[me] === x ? "strong picked" : "strong"));
        } else if (isHost && !voters.length) for (const [label, x] of list) buttons.push(button(label, "judge", x));
        if (can && kind !== "all" && !(refused && kind === "fine")) buttons.push(button(refused ? "Отказаться: получить штраф" : "Другое задание", "refuse", undefined, "plain"));
        if (voters.length) status = `${kind === "all" ? "Кто победил? " : ""}Голосов: ${voters.filter((i) => i in s.votes).length} из ${voters.length}`;
        else if (kind === "all") status = "Кто победил?";
      }
      $("party-host").hidden = !(isHost && voters.length && kind !== "jackpot");
      $("party-host").replaceChildren(el("summary", "", "Решить за всех"), ...(kind === "jackpot" ? [] : (kind === "all" ? [...s.names.map((n, i) => [n, i]), ["Никто", -1]] : [["Засчитать", true], ["Не засчитать", false]]).map(([label, x]) => button(label, "judge", x, "plain"))));
    } else $("party-host").hidden = true;
    if (s.phase === "verdict" && can) buttons.push(button("Дальше", "go", undefined, plain));
    if (s.phase === "tie") {
      if (isHost) buttons.push(...Rules.leaders(s).map((i) => button(nameOf(i), "crown", i)));
      else status = "Победителя отметит ведущий";
    }
    if (s.phase === "swap" && can) {
      const gifts = new Map([...Rules.chains(s)].map(([present, chain]) => [chain.at(-1), present + 1]));
      buttons.push(...Rules.swappable(s).map((i) => button(`${nameOf(i)}: подарок ${gifts.get(i)}`, "swap", i, plain)), button("Оставить свой", "swap", -1, "plain"));
    }
    const who = Rules.current(s);
    if (!status && who !== null && room) status = who === me ? "Твой ход!" : `Ход: ${nameOf(who)}${can === "proxy" ? ". Можешь нажать за гостя" : ""}`;
    $("party-votes").textContent = status;
    $("party-buttons").replaceChildren(...buttons);
    $("party-reset").hidden = !isHost;
    const best = Math.max(...s.scores);
    $("scores").replaceChildren(...s.scores.map((points, i) => ({ points, i })).filter((x) => x.points).sort((a, b) => b.points - a.points)
      .map(({ points, i }) => el("li", "", `${points === best ? "👑 " : ""}${nameOf(i)}: ${points}${s.shield.includes(i) ? " 🛡" : ""}`)));
  }

  function showMute() {
    $("mute").textContent = Voice.muted() ? "🔇 Звук выключен" : "🔊 Звук включён";
    $("mute").setAttribute("aria-pressed", !Voice.muted());
  }
  drawWheel();
  showMute();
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
      if (PHASES.includes(s.phase)) showSanta(s, false); else if (dialog.open) dialog.close();
    },
    async animate(s) {
      stopTimer();
      $("clock").textContent = "";
      if (!PHASES.includes(s.phase)) { if (dialog.open) dialog.close(); return; }
      if (!dialog.open) dialog.showModal();
      if (s.did === "spin") await spinTo(s.spin);
      showSanta(s, s.phase !== "verdict");
      speakPhase(s);
    },
    // Голос или таймер: экран не перерисовываем.
    minor(s) {
      if (s.did === "timer") { Voice.hush(); startTimer(itemOf(s.card).seconds); }
    },
  };
})();
