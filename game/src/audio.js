// Tiny synthesized sound: cast whoosh, plop, bite blip, reel clicks, catch chime.
// No audio files, no network. Created lazily on the first user gesture.
let ctx = null;
function ensureAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  const ac = ensureAudio(); if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function noiseBurst(dur, gain = 0.05, freq = 900) {
  const ac = ensureAudio(); if (!ac) return;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}
export const sfx = {
  cast() { noiseBurst(0.35, 0.04, 1400); },
  plop() { tone(320, 0.18, 'sine', 0.09, 90); noiseBurst(0.12, 0.03, 700); },
  nibble() { tone(660, 0.07, 'triangle', 0.05); },
  bite() { tone(880, 0.1, 'square', 0.045); tone(1180, 0.14, 'square', 0.045, null, 0.09); },
  hook() { tone(520, 0.12, 'triangle', 0.09, 780); },
  reel() { tone(1900, 0.03, 'square', 0.012); },
  snap() { noiseBurst(0.2, 0.09, 2600); tone(140, 0.3, 'sawtooth', 0.05, 60); },
  splash() { noiseBurst(0.4, 0.07, 600); },
  caught(rare) {
    const base = rare ? [660, 880, 1100, 1320] : [523, 659, 784];
    base.forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, null, i * 0.1));
  },
  coin() { tone(1320, 0.09, 'square', 0.035); tone(1760, 0.16, 'square', 0.035, null, 0.07); },
  buy() { tone(784, 0.12, 'triangle', 0.08); tone(1046, 0.2, 'triangle', 0.08, null, 0.1); },
};
