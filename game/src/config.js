// Turkey Run: Gobble Dash — tuning constants and the shared TR namespace.
// Every other module hangs its public surface off window.TR so the classic
// scripts can load in a plain order with no build step and no modules.
window.TR = window.TR || {};

TR.CFG = {
  // Track: three lanes, turkey runs toward -Z, the world streams past +Z.
  lanes: [-2.3, 0, 2.3],
  goalMeters: 1200,          // the forest line: reach it and you are free
  startSpeed: 11.5,          // metres per second at the gun
  maxSpeed: 26,              // cruising cap before boost
  speedRamp: 0.16,           // extra m/s gained per second survived
  boostSpeed: 35,
  gravity: -32,
  jumpVel: 11.8,
  flapVel: 9.6,              // the mid-air second hop, wings doing the work
  duckTime: 0.5,
  startHearts: 3,
  maxHearts: 5,
  magnetTime: 8,
  magnetRadius: 3.4,
  boostTime: 5,
  shieldName: 'gravy shield',
  invulnTime: 1.25,          // mercy blink after a hit
  comboWindow: 3.6,          // seconds to keep the chain alive
  comboStep: 8,              // chain links per +0.5 multiplier
  comboMax: 8,
  nearMissSlowmo: 0.55,      // timescale dip on a near miss
  farmerCruiseGap: 8.5,      // metres behind when the run is clean
  farmerMinGap: 3.4,         // closer than this and he can lunge
  lungeEveryMin: 6.5,
  lungeEveryMax: 11,
  spawnAhead: 95,            // keep the track filled this far ahead
  despawnZ: 16,
};

// mulberry32: tiny deterministic RNG so a seed always grows the same run
// (the screenshot scenes rely on this).
TR.makeRng = function (seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

TR.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
TR.lerp = function (a, b, t) { return a + (b - a) * t; };
TR.rand = function (rng, lo, hi) { return lo + rng() * (hi - lo); };
TR.pick = function (rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; };

// URL parameters: ?seed= fixes the RNG, ?shot= asks shots.js to compose a
// still scene instead of starting the title screen.
TR.params = (function () {
  const q = new URLSearchParams(location.search);
  return {
    seed: q.has('seed') ? (parseInt(q.get('seed'), 10) || 1) : null,
    shot: q.get('shot') || null,
  };
})();
