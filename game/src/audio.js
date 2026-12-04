// Tiny synthesized sound: scan chirps, pickup pings, a low thrust hum.
// No audio files, no network — WebAudio oscillators only, created on first input.

let audioCtx = null;

export function ensureAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

function blip(freqA, freqB, dur, type, gain) {
  const ac = ensureAudio();
  if (!ac) return;
  try {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freqA, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a silent game is still a game.
  }
}

export function playScan() { blip(620, 1240, 0.28, 'sine', 0.10); }
export function playPickup() { blip(880, 1320, 0.12, 'triangle', 0.08); }
export function playSurveyDone() {
  blip(523, 523, 0.12, 'sine', 0.10);
  setTimeout(() => blip(784, 784, 0.18, 'sine', 0.10), 120);
}
export function playDock() { blip(330, 660, 0.35, 'sine', 0.09); }
export function playWarn() { blip(220, 160, 0.25, 'square', 0.05); }
