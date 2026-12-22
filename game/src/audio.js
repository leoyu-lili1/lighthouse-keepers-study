// Synthesised sound only: short WebAudio blips, clunks and chimes, no audio
// files. Everything is guarded so a browser without audio, or one that has
// not had a user gesture yet, stays silent instead of throwing.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, ctx.currentTime + when);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + dur);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(ctx.currentTime + when);
      osc.stop(ctx.currentTime + when + dur + 0.02);
    } catch {
      // Audio is decoration; never let it break the game.
    }
  }

  function noise(dur, gain, lowFreq) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowFreq;
      const amp = ctx.createGain();
      amp.gain.value = gain;
      src.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      src.start();
    } catch {
      // Audio is decoration; never let it break the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(value) {
      muted = value;
    },
    click() {
      tone(660, 0.06, 'triangle', 0.12);
    },
    pickup() {
      tone(880, 0.09, 'sine', 0.16);
      tone(1318, 0.12, 'sine', 0.14, 0.08);
    },
    unlockSound() {
      noise(0.12, 0.25, 900);
      tone(220, 0.18, 'square', 0.1);
      tone(330, 0.2, 'square', 0.1, 0.1);
    },
    error() {
      tone(160, 0.16, 'sawtooth', 0.1);
      tone(120, 0.2, 'sawtooth', 0.1, 0.1);
    },
    panel() {
      tone(520, 0.07, 'triangle', 0.1);
      tone(780, 0.09, 'triangle', 0.1, 0.06);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'sine', 0.16, i * 0.14));
    },
    tick() {
      tone(980, 0.04, 'square', 0.05);
    },
  };
}
