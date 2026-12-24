// The lottery itself. No animation code here.

function randomInt(max) {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % max;
}

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- Presents ----
// Person i brought present i.
// Everything is derived from the log of moves: [{ person, present, from }],
// where from is the previous owner, or null when the present came from Santa.

const SWAP_LIMIT = 2;

function tally(count, log) {
  const chains = new Map(); // present -> everyone who has held it, in order
  for (const { person, present } of log) chains.set(present, [...(chains.get(present) || []), person]);
  const owners = new Set([...chains.values()].map((c) => c.at(-1)));
  const all = [...Array(count).keys()];
  return {
    chains,
    waiting: all.filter((i) => !owners.has(i)),
    unopened: all.filter((i) => !chains.has(i)),
  };
}

const swapsLeft = (chain) => Math.max(0, SWAP_LIMIT - (chain.length - 1));
