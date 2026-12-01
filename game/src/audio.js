// Tiny synthesized sound effects over WebAudio: no audio files, no network.
// The context is created lazily on the first call after a user gesture, and
// every effect is a short envelope-shaped tone or noise burst.

export function createAudio() {
  let context = null;

  function ensureContext() {
    if (context !== null) return context;
    const Ctor = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!Ctor) return null;
    try {
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freqFrom, freqTo, seconds, type, volume) {
    const ctx = ensureContext();
    if (ctx === null || ctx.state === 'suspended') return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds);
  }

  return {
    /** Call from a click or key handler so the browser unlocks the context. */
    unlock() {
      const ctx = ensureContext();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume();
    },
    pickup() { tone(620, 940, 0.09, 'triangle', 0.12); },
    chop() { tone(190, 90, 0.07, 'square', 0.1); },
    eat() { tone(340, 520, 0.12, 'sine', 0.12); },
    craft() { tone(440, 660, 0.14, 'triangle', 0.14); },
    hit() { tone(150, 70, 0.12, 'sawtooth', 0.16); },
    hurt() { tone(220, 110, 0.16, 'sawtooth', 0.14); },
    howl() { tone(380, 720, 0.5, 'sine', 0.07); },
    level() { tone(523, 784, 0.2, 'triangle', 0.13); },
    dawn() { tone(392, 523, 0.16, 'triangle', 0.11); setTimeout(() => tone(523, 659, 0.22, 'triangle', 0.11), 120); },
  };
}
