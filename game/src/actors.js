// Turkey Run: Gobble Dash — the two characters, built from primitives.
// The turkey: rounded body, fanned autumn tail, flapping wings, running
// legs, squash-and-stretch. The farmer: plaid shirt, overalls, straw hat
// and a carving fork he is far too proud of. Both are animated by params
// the game loop passes in each frame.
TR.actors = (function () {
  const A = { turkey: null, farmer: null, pot: null, shieldBubble: null };
  let tailFeathers = [], wingL = null, wingR = null, legL = null, legR = null,
      headG = null, bodyG = null, tailG = null;
  let fLegL = null, fLegR = null, fArmL = null, fArmR = null, fBody = null, forkG = null;
  let blinkT = 0;

  function std(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.85, metalness: 0 }, opts || {}));
  }
  function shadowed(m) { m.castShadow = true; return m; }

  function buildTurkey() {
    const root = new THREE.Group();
    bodyG = new THREE.Group(); root.add(bodyG);
    const brown = std(0x8a5a33), dark = std(0x74451f), light = std(0xa97a4c);

    const body = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), brown));
    body.scale.set(0.95, 0.88, 1.22); body.position.y = 0.84; bodyG.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), light);
    belly.scale.set(0.85, 0.75, 1); belly.position.set(0, 0.74, -0.22); bodyG.add(belly);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), std(0xc9a06a));
    chest.scale.set(0.8, 0.9, 0.7); chest.position.set(0, 0.92, -0.5); bodyG.add(chest);

    // fanned tail: seven flattened cones in an autumn gradient
    tailG = new THREE.Group(); tailG.position.set(0, 0.98, 0.66); bodyG.add(tailG);
    const tailCols = [0xa83e17, 0xc94f1f, 0xe39a26, 0xffd23e, 0xe39a26, 0xd96f1e, 0xa83e17];
    for (let i = 0; i < 7; i++) {
      const geo = new THREE.ConeGeometry(0.17, 0.95, 5);
      geo.translate(0, 0.46, 0);
      const f = shadowed(new THREE.Mesh(geo, std(tailCols[i], { flatShading: true })));
      const spread = (i - 3) / 3;
      f.rotation.z = spread * 0.85;
      f.rotation.x = -0.55 - Math.abs(spread) * 0.12;
      f.scale.set(1, 1 - Math.abs(spread) * 0.18, 0.38);
      tailG.add(f); tailFeathers.push(f);
    }

    // neck + head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.52, 8), brown);
    neck.position.set(0, 1.24, -0.58); neck.rotation.x = 0.35; bodyG.add(neck);
    headG = new THREE.Group(); headG.position.set(0, 1.52, -0.72); bodyG.add(headG);
    const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 12), std(0x9a6a3d)));
    headG.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 8), std(0xf0a02a));
    beak.rotation.x = -Math.PI / 2; beak.position.set(0, -0.01, -0.3); headG.add(beak);
    const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), std(0xd92b2b));
    wattle.scale.set(0.8, 1.6, 0.8); wattle.position.set(0.04, -0.17, -0.16); headG.add(wattle);
    const snood = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 6), std(0xd92b2b));
    snood.rotation.x = -1.1; snood.position.set(0, 0.1, -0.2); headG.add(snood);
    [-1, 1].forEach(function (s) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), std(0x14100c, { roughness: 0.3 }));
      eye.position.set(s * 0.12, 0.07, -0.16); headG.add(eye);
    });

    // wings on pivots so they can flap
    function wing(side) {
      const g = new THREE.Group();
      g.position.set(side * 0.52, 1.06, 0.02);
      const w = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), dark));
      w.scale.set(0.32, 0.85, 1.15); w.position.y = -0.28;
      g.add(w); bodyG.add(g);
      return g;
    }
    wingL = wing(-1); wingR = wing(1);

    // legs on pivots, with little orange feet
    function leg(side) {
      const g = new THREE.Group();
      g.position.set(side * 0.22, 0.52, 0.02);
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.52, 6), std(0xd98a2e));
      l.position.y = -0.26; g.add(l);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.045, 0.32), std(0xd98a2e));
      foot.position.set(0, -0.52, -0.06); g.add(foot);
      bodyG.add(g);
      return g;
    }
    legL = leg(-1); legR = leg(1);

    // gravy shield bubble
    A.shieldBubble = new THREE.Mesh(new THREE.SphereGeometry(1.3, 18, 14),
      new THREE.MeshStandardMaterial({
        color: 0xffc46b, transparent: true, opacity: 0.28, roughness: 0.15,
        metalness: 0.1, emissive: 0xff9d3c, emissiveIntensity: 0.25, depthWrite: false }));
    A.shieldBubble.position.y = 0.9; A.shieldBubble.visible = false;
    root.add(A.shieldBubble);

    root.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return root;
  }

  function buildFarmer() {
    const root = new THREE.Group();
    fBody = new THREE.Group(); root.add(fBody);
    const denim = std(0x3a4a6b), skin = std(0xe8b08a),
          plaid = new THREE.MeshStandardMaterial({ map: TR.tex.plaid, roughness: 0.9 });

    function fleg(side) {
      const g = new THREE.Group(); g.position.set(side * 0.17, 0.98, 0);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.98, 0.22), denim);
      l.position.y = -0.49; g.add(l);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.13, 0.34), std(0x4a2f1a));
      boot.position.set(0, -0.95, -0.05); g.add(boot);
      fBody.add(g); return g;
    }
    fLegL = fleg(-1); fLegR = fleg(1);

    const torso = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.88, 0.44), plaid));
    torso.position.y = 1.42; fBody.add(torso);
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.55, 0.05), denim);
    bib.position.set(0, 1.28, -0.23); fBody.add(bib);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, 0.46), std(0x4a2f1a));
    belt.position.y = 1.0; fBody.add(belt);

    function farm(side) {
      const g = new THREE.Group(); g.position.set(side * 0.5, 1.8, 0);
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.82, 0.18), plaid);
      a.position.y = -0.38; g.add(a);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), skin);
      hand.position.y = -0.8; g.add(hand);
      fBody.add(g); return g;
    }
    fArmL = farm(-1); fArmR = farm(1);

    // the carving fork, in the right hand: handle, crossbar, three prongs
    forkG = new THREE.Group();
    const steel = std(0xd8dce2, { metalness: 0.8, roughness: 0.3 });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), std(0x5f3a1e));
    handle.position.y = -0.2; forkG.add(handle);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), steel);
    bar.position.y = 0.12; forkG.add(bar);
    [-0.12, 0, 0.12].forEach(function (x) {
      const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.006, 0.34, 6), steel);
      prong.position.set(x, 0.3, 0); forkG.add(prong);
    });
    forkG.position.set(0, -0.82, -0.05);
    forkG.rotation.x = Math.PI; // prongs up when the arm hangs
    fArmR.add(forkG);

    const headG2 = new THREE.Group(); headG2.position.y = 2.06; fBody.add(headG2);
    const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), skin));
    headG2.add(head);
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.12), std(0xd8d8d8));
    beard.position.set(0, -0.15, -0.15); headG2.add(beard);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skin);
    nose.position.set(0, -0.02, -0.22); headG2.add(nose);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.045, 14), std(0xd9b45c));
    brim.position.y = 0.15; headG2.add(brim);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.24, 12), std(0xd9b45c));
    top.position.y = 0.28; headG2.add(top);
    [-1, 1].forEach(function (s) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), std(0x14100c));
      eye.position.set(s * 0.09, 0.05, -0.19); headG2.add(eye);
    });

    root.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return root;
  }

  function buildPot() {
    const g = new THREE.Group();
    const iron = std(0x2e2a30, { metalness: 0.6, roughness: 0.45 });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.62, 0.95, 16, 1, true), iron);
    pot.position.y = 0.48; g.add(pot);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16), iron);
    bottom.rotation.x = Math.PI / 2; bottom.position.y = 0.02; g.add(bottom);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 8, 20), iron);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.96; g.add(rim);
    const broth = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16),
      std(0xd9903a, { roughness: 0.25, emissive: 0x7a4400, emissiveIntensity: 0.35 }));
    broth.rotation.x = -Math.PI / 2; broth.position.y = 0.9; g.add(broth);
    [-1, 1].forEach(function (s) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 6, 12), iron);
      h.position.set(s * 0.92, 0.62, 0); h.rotation.y = Math.PI / 2; g.add(h);
    });
    g.visible = false;
    return g;
  }

  A.init = function (scene) {
    A.turkey = buildTurkey(); scene.add(A.turkey);
    A.farmer = buildFarmer(); scene.add(A.farmer);
    A.pot = buildPot(); scene.add(A.pot);
  };

  // p: {phase, speedNorm, duck, flapAmt, squash, bank, airborne, invuln,
  //     celebrate, idle, t}
  A.updateTurkey = function (dt, p) {
    const T = A.turkey; if (!T) return;
    const run = p.idle ? 0.25 : 1;
    legL.rotation.x = Math.sin(p.phase) * 0.9 * run * (p.airborne ? 0.25 : 1);
    legR.rotation.x = Math.sin(p.phase + Math.PI) * 0.9 * run * (p.airborne ? 0.25 : 1);
    if (p.airborne) { legL.rotation.x = 0.5; legR.rotation.x = 0.9; }
    bodyG.position.y = Math.abs(Math.sin(p.phase)) * 0.07 * run + (p.celebrate ? Math.abs(Math.sin(p.t * 6)) * 0.3 : 0);
    bodyG.rotation.x = Math.sin(p.phase * 2) * 0.03 * run - (p.airborne ? 0.12 : 0);
    const flap = p.flapAmt || 0;
    const wingBase = p.celebrate ? 2.3 : 0.3 + Math.sin(p.phase * 2) * 0.14 * run;
    const wingFlap = Math.sin(p.t * 34) * (0.25 + flap * 0.95);
    wingL.rotation.z = -(wingBase + wingFlap * (0.4 + flap));
    wingR.rotation.z = (wingBase + wingFlap * (0.4 + flap));
    tailG.rotation.y = Math.sin(p.phase * 0.5) * 0.09;
    for (let i = 0; i < tailFeathers.length; i++) {
      const spread = (i - 3) / 3;
      tailFeathers[i].rotation.z = spread * (0.85 + flap * 0.35 + (p.celebrate ? 0.3 : 0));
    }
    headG.rotation.x = p.idle ? Math.pow(Math.max(0, Math.sin(p.t * 0.8)), 6) * 0.55 : Math.sin(p.phase * 2) * 0.05 - p.duck * 0.3;
    headG.position.y = 1.52 - p.duck * 0.34;
    const sq = p.squash || 0;
    bodyG.scale.set(1 - sq * 0.45 + p.duck * 0.1, 1 + sq - p.duck * 0.34, 1 - sq * 0.45);
    T.rotation.z = -(p.bank || 0);
    T.rotation.y = -(p.bank || 0) * 0.6;
    A.shieldBubble.visible = !!p.shield;
    if (A.shieldBubble.visible) {
      const s = 1 + Math.sin(p.t * 5) * 0.03;
      A.shieldBubble.scale.set(s, s, s);
    }
    // mercy blink
    if (p.invuln) { blinkT += dt; T.visible = Math.floor(blinkT * 14) % 2 === 0; }
    else { T.visible = true; blinkT = 0; }
  };

  // p: {phase, gap, telegraph, lunge (0..1), caughtPose, idle, t}
  A.updateFarmer = function (dt, p) {
    const F = A.farmer; if (!F) return;
    const run = p.idle ? 0.2 : 1;
    fLegL.rotation.x = Math.sin(p.phase) * 0.8 * run;
    fLegR.rotation.x = Math.sin(p.phase + Math.PI) * 0.8 * run;
    fArmL.rotation.x = Math.sin(p.phase + Math.PI) * 0.6 * run;
    // fork arm: raised and ready; rears back on the telegraph, thrusts on the lunge
    let armX = -2.5 + Math.sin(p.phase * 2) * 0.08 * run;
    if (p.telegraph) armX = -2.9 + Math.sin(p.t * 40) * 0.07;
    if (p.lunge > 0) armX = -2.9 + Math.sin(Math.min(1, p.lunge) * Math.PI) * 1.5;
    fArmR.rotation.x = armX;
    forkG.rotation.x = Math.PI - (armX + 2.5) * 0.55;
    fBody.position.y = Math.abs(Math.sin(p.phase)) * 0.06 * run;
    fBody.rotation.x = 0.1 + (p.lunge > 0 ? Math.sin(Math.min(1, p.lunge) * Math.PI) * 0.35 : 0);
    if (p.caughtPose) { fArmR.rotation.x = -3.1; fArmL.rotation.x = -3.1; fBody.rotation.x = -0.05; }
  };

  return A;
})();
