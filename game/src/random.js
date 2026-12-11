// A small seeded random number generator (mulberry32): the same seed gives
// the same pass, the same quest and the same foes, which is what makes the
// game repeatable and the screenshot scenes honest. No Date, no Math.random
// anywhere in the game: every roll comes from this generator.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, n). */
export function rollInt(rnd, n) {
  return Math.floor(rnd() * n);
}

/** Pick one element of an array, by the seeded roll. */
export function rollPick(rnd, list) {
  return list[rollInt(rnd, list.length)];
}

/** Fisher-Yates shuffle that only ever uses the seeded roll. */
export function rollShuffle(rnd, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = rollInt(rnd, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
