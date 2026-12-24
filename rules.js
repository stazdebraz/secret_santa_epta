// Правила партии. Здесь нет ни экрана, ни звука.
// Крутим подарок → крутим имя → гость отвечает на мем: угадал — получает подарок, нет — ждёт дальше.
// Вместо этого подарка можно попытаться украсть чужой, но вопрос будет сложнее.
// Ведущий не отвечает и не крутится: ему достаётся последний подарок.
const Rules = (() => {
  const MAX = 30, MAX_NUMBER = 999;

  // names[i] принёс подарок i, на коробке написан номер nums[i]. host — кто ведёт, или null.
  function fresh(names, nums = names.map((_, i) => i + 1), host = null) {
    return {
      v: 5, seq: 0, names, nums, host, phase: "title", did: "title",
      log: [], gift: null, actor: null, missed: [],
      spin: null, call: 0, card: null, result: null, verse: null, decks: {},
    };
  }

  // Ничего не повторяется, пока колода не кончится.
  function deal(s, deck) {
    const left = s.decks[deck]?.length ? s.decks[deck] : shuffled([...JOKES[deck].keys()]);
    const i = left.pop();
    s.decks[deck] = left;
    return i;
  }
  const line = (s, kind) => ({ kind, i: deal(s, kind) });
  const standing = (s) => tally(s.names.length, s.log);

  // Кому из ждущих можно отдать подарок gift. Свой не достаётся никому,
  // и последнему из ждущих тоже не должен остаться его собственный.
  // Ведущий на колесо имён не попадает: он забирает последний подарок.
  function takers(s, gift, waiting, unopened) {
    const guests = waiting.filter((i) => i !== s.host);
    return (guests.length ? guests : waiting).filter((i) => {
      if (i === gift) return false;
      const people = waiting.filter((p) => p !== i), presents = unopened.filter((p) => p !== gift);
      return people.length !== 1 || people[0] !== presents[0];
    });
  }
  function eligible(s) {
    const { waiting, unopened } = standing(s);
    return takers(s, s.gift, waiting, unopened);
  }
  // Остался только ведущий: последний подарок его, без вопроса.
  function hostTurn(s) {
    const { waiting } = standing(s);
    return waiting.length === 1 && waiting[0] === s.host;
  }
  // Что сейчас на колесе: номера подарков или гости.
  function onWheel(s) {
    if (s.phase === "gift") {
      const { waiting, unopened } = standing(s);
      return unopened.filter((g) => takers(s, g, waiting, unopened).length).sort((a, b) => s.nums[a] - s.nums[b]);
    }
    if (s.phase !== "name") return [];
    const all = eligible(s), left = all.filter((i) => !s.missed.includes(i));
    return left.length ? left : all;
  }
  // Что может украсть s.actor: не свой подарок и не краденый дважды.
  function stealable(s) {
    const { chains, waiting, unopened } = standing(s);
    return [...chains].filter(([present, chain]) => present !== s.actor && swapsLeft(chain) > 0
      // Жертва встанет на место вора. Подарок s.gift после этого должно быть кому отдать.
      && takers(s, s.gift, [...waiting.filter((i) => i !== s.actor), chain.at(-1)], unopened).length)
      .map(([present]) => present).sort((a, b) => s.nums[a] - s.nums[b]);
  }

  function ask(s, target) {
    const kind = target === null ? "meme" : "hard";
    s.card = { kind, i: deal(s, kind), target, timer: false, answer: null };
    s.phase = "card";
  }

  // Возвращает false, если так сейчас нельзя.
  function act(s, action, x) {
    const moves = {
      start: () => {
        if (s.phase !== "title" || s.names.length < 2) return false;
        s.phase = "gift";
      },
      spin: () => {
        const items = onWheel(s);
        if (!items.length) return false;
        const slot = randomInt(items.length);
        s.spin = { slot, jitter: randomInt(1000) / 1000 - 0.5 };
        if (s.phase === "gift") {
          s.gift = items[slot];
          s.missed = [];
          s.phase = "name";
          if (hostTurn(s)) {
            s.actor = s.host;
            s.log.push({ person: s.host, present: s.gift, from: null });
            s.verse = line(s, "gift");
            s.phase = "reveal";
          }
        } else {
          s.actor = items[slot];
          s.call = deal(s, "call");
          s.phase = "choice";
        }
      },
      play: () => {
        if (s.phase !== "choice") return false;
        ask(s, null);
      },
      steal: () => {
        if (s.phase !== "choice" || !stealable(s).includes(x)) return false;
        ask(s, x);
      },
      timer: () => {
        if (s.phase !== "card" || s.card.timer) return false;
        s.card.timer = true;
      },
      answer: () => {
        if (s.phase !== "card") return false;
        const { options, right } = JOKES[s.card.kind][s.card.i];
        if (!Number.isInteger(x) || x < 0 || x >= options.length) return false;
        s.card.answer = x;
        const ok = [right].flat().includes(x);
        s.result = { ok, line: line(s, ok ? "win" : "fail") };
        s.phase = "verdict";
      },
      // Ведущий засчитывает смешной неверный ответ.
      accept: () => {
        if (s.phase !== "verdict" || s.result.ok) return false;
        s.result = { ok: true, accepted: true, line: line(s, "win") };
      },
      go: () => {
        if (s.phase === "verdict" && s.result.ok) {
          const { target } = s.card, stolen = target !== null;
          const from = stolen ? standing(s).chains.get(target).at(-1) : null;
          s.log.push({ person: s.actor, present: stolen ? target : s.gift, from });
          s.verse = line(s, stolen ? "steal" : "gift");
          s.phase = "reveal";
        } else if (s.phase === "verdict") {
          // Ошибка: гость ждёт, подарок разыгрывают остальные. Ошиблись все — крутим всех заново.
          s.missed.push(s.actor);
          if (eligible(s).every((i) => s.missed.includes(i))) s.missed = [s.actor];
          s.phase = "name";
        } else if (s.phase === "reveal") {
          // После кражи подарок с колеса всё ещё ничей.
          if (s.log.at(-1).from !== null) s.phase = "name";
          else s.phase = standing(s).waiting.length ? "gift" : "done";
          if (s.phase !== "name") s.gift = null;
        } else return false;
      },
    };
    if (!Object.hasOwn(moves, action)) return false;
    if (moves[action]() === false) return false;
    s.did = action;
    s.seq++;
    return true;
  }

  return { MAX, MAX_NUMBER, fresh, act, standing, onWheel, eligible, stealable, hostTurn };
})();
