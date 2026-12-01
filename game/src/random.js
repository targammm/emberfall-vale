// A small seeded random generator (mulberry32) plus the helpers the world
// builder uses. The same seed always grows the same vale, which is what makes
// the staged screenshot scenes repeatable frame for frame.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) drawn from `random`. */
export function randRange(random, min, max) {
  return min + random() * (max - min);
}

/** An integer in [min, max] drawn from `random`. */
export function randInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One element of `list`, chosen by `random`. */
export function pickOne(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** True with probability `chance` (0..1), drawn from `random`. */
export function randChance(random, chance) {
  return random() < chance;
}
