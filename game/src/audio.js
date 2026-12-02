// GLOWTIDE — audio.js
// One job: every sound is synthesized with WebAudio. No audio files, no
// network. A soft pentatonic chime for pickups, a low thud for hits, a
// rising arpeggio when a tide turns, and a quiet river drone underneath.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let drone = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Pentatonic ladder: higher combo steps climb the ladder.
  const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopDrone();
      return muted;
    },
    get muted() {
      return muted;
    },
    pickup(comboStep) {
      const f = LADDER[Math.min(Math.max(comboStep - 1, 0), LADDER.length - 1)];
      tone(f, 0.28, 'sine', 0.16);
      tone(f * 2, 0.18, 'triangle', 0.05);
    },
    koi() {
      tone(659.25, 0.2, 'sine', 0.14);
      tone(987.77, 0.3, 'sine', 0.14, 0.07);
      tone(1318.51, 0.35, 'sine', 0.1, 0.14);
    },
    pearl() {
      [1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => tone(f, 0.4, 'sine', 0.11, i * 0.06));
    },
    nearMiss() {
      tone(1400, 0.16, 'sine', 0.08, 0, 2400);
    },
    dash() {
      tone(320, 0.18, 'triangle', 0.09, 0, 980);
    },
    hit() {
      tone(160, 0.3, 'sawtooth', 0.16, 0, 55);
      tone(90, 0.35, 'square', 0.1, 0.02, 40);
    },
    tideUp() {
      [392.0, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, i * 0.09));
    },
    gameOver() {
      [523.25, 415.3, 311.13, 233.08].forEach((f, i) => tone(f, 0.5, 'sine', 0.12, i * 0.16));
    },
    startDrone() {
      if (muted || !ensure() || drone) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 55;
      lfo.type = 'sine';
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 0.015;
      g.gain.value = 0.035;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      lfo.start();
      drone = { osc, lfo, g };
    },
    stopDrone() {
      if (!drone) return;
      try {
        drone.osc.stop();
        drone.lfo.stop();
      } catch {
        /* already stopped */
      }
      drone = null;
    },
  };
}
