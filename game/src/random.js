// A small seeded random generator (mulberry32), so a screenshot scene staged
// from a fixed seed always plays out the same way. Real play seeds it from the
// clock; the scenes pass their own seeds.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from `random`. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** One of `items`, picked by `random`. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
