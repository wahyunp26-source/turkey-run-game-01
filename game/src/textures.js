// Turkey Run: Gobble Dash — every texture is painted on a canvas at boot:
// the dirt track, plaid for the farmer's shirt, the dinner-table cloth, hay,
// wood planks, the sunset sky, particle sprites and the power-up badges.
TR.tex = (function () {
  function canvas(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  }
  function tex(c, rx, ry) {
    const t = new THREE.CanvasTexture(c);
    if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
    t.anisotropy = 4;
    return t;
  }
  function speckle(g, w, h, n, colors, rMin, rMax) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colors[(Math.random() * colors.length) | 0];
      g.globalAlpha = 0.12 + Math.random() * 0.25;
      const r = rMin + Math.random() * (rMax - rMin);
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }

  // Ground strip: one tile = the full 64 m width and 25 m of length.
  // Grass at the edges, a worn dirt track in the middle, dashed lane guides.
  function ground() {
    const [c, g] = canvas(1024, 512);
    g.fillStyle = '#68822f'; g.fillRect(0, 0, 1024, 512);
    speckle(g, 1024, 512, 2600, ['#5c7529', '#7c9440', '#87a03c', '#506b24'], 2, 9);
    // scattered fallen leaves on the grass
    speckle(g, 1024, 512, 260, ['#c96a1e', '#d98a26', '#b34a1f', '#e0aa3a'], 3, 7);
    const dirtX = 1024 * (0.5 - 6.4 / 64), dirtW = 1024 * (12.8 / 64);
    g.fillStyle = '#8f6136'; g.fillRect(dirtX, 0, dirtW, 512);
    speckle(g, dirtX + dirtW, 512, 0, [], 0, 0);
    // dirt noise, kept inside the track
    g.save(); g.beginPath(); g.rect(dirtX, 0, dirtW, 512); g.clip();
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = ['#8a5c33', '#a97a4c', '#7d5229', '#b0824f'][(Math.random() * 4) | 0];
      g.globalAlpha = 0.15 + Math.random() * 0.3;
      g.beginPath();
      g.arc(dirtX + Math.random() * dirtW, Math.random() * 512, 2 + Math.random() * 7, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    // wheel ruts
    g.fillStyle = 'rgba(90,58,30,0.35)';
    [-4.4, -1.6, 1.6, 4.4].forEach(function (lx) {
      g.fillRect(512 + lx * (1024 / 64) - 3, 0, 6, 512);
    });
    g.restore();
    // lane guide dashes (lane centres at x = -2.3, 0, 2.3 -> guides between)
    g.fillStyle = 'rgba(255,240,200,0.75)';
    [-1.15, 1.15].forEach(function (lx) {
      const x = 512 + lx * (1024 / 64);
      for (let y = 8; y < 512; y += 64) g.fillRect(x - 3, y, 6, 34);
    });
    // track edges
    g.fillStyle = 'rgba(70,45,22,0.55)';
    g.fillRect(dirtX - 4, 0, 5, 512); g.fillRect(dirtX + dirtW - 1, 0, 5, 512);
    const t = tex(c, 1, 8);
    return t;
  }

  function plaid() {
    const [c, g] = canvas(128, 128);
    g.fillStyle = '#b3392b'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(255,210,120,0.5)';
    for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 9, 128); g.fillRect(0, i, 128, 9); }
    g.fillStyle = 'rgba(60,20,90,0.45)';
    for (let i = 16; i < 128; i += 32) { g.fillRect(i, 0, 5, 128); g.fillRect(0, i, 128, 5); }
    return tex(c, 2, 2);
  }

  function cloth() {
    const [c, g] = canvas(128, 128);
    g.fillStyle = '#f6f1e6'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(200,60,50,0.55)';
    for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 7, 128); g.fillRect(0, i, 128, 7); }
    return tex(c, 2, 2);
  }

  function hay() {
    const [c, g] = canvas(128, 128);
    g.fillStyle = '#d9a83c'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(150,100,20,0.6)'; g.lineWidth = 3;
    for (let r = 8; r < 90; r += 11) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); }
    g.strokeStyle = 'rgba(240,200,90,0.7)';
    for (let r = 13; r < 90; r += 11) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); }
    return tex(c, 1, 1);
  }

  function planks(base, dark) {
    const [c, g] = canvas(256, 128);
    g.fillStyle = base; g.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 32) {
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, y, 256, 3);
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = 'rgba(60,35,15,' + (0.08 + Math.random() * 0.14) + ')';
        g.lineWidth = 1.4;
        const yy = y + 5 + Math.random() * 24;
        g.beginPath(); g.moveTo(0, yy);
        g.bezierCurveTo(80, yy + 3, 170, yy - 3, 256, yy);
        g.stroke();
      }
    }
    g.fillStyle = dark;
    [[10, 10], [246, 10], [10, 118], [246, 118]].forEach(function (p) {
      g.beginPath(); g.arc(p[0], p[1], 3.4, 0, 7); g.fill();
    });
    return tex(c, 1, 1);
  }

  function sky() {
    const [c, g] = canvas(64, 512);
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#27355e');
    gr.addColorStop(0.34, '#6a4a7d');
    gr.addColorStop(0.55, '#c65f3d');
    gr.addColorStop(0.72, '#f08a3c');
    gr.addColorStop(0.84, '#ffc46b');
    gr.addColorStop(1, '#ffe3a1');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 512);
    return tex(c, 1, 1);
  }

  function dot() {
    const [c, g] = canvas(64, 64);
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0.5)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return tex(c, 0, 0);
  }

  function leaf() {
    const [c, g] = canvas(64, 64);
    g.translate(32, 32); g.rotate(0.6);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(0, -22);
    g.bezierCurveTo(16, -10, 16, 12, 0, 24);
    g.bezierCurveTo(-16, 12, -16, -10, 0, -22);
    g.fill();
    g.strokeStyle = 'rgba(120,60,10,0.6)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 26); g.stroke();
    return tex(c, 0, 0);
  }

  // Power-up badges: a glowing disc with a bold pictogram, drawn big and
  // simple so it reads at speed.
  function badge(draw, ring) {
    const [c, g] = canvas(256, 256);
    const gr = g.createRadialGradient(128, 128, 20, 128, 128, 126);
    gr.addColorStop(0, 'rgba(30,26,40,0.92)');
    gr.addColorStop(0.78, 'rgba(30,26,40,0.92)');
    gr.addColorStop(0.86, ring);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
    g.strokeStyle = ring; g.lineWidth = 7;
    g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();
    draw(g);
    const t = tex(c, 0, 0);
    return t;
  }
  function badgeMagnet() {
    return badge(function (g) {
      g.lineWidth = 34; g.lineCap = 'butt';
      g.strokeStyle = '#e8e8f0';
      g.beginPath(); g.arc(128, 118, 52, Math.PI * 0.95, Math.PI * 1.55); g.stroke();
      g.beginPath(); g.arc(128, 118, 52, Math.PI * 1.45, Math.PI * 0.05); g.stroke();
      g.strokeStyle = '#e33f2f';
      g.beginPath(); g.arc(128, 118, 52, Math.PI, Math.PI * 2); g.stroke();
      g.fillStyle = '#e33f2f';
      g.fillRect(59, 108, 34, 52); g.fillRect(163, 108, 34, 52);
      g.fillStyle = '#ffd94a';
      g.beginPath(); g.moveTo(128, 66); g.lineTo(106, 118); g.lineTo(124, 118);
      g.lineTo(110, 168); g.lineTo(152, 104); g.lineTo(132, 104); g.lineTo(146, 66);
      g.closePath(); g.fill();
    }, '#ffcf3f');
  }
  function badgeShield() {
    return badge(function (g) {
      g.fillStyle = '#c97b2d';
      g.beginPath();
      g.moveTo(128, 52);
      g.bezierCurveTo(168, 70, 188, 72, 196, 70);
      g.bezierCurveTo(196, 140, 168, 182, 128, 204);
      g.bezierCurveTo(88, 182, 60, 140, 60, 70);
      g.bezierCurveTo(68, 72, 88, 70, 128, 52);
      g.fill();
      g.fillStyle = '#e09a44';
      g.beginPath();
      g.moveTo(128, 70);
      g.bezierCurveTo(156, 84, 172, 86, 178, 84);
      g.bezierCurveTo(178, 134, 158, 164, 128, 182);
      g.bezierCurveTo(98, 164, 78, 134, 78, 84);
      g.bezierCurveTo(84, 86, 100, 84, 128, 70);
      g.fill();
      g.fillStyle = '#fff3d6';
      g.beginPath(); g.ellipse(112, 108, 17, 10, -0.5, 0, 7); g.fill();
    }, '#ffb35c');
  }
  function badgeBoost() {
    return badge(function (g) {
      g.fillStyle = '#ffd94a';
      g.beginPath();
      g.moveTo(146, 44); g.lineTo(84, 140); g.lineTo(122, 140);
      g.lineTo(102, 214); g.lineTo(178, 104); g.lineTo(138, 104);
      g.lineTo(168, 44); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath();
      g.moveTo(146, 44); g.lineTo(112, 100); g.lineTo(130, 100); g.lineTo(168, 44);
      g.closePath(); g.fill();
    }, '#ffe066');
  }
  function badgeHeart() {
    return badge(function (g) {
      g.fillStyle = '#ef3f56';
      g.beginPath();
      g.moveTo(128, 196);
      g.bezierCurveTo(52, 138, 62, 58, 104, 58);
      g.bezierCurveTo(118, 58, 126, 68, 128, 76);
      g.bezierCurveTo(130, 68, 138, 58, 152, 58);
      g.bezierCurveTo(194, 58, 204, 138, 128, 196);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.6)';
      g.beginPath(); g.ellipse(96, 92, 16, 9, -0.6, 0, 7); g.fill();
    }, '#ff7d8f');
  }

  function sign(text, sub) {
    const [c, g] = canvas(512, 256);
    g.fillStyle = '#6d4423'; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#4a2c14'; g.lineWidth = 14; g.strokeRect(10, 10, 492, 236);
    g.fillStyle = '#ffd98f';
    g.font = 'bold 64px Georgia, serif';
    g.textAlign = 'center';
    g.fillText(text, 256, 116);
    g.font = 'bold 40px Georgia, serif';
    g.fillStyle = '#f0b46a';
    g.fillText(sub, 256, 190);
    return tex(c, 0, 0);
  }

  return {
    ground: ground(), plaid: plaid(), cloth: cloth(), hay: hay(),
    barnWood: planks('#8a4a2a', '#3c2412'), darkWood: planks('#5f3a1e', '#2c1a0c'),
    sky: sky(), dot: dot(), leaf: leaf(),
    badgeMagnet: badgeMagnet(), badgeShield: badgeShield(),
    badgeBoost: badgeBoost(), badgeHeart: badgeHeart(),
    signForest: sign('FREEDOM FOREST', 'this way to NOT dinner →'),
    signFarm: sign('GOBBLE FARM', 'est. 1621 · turkeys: 0 escaped'),
  };
})();
