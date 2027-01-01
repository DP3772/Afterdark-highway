// Engine, wind, rain and passing cars, all synthesised.
// Petrol engines are built from firing pulses: one wave cycle is two crank turns, with a pulse for each cylinder at its firing angle,
// shaped by exhaust resonances. The Aether keeps an electric whine.
import { S } from './save.js';
let A, N = {};
// stock engine of each bike, then the Engine part options (1-4). fire: firing angles in degrees over 720; idle and red line in rpm
const STOCK = { sparrow: { fire: [0, 270], idle: 1300, red: 10500, w: [1, .86] }, lowtide: { fire: [0, 360], idle: 1100, red: 8500, w: [1, .95] }, kuro: { fire: [0, 180, 360, 540], idle: 1500, red: 14000, w: [1, .9, .96, .88] } };
const SWAP = [null, { fire: [0], idle: 1100, red: 8000, w: [1] }, { fire: [0, 270], idle: 1150, red: 9000, w: [1, .8] }, { fire: [0, 240, 480], idle: 1400, red: 12500, w: [1, .9, .95] }, { fire: [0, 180, 360, 540], idle: 1600, red: 15000, w: [1, .92, .97, .9] }];
// exhaust parts: resonances [Hz, dB, Q], loudness, rasp, crackle after closing the throttle
const PIPE = [{ res: [[380, 7, 1.1], [1150, 5, 1.6], [2700, -3, 1]], v: 1, rasp: .5, pop: 3 }, { res: [[340, 8, 1.2], [1350, 7, 1.8], [3000, 1, 1]], v: 1.2, rasp: .75, pop: 6 }, { res: [[300, 9, 1.3], [1500, 8, 2], [3300, 3, 1.2]], v: 1.35, rasp: 1, pop: 10 }];
const EVP = [1, .82, .95, 1.12, 1.25];
export const profile = (id = S.cur, eng = S.bikes[id]?.parts?.engine | 0, ex = S.bikes[id]?.parts?.exhaust | 0) => ({ e: SWAP[eng] || STOCK[id] || STOCK.sparrow, x: PIPE[ex] || PIPE[0], key: `${id}:${eng}:${ex}` });

/** One engine cycle as a wave: a sharp pulse with a short rebound for each firing; `soft` widens the pulses (throttle closed). */
function wave(e, soft) {
  const L = 4096, H = 360, s = new Float32Array(L), a = (soft ? .022 : .009) * 4 / Math.max(2, e.fire.length);
  e.fire.forEach((deg, i) => { const at = deg / 720; for (let j = 0; j < L; j++) { let d = j / L - at; if (d < 0) d += 1; const x = d / a; s[j] += e.w[i] * (x < 12 ? x * Math.exp(1 - x) - .5 * (x / 3) * Math.exp(1 - x / 3) * (soft ? .5 : .8) : 0); } });
  const re = new Float32Array(H + 1), im = new Float32Array(H + 1);
  for (let k = 1; k <= H; k++) { let c = 0, d = 0; for (let j = 0; j < L; j += 2) { const p = 6.283185 * k * j / L; c += s[j] * Math.cos(p); d += s[j] * Math.sin(p); } re[k] = c / L; im[k] = d / L; }
  return A.createPeriodicWave(re, im);
}
function build() {
  const g = v => { const n = A.createGain(); n.gain.value = v; return n; }, len = A.sampleRate * 2, b = A.createBuffer(1, len, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const noise = (type, f, q, v, to = N.master) => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; const F = A.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const G = g(v); s.connect(F).connect(G).connect(to); s.start(); return { F, G }; };
  N.buf = b; N.master = g(0); const c = A.createDynamicsCompressor(); N.mf = A.createBiquadFilter(); N.mf.type = 'lowpass'; N.mf.frequency.value = 20000; N.master.connect(N.mf).connect(c).connect(A.destination);
  // petrol: two pulse oscillators (throttle open / closed) -> drive -> exhaust resonances -> tone -> cut the lows small speakers can't play
  N.eng = g(0); N.drive = g(1); const sh = A.createWaveShaper(), cu = new Float32Array(1025); for (let i = 0; i < 1025; i++) cu[i] = Math.tanh((i / 512 - 1) * 2.2); sh.curve = cu;
  N.res = [0, 1, 2].map(() => { const f = A.createBiquadFilter(); f.type = 'peaking'; return f; }); N.tone = A.createBiquadFilter(); N.tone.type = 'lowpass'; N.tone.Q.value = .7; const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 85; hp.Q.value = .6;
  N.drive.connect(sh).connect(N.res[0]).connect(N.res[1]).connect(N.res[2]).connect(N.tone).connect(hp).connect(N.eng).connect(N.master);
  N.on = A.createOscillator(); N.off = A.createOscillator(); N.gOn = g(0); N.gOff = g(0); N.on.connect(N.gOn).connect(N.drive); N.off.connect(N.gOff).connect(N.drive);
  // rasp: noise opened and closed by each firing pulse
  N.rasp = g(0); N.raspD = g(0); N.on.connect(N.raspD).connect(N.rasp.gain); noise('bandpass', 1900, .9, 1, N.rasp); N.rasp.connect(hp);
  N.mech = noise('bandpass', 2600, 1.4, 0, hp); // valve train and chain: a quiet steady layer the small speakers can play
  N.on.start(); N.off.start();
  // electric: the old whine
  N.lp = A.createBiquadFilter(); N.lp.type = 'lowpass'; N.lp.Q.value = 2; N.lp.frequency.value = 5200; N.ev = g(0); N.lp.connect(N.ev).connect(N.master);
  N.osc = [['sawtooth', 1, .05], ['triangle', 3.01, .34]].map(([t, m, v]) => { const o = A.createOscillator(); o.type = t; const G = g(v); o.connect(G).connect(N.lp); o.start(); return { o, m }; });
  N.wind = noise('bandpass', 500, .5, 0); N.rain = noise('highpass', 3800, .3, 0); N.key = ''; N.thr = 1; N.rpm = 0; N.cut = 0;
}
export function startAudio() { if (A) { A.resume?.(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } build(); }
/** for tests: run the same sound on a given (offline) audio context */
export function attach(ctx) { A = ctx; N = {}; build(); return N; }

export function sound({ on, rpm, thr, kmh, ev, rain, boost, eng = 0 }) {
  if (!A) return; const t = A.currentTime, k = .05; eng = Math.min(4, Math.max(0, eng | 0)); rpm = Math.min(1.1, Math.max(0, rpm || 0)); N.master.gain.setTargetAtTime(on ? .5 : 0, t, .12);
  if (ev) {
    N.gOn.gain.setTargetAtTime(0, t, k); N.gOff.gain.setTargetAtTime(0, t, k); N.raspD.gain.setTargetAtTime(0, t, k); N.mech.G.gain.setTargetAtTime(0, t, k);
    const f = (180 + kmh * 5.2) * EVP[eng]; N.osc.forEach(q => q.o.frequency.setTargetAtTime(f * q.m, t, k)); N.ev.gain.setTargetAtTime(.1 * (.45 + thr * .55), t, k);
  } else {
    N.ev.gain.setTargetAtTime(0, t, k); const P = profile(undefined, eng);
    if (P.key !== N.key) { N.key = P.key; N.on.setPeriodicWave(wave(P.e, 0)); N.off.setPeriodicWave(wave(P.e, 1)); P.x.res.forEach(([f, gdb, q], i) => { N.res[i].frequency.value = f; N.res[i].gain.value = gdb; N.res[i].Q.value = q; }); }
    const e = P.e, x = P.x, idle = 1 - Math.min(1, rpm / .3);
    // lumpy idle: the beat wanders a little from one moment to the next
    const lump = 1 + (Math.random() - .5) * .09 * idle * idle, rev = (e.idle + rpm * (e.red - e.idle)) * lump, f = rev / 120;
    N.on.frequency.setTargetAtTime(f, t, .03); N.off.frequency.setTargetAtTime(f, t, .03);
    // a quick drop in revs with the throttle open is a gear change: cut the drive for a moment
    if (thr > .5 && N.rpm - rpm > .08) N.cut = t + .07; const cut = t < N.cut ? .25 : 1;
    // closing the throttle at speed: pops and burble from the pipe
    if (thr < .5 && N.thr >= .5 && rpm > .4) for (let i = 0; i < x.pop; i++) burst(700 + Math.random() * 900, 300, .05 + Math.random() * .05, .25 + Math.random() * .3 * x.v, 'bandpass', 0, .05 + Math.random() * .75);
    N.thr = thr; N.rpm = rpm;
    const th = Math.max(thr, idle * .35), load = th * (.6 + rpm * .4);
    N.gOn.gain.setTargetAtTime(th * cut, t, k); N.gOff.gain.setTargetAtTime((1 - th) * .9 + .1, t, k);
    N.drive.gain.setTargetAtTime(1.2 + load * 2.6 + boost * .8, t, k); N.raspD.gain.setTargetAtTime(.05 * x.rasp * (load + idle * 1.4), t, k); N.mech.G.gain.setTargetAtTime(.03 + rpm * .03, t, k);
    N.tone.frequency.setTargetAtTime((1300 + rpm * 2000 + th * 2600) * (.85 + x.v * .15) + boost * 1200, t, k);
    N.eng.gain.setTargetAtTime(.2 * x.v * (.55 + th * .45) * (.8 + rpm * .2), t, k);
  }
  // wind stays well under the engine and only builds at high speed
  N.wind.F.frequency.setTargetAtTime(300 + kmh * 4, t, .1); N.wind.G.gain.setTargetAtTime(Math.min(.25, (kmh / 330) ** 2.4 * .24) + boost * .04, t, .1); N.rain.G.gain.setTargetAtTime(rain * .03, t, .3);
}
function burst(f0, f1, dur, v, type = 'bandpass', pan = 0, later = 0) { if (!A) return; const t = A.currentTime + later, s = A.createBufferSource(), F = A.createBiquadFilter(), G = A.createGain(), P = A.createStereoPanner?.(); s.buffer = N.buf; F.type = type; F.Q.value = 1; F.frequency.setValueAtTime(f0, t); F.frequency.exponentialRampToValueAtTime(f1, t + dur); G.gain.setValueAtTime(.0001, t); G.gain.exponentialRampToValueAtTime(v, t + dur * .25); G.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(F).connect(G); if (P) { P.pan.value = pan; G.connect(P).connect(N.master); } else G.connect(N.master); s.start(t, Math.random()); s.stop(t + dur + .05); }
/** muffle everything, as if heard through a helmet after a fall */
export function muffle(on) { if (A && N.mf) N.mf.frequency.setTargetAtTime(on ? 520 : 20000, A.currentTime, on ? .08 : .4); }
export const scrape = () => burst(3400, 900, 1.6, .5, 'bandpass');
export const whoosh = (pan, v) => burst(1300, 260, .42, v, 'bandpass', pan), thud = () => burst(900, 60, .8, 1.6, 'lowpass');
export function ping(f = 880) { if (!A) return; const t = A.currentTime, o = A.createOscillator(), G = A.createGain(); o.type = 'sine'; o.frequency.value = f; G.gain.setValueAtTime(.16, t); G.gain.exponentialRampToValueAtTime(.0001, t + .25); o.connect(G).connect(N.master); o.start(); o.stop(t + .3); }
