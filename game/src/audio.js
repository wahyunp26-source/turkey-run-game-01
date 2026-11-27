// Every sound in the game is a synthesized WebAudio bleep — there are no
// audio files. A tiny bank of tone recipes: jump, flap, collect arpeggios
// that climb with the combo, the near-miss whoosh, the hit thud, and the
// caught / escaped jingles.

function createSoundBank() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  function tone(freqFrom, freqTo, dur, type, gainPeak, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gainPeak, when = 0, sweepTo = 300) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2400, t0);
    filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(gainPeak, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(320, 660, 0.14, "square", 0.05);
    },
    flap() {
      tone(500, 880, 0.1, "square", 0.04);
      noise(0.08, 0.03);
    },
    duck() {
      tone(420, 210, 0.09, "square", 0.035);
    },
    collect(comboStep) {
      const base = 540 + Math.min(comboStep, 10) * 45;
      tone(base, base * 1.01, 0.07, "triangle", 0.09);
      tone(base * 1.335, base * 1.335, 0.09, "triangle", 0.09, 0.055);
    },
    golden() {
      tone(880, 880, 0.08, "triangle", 0.1);
      tone(1174, 1174, 0.08, "triangle", 0.1, 0.07);
      tone(1568, 1568, 0.14, "triangle", 0.1, 0.14);
    },
    nearMiss() {
      noise(0.16, 0.12, 0, 500);
      tone(1150, 1600, 0.1, "sine", 0.04);
    },
    hit() {
      tone(190, 60, 0.28, "sawtooth", 0.16);
      noise(0.2, 0.14, 0, 220);
    },
    heartLost() {
      tone(392, 392, 0.12, "triangle", 0.09);
      tone(311, 311, 0.12, "triangle", 0.09, 0.12);
      tone(233, 180, 0.24, "triangle", 0.09, 0.24);
    },
    caught() {
      tone(523, 523, 0.16, "square", 0.07);
      tone(466, 466, 0.16, "square", 0.07, 0.16);
      tone(415, 415, 0.16, "square", 0.07, 0.32);
      tone(349, 300, 0.42, "square", 0.08, 0.48);
    },
    escaped() {
      const notes = [523, 659, 784, 1046, 784, 1046, 1318];
      notes.forEach((f, i) => tone(f, f, 0.16, "triangle", 0.1, i * 0.11));
    },
    click() {
      tone(700, 700, 0.05, "square", 0.05);
    },
  };
}
