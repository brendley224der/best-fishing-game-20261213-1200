// Deterministic seeded random numbers, so screenshot states and self-tests repeat exactly.
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
      return ((state >>> 0) % 100000) / 100000;
    },
    range(lo, hi) { return lo + this.next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
    chance(p) { return this.next() < p; },
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
