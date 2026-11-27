// Gobble Dash — small deterministic random helper.
// The game uses Math.random in live play; screenshots pass a seed so a
// staged shot can be rebuilt the same way every time.

export function makeRandom(seed) {
  let s = (seed >>> 0) || 1;
  return function random() {
    // xorshift32: tiny, fast, and good enough for a farmyard.
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}

export function range(random, min, max) {
  return min + random() * (max - min);
}
