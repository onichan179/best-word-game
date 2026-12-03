// WORDWEAVE — small seeded random number generator (mulberry32) plus helpers.
// The game draws its rack from this RNG so a ?seed= link replays the same rack,
// which is how the screenshots are taken deterministically.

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

// A seed from the clock, for a fresh random round.
export function randomSeed() {
  return (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
}

// Pick an integer in [0, n).
export function intBelow(rng, n) {
  return Math.floor(rng() * n);
}

// Shuffle a copy of an array in place (Fisher-Yates) and return it.
export function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = intBelow(rng, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
