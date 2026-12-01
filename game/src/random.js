// A small seeded random number generator (xorshift32 with a Weyl add): the same
// seed gives the same game, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let x = (seed | 0) || 0x9e3779b9;
  let w = 0;
  return function random() {
    w = (w + 0x9e3779b9) | 0;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    x = (x + w) | 0;
    return ((x >>> 0) % 1000000) / 1000000;
  };
}

/** Pick one key from a weight table using the seeded random. */
export function weightedPick(random, weights) {
  let total = 0;
  for (const key of Object.keys(weights)) total += weights[key];
  let roll = random() * total;
  for (const key of Object.keys(weights)) {
    roll -= weights[key];
    if (roll <= 0) return key;
  }
  return Object.keys(weights)[0];
}
