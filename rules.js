// Правила партии: «Срачито» + рулетка. Здесь нет ни экрана, ни сети.
// Состояние меняет только ведущий; гости присылают ему свои действия.
const SECTORS = ["meme", "contest", "poem", "fine", "meme", "all", "contest", "poem", "meme", "fine", "contest", "jackpot"];

const Rules = (() => {
  const MAX = 30;

  function fresh(names) {
    return {
      v: 2, seq: 0, names, phase: "title", did: "title",
      log: [], turn: null, actor: null,
      scores: names.map(() => 0), shield: [],
      call: 0, verse: null, card: null, votes: {}, result: null,
      champ: null, trade: null, decks: {},
    };
  }

  // Ничего не повторяется, пока колода не кончится.
  function deal(s, deck) {
    const size = JOKES[deck].length;
    const left = s.decks[deck]?.length ? s.decks[deck] : shuffled([...Array(size).keys()]);
    const i = left.pop();
    s.decks[deck] = left;
    return i;
  }
  const line = (s, kind) => ({ kind, i: deal(s, kind) });

  const standing = (s) => tally(s.names.length, s.log);
  const displaced = (s) => displacedBy(s.log);
  function leaders(s) {
    const best = Math.max(...s.scores);
    return best > 0 ? s.scores.flatMap((n, i) => (n === best ? [i] : [])) : [];
  }
  // Чей сейчас ход. null — жмёт только ведущий.
  function current(s) {
    if (s.phase === "ready") return displaced(s) ?? s.actor;
    if (s.phase === "reveal") return s.log.at(-1).person;
    if (s.phase === "swap") return s.champ;
    return ["choice", "wheel", "card", "verdict"].includes(s.phase) ? s.actor : null;
  }
  // С кем лидер может обменяться: джекпот защищает подарок.
  const swappable = (s) => s.names.map((_, i) => i).filter((i) => i !== s.champ && !s.shield.includes(i));

  function record(s, person, present, from) {
    s.log.push({ person, present, from });
    s.turn = null;
    s.verse = line(s, from === null ? "gift" : "steal");
    s.phase = "reveal";
  }
  function newCard(s, kind, refused) {
    s.card = { kind, i: deal(s, kind), refused, timer: false };
    s.votes = {};
  }
  function advance(s) {
    if (standing(s).waiting.length) { s.phase = "ready"; return; }
    const top = leaders(s);
    if (top.length > 1) s.phase = "tie";
    else if (top.length) crown(s, top[0]);
    else s.phase = "done";
  }
  function crown(s, person) {
    s.champ = person;
    s.phase = swappable(s).length ? "swap" : "done";
  }
  function finish(s, winners) {
    winners.forEach((i) => { s.scores[i]++; });
    s.result = { winners, line: line(s, winners.length ? "win" : "fail") };
    s.phase = "verdict";
    s.did = "verdict";
  }
  function canVote(s, person) {
    return s.phase === "card" && s.card.kind !== "jackpot" && person !== null && person >= 0
      && (s.card.kind === "all" || person !== s.actor);
  }
  // Закрывает голосование, когда высказались все, кто на связи.
  function settle(s, online) {
    const voters = online.filter((i) => canVote(s, i));
    if (!voters.length || !voters.every((i) => i in s.votes)) return false;
    const votes = voters.map((i) => s.votes[i]);
    if (s.card.kind === "all") {
      const count = new Map();
      for (const v of votes) count.set(v, (count.get(v) || 0) + 1);
      const best = Math.max(...count.values());
      finish(s, [...count].filter(([v, n]) => v >= 0 && n === best).map(([v]) => v));
    } else {
      const yes = votes.filter(Boolean).length;
      finish(s, yes * 2 >= votes.length ? [s.actor] : []); // ничья в пользу гостя
    }
    return true;
  }

  // who = { person, host }; online — номера гостей на связи. Возвращает false, если так нельзя.
  function act(s, who, action, x, online = []) {
    const mine = who.host || (who.person !== null && who.person === current(s));
    const isPerson = Number.isInteger(x) && x >= 0 && x < s.names.length;
    const moves = {
      start: () => {
        if (!who.host || s.phase !== "title" || s.names.length < 2) return false;
        s.phase = "ready";
      },
      go: () => {
        if (!mine) return false;
        if (s.phase === "ready") {
          const owed = displaced(s), first = !s.log.length;
          s.turn = makeTurn(s.names.length, s.log);
          const { person, present } = s.turn;
          if (owed !== null) { s.did = "gift"; s.spins = false; record(s, person, present, null); return; }
          s.actor = person;
          s.spins = true;
          if (first) { s.did = "open"; record(s, person, present, null); } else { s.did = "name"; s.phase = "choice"; }
        } else if (s.phase === "reveal") {
          // Рулетку крутит тот, чей был ход; оставшийся без подарка просто тянет новый.
          if (!s.spins) return advance(s);
          s.phase = "wheel";
          s.call = deal(s, "call");
        } else if (s.phase === "verdict" || (s.phase === "card" && s.card.kind === "jackpot")) advance(s);
        else return false;
      },
      shake: () => {
        if (!mine || s.phase !== "choice") return false;
        s.did = "gift";
        record(s, s.turn.person, s.turn.present, null);
      },
      take: () => {
        const chain = standing(s).chains.get(x);
        if (!mine || s.phase !== "choice" || !chain || !swapsLeft(chain)) return false;
        record(s, s.actor, x, chain.at(-1));
      },
      spin: () => {
        if (!mine || s.phase !== "wheel") return false;
        const sector = randomInt(SECTORS.length);
        s.spin = { sector, jitter: randomInt(1000) / 1000 - 0.5 };
        newCard(s, SECTORS[sector], false);
        s.phase = "card";
        if (s.card.kind === "jackpot") {
          s.scores[s.actor] += 3;
          s.shield.push(s.actor);
        }
      },
      // Первый отказ меняет задание, второй превращает его в штраф.
      refuse: () => {
        const c = s.card;
        if (!mine || s.phase !== "card" || c.kind === "jackpot" || c.kind === "all" || (c.refused && c.kind === "fine")) return false;
        newCard(s, c.refused ? "fine" : c.kind, true);
      },
      timer: () => {
        if (!mine || s.phase !== "card" || s.card.timer) return false;
        s.card.timer = true;
      },
      vote: () => {
        if (!canVote(s, who.person)) return false;
        if (s.card.kind === "all" ? !(x === -1 || (isPerson && x !== who.person)) : typeof x !== "boolean") return false;
        s.votes[who.person] = x;
        settle(s, online);
      },
      // Ведущий решает сам: для игры на одном экране и на случай, если кто-то завис.
      judge: () => {
        if (!who.host || s.phase !== "card" || s.card.kind === "jackpot") return false;
        if (s.card.kind === "all") finish(s, isPerson ? [x] : []);
        else finish(s, x ? [s.actor] : []);
      },
      crown: () => {
        if (!who.host || s.phase !== "tie" || !leaders(s).includes(x)) return false;
        crown(s, x);
      },
      swap: () => {
        if (!mine || s.phase !== "swap" || (x !== -1 && !swappable(s).includes(x))) return false;
        if (x !== -1) s.trade = { a: s.champ, b: x };
        s.phase = "done";
      },
    };
    if (!Object.hasOwn(moves, action)) return false;
    const before = s.did;
    s.did = action;
    if (moves[action]() === false) { s.did = before; return false; }
    s.seq++;
    return true;
  }

  // Все владельцы каждого подарка по порядку, с учётом финального обмена.
  function chains(s) {
    const all = standing(s).chains;
    if (s.trade) {
      const { a, b } = s.trade;
      for (const chain of all.values()) {
        if (chain.at(-1) === a) chain.push(b);
        else if (chain.at(-1) === b) chain.push(a);
      }
    }
    return all;
  }
  // Гостям не отправляем то, что можно подсмотреть: следующий подарок и колоды.
  const forGuests = (s) => ({ ...s, decks: {}, turn: s.turn && { person: s.turn.person } });

  return { MAX, fresh, act, settle, canVote, current, displaced, standing, chains, leaders, swappable, forGuests };
})();
