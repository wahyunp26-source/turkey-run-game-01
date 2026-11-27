// Turkey Run: Gobble Dash — all sound is synthesised WebAudio, no assets.
// The context is created lazily on the first user gesture (browser policy),
// and every effect is a couple of oscillators / filtered noise bursts.
TR.audio = (function () {
  let ctx = null, master = null, noiseBuf = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      const len = ctx.sampleRate * 0.5;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) { return false; }
  }

  function tone(freqA, freqB, dur, type, vol, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freqA, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq, q, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = freq || 1200; f.Q.value = q || 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  return {
    unlock: ensure,
    toggleMute: function () {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    click: function () { tone(660, 520, 0.07, 'square', 0.12); },
    jump: function () { tone(280, 640, 0.16, 'square', 0.16); noise(0.1, 0.05, 2400, 1); },
    flap: function () { tone(420, 880, 0.14, 'triangle', 0.18); noise(0.16, 0.1, 1600, 0.7); },
    duck: function () { noise(0.12, 0.1, 700, 0.8); },
    step: function () { noise(0.05, 0.045, 500, 0.6); },
    collect: function (gold) {
      if (gold) { tone(1180, 1180, 0.09, 'square', 0.14); tone(1560, 1560, 0.12, 'square', 0.14, 0.07); tone(2090, 2090, 0.16, 'square', 0.12, 0.14); }
      else { tone(920, 1240, 0.08, 'square', 0.13); tone(1380, 1380, 0.07, 'square', 0.09, 0.05); }
    },
    power: function () {
      tone(523, 523, 0.1, 'square', 0.16); tone(659, 659, 0.1, 'square', 0.16, 0.08);
      tone(784, 784, 0.1, 'square', 0.16, 0.16); tone(1046, 1046, 0.2, 'square', 0.18, 0.24);
    },
    nearMiss: function () { noise(0.22, 0.16, 2600, 0.5); tone(1400, 300, 0.2, 'sine', 0.1); },
    warn: function () { tone(196, 196, 0.14, 'sawtooth', 0.2); tone(196, 196, 0.14, 'sawtooth', 0.2, 0.2); },
    lunge: function () { noise(0.3, 0.22, 900, 0.5); tone(160, 60, 0.3, 'sawtooth', 0.16); },
    hit: function () { noise(0.25, 0.3, 300, 0.4); tone(140, 55, 0.3, 'sawtooth', 0.24); },
    smash: function () { noise(0.2, 0.28, 1800, 0.4); noise(0.3, 0.2, 350, 0.5, 0.03); tone(220, 70, 0.18, 'triangle', 0.2); },
    shieldPop: function () { tone(340, 90, 0.25, 'sine', 0.26); noise(0.2, 0.14, 500, 0.7); },
    caught: function () {
      tone(392, 392, 0.22, 'triangle', 0.2); tone(370, 370, 0.22, 'triangle', 0.2, 0.24);
      tone(349, 349, 0.22, 'triangle', 0.2, 0.48); tone(311, 240, 0.55, 'triangle', 0.22, 0.72);
      noise(0.5, 0.1, 800, 0.5, 0.7);
    },
    win: function () {
      const seq = [523, 659, 784, 1046, 784, 1046, 1318];
      for (let i = 0; i < seq.length; i++) tone(seq[i], seq[i], 0.16, 'square', 0.16, i * 0.11);
      noise(0.6, 0.06, 3200, 0.4, 0.2);
    },
  };
})();
