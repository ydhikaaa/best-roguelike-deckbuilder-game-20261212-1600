// Seeded random numbers, so a run (and a screenshot scene) is reproducible from one seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates shuffle that draws from the given rng, returning a new array. */
export function shuffle(array, rng) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Pick one element of `array` with the rng. */
export function pick(array, rng) {
  return array[Math.floor(rng() * array.length)];
}

/** Pick `n` distinct elements of `array` with the rng. */
export function pickMany(array, n, rng) {
  const pool = array.slice();
  const out = [];
  while (out.length < n && pool.length > 0) {
    const i = Math.floor(rng() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

/** Integer in [min, max] with the rng. */
export function intBetween(min, max, rng) {
  return min + Math.floor(rng() * (max - min + 1));
}
