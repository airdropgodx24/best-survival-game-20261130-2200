// Tiny WebAudio sound effects: short oscillator blips, no audio files.
// The context is created lazily on the first user gesture; calls are safe before that.

let ctx = null;
let master = null;

function ensureContext() {
  if (ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    return true;
  } catch (err) {
    return false;
  }
}

function blip(freq, seconds, type, slideTo) {
  if (!ensureContext()) return;
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + seconds);
  gain.gain.setValueAtTime(0.9, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

export const sfx = {
  chop() { blip(180, 0.09, 'square', 90); },
  mine() { blip(320, 0.07, 'triangle', 180); },
  pick() { blip(660, 0.1, 'sine', 990); },
  craft() { blip(440, 0.12, 'triangle', 660); setTimeout(() => blip(660, 0.12, 'triangle', 880), 70); },
  eat() { blip(300, 0.14, 'sine', 200); },
  cook() { blip(520, 0.16, 'sine', 780); },
  swing() { blip(900, 0.06, 'sawtooth', 300); },
  hit() { blip(140, 0.12, 'square', 70); },
  hurt() { blip(110, 0.18, 'sawtooth', 60); },
  wolf() { blip(240, 0.35, 'sawtooth', 160); },
  die() { blip(400, 0.5, 'triangle', 60); },
  dawn() { blip(523, 0.2, 'sine', 784); },
  denied() { blip(160, 0.12, 'square', 120); },
};
