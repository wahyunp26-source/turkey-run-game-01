// Turkey Run: Gobble Dash — the 3D world: sunset sky dome, warm light with
// shadows, a scrolling dirt track, fence ribbons, autumn prop fields, farm
// landmarks (barn, windmill, farmhouse, silo), clouds, falling leaves, and
// the Freedom Forest gate that waits at 1,200 m.
TR.world = (function () {
  const W = {
    scene: null, camera: null, renderer: null,
    groundTex: null, fenceTexL: null, fenceTexR: null,
    props: [], landmarks: [], clouds: [], leaves: null, leafData: [],
    forest: null, windmillBlades: null, rng: TR.makeRng(20261127),
  };
  const PROP_SPAN = 190; // metres of scenery recycled around the camera

  function mat(color, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.9, metalness: 0 }, opts || {}));
  }

  function buildTree(rng, pine) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.6, 6), mat(0x6b4423));
    trunk.position.y = 0.8; trunk.castShadow = true; g.add(trunk);
    if (pine) {
      const greens = [0x2e5d33, 0x38693a, 0x27512e];
      for (let i = 0; i < 3; i++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.5 - i * 0.38, 1.9, 7),
          mat(greens[i % 3], { flatShading: true }));
        cone.position.y = 1.9 + i * 1.05; cone.castShadow = true; g.add(cone);
      }
    } else {
      const palette = [0xd96f1e, 0xc94f1f, 0xe39a26, 0xb34a1f, 0xdd7f24, 0xa83e17];
      const n = 2 + Math.floor(rng() * 2);
      for (let i = 0; i < n; i++) {
        const r = TR.rand(rng, 0.95, 1.45);
        const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1),
          mat(palette[Math.floor(rng() * palette.length)], { flatShading: true, roughness: 1 }));
        blob.position.set(TR.rand(rng, -0.6, 0.6), 2.1 + i * 0.75 + rng() * 0.3, TR.rand(rng, -0.6, 0.6));
        blob.castShadow = true; g.add(blob);
      }
    }
    return g;
  }

  function buildBarn() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ map: TR.tex.barnWood, roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(9, 5.4, 7), wood);
    body.position.y = 2.7; body.castShadow = true; g.add(body);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 7.2, 3, 1), mat(0x74352a, { flatShading: true }));
    roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2;
    roof.position.y = 6.4; roof.scale.set(1, 1, 0.62); roof.castShadow = true; g.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 0.15),
      new THREE.MeshStandardMaterial({ map: TR.tex.darkWood, roughness: 0.9 }));
    door.position.set(0, 1.7, -3.55); g.add(door);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.28, 0.18), mat(0xf3e9d2));
    trim.position.set(0, 3.45, -3.56); g.add(trim);
    const trim2 = trim.clone(); trim2.position.y = 0.15; g.add(trim2);
    const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.3, 12),
      new THREE.MeshStandardMaterial({ map: TR.tex.hay, roughness: 1 }));
    hay.rotation.z = Math.PI / 2; hay.position.set(5.6, 0.9, -1.5); hay.castShadow = true; g.add(hay);
    return g;
  }

  function buildWindmill() {
    const g = new THREE.Group();
    const legMat = mat(0x7d7d88, { metalness: 0.5, roughness: 0.5 });
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 9.4, 5), legMat);
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      leg.position.set(Math.cos(a) * 1.05, 4.4, Math.sin(a) * 1.05);
      leg.rotation.z = Math.cos(a) * 0.22; leg.rotation.x = -Math.sin(a) * 0.22;
      g.add(leg);
    }
    const hub = new THREE.Group(); hub.position.set(0, 9.2, -0.4);
    const blades = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.6, 0.06), mat(0xd8d3c3, { metalness: 0.3, roughness: 0.5 }));
      blade.position.y = 1.9;
      const holder = new THREE.Group(); holder.rotation.z = (i / 4) * Math.PI * 2;
      holder.add(blade); blades.add(holder);
    }
    hub.add(blades);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), legMat);
    hub.add(nose); g.add(hub);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 0.06), mat(0xc9552e));
    tail.position.set(0, 9.2, 1.5); g.add(tail);
    W.windmillBlades = blades;
    return g;
  }

  function buildFarmhouse() {
    const g = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(7.5, 4.2, 6), mat(0xefe3cb));
    walls.position.y = 2.1; walls.castShadow = true; g.add(walls);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.1, 2.6, 4), mat(0x5d6672, { flatShading: true }));
    roof.position.y = 5.5; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2, 0.9), mat(0x9a5a48));
    chimney.position.set(2, 6.2, 1); g.add(chimney);
    const winMat = new THREE.MeshStandardMaterial({ color: 0xffca7a, emissive: 0xff9d3c, emissiveIntensity: 0.9 });
    [[-2, 2.2, -3.02], [2, 2.2, -3.02], [0, 1.4, -3.02]].forEach(function (p) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.08), winMat);
      w.position.set(p[0], p[1], p[2]); g.add(w);
    });
    const porch = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.18, 1.8),
      new THREE.MeshStandardMaterial({ map: TR.tex.darkWood, roughness: 0.9 }));
    porch.position.set(0, 0.95, -3.9); g.add(porch);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.8),
      new THREE.MeshStandardMaterial({ map: TR.tex.signFarm, roughness: 0.9 }));
    sign.position.set(0, 2.6, 4.4); sign.rotation.y = 0.5; g.add(sign);
    return g;
  }

  function buildSilo() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 8.6, 14),
      mat(0xb9bcc2, { metalness: 0.55, roughness: 0.4 }));
    body.position.y = 4.3; body.castShadow = true; g.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0x8f959e, { metalness: 0.55, roughness: 0.4 }));
    cap.position.y = 8.6; g.add(cap);
    return g;
  }

  function buildCloud(rng) {
    const g = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: 0xffe9d2, transparent: true, opacity: 0.85, fog: false });
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(TR.rand(rng, 2.2, 4.4), 10, 8), m);
      s.position.set(i * 2.6 - n * 1.2, rng() * 0.8, rng() * 1.6);
      s.scale.y = 0.42; g.add(s);
    }
    return g;
  }

  function fenceTexture() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 256, 64);
    g.fillStyle = '#8a6844';
    g.fillRect(6, 4, 13, 60);                       // post
    g.fillStyle = '#9a764e';
    g.fillRect(0, 12, 256, 9); g.fillRect(0, 38, 256, 9); // rails
    g.fillStyle = 'rgba(60,38,18,0.5)';
    g.fillRect(0, 19, 256, 2); g.fillRect(0, 45, 256, 2);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.repeat.set(26, 1);
    return t;
  }

  function pineLineTexture() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 1024, 128);
    g.fillStyle = '#22392a';
    let x = 0;
    while (x < 1024) {
      const w = 26 + Math.random() * 30, h = 62 + Math.random() * 58;
      g.beginPath();
      g.moveTo(x, 128); g.lineTo(x + w / 2, 128 - h); g.lineTo(x + w, 128);
      g.closePath(); g.fill();
      x += w * 0.55;
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1);
    return t;
  }

  function makeProp(kind, rng) {
    let g;
    if (kind === 'tree') g = buildTree(rng, rng() < 0.3);
    else if (kind === 'hay') {
      g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.35, 12),
        new THREE.MeshStandardMaterial({ map: TR.tex.hay, roughness: 1 }));
      b.rotation.z = Math.PI / 2; b.position.y = 0.95; b.castShadow = true; g.add(b);
    } else if (kind === 'pumpkins') {
      g = new THREE.Group();
      const pm = mat(0xe07b24, { flatShading: true });
      for (let i = 0; i < 3; i++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(TR.rand(rng, 0.3, 0.5), 9, 7), pm);
        p.scale.y = 0.78;
        p.position.set(TR.rand(rng, -0.8, 0.8), 0.3, TR.rand(rng, -0.8, 0.8));
        p.castShadow = true; g.add(p);
      }
    } else if (kind === 'corn') {
      g = new THREE.Group();
      const sm = mat(0x5d7a2e, { flatShading: true });
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(new THREE.ConeGeometry(0.3, TR.rand(rng, 1.8, 2.6), 5), sm);
        s.position.set(TR.rand(rng, -0.9, 0.9), 1, TR.rand(rng, -0.9, 0.9));
        g.add(s);
      }
    } else { // rock
      g = new THREE.Group();
      const r = new THREE.Mesh(new THREE.IcosahedronGeometry(TR.rand(rng, 0.5, 1), 0),
        mat(0x8d8578, { flatShading: true }));
      r.position.y = 0.35; r.castShadow = true; g.add(r);
    }
    return g;
  }

  function buildForest() {
    const g = new THREE.Group();
    const rng = TR.makeRng(99);
    for (let i = 0; i < 17; i++) {
      const t = buildTree(rng, true);
      let x = -19 + i * 2.4 + TR.rand(rng, -0.5, 0.5);
      if (Math.abs(x) < 3.6) x = (x < 0 ? -1 : 1) * (3.6 + Math.abs(x) * 0.3); // keep the gate clearing open
      t.position.set(x, 0, TR.rand(rng, -2.5, 0.5));
      const s = TR.rand(rng, 1.5, 2.1); t.scale.set(s, s, s);
      g.add(t);
    }
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.4, 6), mat(0x6b4423));
    post1.position.set(3.4, 1.7, 1.2); g.add(post1);
    const post2 = post1.clone(); post2.position.x = 8.6; g.add(post2);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.7),
      new THREE.MeshStandardMaterial({ map: TR.tex.signForest, roughness: 0.9, side: THREE.DoubleSide }));
    sign.position.set(6, 2.9, 1.2); g.add(sign);
    g.visible = false;
    return g;
  }

  W.init = function (stage) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(stage.clientWidth, stage.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    stage.appendChild(renderer.domElement);
    W.renderer = renderer;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xe07f42, 42, 185);
    W.scene = scene;
    W.camera = new THREE.PerspectiveCamera(68, stage.clientWidth / stage.clientHeight, 0.1, 700);
    W.camera.position.set(0, 4.3, 9.2);

    // sky dome + sun glow
    const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 14),
      new THREE.MeshBasicMaterial({ map: TR.tex.sky, side: THREE.BackSide, fog: false }));
    sky.rotation.y = Math.PI;
    scene.add(sky);
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TR.tex.dot, color: 0xffdf9e, transparent: true, opacity: 0.95, fog: false, depthWrite: false }));
    sun.position.set(-58, 25, -300); sun.scale.set(150, 150, 1);
    scene.add(sun);
    const sunCore = new THREE.Sprite(new THREE.SpriteMaterial({
      map: TR.tex.dot, color: 0xfff3c4, transparent: true, fog: false, depthWrite: false }));
    sunCore.position.copy(sun.position); sunCore.scale.set(46, 46, 1);
    scene.add(sunCore);

    // light: low warm sun with shadows + sky/ground bounce
    const hemi = new THREE.HemisphereLight(0xffd9b0, 0x5a4632, 0.48);
    scene.add(hemi);
    const sunLight = new THREE.DirectionalLight(0xffb36b, 1.25);
    sunLight.position.set(-22, 30, -14);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -30; sunLight.shadow.camera.right = 30;
    sunLight.shadow.camera.top = 30; sunLight.shadow.camera.bottom = -30;
    sunLight.shadow.camera.near = 1; sunLight.shadow.camera.far = 110;
    sunLight.shadow.bias = -0.0006;
    scene.add(sunLight); scene.add(sunLight.target);

    // ground
    W.groundTex = TR.tex.ground;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(64, 200),
      new THREE.MeshStandardMaterial({ map: W.groundTex, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -82;
    ground.receiveShadow = true;
    scene.add(ground);

    // distant pine silhouettes on the horizon
    const pineMat = new THREE.MeshBasicMaterial({
      map: pineLineTexture(), transparent: true, alphaTest: 0.4, fog: false, side: THREE.DoubleSide });
    [-150, -168].forEach(function (z, i) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(560, 17 + i * 5), pineMat);
      p.position.set(0, 7.5 + i * 2, z);
      scene.add(p);
    });

    // fence ribbons just outside the track
    W.fenceTexL = fenceTexture(); W.fenceTexR = fenceTexture();
    [[-6.6, 0, W.fenceTexL], [6.6, Math.PI, W.fenceTexR]].forEach(function (f) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(200, 1.15),
        new THREE.MeshStandardMaterial({ map: f[2], transparent: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1 }));
      m.rotation.y = f[1] + Math.PI / 2;
      m.position.set(f[0], 0.58, -82);
      scene.add(m);
    });

    // recycled side props
    const kinds = ['tree', 'tree', 'tree', 'hay', 'pumpkins', 'corn', 'rock', 'tree'];
    for (let i = 0; i < 46; i++) {
      const kind = kinds[i % kinds.length];
      const g = makeProp(kind, W.rng);
      const side = i % 2 === 0 ? -1 : 1;
      g.position.set(side * TR.rand(W.rng, 8, 27), 0, 14 - (i / 46) * PROP_SPAN - W.rng() * 3);
      const s = TR.rand(W.rng, 0.85, 1.5); g.scale.set(s, s, s);
      g.rotation.y = W.rng() * Math.PI * 2;
      scene.add(g);
      W.props.push({ g: g, kind: kind });
    }

    // landmarks on long cycles
    const marks = [
      { build: buildBarn, x: 14.5, cycle: 540, off: -160 },
      { build: buildSilo, x: 20.5, cycle: 540, off: -148 },
      { build: buildWindmill, x: -15.5, cycle: 640, off: -330 },
      { build: buildFarmhouse, x: -14.5, cycle: 480, off: -470 },
    ];
    marks.forEach(function (m) {
      const g = m.build();
      g.position.set(m.x, 0, m.off);
      if (m.x < 0) g.rotation.y = 0.35; else g.rotation.y = -0.3;
      scene.add(g);
      W.landmarks.push({ g: g, cycle: m.cycle });
    });

    // clouds
    for (let i = 0; i < 8; i++) {
      const cl = buildCloud(W.rng);
      cl.position.set(TR.rand(W.rng, -90, 90), TR.rand(W.rng, 20, 34), TR.rand(W.rng, -190, -30));
      scene.add(cl);
      W.clouds.push({ g: cl, drift: TR.rand(W.rng, 0.2, 0.7) });
    }

    // falling leaves
    const leafCount = 240;
    const pos = new Float32Array(leafCount * 3);
    const col = new Float32Array(leafCount * 3);
    const palette = [[0.85, 0.42, 0.1], [0.9, 0.55, 0.13], [0.72, 0.28, 0.1], [0.95, 0.68, 0.2]];
    for (let i = 0; i < leafCount; i++) {
      pos[i * 3] = TR.rand(W.rng, -17, 17);
      pos[i * 3 + 1] = TR.rand(W.rng, 0, 13);
      pos[i * 3 + 2] = TR.rand(W.rng, -36, 12);
      const p = palette[i % palette.length];
      col[i * 3] = p[0]; col[i * 3 + 1] = p[1]; col[i * 3 + 2] = p[2];
      W.leafData.push({ fall: TR.rand(W.rng, 0.7, 1.7), sway: TR.rand(W.rng, 0, 6.28), swaySpd: TR.rand(W.rng, 1, 2.4) });
    }
    const leafGeo = new THREE.BufferGeometry();
    leafGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    leafGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    W.leaves = new THREE.Points(leafGeo, new THREE.PointsMaterial({
      map: TR.tex.leaf, size: 0.38, vertexColors: true, transparent: true,
      alphaTest: 0.3, depthWrite: false, sizeAttenuation: true }));
    scene.add(W.leaves);

    W.forest = buildForest();
    scene.add(W.forest);

    window.addEventListener('resize', function () {
      const w = stage.clientWidth, h = stage.clientHeight;
      W.camera.aspect = w / h; W.camera.updateProjectionMatrix();
      W.renderer.setSize(w, h);
    });
  };

  // Advance the scenery by the metres travelled this frame.
  W.update = function (dt, speed, distance, t) {
    const dz = speed * dt;
    W.groundTex.offset.y = (distance % 25) / 25;
    W.fenceTexL.offset.x = (distance % (200 / 26)) / (200 / 26);
    W.fenceTexR.offset.x = (distance % (200 / 26)) / (200 / 26);
    for (let i = 0; i < W.props.length; i++) {
      const p = W.props[i];
      p.g.position.z += dz;
      if (p.g.position.z > 16) {
        p.g.position.z -= PROP_SPAN + TR.rand(W.rng, 0, 8);
        const side = W.rng() < 0.5 ? -1 : 1;
        p.g.position.x = side * TR.rand(W.rng, 8, 27);
        p.g.rotation.y = W.rng() * Math.PI * 2;
      }
    }
    for (let i = 0; i < W.landmarks.length; i++) {
      const m = W.landmarks[i];
      m.g.position.z += dz;
      if (m.g.position.z > 34) m.g.position.z -= m.cycle;
    }
    if (W.windmillBlades) W.windmillBlades.rotation.z += dt * 0.7;
    for (let i = 0; i < W.clouds.length; i++) {
      const c = W.clouds[i];
      c.g.position.x += c.drift * dt;
      c.g.position.z += dz * 0.25;
      if (c.g.position.z > 10) { c.g.position.z = -200; c.g.position.x = TR.rand(W.rng, -90, 90); }
      if (c.g.position.x > 110) c.g.position.x = -110;
    }
    const pos = W.leaves.geometry.attributes.position;
    for (let i = 0; i < W.leafData.length; i++) {
      const d = W.leafData[i];
      let y = pos.getY(i) - d.fall * dt;
      let x = pos.getX(i) + Math.sin(t * d.swaySpd + d.sway) * dt * 1.1;
      let z = pos.getZ(i) + dz * 0.85;
      if (y < 0.1) y = 12 + W.rng() * 2;
      if (z > 13) { z = -36; y = TR.rand(W.rng, 2, 13); x = TR.rand(W.rng, -17, 17); }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    // the forest gate rides toward the player in the last stretch
    const remain = TR.CFG.goalMeters - distance;
    if (remain < 190) {
      W.forest.visible = true;
      W.forest.position.z = -remain;
    } else W.forest.visible = false;
  };

  return W;
})();
