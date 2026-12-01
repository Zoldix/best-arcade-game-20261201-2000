// Synthesised sound effects (Web Audio, no audio files): short oscillator blips
// for catches, hits, wave clears and shop buys. Created lazily on the first user
// gesture, so a headless screenshot run stays silent and never throws.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(freq, endFreq, seconds, type, gain) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), ctx.currentTime + seconds);
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(amp).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    /** Call once from a user gesture so the context is allowed to start. */
    unlock() {
      ensure();
    },
    catch(mult) {
      blip(520 * mult, 920 * mult, 0.09, 'sine', 0.12);
    },
    power() {
      blip(440, 1320, 0.16, 'triangle', 0.14);
    },
    hit() {
      blip(160, 55, 0.22, 'sawtooth', 0.18);
    },
    waveClear() {
      blip(392, 392, 0.1, 'triangle', 0.12);
      window.setTimeout(() => blip(523, 523, 0.1, 'triangle', 0.12), 90);
      window.setTimeout(() => blip(784, 784, 0.18, 'triangle', 0.12), 180);
    },
    buy() {
      blip(880, 1760, 0.08, 'square', 0.07);
    },
    denied() {
      blip(220, 180, 0.12, 'square', 0.08);
    },
    feat() {
      blip(660, 990, 0.14, 'sine', 0.1);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
