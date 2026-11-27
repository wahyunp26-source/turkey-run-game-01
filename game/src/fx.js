// Turkey Run: Gobble Dash — juice: pooled particle bursts (feathers,
// sparks, smash debris), foot dust, boost speed lines, floating score
// popups projected from 3D to the DOM, and a screen-flash overlay.
TR.fx = (function () {
  const FX = { shakeAmt: 0 };
  let scene = null, camera = null;
  let featherSys = null, sparkSys = null;
  let dustPool = [], linePool = [], popupPool = [];
  const MAXP = 420;

  function makePoints(color, size, additive) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(MAXP * 3);
    const col = new Float32Array(MAXP * 3);
    for (let i = 0; i < MAXP; i++) pos[i * 3 + 1] = -100;
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: size, map: TR.tex.dot, vertexColors: true, transparent: true,
      depthWrite: false, sizeAttenuation: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return { pts: pts, vel: new Float32Array(MAXP * 3), life: new Float32Array(MAXP), maxLife: new Float32Array(MAXP), head: 0, grav: 0 };
  }

  function emit(sys, x, y, z, vx, vy, vz, life, r, g, b) {
    const i = sys.head; sys.head = (sys.head + 1) % MAXP;
    sys.pts.geometry.attributes.position.setXYZ(i, x, y, z);
    sys.pts.geometry.attributes.color.setXYZ(i, r, g, b);
    sys.vel[i * 3] = vx; sys.vel[i * 3 + 1] = vy; sys.vel[i * 3 + 2] = vz;
    sys.life[i] = life; sys.maxLife[i] = life;
  }

  function updateSys(sys, dt, grav, drag) {
    const pos = sys.pts.geometry.attributes.position;
    for (let i = 0; i < MAXP; i++) {
      if (sys.life[i] <= 0) continue;
      sys.life[i] -= dt;
      if (sys.life[i] <= 0) { pos.setY(i, -100); continue; }
      sys.vel[i * 3 + 1] += grav * dt;
      sys.vel[i * 3] *= drag; sys.vel[i * 3 + 2] *= drag;
      pos.setXYZ(i,
        pos.getX(i) + sys.vel[i * 3] * dt,
        pos.getY(i) + sys.vel[i * 3 + 1] * dt,
        pos.getZ(i) + sys.vel[i * 3 + 2] * dt);
    }
    pos.needsUpdate = true;
    sys.pts.geometry.attributes.color.needsUpdate = true;
  }

  FX.init = function (sc, cam) {
    scene = sc; camera = cam;
    featherSys = makePoints(0xffffff, 0.34, false); featherSys.grav = -3.2;
    sparkSys = makePoints(0xffffff, 0.3, true); sparkSys.grav = -1.2;
    scene.add(featherSys.pts); scene.add(sparkSys.pts);
    // dust puffs: soft sprites that swell and fade at the turkey's feet
    for (let i = 0; i < 22; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: TR.tex.dot, color: 0xd8b98a, transparent: true, opacity: 0, depthWrite: false }));
      s.visible = false; scene.add(s);
      dustPool.push({ s: s, life: 0, max: 1 });
    }
    // boost speed lines: thin white streaks parked around the camera path
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfff6da, transparent: true, opacity: 0 });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 3.6), lineMat);
      m.visible = false; scene.add(m);
      linePool.push({ m: m, a: (i / 16) * Math.PI * 2, r: 2.6 + (i % 4) * 0.7, z: -20 + i * 2.7 });
    }
    FX.lineMat = lineMat;
    // DOM popups
    const layer = document.getElementById('popups');
    for (let i = 0; i < 10; i++) {
      const d = document.createElement('div');
      d.className = 'popup'; d.style.display = 'none';
      layer.appendChild(d);
      popupPool.push({ d: d, life: 0, x: 0, y: 0, z: 0 });
    }
    FX.flashEl = document.getElementById('flash');
  };

  FX.feathers = function (x, y, z, n) {
    for (let i = 0; i < (n || 14); i++) {
      const a = Math.random() * 6.28, sp = 1 + Math.random() * 3.4;
      const white = Math.random() < 0.4;
      emit(featherSys, x, y, z, Math.cos(a) * sp, 1.5 + Math.random() * 2.6, Math.sin(a) * sp + 1.5,
        0.7 + Math.random() * 0.6,
        white ? 0.95 : 0.62, white ? 0.92 : 0.42, white ? 0.85 : 0.2);
    }
  };

  FX.sparks = function (x, y, z, n, gold) {
    for (let i = 0; i < (n || 10); i++) {
      const a = Math.random() * 6.28, sp = 0.8 + Math.random() * 2.4;
      emit(sparkSys, x, y, z, Math.cos(a) * sp, 1 + Math.random() * 2.2, Math.sin(a) * sp,
        0.4 + Math.random() * 0.4,
        1, gold ? 0.82 : 0.95, gold ? 0.25 : 0.6);
    }
  };

  FX.debris = function (x, y, z, r, g, b) {
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * 6.28, sp = 2 + Math.random() * 4.5;
      emit(featherSys, x, y + 0.4, z, Math.cos(a) * sp, 2.5 + Math.random() * 3.5, Math.sin(a) * sp - 1,
        0.6 + Math.random() * 0.5, r, g, b);
    }
    FX.sparks(x, y + 0.5, z, 8, true);
  };

  FX.dust = function (x, y, z, big) {
    for (let i = 0; i < dustPool.length; i++) {
      const d = dustPool[i];
      if (d.life <= 0) {
        d.life = d.max = big ? 0.55 : 0.4;
        d.s.visible = true;
        d.s.position.set(x + (Math.random() - 0.5) * 0.4, y + 0.12, z + (Math.random() - 0.5) * 0.4);
        d.s.scale.set(0.4, 0.4, 1);
        return;
      }
    }
  };

  const _v = new THREE.Vector3();
  FX.popup = function (x, y, z, text, cls) {
    for (let i = 0; i < popupPool.length; i++) {
      const p = popupPool[i];
      if (p.life <= 0) {
        p.life = 0.95; p.x = x; p.y = y; p.z = z;
        p.d.textContent = text;
        p.d.className = 'popup ' + (cls || '');
        p.d.style.display = 'block';
        return;
      }
    }
  };

  FX.shake = function (amt) { FX.shakeAmt = Math.min(0.6, FX.shakeAmt + amt); };
  FX.flash = function (color, alpha) {
    if (!FX.flashEl) return;
    FX.flashEl.style.background = color;
    FX.flashEl.style.opacity = String(alpha);
    FX.flashA = alpha;
  };
  FX.flashA = 0;

  FX.setBoostLines = function (on) {
    FX.linesOn = on;
    for (let i = 0; i < linePool.length; i++) linePool[i].m.visible = on;
    if (FX.lineMat) FX.lineMat.opacity = on ? 0.55 : 0;
  };

  FX.update = function (dt, speed, camPos) {
    updateSys(featherSys, dt, featherSys.grav, 0.985);
    updateSys(sparkSys, dt, sparkSys.grav, 0.97);
    for (let i = 0; i < dustPool.length; i++) {
      const d = dustPool[i];
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.life <= 0) { d.s.visible = false; d.s.material.opacity = 0; continue; }
      const k = 1 - d.life / d.max;
      d.s.scale.set(0.4 + k * 1.3, 0.4 + k * 1.3, 1);
      d.s.material.opacity = 0.32 * (1 - k);
      d.s.position.z += speed * dt;
      d.s.position.y += dt * 0.5;
    }
    if (FX.linesOn) {
      for (let i = 0; i < linePool.length; i++) {
        const L = linePool[i];
        L.z += (speed * 2.6 + 26) * dt;
        if (L.z > 10) L.z = -34;
        L.m.position.set(camPos.x + Math.cos(L.a) * L.r, camPos.y + Math.sin(L.a) * L.r * 0.7, L.z);
      }
    }
    for (let i = 0; i < popupPool.length; i++) {
      const p = popupPool[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.d.style.display = 'none'; continue; }
      p.y += dt * 1.6; p.z += speed * dt;
      _v.set(p.x, p.y, p.z).project(camera);
      if (_v.z > 1) { p.d.style.display = 'none'; continue; }
      p.d.style.display = 'block';
      p.d.style.left = ((_v.x * 0.5 + 0.5) * 100) + '%';
      p.d.style.top = ((-_v.y * 0.5 + 0.5) * 100) + '%';
      p.d.style.opacity = String(Math.min(1, p.life / 0.4));
    }
    if (FX.flashA > 0) {
      FX.flashA = Math.max(0, FX.flashA - dt * 1.8);
      if (FX.flashEl) FX.flashEl.style.opacity = String(FX.flashA);
    }
    FX.shakeAmt = Math.max(0, FX.shakeAmt - dt * 1.6);
  };

  // camera shake offset for this frame
  FX.shakeOffset = function (t) {
    const a = FX.shakeAmt;
    if (a <= 0) return { x: 0, y: 0 };
    return {
      x: (Math.sin(t * 91) + Math.sin(t * 47) * 0.6) * a * 0.14,
      y: (Math.cos(t * 83) + Math.sin(t * 59) * 0.6) * a * 0.12,
    };
  };

  return FX;
})();
