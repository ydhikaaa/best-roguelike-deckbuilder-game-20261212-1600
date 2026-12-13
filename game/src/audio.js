// Synthesised sound: no audio files, everything is WebAudio oscillators and noise.
// The context starts on the first user gesture; every call is guarded, so the game
// is silent (never broken) where audio cannot start.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    /* silent */
  }
}

function noise(dur, vol, low) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
  } catch {
    /* silent */
  }
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.08); },
  draw() { noise(0.12, 0.08, 2400); },
  play() { tone(330, 0.1, 'sawtooth', 0.07, 180); noise(0.08, 0.06, 3000); },
  hit() { tone(110, 0.16, 'sine', 0.2, 55); noise(0.12, 0.14, 700); },
  block() { tone(520, 0.08, 'square', 0.05); },
  burn() { noise(0.25, 0.1, 900); tone(220, 0.2, 'sawtooth', 0.05, 110); },
  coin() { tone(880, 0.08, 'sine', 0.1); setTimeout(() => tone(1318, 0.12, 'sine', 0.1), 70); },
  heal() { tone(523, 0.14, 'sine', 0.09); setTimeout(() => tone(784, 0.18, 'sine', 0.09), 110); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.11), i * 120)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sine', 0.1), i * 140)); },
  turn() { tone(440, 0.07, 'triangle', 0.07); },
};
