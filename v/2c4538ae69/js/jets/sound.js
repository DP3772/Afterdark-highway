// Sounds of flying, all made from noise and tones: the engine's roar and whine, wind, guns, missiles, blasts and warnings.
let A, N = {};
export function start() {
  if (A) { A.resume?.(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const len = A.sampleRate * 3, b = A.createBuffer(1, len, A.sampleRate), d = b.getChannelData(0); let br = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; br = br * .98 + w * .02; d[i] = w * .4 + br * 5; } N.buf = b; N.out = A.createGain(); N.out.gain.value = 0; const c = A.createDynamicsCompressor(); N.out.connect(c).connect(A.destination);
  const lay = (type, f, q) => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; const F = A.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const g = A.createGain(); g.gain.value = 0; s.connect(F).connect(g).connect(N.out); s.start(0, Math.random() * 2); return { F, g, s }; }; N.low = lay('lowpass', 170, .8); N.roar = lay('bandpass', 420, .5); N.burn = lay('bandpass', 900, .6); N.wind = lay('bandpass', 1700, .5); N.pass = lay('bandpass', 700, .8);
  const o = N.whine = A.createOscillator(), g = N.wg = A.createGain(); o.type = 'triangle'; o.frequency.value = 1500; g.gain.value = 0; o.connect(g).connect(N.out); o.start();
}
export function mix({ on, k = 0, v = 0, g = 0, near = 0 }) { if (!A) return; const t = A.currentTime, s = (p, x, c = .07) => p.setTargetAtTime(x, t, c); s(N.out.gain, on ? .75 : 0, .08); s(N.low.g.gain, .55 + k * .35); s(N.low.F.frequency, 150 + k * 130); s(N.roar.g.gain, .22 + k * .30); s(N.roar.F.frequency, 380 + k * 320 + g * 30); s(N.burn.g.gain, k * .34); s(N.wind.g.gain, Math.min(.2, v * v * 1.6e-6 + g * .018)); s(N.pass.g.gain, near * .35); s(N.whine.frequency, 1250 + v * 2.2 + k * 260); s(N.wg.gain, .010 + k * .006); }
const hit = (type, f0, f1, g, a, q = 1) => { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), F = A.createBiquadFilter(), v = A.createGain(); s.buffer = N.buf; F.type = type; F.Q.value = q; F.frequency.setValueAtTime(f0, t); F.frequency.exponentialRampToValueAtTime(f1, t + a); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0008, t + a); s.connect(F).connect(v).connect(N.out); s.start(t, Math.random() * 2); s.stop(t + a + .02); };
const tone = (f, g, v, a, type = 'sine') => { if (!A) return; const t = A.currentTime, o = A.createOscillator(), n = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (g) o.frequency.exponentialRampToValueAtTime(g, t + a); n.gain.setValueAtTime(v, t); n.gain.exponentialRampToValueAtTime(.0008, t + a); o.connect(n).connect(N.out); o.start(t); o.stop(t + a + .02); };
export const gun = () => { hit('bandpass', 1100, 380, .42, .07, .8); hit('lowpass', 260, 120, .5, .06); };
export const tick = () => hit('highpass', 2600, 1800, .22, .05);
export const boom = (k = 1) => { hit('lowpass', 900, 60, 1.5 * k, 1.5, .7); hit('bandpass', 500, 140, .8 * k, .7, .6); tone(80, 30, .8 * k, .7); };
export const launch = () => { hit('bandpass', 600, 2400, .7, .55, .8); hit('lowpass', 500, 180, .7, .4); };
export const whoosh = () => hit('bandpass', 300, 1500, .5, .45, .9);
export const warn = () => { tone(1080, 0, .16, .11, 'square'); };
export const lock = () => tone(1560, 0, .09, .12, 'triangle');
export const thud = () => { hit('lowpass', 500, 90, 1.3, .3); tone(110, 50, .7, .2); };
export const ping = f => tone(f, 0, .11, .22, 'triangle');
