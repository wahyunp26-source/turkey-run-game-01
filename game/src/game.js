// Turkey Run: Gobble Dash — the game itself: state machine, player
// physics (3 lanes, jump + flap, duck), the farmer chase with telegraphed
// lunges, collisions, combo + missions, power-up timers, HUD and camera.
TR.game = (function () {
  const CFG = TR.CFG;
  const $ = function (id) { return document.getElementById(id); };
  const el = {};
  let rng = TR.makeRng(TR.params.seed || ((Math.random() * 1e9) | 0));

  const G = {
    state: 'title', t: 0, dist: 0, elapsed: 0, speed: 0, score: 0,
    hearts: CFG.startHearts, displaySlots: CFG.startHearts,
    corn: 0, pumpkins: 0, golds: 0, nearMisses: 0, smashes: 0, powersGot: 0,
    chain: 0, chainTimer: 0, mult: 1, bestMult: 1,
    lane: 1, x: 0, jumpY: 0, vy: 0, jumps: 0, duckT: 0, duckVis: 0,
    flapAmt: 0, squash: 0, squashV: 0, invulnT: 0, phase: 0, stepAcc: 0,
    magnetT: 0, boostT: 0, shield: false,
    farmerGap: CFG.farmerCruiseGap, farmerX: 0,
    lungeState: 'none', lungeT: 0, lungeTimer: 5, lungeLane: 1, lungeHitDone: false,
    slowmoT: 0, timeScale: 1, missions: [], endTimer: -1, potSteamT: 0,
    frozen: false, needSteps: 0, best: 0,
  };
  try { G.best = parseInt(localStorage.getItem('gobbleBest') || '0', 10) || 0; } catch (e) { G.best = 0; }

  const MISSION_POOL = [
    { id: 'corn', text: 'Collect 40 corn', goal: 40, get: function () { return G.corn; } },
    { id: 'near', text: '8 near misses', goal: 8, get: function () { return G.nearMisses; } },
    { id: 'gold', text: 'Grab 3 golden corn', goal: 3, get: function () { return G.golds; } },
    { id: 'pump', text: 'Collect 6 pumpkins', goal: 6, get: function () { return G.pumpkins; } },
    { id: 'pow', text: 'Use 3 power-ups', goal: 3, get: function () { return G.powersGot; } },
    { id: 'dist', text: 'Reach 700 m', goal: 700, get: function () { return Math.floor(G.dist); } },
  ];

  function cacheDom() {
    ['score', 'dist', 'hearts', 'comboWrap', 'comboFill', 'comboMult', 'dangerFill', 'dangerFace',
     'mission', 'powTimers', 'progressFill', 'progressTurkey', 'hud', 'vig',
     'titleScr', 'howScr', 'pauseScr', 'endScr', 'endTitle', 'endSub', 'statsGrid',
     'muteBtn', 'finalBest'].forEach(function (id) { el[id] = $(id); });
  }

  function show(id, on) { if (el[id]) el[id].style.display = on ? 'flex' : 'none'; }

  function setState(s) {
    G.state = s;
    show('titleScr', s === 'title');
    show('howScr', s === 'howto');
    show('pauseScr', s === 'pause');
    show('endScr', s === 'caught' || s === 'escaped');
    el.hud.style.display = (s === 'play' || s === 'pause') ? 'block' : 'none';
  }

  function pickMissions() {
    const idx = [0, 1, 2, 3, 4, 5];
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp;
    }
    G.missions = [MISSION_POOL[idx[0]], MISSION_POOL[idx[1]]].map(function (m) {
      return { text: m.text, goal: m.goal, get: m.get, done: false };
    });
  }

  function reset() {
    rng = TR.makeRng(TR.params.seed || ((Math.random() * 1e9) | 0));
    TR.obs.rng = rng;
    TR.obs.reset();
    Object.assign(G, {
      dist: 0, elapsed: 0, score: 0, hearts: CFG.startHearts, displaySlots: CFG.startHearts,
      corn: 0, pumpkins: 0, golds: 0, nearMisses: 0, smashes: 0, powersGot: 0,
      chain: 0, chainTimer: 0, mult: 1, bestMult: 1,
      lane: 1, x: 0, jumpY: 0, vy: 0, jumps: 0, duckT: 0, duckVis: 0,
      flapAmt: 0, squash: 0, squashV: 0, invulnT: 0,
      magnetT: 0, boostT: 0, shield: false,
      farmerGap: CFG.farmerCruiseGap, farmerX: 0,
      lungeState: 'none', lungeT: 0, lungeTimer: 5, lungeHitDone: false,
      slowmoT: 0, timeScale: 1, endTimer: -1,
    });
    pickMissions();
    TR.actors.pot.visible = false;
    TR.actors.turkey.visible = true;
    TR.actors.turkey.position.set(0, 0, 0);
    TR.actors.turkey.scale.set(1, 1, 1);
    TR.fx.setBoostLines(false);
    updateHud();
  }

  function startRun() {
    TR.audio.unlock(); TR.audio.click();
    reset();
    setState('play');
  }

  function endRun(won) {
    setState(won ? 'escaped' : 'caught');
    if (won) {
      TR.audio.win();
      TR.fx.sparks(G.x, 2, -1, 26, true);
      TR.fx.sparks(G.x - 1.5, 1.4, -0.5, 18, false);
      TR.fx.sparks(G.x + 1.5, 1.4, -0.5, 18, false);
    } else {
      TR.audio.caught();
      TR.actors.pot.visible = true;
      TR.actors.pot.position.set(G.x, 0, 0.2);
      TR.actors.turkey.position.set(G.x, 0.62, 0.2);
      TR.actors.turkey.scale.set(0.92, 0.92, 0.92);
      TR.actors.farmer.position.set(G.x + 1.9, 0, 1.4);
      G.farmerX = G.x + 1.9;
    }
    if (G.score > G.best) {
      G.best = Math.floor(G.score);
      try { localStorage.setItem('gobbleBest', String(G.best)); } catch (e) {}
    }
    fillEnd(won);
    G.endTimer = 0.85;
  }

  function fillEnd(won) {
    el.endTitle.textContent = won ? '🎉 FREEDOM!' : '🍗 CAUGHT!';
    el.endSub.textContent = won
      ? 'You outran the farmer, dodged the oven and made the forest line. Not dinner. Not today.'
      : 'The farmer finally got his Thanksgiving centrepiece. The gravy boat sends its regards.';
    const rows = [
      ['Score', Math.floor(G.score).toLocaleString('en-US')],
      ['Distance', Math.floor(G.dist) + ' m / ' + CFG.goalMeters + ' m'],
      ['🌽 Corn', G.corn], ['🎃 Pumpkins', G.pumpkins], ['✨ Golden corn', G.golds],
      ['💨 Near misses', G.nearMisses], ['💥 Smashed through', G.smashes],
      ['🔥 Best combo', '×' + G.bestMult.toFixed(1)],
      ['⏱️ Time', G.elapsed.toFixed(1) + ' s'],
    ];
    let html = rows.map(function (r) {
      return '<div class="stat"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
    }).join('');
    html += '<div class="stat missions"><span>🎯 Missions</span><b>' +
      G.missions.map(function (m) {
        return (m.done ? '✅ ' : '⬜ ') + m.text;
      }).join('<br>') + '</b></div>';
    el.statsGrid.innerHTML = html;
    el.finalBest.textContent = 'Best score: ' + G.best.toLocaleString('en-US');
    show('endScr', false); // revealed by endTimer for a beat of drama
  }

  // ---- scoring ---------------------------------------------------------------
  function addChain(n) {
    G.chain += n;
    G.chainTimer = CFG.comboWindow;
    G.mult = Math.min(CFG.comboMax, 1 + Math.floor(G.chain / CFG.comboStep) * 0.5);
    if (G.mult > G.bestMult) G.bestMult = G.mult;
  }
  function addScore(base, x, y, z, label, cls) {
    const pts = Math.round(base * G.mult);
    G.score += pts;
    if (label) TR.fx.popup(x, y, z, label.replace('%d', pts), cls || '');
  }

  function nearMiss(x, z) {
    G.nearMisses++;
    addChain(1);
    addScore(15, x, 1.9, z, 'CLOSE! +%d', 'big');
    TR.audio.nearMiss();
    G.slowmoT = 0.38;
    TR.fx.feathers(G.x, 1.1, 0.4, 3);
  }

  function smash(e) {
    G.smashes++;
    addChain(1);
    const colors = { hay: [0.85, 0.66, 0.2], fence: [0.45, 0.3, 0.15], table: [0.95, 0.93, 0.88], oven: [0.25, 0.23, 0.26], pumpkin: [0.88, 0.48, 0.14], knife: [0.9, 0.92, 0.95] };
    const c = colors[e.kind] || [1, 1, 1];
    TR.fx.debris(e.g.position.x, 0.7, e.g.position.z, c[0], c[1], c[2]);
    addScore(25, e.g.position.x, 1.8, e.g.position.z, 'SMASH! +%d', 'big');
    TR.audio.smash();
    TR.fx.shake(0.22);
    TR.obs.removeObstacle(e);
  }

  function takeHit(source) {
    if (G.invulnT > 0 || G.state !== 'play') return;
    if (G.shield) {
      G.shield = false;
      G.invulnT = 1.1;
      TR.audio.shieldPop();
      TR.fx.sparks(G.x, 1.2, 0, 18, true);
      TR.fx.popup(G.x, 2.2, 0, 'SAVED BY GRAVY!', 'big');
      G.farmerGap = Math.min(CFG.farmerCruiseGap, G.farmerGap + 1.2);
      return;
    }
    G.hearts--;
    G.chain = 0; G.mult = 1; G.chainTimer = 0;
    G.invulnT = CFG.invulnTime;
    G.farmerGap = Math.max(1.3, G.farmerGap - 2.3);
    TR.audio.hit();
    TR.fx.feathers(G.x, 1.1, 0.2, 20);
    TR.fx.shake(0.5);
    TR.fx.flash('#ff2a1a', 0.32);
    TR.fx.popup(G.x, 2.3, 0, source === 'lunge' ? 'FORKED!' : 'OUCH!', 'hurt');
    updateHud();
    if (G.hearts <= 0) endRun(false);
  }

  function collect(e) {
    const p = e.g.position;
    if (e.isPow) {
      G.powersGot++;
      TR.audio.power();
      if (e.kind === 'magnet') { G.magnetT = CFG.magnetTime; TR.fx.popup(p.x, 2, p.z, '🧲 CORN MAGNET!', 'big'); }
      else if (e.kind === 'shield') { G.shield = true; TR.fx.popup(p.x, 2, p.z, '🛡️ GRAVY SHIELD!', 'big'); }
      else if (e.kind === 'boost') {
        G.boostT = CFG.boostTime;
        TR.fx.popup(p.x, 2, p.z, '⚡ CIDER BOOST!', 'big');
        TR.fx.setBoostLines(true);
        TR.fx.shake(0.18);
      } else if (e.kind === 'heart') {
        G.hearts = Math.min(CFG.maxHearts, G.hearts + 1);
        G.displaySlots = Math.max(G.displaySlots, G.hearts);
        TR.fx.popup(p.x, 2, p.z, '❤️ +1 HEART!', 'big');
        updateHud();
      }
      TR.fx.sparks(p.x, p.y, p.z, 16, true);
    } else if (e.kind === 'corn') {
      G.corn++; addChain(1);
      addScore(10, p.x, p.y + 0.6, p.z, '+%d', '');
      TR.audio.collect(false);
      TR.fx.sparks(p.x, p.y, p.z, 5, false);
    } else if (e.kind === 'gold') {
      G.golds++; addChain(2);
      addScore(50, p.x, p.y + 0.7, p.z, 'GOLD! +%d', 'big');
      TR.audio.collect(true);
      TR.fx.sparks(p.x, p.y, p.z, 14, true);
    } else if (e.kind === 'pumpkinP') {
      G.pumpkins++; addChain(1);
      addScore(25, p.x, p.y + 0.6, p.z, '+%d', '');
      TR.audio.collect(false);
      TR.fx.sparks(p.x, p.y, p.z, 7, false);
    }
    TR.obs.removePickup(e);
    checkMissions();
  }

  function checkMissions() {
    for (let i = 0; i < G.missions.length; i++) {
      const m = G.missions[i];
      if (!m.done && m.get() >= m.goal) {
        m.done = true;
        G.score += 500;
        TR.fx.popup(G.x, 2.6, -1, '🎯 MISSION +500', 'big');
        TR.audio.power();
      }
    }
  }

  // ---- farmer ------------------------------------------------------------------
  function updateFarmer(dt) {
    const F = TR.actors.farmer;
    // clean running pushes him back; his lunge cycle brings him in
    if (G.lungeState === 'none') {
      const target = G.boostT > 0 ? CFG.farmerCruiseGap + 3.5 : CFG.farmerCruiseGap;
      G.farmerGap += (target - G.farmerGap) * Math.min(1, dt * 0.55);
      G.lungeTimer -= dt;
      if (G.lungeTimer <= 0 && G.farmerGap < 7.6 && G.dist > 120) {
        G.lungeState = 'tele'; G.lungeT = 0.65;
        G.lungeLane = G.lane; G.lungeHitDone = false;
        TR.audio.warn();
        TR.fx.popup(G.farmerX, 3.1, G.farmerGap, '!', 'warn');
      }
    } else if (G.lungeState === 'tele') {
      G.lungeT -= dt;
      G.farmerGap = Math.max(3.2, G.farmerGap - dt * 1.6);
      if (G.lungeT <= 0) {
        G.lungeState = 'lunge'; G.lungeT = 0.42;
        TR.audio.lunge();
      }
    } else if (G.lungeState === 'lunge') {
      G.lungeT -= dt;
      G.farmerGap = Math.max(1.05, G.farmerGap - dt * 9);
      if (!G.lungeHitDone && G.farmerGap < 1.7) {
        G.lungeHitDone = true;
        if (G.lane === G.lungeLane && G.jumpY < 0.55 && G.boostT <= 0) takeHit('lunge');
        else if (G.boostT <= 0) { nearMiss(G.farmerX, G.farmerGap); }
      }
      if (G.lungeT <= 0) { G.lungeState = 'recover'; G.lungeT = 1.1; }
    } else if (G.lungeState === 'recover') {
      G.lungeT -= dt;
      G.farmerGap += (5.6 - G.farmerGap) * Math.min(1, dt * 2.2);
      if (G.lungeT <= 0) {
        G.lungeState = 'none';
        G.lungeTimer = TR.rand(rng, CFG.lungeEveryMin, CFG.lungeEveryMax);
        if (G.farmerGap <= 1.15 && G.hearts > 0) endRun(false); // he got you
      }
    }
    const fxTarget = G.lungeState === 'tele' || G.lungeState === 'lunge'
      ? CFG.lanes[G.lungeLane] : G.x * 0.82;
    G.farmerX += (fxTarget - G.farmerX) * Math.min(1, dt * (G.lungeState === 'lunge' ? 14 : 5));
    F.position.set(G.farmerX, 0, G.farmerGap);
  }

  // ---- per-frame update ---------------------------------------------------------
  function updatePlay(dt) {
    G.elapsed += dt;
    G.speed = G.boostT > 0 ? CFG.boostSpeed
      : Math.min(CFG.maxSpeed, CFG.startSpeed + G.dist * 0.0115);
    const dz = G.speed * dt;
    G.dist += dz;
    G.score += dz * 0.6 * G.mult;
    G.phase += dt * (4.4 + G.speed * 0.62);

    // timers
    if (G.invulnT > 0) G.invulnT -= dt;
    if (G.magnetT > 0) G.magnetT -= dt;
    if (G.boostT > 0) { G.boostT -= dt; if (G.boostT <= 0) TR.fx.setBoostLines(false); }
    if (G.duckT > 0) G.duckT -= dt;
    if (G.chainTimer > 0) {
      G.chainTimer -= dt;
      if (G.chainTimer <= 0) { G.chain = 0; G.mult = 1; }
    }
    G.flapAmt = Math.max(0, G.flapAmt - dt * 2.6);
    if (G.dist >= CFG.goalMeters) { endRun(true); return; }

    // player physics
    const targetX = CFG.lanes[G.lane];
    G.x += (targetX - G.x) * Math.min(1, dt * 11);
    const bank = TR.clamp((targetX - G.x) * 0.24, -0.55, 0.55);
    if (G.jumpY > 0 || G.vy !== 0) {
      G.vy += CFG.gravity * dt;
      G.jumpY += G.vy * dt;
      if (G.jumpY <= 0) {
        if (G.vy < -9) {
          G.squashV = -3.4; TR.fx.dust(G.x, 0, 0.3, true); TR.fx.shake(0.07);
        }
        G.jumpY = 0; G.vy = 0; G.jumps = 0;
      }
    }
    G.duckVis += ((G.duckT > 0 ? 1 : 0) - G.duckVis) * Math.min(1, dt * 16);
    // squash spring
    const acc = -G.squash * 110 - G.squashV * 11;
    G.squashV += acc * dt; G.squash += G.squashV * dt;
    // footstep dust
    G.stepAcc += dz;
    if (G.jumpY === 0 && G.stepAcc > 1.9) {
      G.stepAcc = 0;
      TR.fx.dust(G.x + (Math.random() < 0.5 ? -0.25 : 0.25), 0, 0.45, false);
    }

    // world + entities
    TR.obs.updateSpawner(G.dist);
    TR.obs.update(dt, dz, G.t);
    updateFarmer(dt);

    // magnet pull
    if (G.magnetT > 0 || G.boostT > 0) {
      const R = G.magnetT > 0 ? CFG.magnetRadius : 2.6;
      for (let i = 0; i < TR.obs.pickups.length; i++) {
        const e = TR.obs.pickups[i];
        const dx = e.g.position.x - G.x, dzz = e.g.position.z;
        if (Math.abs(dzz) < 7 && dx * dx + dzz * dzz < R * R) e.mag = true;
      }
    }
    for (let i = TR.obs.pickups.length - 1; i >= 0; i--) {
      const e = TR.obs.pickups[i];
      const p = e.g.position;
      if (e.mag) {
        p.x += (G.x - p.x) * Math.min(1, dt * 10);
        p.y += ((G.jumpY + 0.95) - p.y) * Math.min(1, dt * 10);
        p.z += (0 - p.z) * Math.min(1, dt * 10);
      }
      if (Math.abs(p.z) < 1.05 && Math.abs(p.x - G.x) < 1.0 &&
          Math.abs(p.y - (G.jumpY + 0.92)) < 1.2) {
        collect(e);
      }
    }

    // obstacle collisions
    for (let i = TR.obs.obstacles.length - 1; i >= 0; i--) {
      const e = TR.obs.obstacles[i];
      const p = e.g.position;
      if (!e.passed && p.z > 1.1) {
        e.passed = true;
        const dx = Math.abs(p.x - G.x);
        if (G.state === 'play' && dx < 1.15) nearMiss(p.x, p.z);
        else if (G.state === 'play' && dx < 2.0 && e.kind !== 'knife') nearMiss(p.x, p.z);
      }
      if (Math.abs(p.z) < 0.85 && Math.abs(p.x - G.x) < 1.05) {
        if (G.boostT > 0) { smash(e); continue; }
        let safe = false;
        if (e.action === 'jump') safe = G.jumpY >= e.clearY;
        else if (e.action === 'duck') safe = (G.duckT > 0 && G.jumpY < 0.25) || G.jumpY >= e.clearY;
        else safe = G.jumpY >= e.clearY; // 'lane' kinds: oven never, pumpkin only at the leap's peak
        if (!safe) {
          const colors = { hay: [0.85, 0.66, 0.2], fence: [0.45, 0.3, 0.15], table: [0.95, 0.93, 0.88], oven: [0.25, 0.23, 0.26], pumpkin: [0.88, 0.48, 0.14], knife: [0.9, 0.92, 0.95] };
          const c = colors[e.kind] || [1, 1, 1];
          TR.fx.debris(p.x, 0.7, p.z, c[0], c[1], c[2]);
          TR.obs.removeObstacle(e);
          takeHit('obstacle');
          if (G.state !== 'play') return;
        }
      }
    }

    // actors
    TR.actors.turkey.position.set(G.x, G.jumpY, 0);
    TR.actors.updateTurkey(dt, {
      phase: G.phase, t: G.t, duck: G.duckVis, flapAmt: G.flapAmt,
      squash: G.squash, bank: bank, airborne: G.jumpY > 0.02,
      invuln: G.invulnT > 0, shield: G.shield, celebrate: false, idle: false,
    });
    TR.actors.updateFarmer(dt, {
      phase: G.phase * 0.94, t: G.t, gap: G.farmerGap,
      telegraph: G.lungeState === 'tele',
      lunge: G.lungeState === 'lunge' ? 1 - Math.max(0, G.lungeT) / 0.42 : 0,
      caughtPose: false, idle: false,
    });
    TR.world.update(dt, G.speed, G.dist, G.t);
    updateHud();
  }

  function updateAmbient(dt, scrollSpeed) {
    TR.world.update(dt, scrollSpeed, G.state === 'escaped' ? CFG.goalMeters : 0, G.t);
    if (G.state === 'caught') TR.actors.turkey.position.set(G.x, 0.62, 0.2); // in the pot
    else TR.actors.turkey.position.set(G.x, G.jumpY, 0);
    TR.actors.updateTurkey(dt, {
      phase: G.phase, t: G.t, duck: 0, flapAmt: 0, squash: 0, bank: 0,
      airborne: false, invuln: false, shield: false,
      celebrate: G.state === 'escaped', idle: G.state === 'title' || G.state === 'howto',
    });
    if (G.state !== 'caught') {
      TR.actors.farmer.position.set(G.farmerX, 0, G.farmerGap);
      TR.actors.updateFarmer(dt, {
        phase: G.phase * 0.94, t: G.t, gap: G.farmerGap, telegraph: false, lunge: 0,
        caughtPose: false, idle: true,
      });
    } else {
      TR.actors.updateFarmer(dt, {
        phase: 0, t: G.t, gap: G.farmerGap, telegraph: false, lunge: 0,
        caughtPose: true, idle: true,
      });
      G.potSteamT -= dt;
      if (G.potSteamT <= 0) {
        G.potSteamT = 0.24;
        TR.fx.dust(G.x + (Math.random() - 0.5) * 0.7, 1.15, 0.2, false);
      }
    }
    if (G.state === 'title' || G.state === 'howto') {
      G.phase += dt * 2.2;
      G.farmerGap = 6.2; G.farmerX = -2.5 + Math.sin(G.t * 0.4) * 0.3; // stand aside: show the turkey
    }
    if (G.state === 'escaped') {
      G.phase += dt * 9;
      if (Math.random() < dt * 2.2) TR.fx.sparks(G.x + (Math.random() - 0.5) * 4, 2 + Math.random() * 2, -1.5, 8, Math.random() < 0.5);
    }
  }

  // ---- HUD ---------------------------------------------------------------------
  function updateHud() {
    el.score.textContent = Math.floor(G.score).toLocaleString('en-US');
    el.dist.textContent = Math.floor(G.dist) + ' m';
    let hearts = '';
    for (let i = 0; i < G.displaySlots; i++) hearts += i < G.hearts ? '❤️' : '🖤';
    el.hearts.textContent = hearts;
    el.comboMult.textContent = '×' + G.mult.toFixed(1);
    el.comboFill.style.width = (G.mult > 1 ? (G.chainTimer / CFG.comboWindow) * 100 : 0) + '%';
    el.comboWrap.style.opacity = G.mult > 1 ? '1' : '0.35';
    const danger = TR.clamp(1 - (G.farmerGap - 1) / (CFG.farmerCruiseGap + 2.5 - 1), 0, 1);
    el.dangerFill.style.width = (danger * 100) + '%';
    el.dangerFace.style.left = (danger * 100) + '%';
    el.dangerFill.style.background = danger > 0.72 ? '#ff4030' : (danger > 0.45 ? '#ff9d3c' : '#ffd94a');
    el.vig.style.opacity = G.state === 'play'
      ? String(TR.clamp((5 - G.farmerGap) / 4.2, 0, 0.6)) : '0';
    const prog = TR.clamp(G.dist / CFG.goalMeters, 0, 1);
    el.progressFill.style.width = (prog * 100) + '%';
    el.progressTurkey.style.left = (prog * 100) + '%';
    el.mission.innerHTML = G.missions.map(function (m) {
      const cur = Math.min(m.goal, m.get());
      return '<div>' + (m.done ? '✅' : '🎯') + ' ' + m.text + ' · ' + cur + '/' + m.goal + '</div>';
    }).join('');
    let pow = '';
    if (G.magnetT > 0) pow += '<div class="pow">🧲<i style="width:' + (G.magnetT / CFG.magnetTime * 100) + '%"></i></div>';
    if (G.boostT > 0) pow += '<div class="pow">⚡<i style="width:' + (G.boostT / CFG.boostTime * 100) + '%"></i></div>';
    if (G.shield) pow += '<div class="pow">🛡️<i style="width:100%"></i></div>';
    el.powTimers.innerHTML = pow;
  }

  // ---- input ---------------------------------------------------------------------
  function onAction(a) {
    if (TR.params.shot) return;
    const s = G.state;
    if (a === 'mute') { el.muteBtn.textContent = TR.audio.toggleMute() ? '🔇' : '🔊'; return; }
    if (s === 'title') {
      if (a === 'confirm' || a === 'jump') startRun();
      return;
    }
    if (s === 'howto') { if (a === 'confirm' || a === 'pause') setState('title'); return; }
    if (s === 'caught' || s === 'escaped') {
      if (a === 'confirm' && G.endTimer <= 0) startRun();
      return;
    }
    if (a === 'pause') {
      if (s === 'play') setState('pause');
      else if (s === 'pause') setState('play');
      return;
    }
    if (s !== 'play') return;
    if (a === 'left') G.lane = Math.max(0, G.lane - 1);
    else if (a === 'right') G.lane = Math.min(2, G.lane + 1);
    else if (a === 'jump') {
      if (G.jumpY <= 0.01 && G.jumps === 0) {
        G.vy = CFG.jumpVel; G.jumps = 1; G.squashV = 2.6;
        TR.audio.jump(); TR.fx.dust(G.x, 0, 0.4, false);
      } else if (G.jumps === 1) {
        G.vy = CFG.flapVel; G.jumps = 2; G.flapAmt = 1;
        TR.audio.flap(); TR.fx.feathers(G.x, G.jumpY + 0.8, 0.3, 5);
      }
    } else if (a === 'duck') {
      G.duckT = CFG.duckTime;
      if (G.jumpY > 0.05) G.vy = Math.min(G.vy, -17);
      TR.audio.duck();
    }
  }

  // ---- main loop -------------------------------------------------------------------
  let lastMs = 0;
  function animate(ms) {
    requestAnimationFrame(animate);
    const dtReal = Math.min(0.05, (ms - lastMs) / 1000 || 0.016);
    lastMs = ms;
    if (G.state === 'pause') { TR.world.renderer.render(TR.world.scene, TR.world.camera); return; }
    // slow-mo easing
    if (G.slowmoT > 0) G.slowmoT -= dtReal;
    const targetTs = G.slowmoT > 0 ? CFG.nearMissSlowmo : 1;
    G.timeScale += (targetTs - G.timeScale) * Math.min(1, dtReal * 10);
    const dt = G.frozen ? 0 : dtReal * G.timeScale;
    G.t += dt;

    if (G.state === 'play') updatePlay(dt);
    else updateAmbient(dt, G.state === 'title' || G.state === 'howto' ? 2.4 : 0);

    if (G.endTimer > 0) {
      G.endTimer -= dtReal;
      if (G.endTimer <= 0) show('endScr', true);
    }

    // camera: chase position, FOV swells with speed and boost
    const cam = TR.world.camera;
    const speedNorm = G.state === 'play' ? G.speed / CFG.boostSpeed : 0.2;
    const fovT = 68 + speedNorm * 6 + (G.boostT > 0 ? 13 : 0);
    if (Math.abs(cam.fov - fovT) > 0.05) {
      cam.fov += (fovT - cam.fov) * Math.min(1, dtReal * 5);
      cam.updateProjectionMatrix();
    }
    let camX = G.x * 0.55, camY = 4.3 + G.jumpY * 0.22;
    if (G.state === 'title' || G.state === 'howto') {
      camX = Math.sin(G.t * 0.3) * 1.1; camY = 3.6 + Math.sin(G.t * 0.23) * 0.3;
    }
    const sh = TR.fx.shakeOffset(G.t);
    cam.position.set(camX + sh.x, camY + sh.y, 9.2);
    cam.lookAt(G.x * 0.72 + sh.x * 0.5, 1.15 + G.jumpY * 0.3, -7);
    TR.fx.update(dtReal, G.state === 'play' ? G.speed : 2, cam.position);
    TR.world.renderer.render(TR.world.scene, cam);

    if (G.needSteps > 0) {
      G.needSteps--;
      if (G.needSteps <= 0) { G.frozen = true; window.__shotReady = true; }
    }
  }

  function init() {
    cacheDom();
    const stage = $('stage');
    TR.world.init(stage);
    TR.fx.init(TR.world.scene, TR.world.camera);
    TR.actors.init(TR.world.scene);
    TR.obs.init(TR.world.scene, rng);
    TR.obs.reset();
    pickMissions();
    TR.input.onAction = onAction;
    el.muteBtn.addEventListener('click', function () { onAction('mute'); });
    $('playBtn').addEventListener('click', startRun);
    $('howBtn').addEventListener('click', function () { TR.audio.click(); setState('howto'); });
    $('howBack').addEventListener('click', function () { TR.audio.click(); setState('title'); });
    $('resumeBtn').addEventListener('click', function () { setState('play'); });
    $('againBtn').addEventListener('click', startRun);
    $('pauseBtn').addEventListener('click', function () { onAction('pause'); });
    el.finalBest.textContent = 'Best score: ' + G.best.toLocaleString('en-US');
    setState('title');
    updateHud();
    requestAnimationFrame(animate);
    if (TR.params.shot && TR.shots) TR.shots.setup(TR.params.shot, G, api);
  }

  const api = { G: G, startRun: startRun, endRun: endRun, setState: setState, reset: reset, updateHud: updateHud };
  document.addEventListener('DOMContentLoaded', init);
  return api;
})();
