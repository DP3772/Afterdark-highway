// Engine, wind, rain and passing cars, all synthesised.
let A, N = {};
export function startAudio() {
  if (A) { A.resume?.(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const g = v => { const n = A.createGain(); n.gain.value = v; return n; }, len = A.sampleRate * 2, b = A.createBuffer(1, len, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const noise = (type, f, q, v) => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; const F = A.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const G = g(v); s.connect(F).connect(G).connect(N.master); s.start(); return { F, G }; };
  N.master = g(0); const c = A.createDynamicsCompressor(); N.mf = A.createBiquadFilter(); N.mf.type = 'lowpass'; N.mf.frequency.value = 20000; N.master.connect(N.mf).connect(c).connect(A.destination);
  N.lp = A.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.Q.value = 2; N.eng = g(0); const sh = A.createWaveShaper(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) cu[i] = Math.tanh((i / 128 - 1) * 2.6); sh.curve = cu; N.lp.connect(sh).connect(N.eng).connect(N.master);
  N.osc = [['sawtooth', .5, .5], ['sawtooth', 1, .32], ['square', .25, .26], ['triangle', 2.01, .2]].map(([t, m, v]) => { const o = A.createOscillator(); o.type = t; o.connect(g(v)).connect(N.lp); const G = g(v); o.disconnect(); o.connect(G).connect(N.lp); o.start(); return { o, m, G, v }; });
  N.wind = noise('bandpass', 500, .5, 0); N.rain = noise('highpass', 3800, .3, 0); N.buf = b;
}
// engine swaps: pitch and brightness for each Engine option (petrol, then electric)
const PITCH = [1, .66, .9, 1.12, 1.36], BRIGHT = [1, .8, .95, 1.1, 1.3], EVP = [1, .82, .95, 1.12, 1.25];
export function sound({ on, rpm, thr, kmh, ev, rain, boost, tunnel, eng = 0 }) { eng = Math.min(4, Math.max(0, eng | 0));
  if (!A) return; const t = A.currentTime, k = .06; N.master.gain.setTargetAtTime(on ? .5 : 0, t, .12);
  const f = (ev ? 180 + kmh * 5.2 : 62 + rpm * 235) * (ev ? EVP : PITCH)[eng]; N.osc.forEach((q, i) => { q.o.frequency.setTargetAtTime(f * q.m * (ev && i === 3 ? 1.5 : 1), t, k); q.G.gain.setTargetAtTime(ev ? [0, .05, 0, .34][i] : q.v, t, k); });
  N.lp.frequency.setTargetAtTime(ev ? 5200 : (320 + rpm * 1900 * (.35 + thr * .65)) * BRIGHT[eng] + boost * 1500, t, k); N.eng.gain.setTargetAtTime((ev ? .1 : .19) * (.45 + thr * .55), t, k);
  N.wind.F.frequency.setTargetAtTime(260 + kmh * 5, t, .1); N.wind.G.gain.setTargetAtTime(Math.min(.5, (kmh / 330) ** 1.7) * .75 + boost * .12, t, .1); N.rain.G.gain.setTargetAtTime(rain * .035, t, .3);
}
function burst(f0, f1, dur, v, type = 'bandpass', pan = 0) { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), F = A.createBiquadFilter(), G = A.createGain(), P = A.createStereoPanner?.(); s.buffer = N.buf; F.type = type; F.Q.value = 1; F.frequency.setValueAtTime(f0, t); F.frequency.exponentialRampToValueAtTime(f1, t + dur); G.gain.setValueAtTime(.0001, t); G.gain.exponentialRampToValueAtTime(v, t + dur * .25); G.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(F).connect(G); if (P) { P.pan.value = pan; G.connect(P).connect(N.master); } else G.connect(N.master); s.start(t, Math.random()); s.stop(t + dur + .05); }
/** muffle everything, as if heard through a helmet after a fall */
export function muffle(on) { if (A && N.mf) N.mf.frequency.setTargetAtTime(on ? 520 : 20000, A.currentTime, on ? .08 : .4); }
export const scrape = () => burst(3400, 900, 1.6, .5, 'bandpass');
export const whoosh = (pan, v) => burst(1300, 260, .42, v, 'bandpass', pan), thud = () => burst(900, 60, .8, 1.6, 'lowpass');
export function ping(f = 880) { if (!A) return; const t = A.currentTime, o = A.createOscillator(), G = A.createGain(); o.type = 'sine'; o.frequency.value = f; G.gain.setValueAtTime(.16, t); G.gain.exponentialRampToValueAtTime(.0001, t + .25); o.connect(G).connect(N.master); o.start(); o.stop(t + .3); }
