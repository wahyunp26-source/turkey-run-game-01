// A small seeded ranger (mulberry32). The live game seeds it from the
// clock; the staged screenshot scenes seed it from the page's ?seed= so a
// scene composes the same way on every visit.

function makeRng(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(min, max) {
    return min + next() * (max - min);
  }

  function int(min, max) {
    return Math.floor(range(min, max + 1));
  }

  function pick(list) {
    return list[Math.floor(next() * list.length) % list.length];
  }

  function chance(p) {
    return next() < p;
  }

  return { next, range, int, pick, chance };
}
