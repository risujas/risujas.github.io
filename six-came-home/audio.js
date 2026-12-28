// All sound is the way Mina remembers it. When she leaves, so does all of it.
let ctx, out, hall, windGain, piano, grit, muted = false, enabled = true;
const LEVEL = 0.3, volume = () => (muted || !enabled ? 0 : LEVEL);
export function wake() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC(); const squash = ctx.createDynamicsCompressor(); squash.connect(ctx.destination);
    out = ctx.createGain(); out.gain.value = volume(); out.connect(squash);
    piano = ctx.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.55, 0.28, 0.2, 0.1, 0.07, 0.03, 0.04]));
    const len = ctx.sampleRate * 2.6, room = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = room.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
    hall = ctx.createConvolver(); hall.buffer = room; const wet = ctx.createGain(); wet.gain.value = 0.35; hall.connect(wet).connect(out);
    // Wind across the flats.
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), n = noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = (Math.random() * 2 - 1) * 0.5;
    grit = noise; const src = ctx.createBufferSource(), tone = ctx.createBiquadFilter(); src.buffer = noise; src.loop = true; tone.type = 'bandpass'; tone.frequency.value = 520; tone.Q.value = 3.5; const gust = ctx.createOscillator(), sway = ctx.createGain(); gust.frequency.value = 0.13; sway.gain.value = 240; gust.connect(sway).connect(tone.frequency); gust.start();
    windGain = ctx.createGain(); windGain.gain.value = 0; src.connect(tone).connect(windGain).connect(out); src.start();
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function setMuted(v) { muted = v; if (out) out.gain.value = volume(); }
export const isMuted = () => muted;
export function setEnabled(v) { enabled = v; if (out) out.gain.setTargetAtTime(volume(), ctx.currentTime, 0.25); }
export function wind(level) { if (windGain) windGain.gain.setTargetAtTime(level, ctx.currentTime, 0.6); }
function note(freq, len, { type = 'piano', gain = 0.5, at = 0, to = freq } = {}) {
  if (!ctx || !enabled || muted) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  if (type === 'piano') { o.setPeriodicWave(piano); len *= 2.2; } else if (type !== 'whistle' && type !== 'twang') o.type = type;
  o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  if (type === 'whistle') { o.type = 'sine'; const v = ctx.createOscillator(), d = ctx.createGain(); v.frequency.value = 5.6; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(freq * 0.013, t + len * 0.6); v.connect(d).connect(o.frequency); o.frequency.setValueAtTime(freq * 0.94, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.07); v.start(t); v.stop(t + len); }
  if (type === 'twang') { o.type = 'sawtooth'; o.frequency.setValueAtTime(freq * 1.03, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.09); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(3400, t); f.frequency.exponentialRampToValueAtTime(420, t + len); o.connect(f); f.connect(g); } else o.connect(g);
  g.connect(out); g.connect(hall); o.start(t); o.stop(t + len + 0.02);
}
// A burst of filtered noise: the crack, body and echo of a shot are made of these.
function hiss(len, gain, from, to, { at = 0, type = 'lowpass', q = 0.8 } = {}) {
  if (!ctx || !enabled || muted) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = grit;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g); g.connect(out); g.connect(hall); s.start(t, Math.random() * 1.5); s.stop(t + len + 0.02);
}
function shot(k = 1) {
  hiss(0.05, 2.6 * k, 7000, 2500, { type: 'highpass' }); hiss(0.42, 3 * k, 3800, 160); note(170, 0.26, { type: 'sine', gain: 0.95 * k, to: 34 });
  [0.3, 0.62, 1].forEach((at, i) => hiss(0.5, (0.7 * k) / (i + 1.4), 1100 / (i + 1), 120, { at })); // Back off the mesas.
}
const ricochet = (k = 1, at = 0) => { note(3300, 0.55, { type: 'sine', gain: 0.17 * k, at, to: 850 }); note(3420, 0.5, { type: 'triangle', gain: 0.06 * k, at, to: 900 }); hiss(0.05, 0.6 * k, 5000, 3000, { at, type: 'highpass' }); };
const hammer = (at = 0) => { hiss(0.025, 1.1, 3200, 1800, { at, type: 'bandpass', q: 2 }); hiss(0.035, 1.4, 1900, 900, { at: at + 0.09, type: 'bandpass', q: 2 }); };
const hz = n => 110 * 2 ** (n / 12);
// A ride in A minor, eight bars, whistled.
const CHORDS = [[0, 3, 7, 12], [0, 3, 7, 12], [-4, 0, 3, 8], [-2, 2, 5, 10], [0, 3, 7, 12], [5, 8, 12, 17], [-5, -1, 2, 7], [0, 3, 7, 12]];
const TUNE = [12, null, null, 7, 12, 14, 15, null, 14, 12, 8, null, 10, null, null, 5, 12, null, null, 7, 17, 15, 14, null, 11, null, 14, 11, 12, null, null, null];
const bell = (n, gain, at = 0) => { note(hz(n), 1.8, { type: 'sine', gain, at }); note(hz(n) * 2.76, 0.9, { type: 'sine', gain: gain * 0.4, at }); };
const choir = (c, gain, len) => c.slice(0, 3).forEach(s => { note(hz(s + 24), len, { type: 'triangle', gain }); note(hz(s + 24) * 1.007, len, { type: 'triangle', gain }); });
// Each thing the family agrees on adds a part, so the score is what they remember together.
const PARTS = {
  footing: n => { note(95, 0.14, { type: 'sine', gain: 0.6, to: 42 }); if (n % 4 === 3) [0.25, 0.375].forEach(at => note(150, 0.09, { type: 'sine', gain: 0.4, to: 70, at })); },
  metrical: (n, c) => note(hz((n % 8 < 4 ? c[n % 4] : c[3 - (n % 4)]) + 36), 0.16, { gain: 0.12, at: 0.25 }),
  shuffled: (n, c) => [0, 0.125, 0.25].forEach((at, i) => note(hz(c[(n + i * 3) % 4] + 36), 0.08, { type: 'triangle', gain: 0.1, at })),
  load: (n, c) => { if (n % 4 === 0) note(hz(c[0] - 12), 1.6, { type: 'twang', gain: 0.4 }); },
  punctual: () => [0, 0.25, 0.375].forEach((at, i) => note(4600, 0.025, { type: 'square', gain: i ? 0.03 : 0.055, at })),
  reply: n => { const t = TUNE[(n + 28) % 32]; if (t !== null) note(hz(t + 12), 0.45, { type: 'sawtooth', gain: 0.1 }); },
  tariff: n => { if (n % 2) note(230, 0.1, { type: 'sawtooth', gain: 0.16, to: 80 }); },
  contempt: n => { if (n % 8 === 0) bell(24, 0.2); },
  futures: (n, c) => { if (n % 2 === 0) [0.25, 0.375].forEach((at, i) => note(hz(c[3 - i] + 36), 0.1, { type: 'triangle', gain: 0.14, at })); },
  jeopardy: (n, c) => { if (n % 4 === 0) choir(c, 0.055, 1.9); },
};
export function beat(n, agreed = [], soft = false) {
  const c = CHORDS[Math.floor(n / 4) % 8], t = TUNE[n % 32], next = TUNE[(n + 1) % 32];
  if (soft) { // Between rides: one guitar, and somebody whistling a long way off.
    if (n % 2 === 0) note(hz(c[(n >> 1) % 2 ? 2 : 0]), 1.1, { type: 'twang', gain: 0.17 });
    if (t !== null && n % 64 > 15) note(hz(t + 24), next === null ? 1.4 : 0.6, { type: 'whistle', gain: 0.1 });
    return;
  }
  [0, 0.25, 0.375].forEach((at, i) => note(hz(c[i ? 2 : n % 2 ? 1 : 0]), 0.16, { type: 'twang', gain: i ? 0.13 : 0.27, at }));
  note(110, 0.08, { type: 'sine', gain: n % 2 ? 0.14 : 0.45, to: 45 }); if (n % 32 === 0) bell(12, 0.3);
  if (t !== null) note(hz(t + 24), next === null ? 1.1 : 0.5, { type: 'whistle', gain: 0.24 });
}
// The watch in the standoff. It slows as the time runs out.
const WATCH = [24, 31, 36, 39, 36, 31, 27, 31, 24, 32, 36, 41, 36, 32, 29, 32, 23, 31, 35, 38, 35, 31, 26, 31];
export function chime(n) { note(hz(WATCH[n % 24] + 12), 0.9, { type: 'sine', gain: 0.13 }); note(hz(WATCH[n % 24] + 24), 0.4, { type: 'triangle', gain: 0.04 }); if (n % 8 === 0) note(hz([0, 5, -5][(n >> 3) % 3]), 2.2, { type: 'twang', gain: 0.2 }); }
// Nobody's words are clear from the next room, only the tune of them.
const VOICES = { pip: [310, 'triangle', 1.3], ivo: [125, 'sine', 0.85], mina: [270, 'triangle', 1.1], ruth: [215, 'triangle', 0.85], teo: [145, 'triangle', 1.2], hal: [110, 'triangle', 0.95] };
export function speak(id, text) {
  const [base, type, bend] = VOICES[id] ?? [98, 'sine', 1], n = Math.min(16, Math.ceil(text.length / 4));
  for (let i = 0; i < n; i++) { const f = base * (1 + ((text.charCodeAt((i * 4) % text.length) % 9) - 4) * 0.045); note(f, 0.09, { type, gain: 0.3, at: i * 0.1, to: f * bend }); }
}
const run = (list, gap, len, o) => list.forEach((s, i) => note(hz(s), len, { ...o, at: i * gap }));
export const sfx = {
  jump: () => note(300, 0.1, { type: 'triangle', gain: 0.25, to: 560 }), land: () => note(130, 0.08, { type: 'sine', gain: 0.5, to: 60 }), pay: () => run([34, 39], 0.06, 0.12, { gain: 0.25 }), near: () => ricochet(0.6),
  hurt: () => { shot(0.6); run([13, 14], 0, 0.4, { gain: 0.3 }); }, floor: () => note(420, 0.4, { type: 'sawtooth', gain: 0.2, to: 60 }), speak: () => { shot(); note(hz(0), 1.6, { type: 'twang', gain: 0.5, at: 0.12 }); bell(24, 0.2, 0.12); }, dud: () => { hammer(); note(hz(1), 0.8, { type: 'twang', gain: 0.3, at: 0.25 }); }, hammer: () => hammer(),
  shout: () => { hiss(0.16, 0.8, 1500, 200); note(120, 0.12, { type: 'sine', gain: 0.35, to: 45 }); }, slam: () => { shot(0.5); note(85, 0.5, { type: 'square', gain: 0.6, to: 28 }); note(900, 0.06, { type: 'square', gain: 0.3, to: 100 }); }, card: () => note(700, 0.07, { type: 'triangle', gain: 0.35, to: 1050 }), flip: () => run([3, 10, 15, 22, 27], 0.05, 0.2, { gain: 0.25 }),
  broken: () => run([15, 14, 10, 7, 3, -9], 0.1, 0.5, { gain: 0.45 }), arrive: () => run([12, 19, 24, 27, 31], 0.1, 0.8, { type: 'whistle', gain: 0.25 }), good: () => run([27, 34], 0.09, 0.3, { gain: 0.35 }), bad: () => run([14, 13], 0.12, 0.35, { gain: 0.4 }), click: () => note(620, 0.04, { type: 'triangle', gain: 0.2, to: 420 }),
  yes: () => { hammer(); note(hz(27), 0.3, { gain: 0.35 }); }, no: () => { hammer(); note(hz(13), 0.3, { gain: 0.4 }); }, abstain: () => note(hz(20), 0.3, { gain: 0.25 }), guilt: () => { note(500, 0.25, { type: 'sawtooth', gain: 0.25, to: 90 }); run([12, 15, 18], 0, 0.6, { gain: 0.25 }); }, promise: () => run([22, 26, 29, 34], 0.07, 0.4, { gain: 0.3 }), leave: () => { note(85, 0.4, { type: 'square', gain: 0.4, to: 30 }); run([10, 7, 3], 0.25, 0.9, { gain: 0.3 }); },
};
