// Every drawing in the game: the parallax sunset farm, the turkey, the
// farmer, the obstacles and harvest, the HUD, and the title / caught /
// escaped screens. Pure canvas, no images — all art is procedural.

// Deterministic 0..1 hash so scenery placement is stable per segment
// without touching the game's ranger.
function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const FONT_CHUNK = '"Arial Black", "Segoe UI", Arial, sans-serif';
const FONT_BODY = '"Segoe UI", Arial, sans-serif';

// Button rectangles, shared with main.js for click hit-testing.
const UI_RECTS = {
  start: { x: 490, y: 470, w: 300, h: 74 },
  how: { x: 530, y: 560, w: 220, h: 52 },
  restart: { x: 490, y: 556, w: 300, h: 70 },
  back: { x: 540, y: 622, w: 200, h: 48 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function label(ctx, text, x, y, size, fill, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight ?? 900} ${size}px ${opts.font ?? FONT_CHUNK}`;
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = opts.baseline ?? "middle";
  if (opts.outline) {
    ctx.lineWidth = opts.outlineWidth ?? Math.max(3, size / 7);
    ctx.strokeStyle = opts.outline;
    ctx.lineJoin = "round";
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// ---------------------------------------------------------------- sky

function drawSky(ctx, world, view) {
  const C = CONFIG.colors;
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.viewHeight);
  g.addColorStop(0, C.skyTop);
  g.addColorStop(0.42, C.skyMid);
  g.addColorStop(0.68, C.skyLow);
  g.addColorStop(0.86, C.skyGlow);
  g.addColorStop(1, "#7c4526");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);

  // The low sun and its halo.
  const sunX = 950, sunY = 402;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 300);
  halo.addColorStop(0, "rgba(255, 205, 110, 0.55)");
  halo.addColorStop(1, "rgba(255, 205, 110, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 320, sunY - 320, 640, 640);
  ctx.fillStyle = C.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 47, 0, Math.PI * 2);
  ctx.fill();

  // First stars pricking through the top of the sky.
  ctx.fillStyle = "rgba(255, 246, 227, 0.75)";
  for (let i = 0; i < 42; i++) {
    const sx = hash01(i * 3.13) * CONFIG.viewWidth;
    const sy = hash01(i * 7.71) * 150;
    const tw = 0.5 + 0.5 * Math.sin(view.time * 2 + i * 1.7);
    ctx.globalAlpha = (1 - sy / 170) * 0.55 * tw;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Clouds, two slow layers.
  drawCloudLayer(ctx, world.scroll * 0.05 + view.time * 2, 92, 0.85, "rgba(255, 190, 150, 0.5)");
  drawCloudLayer(ctx, world.scroll * 0.11 + view.time * 3.4, 168, 0.6, "rgba(214, 120, 110, 0.45)");

  // A skein of geese heading south, far away.
  ctx.save();
  ctx.strokeStyle = "rgba(46, 26, 44, 0.65)";
  ctx.lineWidth = 2.4;
  const gx = ((view.time * 26) % (CONFIG.viewWidth + 260)) - 130;
  for (let i = 0; i < 5; i++) {
    const bx = gx + (i % 2 === 0 ? i * 26 : i * 26);
    const by = 118 + Math.abs(i - 2) * 13 + Math.sin(view.time * 6 + i) * 2;
    const flap = Math.sin(view.time * 9 + i * 1.3) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCloudLayer(ctx, offset, y, scale, color) {
  ctx.save();
  ctx.fillStyle = color;
  const spacing = 430;
  const start = -Math.floor(offset / spacing) - 1;
  for (let i = start; i < start + 6; i++) {
    const cx = i * spacing - (offset % spacing) + hash01(i * 3.7) * 140;
    const cy = y + hash01(i * 9.1) * 44;
    const s = scale * (0.8 + hash01(i * 5.3) * 0.5);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 42 * s, cy + 6 * s, 44 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 46 * s, cy + 5 * s, 50 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------- scenery

function drawHillsAndFields(ctx, world) {
  const C = CONFIG.colors;
  const W = CONFIG.viewWidth;

  // Far purple hills.
  ctx.fillStyle = C.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  const off1 = world.scroll * 0.08;
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, 452 - Math.sin((x + off1) * 0.006) * 30 - Math.sin((x + off1) * 0.017) * 10);
  }
  ctx.lineTo(W, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();

  // Near field band.
  ctx.fillStyle = C.fieldFar;
  ctx.beginPath();
  ctx.moveTo(0, 512);
  const off2 = world.scroll * 0.2;
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, 502 - Math.sin((x + off2) * 0.009 + 2) * 12);
  }
  ctx.lineTo(W, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();

  // Farm buildings ride the near band: barn, silo, farmhouse, windmill.
  drawFarmstead(ctx, world.scroll * 0.2, world.time);

  // Autumn tree line on the near band.
  const spacing = 235;
  const off3 = world.scroll * 0.34;
  const first = Math.floor(off3 / spacing) - 1;
  for (let i = first; i < first + 8; i++) {
    const x = i * spacing - off3 + hash01(i * 1.31) * 90;
    const s = 0.75 + hash01(i * 2.17) * 0.5;
    drawAutumnTree(ctx, x, 512, s, i);
  }
}

function drawFarmstead(ctx, off, time) {
  const spacing = 1560;
  const first = Math.floor(off / spacing) - 1;
  for (let i = first; i < first + 3; i++) {
    const base = i * spacing - off;
    drawBarn(ctx, base + 150, 508);
    drawSilo(ctx, base + 268, 508);
    drawWindmill(ctx, base + 1050, 508, time);
    drawFarmhouse(ctx, base + 1230, 508);
  }
}

function drawBarn(ctx, x, baseY) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = "#8e2f23";
  ctx.fillRect(-62, -86, 124, 86);
  ctx.fillStyle = "#73241b";
  ctx.beginPath();
  ctx.moveTo(-72, -84);
  ctx.lineTo(0, -128);
  ctx.lineTo(72, -84);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f3e3c2";
  ctx.fillRect(-24, -58, 48, 58);
  ctx.strokeStyle = "#5e1d15";
  ctx.lineWidth = 4;
  ctx.strokeRect(-24, -58, 48, 58);
  ctx.beginPath();
  ctx.moveTo(-24, -58);
  ctx.lineTo(24, 0);
  ctx.moveTo(24, -58);
  ctx.lineTo(-24, 0);
  ctx.stroke();
  ctx.fillStyle = "#f3e3c2";
  ctx.fillRect(-13, -108, 26, 24);
  ctx.strokeRect(-13, -108, 26, 24);
  ctx.restore();
}

function drawSilo(ctx, x, baseY) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = "#9aa3ab";
  ctx.fillRect(-20, -138, 40, 138);
  ctx.fillStyle = "#7d868e";
  ctx.beginPath();
  ctx.arc(0, -138, 20, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = "rgba(70, 76, 82, 0.5)";
  ctx.lineWidth = 2;
  for (let y = -118; y < -8; y += 22) {
    ctx.beginPath();
    ctx.moveTo(-20, y);
    ctx.lineTo(20, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWindmill(ctx, x, baseY, time) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.strokeStyle = "#4c3423";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(0, -128);
  ctx.lineTo(16, 0);
  ctx.moveTo(-9, -56);
  ctx.lineTo(9, -56);
  ctx.stroke();
  ctx.translate(0, -128);
  ctx.rotate(time * 0.7 + 0.45);
  ctx.fillStyle = "rgba(243, 227, 194, 0.92)";
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(13, -14);
    ctx.lineTo(11, -48);
    ctx.lineTo(-5, -48);
    ctx.lineTo(-6, -12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#4c3423";
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmhouse(ctx, x, baseY) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = "#e8dcc4";
  ctx.fillRect(-46, -62, 92, 62);
  ctx.fillStyle = "#5d4030";
  ctx.beginPath();
  ctx.moveTo(-56, -60);
  ctx.lineTo(0, -92);
  ctx.lineTo(56, -60);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd977";
  ctx.fillRect(-32, -44, 16, 16);
  ctx.fillRect(14, -44, 16, 16);
  ctx.fillStyle = "#7a4b2a";
  ctx.fillRect(-8, -36, 17, 36);
  ctx.restore();
}

function drawAutumnTree(ctx, x, baseY, s, seed) {
  const C = CONFIG.colors;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.fillStyle = C.trunk;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.quadraticCurveTo(-4, -44, -13, -70);
  ctx.lineTo(-6, -74);
  ctx.quadraticCurveTo(0, -52, 2, -40);
  ctx.quadraticCurveTo(4, -54, 12, -72);
  ctx.lineTo(19, -68);
  ctx.quadraticCurveTo(8, -42, 7, 0);
  ctx.closePath();
  ctx.fill();
  const palette = [C.leafRed, C.leafOrange, C.leafGold];
  for (let i = 0; i < 7; i++) {
    const a = hash01(seed * 13.7 + i * 3.3);
    const b = hash01(seed * 7.9 + i * 5.1);
    ctx.fillStyle = palette[i % 3];
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.ellipse(-34 + a * 68, -96 + b * 40, 25 + a * 13, 20 + b * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawGround(ctx, world) {
  const C = CONFIG.colors;
  const gy = CONFIG.groundY;
  const W = CONFIG.viewWidth;

  // Field strip above the dirt.
  ctx.fillStyle = C.fieldNear;
  ctx.fillRect(0, gy - 26, W, 26);
  ctx.fillStyle = C.dirt;
  ctx.fillRect(0, gy, W, CONFIG.viewHeight - gy);
  ctx.fillStyle = C.dirtDark;
  ctx.fillRect(0, gy, W, 7);

  // Dirt speckles and wheel ruts scrolling past.
  const spacing = 90;
  const off = world.scroll % spacing;
  ctx.fillStyle = "rgba(46, 29, 15, 0.35)";
  for (let i = -1; i < W / spacing + 1; i++) {
    const x = i * spacing - off + hash01(i + Math.floor(world.scroll / spacing)) * 40;
    ctx.beginPath();
    ctx.ellipse(x, gy + 34 + hash01(i * 3) * 60, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fence posts + grass tufts + pumpkin patches on the field strip.
  const postSpacing = 150;
  const offP = world.scroll * 1 % postSpacing;
  const seg = Math.floor(world.scroll / postSpacing);
  for (let i = -1; i < W / postSpacing + 1; i++) {
    const x = i * postSpacing - offP;
    const h = hash01(seg + i * 7.7);
    ctx.fillStyle = "#6d4a2c";
    ctx.fillRect(x, gy - 44, 8, 44);
    ctx.fillRect(x - 4, gy - 45, 16, 6);
    if (h > 0.45) {
      ctx.strokeStyle = C.grass;
      ctx.lineWidth = 3;
      for (let b = 0; b < 4; b++) {
        ctx.beginPath();
        ctx.moveTo(x + 26 + b * 6, gy - 22);
        ctx.quadraticCurveTo(x + 22 + b * 7, gy - 38, x + 30 + b * 6, gy - 44 - h * 8);
        ctx.stroke();
      }
    }
    if (h > 0.78) drawPumpkinAt(ctx, x + 92, gy - 24, 15 + h * 6);
  }
}

function drawPumpkinAt(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#dd721f";
  for (const dx of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(dx * r, 0, r * 0.62, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(146, 74, 12, 0.6)";
  ctx.lineWidth = 2;
  for (const dx of [-0.3, 0.3]) {
    ctx.beginPath();
    ctx.ellipse(dx * r, 0, r * 0.34, r * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#5d7031";
  ctx.fillRect(-2.5, -r * 0.98, 5, r * 0.34);
  ctx.restore();
}

// ------------------------------------------------------------- turkey

function drawTurkey(ctx, x, feetY, opts) {
  const { phase = 0, ducking = false, airborne = false, blink = false, hurt = false, proud = false } = opts;
  ctx.save();
  ctx.translate(x, feetY);
  if (proud) ctx.translate(0, Math.sin(phase * 2) * 2);

  const squash = ducking ? 0.6 : 1;
  const bob = airborne || proud ? 0 : Math.abs(Math.sin(phase)) * 3.4;
  ctx.translate(0, -bob);

  // Tail fan: five big feathers fanned behind the body.
  const fanSpread = ducking ? 0.55 : 1;
  for (let i = 0; i < 5; i++) {
    const ang = (-1.95 + i * 0.34) * fanSpread - 0.24;
    const len = 62 - Math.abs(i - 2) * 6;
    ctx.save();
    ctx.translate(-26, -46 * squash);
    ctx.rotate(ang + Math.PI / 2 + 0.5);
    const grad = ctx.createLinearGradient(0, 0, 0, -len);
    grad.addColorStop(0, "#5d3a1e");
    grad.addColorStop(0.72, "#8a5a2c");
    grad.addColorStop(0.9, "#d9a45c");
    grad.addColorStop(1, "#f3e3c2");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -len / 2, 10.5, len / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3c2413";
    ctx.beginPath();
    ctx.ellipse(0, -len + 13, 5.4, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c96f2e";
    ctx.beginPath();
    ctx.ellipse(0, -len + 13, 2.8, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs: two-segment runners, alternating with the run phase.
  const legSwing = airborne ? 0.5 : Math.sin(phase) * 0.85;
  drawTurkeyLeg(ctx, -8, -26 * squash, legSwing, hurt);
  drawTurkeyLeg(ctx, 14, -26 * squash, -legSwing, hurt);

  // Body.
  ctx.save();
  ctx.translate(0, -52 * squash);
  ctx.scale(1, squash);
  const bodyGrad = ctx.createLinearGradient(0, -34, 0, 34);
  bodyGrad.addColorStop(0, "#96683a");
  bodyGrad.addColorStop(0.6, "#774c26");
  bodyGrad.addColorStop(1, "#5a381c");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 33, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(243, 227, 194, 0.35)";
  ctx.beginPath();
  ctx.ellipse(6, 12, 26, 13, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // Feather scallops.
  ctx.strokeStyle = "rgba(46, 28, 12, 0.35)";
  ctx.lineWidth = 2;
  for (let rI = 0; rI < 3; rI++) {
    for (let cI = 0; cI < 4; cI++) {
      ctx.beginPath();
      ctx.arc(-24 + cI * 15, -12 + rI * 13, 7.5, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Wing: flaps hard in the air, pumps while running.
  const flap = airborne ? Math.sin(phase * 3.2) * 0.85 : Math.sin(phase * 1.6) * 0.3;
  ctx.save();
  ctx.translate(-4, -58 * squash);
  ctx.rotate(-0.25 - flap * 0.7);
  ctx.fillStyle = "#6e4525";
  ctx.beginPath();
  ctx.ellipse(-8, 10, 13, 26, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8a5a2c";
  ctx.beginPath();
  ctx.ellipse(-6, 8, 9, 19, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head, out front — ducking tucks it low and forward.
  const headY = ducking ? -50 : -96;
  const headX = ducking ? 56 : 40;
  ctx.strokeStyle = "#7d9dbd";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(30, -62 * squash);
  ctx.quadraticCurveTo(46, ducking ? -44 : -72 * squash, headX - 4, headY + 10);
  ctx.stroke();
  ctx.save();
  ctx.translate(headX, headY);
  if (proud) ctx.rotate(-0.12);
  ctx.fillStyle = "#8fb0cf";
  ctx.beginPath();
  ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
  ctx.fill();
  // Snood + wattle, proud turkey red.
  ctx.fillStyle = "#d23c2a";
  ctx.beginPath();
  ctx.ellipse(9, 3, 4.4, 9, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(3, 12, 6.4, 8.4, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = "#f2b63c";
  ctx.beginPath();
  ctx.moveTo(12, -3);
  ctx.lineTo(27, 1.5);
  ctx.lineTo(12, 6);
  ctx.closePath();
  ctx.fill();
  // Eye (blinks on schedule; X when hurt handled by caller state).
  if (hurt) {
    ctx.strokeStyle = "#2c1a12";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(8, 1);
    ctx.moveTo(8, -7);
    ctx.lineTo(0, 1);
    ctx.stroke();
  } else if (blink) {
    ctx.strokeStyle = "#2c1a12";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-1, -3);
    ctx.lineTo(8, -3);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(4, -3, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#221408";
    ctx.beginPath();
    ctx.arc(5.6, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(6.6, -4.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawTurkeyLeg(ctx, hipX, hipY, swing, tucked) {
  ctx.save();
  ctx.translate(hipX, hipY);
  const kneeX = Math.sin(swing) * 13;
  const footY = tucked ? 8 : 24 - Math.max(0, Math.cos(swing)) * 9;
  const footX = Math.sin(swing + 0.6) * 17;
  ctx.strokeStyle = "#e08a2e";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(kneeX, 13);
  ctx.lineTo(footX, footY);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  for (const toe of [-5, 0.5, 6]) {
    ctx.beginPath();
    ctx.moveTo(footX, footY);
    ctx.lineTo(footX + toe + 4, footY + 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------- farmer

function drawFarmer(ctx, x, groundY, phase, opts = {}) {
  const { lunge = false, caughtPose = false } = opts;
  ctx.save();
  ctx.translate(x, groundY);
  const bob = caughtPose ? 0 : Math.abs(Math.sin(phase)) * 4;
  ctx.translate(0, -bob);

  // Legs in denim, big boots.
  const swing = caughtPose ? 0.25 : Math.sin(phase) * 15;
  ctx.strokeStyle = "#33549e";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -64);
  ctx.lineTo(-6 + swing, -4);
  ctx.moveTo(10, -64);
  ctx.lineTo(12 - swing, -4);
  ctx.stroke();
  ctx.fillStyle = "#3a2a1a";
  ctx.fillRect(-16 + swing, -9, 21, 9);
  ctx.fillRect(2 - swing, -9, 21, 9);

  // Overalls body.
  ctx.fillStyle = "#3c63b8";
  rr(ctx, -21, -118, 44, 58, 7);
  ctx.fill();
  // Plaid shirt.
  ctx.fillStyle = "#b03a2e";
  rr(ctx, -24, -146, 50, 36, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 220, 160, 0.5)";
  ctx.lineWidth = 2.4;
  for (const dx of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.moveTo(dx, -146);
    ctx.lineTo(dx, -110);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-24, -128);
  ctx.lineTo(26, -128);
  ctx.stroke();
  // Overall straps + buttons.
  ctx.fillStyle = "#3c63b8";
  ctx.fillRect(-17, -146, 9, 30);
  ctx.fillRect(10, -146, 9, 30);
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.arc(-12, -114, 3.2, 0, Math.PI * 2);
  ctx.arc(15, -114, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Arms: pumping; the front arm brandishes the carving fork.
  const pump = caughtPose ? 0 : Math.sin(phase) * 0.5;
  ctx.strokeStyle = "#b03a2e";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-20, -138);
  ctx.lineTo(-30, -104 + pump * 12);
  ctx.stroke();
  ctx.strokeStyle = "#e8b08a";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-30, -104 + pump * 12);
  ctx.lineTo(-33, -94 + pump * 12);
  ctx.stroke();
  const reach = lunge || caughtPose ? 40 : 18 + pump * 8;
  ctx.strokeStyle = "#b03a2e";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(22, -138);
  ctx.lineTo(22 + reach * 0.6, -116);
  ctx.stroke();
  ctx.strokeStyle = "#e8b08a";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(22 + reach * 0.6, -116);
  ctx.lineTo(26 + reach, -110);
  ctx.stroke();
  // The carving fork.
  ctx.save();
  ctx.translate(26 + reach, -110);
  ctx.rotate(caughtPose ? -0.5 : 0.25 + pump * 0.15);
  ctx.strokeStyle = "#8a5a2c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(20, -3);
  ctx.stroke();
  ctx.strokeStyle = "#cfd6dd";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(20, -3);
  ctx.lineTo(38, -9);
  ctx.moveTo(20, -3);
  ctx.lineTo(39, -2);
  ctx.moveTo(20, -3);
  ctx.lineTo(38, 5);
  ctx.stroke();
  ctx.restore();

  // Head + straw hat + grin.
  ctx.fillStyle = "#e8b08a";
  ctx.beginPath();
  ctx.arc(2, -162, 16.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8a5a2c";
  ctx.fillRect(-3, -158, 10, 6); // nose shadow sideburn hint
  ctx.fillStyle = "#eec95e";
  ctx.beginPath();
  ctx.ellipse(2, -176, 30, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#dfb84a";
  ctx.beginPath();
  ctx.arc(2, -178, 15, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#2c1a12";
  ctx.beginPath();
  ctx.arc(-3, -164, 2.1, 0, Math.PI * 2);
  ctx.arc(9, -164, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#2c1a12";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(3, -155, 6.4, 0.25, Math.PI - 0.6);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------- obstacles

function drawObstacle(ctx, o, world) {
  const gy = CONFIG.groundY;
  const flicker = 0.82 + Math.sin(world.time * 11 + o.phase) * 0.18;
  ctx.save();
  ctx.translate(o.x, gy);
  if (o.kind === "hay") {
    const r = 37;
    ctx.fillStyle = "#d9a441";
    ctx.beginPath();
    ctx.arc(r, -r + 6, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a8742a";
    ctx.lineWidth = 3.4;
    for (const rr2 of [27, 18, 9]) {
      ctx.beginPath();
      ctx.arc(r, -r + 6, rr2, 0.4, Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.strokeStyle = "#8a5a1e";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(r - 30, -r - 22);
    ctx.lineTo(r - 26, -r + 34);
    ctx.moveTo(r + 28, -r - 22);
    ctx.lineTo(r + 32, -r + 34);
    ctx.stroke();
  } else if (o.kind === "fence") {
    ctx.fillStyle = "#7d5836";
    ctx.fillRect(6, -60, 10, 60);
    ctx.fillRect(78, -60, 10, 60);
    ctx.fillStyle = "#8f653c";
    ctx.fillRect(0, -52, 96, 11);
    ctx.fillRect(0, -28, 96, 11);
    ctx.strokeStyle = "rgba(60, 38, 18, 0.55)";
    ctx.lineWidth = 2;
    for (const y of [-46, -22]) {
      ctx.beginPath();
      ctx.moveTo(4, y);
      ctx.bezierCurveTo(30, y - 3, 60, y + 3, 92, y);
      ctx.stroke();
    }
    ctx.fillStyle = "#6d4a2c";
    ctx.beginPath();
    ctx.moveTo(6, -60);
    ctx.lineTo(11, -68);
    ctx.lineTo(16, -60);
    ctx.closePath();
    ctx.fill();
  } else if (o.kind === "oven") {
    // Cast-iron oven, fire glowing in its belly.
    ctx.fillStyle = "#262226";
    rr(ctx, 4, -104, 78, 104, 10);
    ctx.fill();
    ctx.fillStyle = "#17151a";
    ctx.fillRect(58, -128, 13, 30);
    ctx.fillStyle = "rgba(200, 200, 210, 0.75)";
    ctx.beginPath();
    ctx.ellipse(64, -136 - Math.sin(world.time * 2 + o.phase) * 3, 7, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(70, -148 - Math.sin(world.time * 2 + o.phase) * 4, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const fire = ctx.createRadialGradient(43, -44, 4, 43, -44, 30);
    fire.addColorStop(0, `rgba(255, 214, 110, ${0.95 * flicker})`);
    fire.addColorStop(0.55, `rgba(255, 122, 40, ${0.85 * flicker})`);
    fire.addColorStop(1, "rgba(160, 40, 10, 0.12)");
    ctx.fillStyle = "#0d0b0e";
    ctx.beginPath();
    ctx.arc(43, -44, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.arc(43, -44, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4a444e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(43, -44, 25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#4a444e";
    ctx.fillRect(12, -6, 10, 6);
    ctx.fillRect(64, -6, 10, 6);
    label(ctx, "HOT!", 43, -84, 15, "#ffb347", { font: FONT_BODY });
  } else if (o.kind === "table") {
    // The dinner table itself, laid and waiting. Jump it.
    ctx.fillStyle = "#6d4a2c";
    ctx.fillRect(8, -14, 9, 14);
    ctx.fillRect(161, -14, 9, 14);
    ctx.fillStyle = "#f6efe0";
    ctx.beginPath();
    ctx.moveTo(0, -46);
    ctx.lineTo(178, -46);
    ctx.lineTo(170, -16);
    ctx.lineTo(8, -16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e4d9c2";
    ctx.fillRect(0, -46, 178, 6);
    for (const px of [30, 86, 142]) {
      ctx.fillStyle = "#fdfaf2";
      ctx.beginPath();
      ctx.ellipse(px, -50, 15, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c2451e";
      ctx.beginPath();
      ctx.ellipse(px, -52, 6.5, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawPumpkinAt(ctx, 86, -56, 11);
  } else if (o.kind === "knife") {
    // The flying carving knife, spinning slowly at head height.
    const cy = -71 + Math.sin(world.time * 9 + o.phase) * 4;
    ctx.translate(46, cy);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 3;
    for (const dy of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(-58, dy);
      ctx.quadraticCurveTo(-38, dy - 3, -24, dy);
      ctx.stroke();
    }
    ctx.rotate(Math.sin(world.time * 5 + o.phase) * 0.24);
    const blade = ctx.createLinearGradient(0, -11, 0, 11);
    blade.addColorStop(0, "#eef3f7");
    blade.addColorStop(0.5, "#b9c4ce");
    blade.addColorStop(1, "#8b98a5");
    ctx.fillStyle = blade;
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.quadraticCurveTo(38, -13, 52, 0);
    ctx.quadraticCurveTo(38, 9, -6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#7a4b2a";
    rr(ctx, -34, -6, 29, 12, 5);
    ctx.fill();
    ctx.fillStyle = "#5d3a1e";
    ctx.fillRect(-30, -6, 3.4, 12);
    ctx.fillRect(-19, -6, 3.4, 12);
  }
  ctx.restore();
}

function drawHarvestItem(ctx, item, world) {
  const cy = CONFIG.groundY - item.lift + Math.sin(world.time * 3 + item.bob) * 4;
  ctx.save();
  ctx.translate(item.x, cy);
  if (item.kind === "pumpkin") {
    drawPumpkinAt(ctx, 0, 4, 20);
  } else {
    const golden = item.kind === "golden";
    if (golden) {
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 40);
      glow.addColorStop(0, "rgba(255, 217, 77, 0.55)");
      glow.addColorStop(1, "rgba(255, 217, 77, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(-42, -42, 84, 84);
    }
    ctx.rotate(Math.sin(world.time * 2.4 + item.bob) * 0.16);
    // Husk leaves.
    ctx.fillStyle = "#5d7d2c";
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.quadraticCurveTo(-18, 2, -13, -13);
    ctx.quadraticCurveTo(-5, -2, -2, 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 12);
    ctx.quadraticCurveTo(18, 2, 13, -13);
    ctx.quadraticCurveTo(5, -2, 2, 10);
    ctx.closePath();
    ctx.fill();
    // The cob.
    ctx.fillStyle = golden ? "#ffd94d" : "#f6c945";
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.5, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = golden ? "#e8ae22" : "#dda91f";
    for (let ry = -12; ry <= 12; ry += 6) {
      for (let rx = -6; rx <= 6; rx += 6) {
        ctx.beginPath();
        ctx.arc(rx + (ry % 12 === 0 ? 0 : 3), ry, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------- particles

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const fade = 1 - p.life / p.maxLife;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = Math.max(0, fade);
    if (p.kind === "leaf") {
      ctx.fillStyle = [CONFIG.colors.leafRed, CONFIG.colors.leafOrange, CONFIG.colors.leafGold][Math.floor(Math.abs(p.vr * 10)) % 3];
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === "feather") {
      ctx.fillStyle = "#f3e3c2";
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#c9a86a";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(0, p.size);
      ctx.stroke();
    } else if (p.kind === "spark") {
      ctx.fillStyle = "#ffd94d";
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.3, -p.size * 0.3);
      ctx.lineTo(p.size, 0);
      ctx.lineTo(p.size * 0.3, p.size * 0.3);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.3, p.size * 0.3);
      ctx.lineTo(-p.size, 0);
      ctx.lineTo(-p.size * 0.3, -p.size * 0.3);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(196, 158, 110, 0.8)";
      ctx.beginPath();
      ctx.arc(0, 0, p.size * (1.6 - fade * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- HUD

function drawHeart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = filled ? "#e8452c" : "rgba(40, 20, 16, 0.55)";
  ctx.strokeStyle = filled ? "#8e2318" : "rgba(255, 230, 200, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-15, -3, -10, -14, 0, -7);
  ctx.bezierCurveTo(10, -14, 15, -3, 0, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, world, view) {
  const C = CONFIG;
  // Score block, top left.
  ctx.save();
  ctx.fillStyle = "rgba(30, 16, 10, 0.42)";
  rr(ctx, 18, 16, 252, 96, 14);
  ctx.fill();
  label(ctx, "SCORE", 40, 40, 16, "#ffcf87", { align: "left", font: FONT_BODY });
  label(ctx, String(world.score).padStart(6, "0"), 40, 76, 37, "#fff6e3", { align: "left" });
  label(ctx, `${Math.floor(world.distanceM)} m`, 262, 42, 17, "#ffe9a8", { align: "right", font: FONT_BODY });
  // Combo flame + meter.
  if (world.combo > 1) {
    const pulse = 1 + Math.sin(view.time * 8) * 0.06;
    ctx.save();
    ctx.translate(42, 96);
    ctx.scale(pulse, pulse);
    label(ctx, `COMBO x${world.multiplier}`, 0, 0, 19, "#ffb347", { align: "left" });
    ctx.restore();
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    rr(ctx, 176, 88, 78, 8, 4);
    ctx.fill();
    ctx.fillStyle = "#ffb347";
    rr(ctx, 176, 88, 78 * Math.max(0, world.comboTimer / C.comboWindowSec), 8, 4);
    ctx.fill();
  }
  ctx.restore();

  // Freedom progress, top centre: farm gate to forest line.
  const px = 420, pw = 440;
  ctx.save();
  ctx.fillStyle = "rgba(30, 16, 10, 0.42)";
  rr(ctx, px - 14, 16, pw + 28, 62, 14);
  ctx.fill();
  label(ctx, "FREEDOM", px + pw / 2, 33, 14, "#ffcf87", { font: FONT_BODY });
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  rr(ctx, px, 48, pw, 13, 6.5);
  ctx.fill();
  const frac = Math.min(1, world.distanceM / C.escapeDistanceM);
  const grad = ctx.createLinearGradient(px, 0, px + pw, 0);
  grad.addColorStop(0, "#e07b26");
  grad.addColorStop(1, "#7dc242");
  ctx.fillStyle = grad;
  if (frac > 0.01) {
    rr(ctx, px, 48, pw * frac, 13, 6.5);
    ctx.fill();
  }
  // Forest marker at the end, turkey marker on the bar.
  ctx.fillStyle = "#2e5d33";
  for (const dx of [pw - 12, pw - 2, pw + 8]) {
    ctx.beginPath();
    ctx.moveTo(px + dx - 7, 50);
    ctx.lineTo(px + dx, 34);
    ctx.lineTo(px + dx + 7, 50);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#fff6e3";
  ctx.beginPath();
  ctx.arc(px + pw * frac, 54.5, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c2451e";
  ctx.beginPath();
  ctx.arc(px + pw * frac, 54.5, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Hearts + sound state, top right.
  ctx.save();
  ctx.fillStyle = "rgba(30, 16, 10, 0.42)";
  rr(ctx, 1052, 16, 210, 84, 14);
  ctx.fill();
  for (let i = 0; i < C.startHearts; i++) drawHeart(ctx, 1092 + i * 42, 44, i < world.hearts);
  label(ctx, view.muted ? "SOUND OFF — M" : "SOUND ON — M", 1157, 80, 12.5, "#ffe9a8", { font: FONT_BODY });
  ctx.restore();

  // Danger: the farmer closing in pulses the screen edges.
  if (world.danger > 0.55 && view.mode === "playing") {
    const a = (world.danger - 0.55) * (0.5 + 0.3 * Math.sin(view.time * 7));
    const vg = ctx.createRadialGradient(640, 360, 330, 640, 360, 720);
    vg.addColorStop(0, "rgba(190, 30, 10, 0)");
    vg.addColorStop(1, `rgba(190, 30, 10, ${Math.max(0, a)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 1280, 720);
    if (world.danger > 0.78) {
      label(ctx, "HE'S RIGHT BEHIND YOU!", 640, 128, 26, "#ffb0a0", { outline: "#571d10" });
    }
  }

  // Hit flash.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 70, 40, ${world.flash * 0.35})`;
    ctx.fillRect(0, 0, 1280, 720);
  }

  // Floating score popups.
  for (const p of world.popups) {
    ctx.save();
    ctx.globalAlpha = 1 - p.life / p.maxLife;
    label(ctx, p.text, p.x, p.y, p.size, p.color, { outline: "rgba(44, 26, 18, 0.85)", outlineWidth: 4 });
    ctx.restore();
  }
}

// -------------------------------------------------------------- screens

function drawButton(ctx, rect, text, fill, size = 26) {
  ctx.save();
  ctx.fillStyle = "rgba(30, 16, 10, 0.35)";
  rr(ctx, rect.x + 4, rect.y + 6, rect.w, rect.h, 16);
  ctx.fill();
  ctx.fillStyle = fill;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.fill();
  ctx.strokeStyle = "#2c1a12";
  ctx.lineWidth = 3;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.stroke();
  label(ctx, text, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, size, "#fff6e3", { outline: "rgba(44,26,18,0.55)", outlineWidth: 4 });
  ctx.restore();
}

function drawTitleScreen(ctx, world, view) {
  // A paper banner across the top of the sky.
  label(ctx, "THANKSGIVING MORNING • ONE TURKEY HAS OTHER PLANS", 640, 44, 17, "#ffe9a8", { font: FONT_BODY, outline: "rgba(44,26,18,0.6)", outlineWidth: 3 });

  label(ctx, "TURKEY RUN", 640, 168, 118, "#fff6e3", { outline: "#7a2d12", outlineWidth: 14 });
  label(ctx, "TURKEY RUN", 640, 162, 118, "#ffb347", { outline: "#7a2d12", outlineWidth: 0 });

  // Ribbon subtitle.
  ctx.save();
  ctx.fillStyle = "#8e2f23";
  ctx.beginPath();
  ctx.moveTo(330, 232);
  ctx.lineTo(950, 232);
  ctx.lineTo(922, 268);
  ctx.lineTo(950, 292);
  ctx.lineTo(330, 292);
  ctx.lineTo(358, 268);
  ctx.closePath();
  ctx.fill();
  label(ctx, "★ GOBBLE DASH ★", 640, 263, 34, "#ffe9a8");
  ctx.restore();

  label(ctx, "Outrun the farmer. Dodge the oven. Duck the knives.", 640, 336, 24, "#fff6e3", { font: FONT_BODY, weight: 700, outline: "rgba(44,26,18,0.65)", outlineWidth: 4 });
  label(ctx, "Reach the forest line 1,200 m away — or it's dinner time.", 640, 368, 20, "#ffe9a8", { font: FONT_BODY, outline: "rgba(44,26,18,0.65)", outlineWidth: 4 });

  if (view.showHowTo) {
    drawHowTo(ctx);
  } else {
    drawButton(ctx, UI_RECTS.start, "▶  START THE RUN", "#4d8f2f");
    drawButton(ctx, UI_RECTS.how, "HOW TO PLAY", "#7a4b2a", 19);
    label(ctx, "SPACE / ↑ jump twice to flap • ↓ duck • P pause • M mute", 640, 660, 17, "#ffe9a8", { font: FONT_BODY, outline: "rgba(44,26,18,0.6)", outlineWidth: 3 });
    if (view.best > 0) label(ctx, `BEST SCORE  ${view.best}`, 640, 428, 20, "#ffd94d", { outline: "rgba(44,26,18,0.7)", outlineWidth: 4 });
  }
}

function drawHowTo(ctx) {
  ctx.save();
  ctx.fillStyle = "rgba(38, 22, 14, 0.88)";
  rr(ctx, 300, 420, 680, 218, 18);
  ctx.fill();
  ctx.strokeStyle = "#eda93a";
  ctx.lineWidth = 3;
  rr(ctx, 300, 420, 680, 218, 18);
  ctx.stroke();
  label(ctx, "HOW TO PLAY", 640, 452, 24, "#ffb347");
  const rows = [
    ["↑ / SPACE", "Jump — tap again mid-air to flap-jump"],
    ["↓ (hold)", "Duck under the flying carving knives"],
    ["CORN + PUMPKIN", "Eat to build your combo multiplier"],
    ["3 HEARTS", "Every stumble lets the farmer grab closer"],
  ];
  rows.forEach(([k, v], i) => {
    const y = 492 + i * 34;
    label(ctx, k, 336, y, 17, "#ffd94d", { align: "left", font: FONT_BODY });
    label(ctx, v, 520, y, 17, "#fff6e3", { align: "left", font: FONT_BODY, weight: 600 });
  });
  ctx.restore();
  drawButton(ctx, UI_RECTS.back, "← BACK", "#7a4b2a", 19);
}

function drawStatsPanel(ctx, world, view) {
  ctx.save();
  ctx.fillStyle = "rgba(38, 22, 14, 0.85)";
  rr(ctx, 415, 356, 450, 168, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(237, 169, 58, 0.8)";
  ctx.lineWidth = 2.5;
  rr(ctx, 415, 356, 450, 168, 18);
  ctx.stroke();
  const rows = [
    ["SCORE", String(world.score)],
    ["DISTANCE", `${Math.floor(world.distanceM)} m`],
    ["HARVEST EATEN", String(world.cornEaten)],
    ["BEST COMBO", `x${world.multiplier > 1 || world.bestCombo > 0 ? Math.min(CONFIG.maxMultiplier, 1 + Math.floor(world.bestCombo / CONFIG.comboPerStep)) : 1}  (${world.bestCombo} pickups)`],
    ["CLOSE CALLS", String(world.nearMisses)],
    ["BEST SCORE", String(Math.max(view.best, world.score))],
  ];
  rows.forEach(([k, v], i) => {
    const y = 388 + i * 23;
    label(ctx, k, 445, y, 15.5, "#ffcf87", { align: "left", font: FONT_BODY });
    label(ctx, v, 835, y, 15.5, "#fff6e3", { align: "right", font: FONT_BODY });
  });
  ctx.restore();
}

function drawEndScreen(ctx, world, view) {
  const escaped = view.mode === "escaped";
  ctx.fillStyle = escaped ? "rgba(20, 40, 18, 0.45)" : "rgba(46, 14, 8, 0.5)";
  ctx.fillRect(0, 0, 1280, 720);

  if (escaped) {
    // Sun rays through the forest edge.
    ctx.save();
    ctx.translate(640, 210);
    for (let i = 0; i < 9; i++) {
      ctx.rotate((Math.PI * 2) / 9);
      ctx.fillStyle = "rgba(255, 217, 120, 0.13)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(560, -44);
      ctx.lineTo(560, 44);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    label(ctx, "FREEDOM!", 640, 150, 96, "#b8ec8f", { outline: "#1e4620", outlineWidth: 12 });
    label(ctx, "The turkey made it to the forest. No dinner tonight!", 640, 226, 24, "#fff6e3", { font: FONT_BODY, weight: 700, outline: "rgba(20,40,18,0.7)", outlineWidth: 4 });
    drawTurkey(ctx, 640, 348, { phase: view.time * 3, proud: true });
    // Forest frame.
    for (const x of [30, 90, 1150, 1210]) drawAutumnTree(ctx, x, 356, 1.15, x);
  } else {
    label(ctx, "CAUGHT!", 640, 138, 100, "#ff9a86", { outline: "#571d10", outlineWidth: 12 });
    label(ctx, "The farmer's table wins this year…", 640, 208, 24, "#fff6e3", { font: FONT_BODY, weight: 700, outline: "rgba(46,14,8,0.7)", outlineWidth: 4 });
    // The pot of doom, turkey feathers sticking out.
    ctx.save();
    ctx.translate(560, 330);
    ctx.fillStyle = "#33303a";
    ctx.beginPath();
    ctx.moveTo(-72, -52);
    ctx.lineTo(72, -52);
    ctx.lineTo(58, 26);
    ctx.quadraticCurveTo(0, 40, -58, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#45414e";
    ctx.fillRect(-80, -62, 160, 14);
    ctx.save();
    ctx.translate(30, -64);
    ctx.rotate(0.5);
    ctx.fillStyle = "#45414e";
    ctx.fillRect(-70, -8, 140, 12);
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(-30 + i * 28, -66);
      ctx.rotate(-0.5 + i * 0.45);
      ctx.fillStyle = "#d9a45c";
      ctx.beginPath();
      ctx.ellipse(0, -14, 7, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    drawFarmer(ctx, 800, 356, 0, { caughtPose: true });
  }

  drawStatsPanel(ctx, world, view);
  drawButton(ctx, UI_RECTS.restart, escaped ? "↻  RUN IT AGAIN" : "↻  TRY AGAIN", "#4d8f2f");
  label(ctx, "press SPACE to run again", 640, 668, 16, "#ffe9a8", { font: FONT_BODY, outline: "rgba(44,26,18,0.6)", outlineWidth: 3 });
}

function drawPaused(ctx) {
  ctx.fillStyle = "rgba(24, 14, 10, 0.55)";
  ctx.fillRect(0, 0, 1280, 720);
  label(ctx, "PAUSED", 640, 320, 72, "#fff6e3", { outline: "#2c1a12", outlineWidth: 10 });
  label(ctx, "The turkey catches its breath. Press P to keep running.", 640, 386, 21, "#ffe9a8", { font: FONT_BODY, weight: 700 });
}

// ------------------------------------------------------------ the frame

function drawGame(ctx, world, view) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake * 0.7);
  }
  drawSky(ctx, world, view);
  drawHillsAndFields(ctx, world);
  drawGround(ctx, world);

  // Entities in world order: harvest, obstacles, farmer, turkey.
  for (const item of world.harvest) drawHarvestItem(ctx, item, world);
  for (const o of world.obstacles) drawObstacle(ctx, o, world);

  const inMenu = view.mode === "title";
  if (inMenu) {
    // The menu stages its own little chase across the field.
    const t = view.time;
    drawFarmer(ctx, 120 + Math.sin(t * 0.7) * 8, CONFIG.groundY, t * 9, {});
    drawTurkey(ctx, 330, CONFIG.groundY, { phase: t * 11, blink: (t % 3.7) > 3.45 });
  } else if (view.mode !== "escaped" && view.mode !== "caught") {
    drawFarmer(ctx, world.farmerX(), CONFIG.groundY, world.farmer.runPhase, { lunge: world.farmer.lunge > 0 });
    const t = world.turkey;
    const blinkNow = t.blink > 3.45;
    const flicker = t.invincible > 0 && Math.floor(view.time * 14) % 2 === 0;
    ctx.save();
    if (flicker) ctx.globalAlpha = 0.35;
    drawTurkey(ctx, CONFIG.turkeyX, CONFIG.groundY - t.lift, {
      phase: t.runPhase,
      ducking: t.ducking,
      airborne: !t.grounded,
      blink: blinkNow,
    });
    ctx.restore();
  }

  drawParticles(ctx, world);

  if (view.mode === "playing" || view.mode === "paused") drawHud(ctx, world, view);
  if (view.mode === "title") drawTitleScreen(ctx, world, view);
  if (view.mode === "paused") drawPaused(ctx);
  if (view.mode === "caught" || view.mode === "escaped") drawEndScreen(ctx, world, view);
  ctx.restore();
}
