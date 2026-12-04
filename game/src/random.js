// A small seeded random number generator (xorshift32): the same seed gives the
// same star system, which is what makes the screenshot scenes repeatable.

export function createRng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  function next() {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  }
  return {
    next,
    /** A float in [low, high). */
    range(low, high) {
      return low + next() * (high - low);
    },
    /** An integer in [low, high]. */
    int(low, high) {
      return low + Math.floor(next() * (high - low + 1));
    },
    /** One element of an array. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}
