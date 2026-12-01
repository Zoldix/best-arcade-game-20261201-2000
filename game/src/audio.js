// Tiny synthesized sound: no audio files, everything is a WebAudio oscillator.
// Created lazily on the first user gesture so the game stays silent in shots.
let ctx = null;
function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch { return null; }
  return ctx;
}
export function unlockAudio() { audioCtx(); }
function blip(freq, dur, type, vol) {
  const ac = audioCtx();
  if (!ac || ac.state === 'suspended') return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(gain); gain.connect(ac.destination);
  osc.start(); osc.stop(ac.currentTime + dur);
}
export function playCatch(mult) { blip(520 + mult * 120, 0.09, 'sine', 0.12); }
export function playGold() { blip(880, 0.14, 'triangle', 0.14); blip(1320, 0.1, 'sine', 0.08); }
export function playHit() { blip(140, 0.25, 'sawtooth', 0.2); }
export function playBuy() { blip(660, 0.08, 'square', 0.08); blip(990, 0.12, 'square', 0.08); }
export function playWaveClear() { [523, 659, 784].forEach((f, i) => setTimeout(() => blip(f, 0.15, 'triangle', 0.12), i * 90)); }
export function playGameOver() { [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.22, 'sawtooth', 0.12), i * 140)); }
