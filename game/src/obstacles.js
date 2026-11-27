// Turkey Run: Gobble Dash — everything that streams down the track:
// obstacles with distinct answers (jump / duck / change lane), harvest
// pickups that feed the combo, and glowing power-up badges. All pooled.
// The pattern spawner guarantees at least one survivable lane per row.
TR.obs = (function () {
  const O = { obstacles: [], pickups: [], rng: TR.makeRng(7) };
  const pools = {};
  let scene = null;

  function std(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.85, metalness: 0 }, opts || {}));
  }
  function pool(kind, n, build) {
    pools[kind] = [];
    for (let i = 0; i < n; i++) {
      const g = build();
      g.visible = false; scene.add(g);
      pools[kind].push({ g: g, busy: false });
    }
  }
  function take(kind) {
    const p = pools[kind];
    for (let i = 0; i < p.length; i++) if (!p[i].busy) { p[i].busy = true; p[i].g.visible = true; return p[i]; }
    return null;
  }
  function release(arr, i) {
    const e = arr[i];
    e.slot.busy = false; e.slot.g.visible = false;
    arr.splice(i, 1);
  }

  // ---- obstacle factories -------------------------------------------------
  function buildHay() {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.5, 13),
      new THREE.MeshStandardMaterial({ map: TR.tex.hay, roughness: 1 }));
    b.rotation.z = Math.PI / 2; b.rotation.y = Math.PI / 2;
    b.position.y = 0.58; b.castShadow = true; g.add(b);
    return g;
  }
  function buildFence() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ map: TR.tex.darkWood, roughness: 0.95 });
    [-0.85, 0.85].forEach(function (x) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.02, 0.13), wood);
      post.position.set(x, 0.51, 0); post.castShadow = true; g.add(post);
    });
    [0.82, 0.42].forEach(function (y) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.13, 0.07), wood);
      rail.position.y = y; rail.castShadow = true; g.add(rail);
    });
    return g;
  }
  function buildTable() {
    const g = new THREE.Group();
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.25),
      new THREE.MeshStandardMaterial({ map: TR.tex.cloth, roughness: 0.8 }));
    cloth.position.y = 1.02; cloth.castShadow = true; g.add(cloth);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 1.05),
      new THREE.MeshStandardMaterial({ map: TR.tex.cloth, roughness: 0.8 }));
    skirt.position.y = 0.72; g.add(skirt);
    const legM = std(0x5f3a1e);
    [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.5], [0.9, 0.5]].forEach(function (p) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.1), legM);
      leg.position.set(p[0], 0.48, p[1]); g.add(leg);
    });
    // the feast itself: plates, a pie, candlesticks
    const plateM = std(0xf4f1e8, { roughness: 0.35 });
    [[-0.6, -0.3], [0.55, 0.25], [0, -0.38]].forEach(function (p) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.04, 12), plateM);
      plate.position.set(p[0], 1.11, p[1]); g.add(plate);
    });
    const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.12, 12), std(0xc97b2d));
    pie.position.set(0.1, 1.15, 0.05); g.add(pie);
    [-0.85, 0.85].forEach(function (x) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.34, 8),
        std(0xd8dce2, { metalness: 0.7, roughness: 0.35 }));
      stick.position.set(x, 1.26, 0); g.add(stick);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6),
        new THREE.MeshStandardMaterial({ color: 0xffc46b, emissive: 0xff8c2e, emissiveIntensity: 2 }));
      flame.position.set(x, 1.48, 0); g.add(flame);
    });
    return g;
  }
  function buildOven() {
    const g = new THREE.Group();
    const iron = std(0x2e2a30, { metalness: 0.55, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.25, 1.15), iron);
    body.position.y = 1.13; body.castShadow = true; g.add(body);
    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 18),
      std(0x1c1a1e, { metalness: 0.6, roughness: 0.4 }));
    door.rotation.x = Math.PI / 2; door.position.set(0, 1.05, -0.6); g.add(door);
    const doorGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.09, 18),
      new THREE.MeshStandardMaterial({ color: 0xff7a2e, emissive: 0xff5a00, emissiveIntensity: 1.6 }));
    doorGlow.rotation.x = Math.PI / 2; doorGlow.position.set(0, 1.05, -0.6); g.add(doorGlow);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 8, 20),
      std(0xd8dce2, { metalness: 0.8, roughness: 0.3 }));
    rim.position.set(0, 1.05, -0.63); g.add(rim);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.8, 8), iron);
    pipe.position.set(0.55, 2.6, 0.1); g.add(pipe);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 1.25), iron);
    top.position.y = 2.3; g.add(top);
    [-0.7, 0.7].forEach(function (x) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8),
        std(0xd8dce2, { metalness: 0.8, roughness: 0.3 }));
      knob.position.set(x, 1.95, -0.6); g.add(knob);
    });
    g.userData.chimney = new THREE.Vector3(0.55, 3.05, 0.1);
    return g;
  }
  function buildKnife() {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.78),
      std(0xe8ecf2, { metalness: 0.85, roughness: 0.25 }));
    blade.castShadow = true; g.add(blade);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.07, 0.78),
      std(0xffffff, { metalness: 0.9, roughness: 0.15 }));
    edge.position.y = -0.12; g.add(edge);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.34, 8), std(0x5f3a1e));
    handle.rotation.x = Math.PI / 2; handle.position.z = 0.55; g.add(handle);
    return g;
  }
  function buildPumpkin() {
    const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.88, 14, 11), std(0xe07b24, { flatShading: true }));
    p.scale.set(1, 0.92, 1); p.position.y = 0.82; p.castShadow = true; g.add(p);
    for (let i = 0; i < 5; i++) {
      const ridge = new THREE.Mesh(new THREE.SphereGeometry(0.86, 10, 8), std(0xd06f1c, { flatShading: true }));
      ridge.scale.set(0.32, 0.9, 1);
      const a = (i / 5) * Math.PI;
      ridge.position.set(Math.sin(a) * 0.55, 0.82, Math.cos(a) * 0.55);
      ridge.rotation.y = a; g.add(ridge);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.3, 6), std(0x5d7a2e));
    stem.position.y = 1.68; stem.rotation.z = 0.3; g.add(stem);
    g.userData.ball = p;
    return g;
  }

  // ---- pickup factories ---------------------------------------------------
  function buildCorn(gold) {
    const g = new THREE.Group();
    const cob = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.46, 9),
      gold ? new THREE.MeshStandardMaterial({ color: 0xffcf3f, emissive: 0xcf8a00, emissiveIntensity: 0.7, roughness: 0.4 })
           : std(0xf2b93b, { roughness: 0.5 }));
    cob.rotation.x = 0.5; g.add(cob);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 9), cob.material);
    tip.rotation.x = 0.5; tip.position.set(0, 0.24, -0.11); g.add(tip);
    const huskM = std(0x6d8a35, { flatShading: true });
    [-1, 1].forEach(function (s) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 5), huskM);
      h.position.set(s * 0.1, -0.22, 0.03); h.rotation.z = s * 0.5; g.add(h);
    });
    if (gold) g.scale.set(1.3, 1.3, 1.3);
    return g;
  }
  function buildPumpkinPickup() {
    const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), std(0xe07b24, { flatShading: true }));
    p.scale.y = 0.8; g.add(p);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.14, 6), std(0x5d7a2e));
    stem.position.y = 0.26; g.add(stem);
    return g;
  }
  const BADGES = { magnet: 'badgeMagnet', shield: 'badgeShield', boost: 'badgeBoost', heart: 'badgeHeart' };
  const BADGE_COLORS = { magnet: 0xffcf3f, shield: 0xffb35c, boost: 0xffe066, heart: 0xff7d8f };
  function buildPower(kind) {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({ map: TR.tex[BADGES[kind]], transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    g.add(disc);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TR.tex.dot, color: BADGE_COLORS[kind], transparent: true, opacity: 0.55, depthWrite: false }));
    glow.scale.set(2.6, 2.6, 1); glow.position.z = 0.1; g.add(glow);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 8, 24),
      new THREE.MeshStandardMaterial({ color: BADGE_COLORS[kind], emissive: BADGE_COLORS[kind], emissiveIntensity: 1.4 }));
    g.add(ring);
    g.userData.ring = ring;
    return g;
  }

  // kind metadata: how the game answers each obstacle
  O.KINDS = {
    hay:     { action: 'jump', clearY: 0.72 },
    fence:   { action: 'jump', clearY: 0.62 },
    table:   { action: 'jump', clearY: 0.78 },
    oven:    { action: 'lane', clearY: 99 },
    pumpkin: { action: 'lane', clearY: 1.55 }, // only a near-apex leap clears it
    knife:   { action: 'duck', clearY: 0.85 }, // duck it, or jump clean over it
  };

  O.init = function (sc, rng) {
    scene = sc; O.rng = rng;
    pool('hay', 6, buildHay); pool('fence', 6, buildFence); pool('table', 5, buildTable);
    pool('oven', 4, buildOven); pool('knife', 9, buildKnife); pool('pumpkin', 4, buildPumpkin);
    pool('corn', 42, function () { return buildCorn(false); });
    pool('gold', 6, function () { return buildCorn(true); });
    pool('pumpkinP', 10, buildPumpkinPickup);
    ['magnet', 'shield', 'boost', 'heart'].forEach(function (k) {
      pool('pow_' + k, 2, function () { return buildPower(k); });
    });
  };

  O.placeObstacle = function (kind, lane, z) {
    const slot = take(kind); if (!slot) return null;
    const e = { slot: slot, g: slot.g, kind: kind, lane: lane, action: O.KINDS[kind].action,
                clearY: O.KINDS[kind].clearY, passed: false, dead: false, spin: Math.random() * 6 };
    e.g.position.set(TR.CFG.lanes[lane], 0, z);
    e.g.rotation.y = 0;
    O.obstacles.push(e);
    return e;
  };

  O.placePickup = function (kind, lane, z, y) {
    const isPow = !!BADGES[kind];
    const slot = take(isPow ? 'pow_' + kind : kind); if (!slot) return null;
    const e = { slot: slot, g: slot.g, kind: kind, lane: lane, isPow: isPow,
                baseY: y, taken: false, mag: false, spin: Math.random() * 6 };
    e.g.position.set(TR.CFG.lanes[lane], y, z);
    O.pickups.push(e);
    return e;
  };

  O.removeObstacle = function (e) {
    const i = O.obstacles.indexOf(e);
    if (i >= 0) release(O.obstacles, i);
  };
  O.removePickup = function (e) {
    const i = O.pickups.indexOf(e);
    if (i >= 0) release(O.pickups, i);
  };

  O.reset = function () {
    while (O.obstacles.length) release(O.obstacles, 0);
    while (O.pickups.length) release(O.pickups, 0);
    O.spawnDist = 46; O.powerDist = 130;
  };

  // ---- pattern spawner ------------------------------------------------------
  function cornLine(lane, distC, n, arcPeak, distNow) {
    for (let i = 0; i < n; i++) {
      const d = distC + (i - (n - 1) / 2) * 1.7;
      let y = 0.62;
      if (arcPeak) {
        const k = (i / (n - 1)) * Math.PI;
        y = 0.62 + Math.sin(k) * arcPeak;
      }
      O.placePickup('corn', lane, distNow - d, y);
    }
  }

  function spawnRow(distNow) {
    const rng = O.rng;
    const D = O.spawnDist;
    const roll = rng();
    const freeLane = Math.floor(rng() * 3);
    const others = [0, 1, 2].filter(function (l) { return l !== freeLane; });
    if (roll < 0.16) {
      // knife wall: blades in every lane — duck, or leap the lot
      for (let l = 0; l < 3; l++) O.placeObstacle('knife', l, distNow - D);
      if (rng() < 0.7) cornLine(freeLane, D + 4.5, 5, 0, distNow);
    } else if (roll < 0.34) {
      // heavy gate: two lanes blocked, one by something unjumpable
      O.placeObstacle(rng() < 0.5 ? 'oven' : 'pumpkin', others[0], distNow - D);
      O.placeObstacle(TR.pick(rng, ['hay', 'fence', 'table']), others[1], distNow - D);
      cornLine(freeLane, D, 5, 0, distNow);
    } else if (roll < 0.52) {
      // jump school: one hurdle with a corn arc over it
      const lane = Math.floor(rng() * 3);
      const kind = TR.pick(rng, ['hay', 'fence', 'table']);
      O.placeObstacle(kind, lane, distNow - D);
      cornLine(lane, D, 5, 1.35, distNow);
      if (rng() < 0.5) cornLine((lane + 1 + Math.floor(rng() * 2)) % 3, D + 5, 4, 0, distNow);
    } else if (roll < 0.68) {
      // scattered singles
      O.placeObstacle(TR.pick(rng, ['hay', 'fence', 'table', 'knife', 'pumpkin']), Math.floor(rng() * 3), distNow - D);
      if (rng() < 0.55) O.placeObstacle(TR.pick(rng, ['hay', 'fence', 'knife']), Math.floor(rng() * 3), distNow - D - 7);
      cornLine(Math.floor(rng() * 3), D - 4, 4, 0, distNow);
    } else if (roll < 0.84) {
      // feast row: no obstacles, harvest everywhere, maybe a golden corn
      cornLine(Math.floor(rng() * 3), D, 6, 0, distNow);
      cornLine(Math.floor(rng() * 3), D + 3.4, 6, 0, distNow);
      if (rng() < 0.4) O.placePickup('gold', Math.floor(rng() * 3), distNow - D - 1.7, 0.72);
      if (rng() < 0.5) O.placePickup('pumpkinP', Math.floor(rng() * 3), distNow - D + 1.7, 0.5);
    } else {
      // table service: dinner tables in one or two lanes
      O.placeObstacle('table', others[0], distNow - D);
      if (rng() < 0.5) O.placeObstacle('table', others[1], distNow - D);
      if (rng() < 0.6) O.placePickup('pumpkinP', freeLane, distNow - D, 0.5);
    }
    const speedGap = TR.clamp(30 - (D / TR.CFG.goalMeters) * 9, 19, 30);
    O.spawnDist += speedGap + rng() * 7;
  }

  const POW_CYCLE = ['magnet', 'boost', 'shield', 'heart'];
  O.updateSpawner = function (distNow) {
    while (O.spawnDist < distNow + TR.CFG.spawnAhead) spawnRow(distNow);
    if (O.powerDist < distNow + TR.CFG.spawnAhead) {
      const kind = POW_CYCLE[Math.floor(O.powerDist / 190) % 4];
      O.placePickup(kind, Math.floor(O.rng() * 3), distNow - O.powerDist, 1.05);
      O.powerDist += TR.rand(O.rng, 175, 235);
    }
  };

  // ---- per-frame movement ---------------------------------------------------
  O.update = function (dt, dz, t) {
    for (let i = O.obstacles.length - 1; i >= 0; i--) {
      const e = O.obstacles[i];
      e.g.position.z += dz;
      if (e.kind === 'knife') {
        e.g.rotation.z += dt * 9;
        e.g.position.y = 1.12 + Math.sin(t * 7 + e.spin) * 0.05;
      } else if (e.kind === 'pumpkin') {
        e.g.position.z += dt * 3.2; // it rolls at you
        e.g.userData.ball.rotation.x -= (dz + dt * 3.2) / 0.88;
      } else if (e.kind === 'oven' && Math.random() < dt * 6) {
        const c = e.g.userData.chimney;
        TR.fx.dust(e.g.position.x + c.x, c.y, e.g.position.z + c.z, false);
      }
      if (e.g.position.z > TR.CFG.despawnZ) release(O.obstacles, i);
    }
    for (let i = O.pickups.length - 1; i >= 0; i--) {
      const e = O.pickups[i];
      if (!e.mag) e.g.position.z += dz;
      e.g.rotation.y += dt * (e.isPow ? 1.6 : 2.6);
      if (e.isPow) {
        e.g.position.y = e.baseY + Math.sin(t * 2.4 + e.spin) * 0.14;
        e.g.userData.ring.rotation.z += dt * 2;
        e.g.userData.ring.rotation.x = Math.sin(t * 1.7 + e.spin) * 0.4;
      }
      if (e.g.position.z > TR.CFG.despawnZ) release(O.pickups, i);
    }
  };

  O.spawnDist = 46; O.powerDist = 130;
  return O;
})();
