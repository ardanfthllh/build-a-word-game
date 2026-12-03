// WORDBREW — a small seeded random number generator (mulberry32), so a screenshot seed
// always deals the same rack and the same game. No Math.random in the world: the seed is
// the only source of chance, which is what makes ?shot= scenes reproducible.

/** A mulberry32 generator: fast, tiny, and good enough for dealing letter tiles. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    /** The next pseudo-random number in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** A whole number in [0, max). */
    int(max) {
      return Math.floor(this.next() * max);
    },
    /** A random element of `items`. */
    pick(items) {
      return items[this.int(items.length)];
    },
  };
}
