// The simulation: the turkey's physics, the farmer's chase, spawning,
// collisions, combo scoring and every particle. No drawing lives here —
// render.js reads this state; main.js drives it.

const OBSTACLE_KINDS = {
  hay: { w: 74, h: 54, label: "hay bale" },
  fence: { w: 96, h: 60, label: "fence" },
  oven: { w: 86, h: 118, label: "oven" },
  table: { w: 178, h: 46, label: "dinner table" },
  knife: { w: 92, h: 26, label: "carving knife" }, // flies at head height: duck!
};

const HARVEST_KINDS = {
  corn: { r: 17, points: "cornPoints" },
  pumpkin: { r: 21, points: "pumpkinPoints" },
  golden: { r: 18, points: "goldenCornPoints" },
};

function createWorld(rng, sound) {
  const C = CONFIG;
  const world = {
    scroll: 0,
    distanceM: 0,
    score: 0,
    hearts: C.startHearts,
    danger: 0.18,
    speed: C.startSpeed,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    bestCombo: 0,
    cornEaten: 0,
    nearMisses: 0,
    shake: 0,
    flash: 0,
    time: 0,

    turkey: {
      lift: 0, // px above the ground
      vy: 0,
      ducking: false,
      grounded: true,
      flapUsed: false,
      invincible: 0,
      runPhase: 0,
      blink: 0,
    },

    farmer: { lunge: 0, runPhase: 0, grab: 0 },

    obstacles: [],
    harvest: [],
    particles: [],
    popups: [],

    nextObstacleAt: 900,
    nextHarvestAt: 520,
    dustTimer: 0,
    leafTimer: 0,
    over: null, // "caught" | "escaped" once the run ends
  };

  // ---- geometry -------------------------------------------------------

  function turkeyBox() {
    const t = world.turkey;
    const h = t.ducking && t.grounded ? C.duckHeight : C.turkeyHeight;
    const feet = C.groundY - t.lift;
    return { x0: C.turkeyX - 36, x1: C.turkeyX + 42, y0: feet - h, y1: feet };
  }

  function obstacleBox(o) {
    if (o.kind === "knife") {
      const cy = C.groundY - 71 + Math.sin(world.time * 9 + o.phase) * 4;
      return { x0: o.x, x1: o.x + o.w, y0: cy - 13, y1: cy + 13 };
    }
    return { x0: o.x, x1: o.x + o.w, y0: C.groundY - o.h, y1: C.groundY };
  }

  function overlaps(a, b) {
    return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  }

  // ---- particles & popups ----------------------------------------------

  function burst(x, y, kind, n, spread = 190) {
    for (let i = 0; i < n; i++) {
      const a = rng.range(-Math.PI, 0);
      const v = rng.range(spread * 0.3, spread);
      world.particles.push({
        kind,
        x: x + rng.range(-8, 8),
        y: y + rng.range(-8, 8),
        vx: Math.cos(a) * v + rng.range(-40, 40),
        vy: Math.sin(a) * v - rng.range(0, 90),
        life: 0,
        maxLife: rng.range(0.45, 0.95),
        size: rng.range(3, 7.5),
        rot: rng.range(0, Math.PI * 2),
        vr: rng.range(-7, 7),
      });
    }
  }

  function popup(x, y, text, color, size = 25) {
    world.popups.push({ x, y, text, color, size, life: 0, maxLife: 0.95 });
  }

  // ---- spawning ----------------------------------------------------------

  function spawnObstacle() {
    const roll = rng.next();
    let kind = "hay";
    if (roll > 0.86) kind = "knife";
    else if (roll > 0.68) kind = "oven";
    else if (roll > 0.5) kind = "table";
    else if (roll > 0.26) kind = "fence";
    const spec = OBSTACLE_KINDS[kind];
    world.obstacles.push({
      kind,
      x: C.viewWidth + 90,
      w: spec.w,
      h: spec.h,
      phase: rng.range(0, Math.PI * 2),
      passed: false,
      nearChecked: false,
    });
    world.nextObstacleAt =
      world.scroll + rng.range(C.obstacleGapMin, C.obstacleGapMax) * (C.startSpeed / world.speed + 0.35);
  }

  function spawnHarvest() {
    // A little arc or a ground row of goodies, never inside an obstacle.
    const pattern = rng.pick(["arc", "row", "arc", "high"]);
    const n = rng.int(3, 5);
    const startX = C.viewWidth + 80;
    const baseKind = rng.chance(0.24) ? "pumpkin" : "corn";
    for (let i = 0; i < n; i++) {
      let lift = 26;
      if (pattern === "arc") lift = 26 + Math.sin((i / (n - 1)) * Math.PI) * 96;
      if (pattern === "high") lift = 128;
      const kind = rng.chance(0.055) ? "golden" : baseKind;
      world.harvest.push({
        kind,
        x: startX + i * 56,
        lift,
        r: HARVEST_KINDS[kind].r,
        bob: rng.range(0, Math.PI * 2),
        taken: false,
      });
    }
    world.nextHarvestAt =
      world.scroll + rng.range(C.harvestGapMin, C.harvestGapMax) * (C.startSpeed / world.speed + 0.3);
  }

  // ---- scoring -----------------------------------------------------------

  function addCombo() {
    world.combo += 1;
    world.comboTimer = C.comboWindowSec;
    world.bestCombo = Math.max(world.bestCombo, world.combo);
    world.multiplier = Math.min(
      C.maxMultiplier,
      1 + Math.floor(world.combo / C.comboPerStep),
    );
  }

  function collect(item) {
    const points = C[HARVEST_KINDS[item.kind].points] * world.multiplier;
    world.score += points;
    world.cornEaten += 1;
    addCombo();
    const y = C.groundY - item.lift;
    burst(item.x, y, "spark", item.kind === "golden" ? 16 : 9, 150);
    popup(item.x, y - 30, `+${points}`, item.kind === "golden" ? "#ffd94d" : "#ffe9a8", item.kind === "golden" ? 30 : 23);
    if (item.kind === "golden") sound.golden();
    else sound.collect(world.combo);
  }

  function nearMiss(o) {
    world.nearMisses += 1;
    const points = C.nearMissPoints * world.multiplier;
    world.score += points;
    world.danger = Math.max(0, world.danger - C.dangerNearMissRelief);
    addCombo();
    popup(C.turkeyX + 30, C.groundY - 150, `CLOSE! +${points}`, "#9be7ff", 27);
    burst(C.turkeyX + 44, C.groundY - 96, "spark", 6, 120);
    sound.nearMiss();
  }

  function hitObstacle(o) {
    const t = world.turkey;
    t.invincible = C.invincibleSec;
    world.hearts -= 1;
    world.danger = Math.min(1, world.danger + C.dangerFromHit);
    world.combo = 0;
    world.multiplier = 1;
    world.comboTimer = 0;
    world.shake = 13;
    world.flash = 0.55;
    world.farmer.lunge = 0.55;
    burst(C.turkeyX + 10, C.groundY - t.lift - 44, "feather", 16, 240);
    popup(C.turkeyX + 16, C.groundY - t.lift - 118, "OUCH!", "#ff8d7a", 30);
    sound.hit();
    if (world.hearts > 0) sound.heartLost();
    o.passed = true; // the obstacle that hit is spent; no double-count
    if (world.hearts <= 0) world.over = "caught";
  }

  // ---- the frame ---------------------------------------------------------

  function update(dt, input) {
    const t = world.turkey;
    world.time += dt;
    if (world.over) {
      updateAmbient(dt);
      return;
    }

    world.speed = Math.min(C.maxSpeed, world.speed + C.speedRamp * dt);
    world.scroll += world.speed * dt;
    world.distanceM = world.scroll / C.pixelsPerMeter;
    if (world.distanceM >= C.escapeDistanceM) {
      world.over = "escaped";
      burst(C.turkeyX + 30, C.groundY - 70, "spark", 30, 260);
      return;
    }

    // Turkey movement.
    const wantDuck = input.duckHeld || input.duck;
    if (input.jump) {
      if (t.grounded) {
        t.vy = -C.jumpVelocity;
        t.grounded = false;
        t.ducking = false;
        sound.jump();
        burst(C.turkeyX - 6, C.groundY - 4, "dust", 6, 90);
      } else if (!t.flapUsed) {
        t.vy = -C.flapVelocity;
        t.flapUsed = true;
        sound.flap();
        burst(C.turkeyX - 16, C.groundY - t.lift - 30, "feather", 5, 110);
      }
    }
    t.ducking = wantDuck && t.grounded;
    if (!t.grounded) {
      const g = C.gravity + (wantDuck ? C.duckFastFall : 0);
      t.vy += g * dt;
      t.lift -= t.vy * dt;
      if (t.lift <= 0) {
        t.lift = 0;
        t.vy = 0;
        t.grounded = true;
        t.flapUsed = false;
        burst(C.turkeyX - 4, C.groundY - 2, "dust", 7, 100);
      }
    }
    t.runPhase += dt * (6 + world.speed / 46);
    t.invincible = Math.max(0, t.invincible - dt);
    t.blink = (t.blink + dt) % 3.7;

    // Farmer pressure: he creeps up, clean running shakes him off.
    world.danger += C.dangerCreep * dt;
    world.danger -= C.dangerRelief * dt * (world.combo > 0 ? 1.25 : 1);
    world.danger = Math.max(0.02, Math.min(1, world.danger));
    world.farmer.runPhase += dt * (6 + world.speed / 44);
    world.farmer.lunge = Math.max(0, world.farmer.lunge - dt);
    if (world.danger >= 1) world.over = "caught";

    // Combo decay.
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) {
        world.combo = 0;
        world.multiplier = 1;
      }
    }

    // Spawning.
    if (world.scroll > world.nextObstacleAt) spawnObstacle();
    if (world.scroll > world.nextHarvestAt) spawnHarvest();

    const box = turkeyBox();

    // Obstacles.
    for (const o of world.obstacles) {
      o.x -= world.speed * dt;
      if (!o.passed && o.x + o.w < C.turkeyX - 46) {
        o.passed = true;
        world.score += 2; // survived it
      }
      if (o.passed || t.invincible > 0) continue;
      const ob = obstacleBox(o);
      if (overlaps(box, ob)) {
        hitObstacle(o);
        continue;
      }
      // Near miss: skimming an obstacle's edge without touching it.
      if (!o.nearChecked && ob.x1 > box.x0 - 6 && ob.x0 < box.x1 + 6) {
        if (o.kind === "knife" && t.ducking) {
          o.nearChecked = true;
          nearMiss(o);
        } else if (o.kind !== "knife" && !t.grounded && box.y1 < ob.y0 && box.y1 > ob.y0 - 30) {
          o.nearChecked = true;
          nearMiss(o);
        }
      }
    }
    world.obstacles = world.obstacles.filter((o) => o.x + o.w > -140);

    // Harvest.
    for (const item of world.harvest) {
      item.x -= world.speed * dt;
      if (item.taken) continue;
      const cy = C.groundY - item.lift + Math.sin(world.time * 3 + item.bob) * 4;
      const dx = item.x - (box.x0 + box.x1) / 2;
      const dy = cy - (box.y0 + box.y1) / 2;
      if (dx * dx + dy * dy < (item.r + 44) * (item.r + 44)) {
        item.taken = true;
        collect(item);
      }
    }
    world.harvest = world.harvest.filter((i) => !i.taken && i.x > -80);

    // Running dust.
    world.dustTimer -= dt;
    if (t.grounded && world.dustTimer <= 0) {
      world.dustTimer = 0.09;
      world.particles.push({
        kind: "dust",
        x: C.turkeyX - 34,
        y: C.groundY - 3,
        vx: rng.range(-70, -25),
        vy: rng.range(-46, -8),
        life: 0,
        maxLife: rng.range(0.3, 0.55),
        size: rng.range(3, 6.5),
        rot: 0,
        vr: 0,
      });
    }

    updateAmbient(dt);
  }

  function updateAmbient(dt) {
    // Falling autumn leaves, always drifting through the scene.
    world.leafTimer -= dt;
    if (world.leafTimer <= 0 && world.particles.length < 260) {
      world.leafTimer = 0.16;
      world.particles.push({
        kind: "leaf",
        x: rng.range(0, C.viewWidth),
        y: -14,
        vx: rng.range(-56, -18),
        vy: rng.range(26, 62),
        life: 0,
        maxLife: rng.range(3.4, 5.2),
        size: rng.range(4.5, 8.5),
        rot: rng.range(0, Math.PI * 2),
        vr: rng.range(-2.4, 2.4),
      });
    }
    for (const p of world.particles) {
      p.life += dt;
      if (p.kind === "feather" || p.kind === "spark") {
        p.vy += (p.kind === "feather" ? 320 : 140) * dt;
        p.vx *= 1 - 1.6 * dt;
      }
      if (p.kind === "leaf") p.x += Math.sin(world.time * 2 + p.rot) * 22 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    world.particles = world.particles.filter((p) => p.life < p.maxLife && p.y < C.viewHeight + 30);
    for (const p of world.popups) {
      p.life += dt;
      p.y -= 44 * dt;
    }
    world.popups = world.popups.filter((p) => p.life < p.maxLife);
    world.shake = Math.max(0, world.shake - 60 * dt);
    world.flash = Math.max(0, world.flash - 1.8 * dt);
  }

  // Where the farmer's shoulder sits on screen: danger pulls him in.
  function farmerX() {
    const eased = Math.pow(world.danger, 1.25);
    return 26 + eased * (C.turkeyX - 150) + (world.farmer.lunge > 0 ? 34 : 0);
  }

  world.turkeyBox = turkeyBox;
  world.obstacleBox = obstacleBox;
  world.farmerX = farmerX;
  world.burst = burst;
  world.popup = popup;
  world.update = update;
  // The title screen idles the scenery without running the simulation:
  // leaves drift and popups fade, nothing spawns or scrolls.
  world.updateAmbientOnly = (dt) => {
    world.time += dt;
    updateAmbient(dt);
  };
  return world;
}
