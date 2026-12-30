// The breaking wave. Its shape, the path of the water and the light inside the tube come from solving the water equations
// ahead of time (one table per kind of wave). Here the table is opened, laid along the crest so the wave peels, and read
// by both the picture and the board physics, so the two always agree.
// Directions: x along the crest, the way the surfer rides; y up; s towards the beach. Everything travels with the wave.
import * as T from 'three';
export const M = 176, DT = .1, G = 9.81; // points across the wave after smoothing; seconds (scaled) between rows
const b64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
/** smooth curve through points (xs, ys) read at each of `at` (both rising) */
function spline(xs, ys, at) {
  const n = xs.length, m = new Float64Array(n), d = new Float64Array(n), c = new Float64Array(n), o = new Float64Array(at.length); // natural cubic
  for (let i = 1; i < n - 1; i++) { const a = xs[i] - xs[i - 1], b = xs[i + 1] - xs[i], k = 6 * ((ys[i + 1] - ys[i]) / b - (ys[i] - ys[i - 1]) / a), q = 2 * (a + b) - a * c[i - 1]; c[i] = b / q; d[i] = (k - a * d[i - 1]) / q; }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  for (let j = 0, i = 0; j < at.length; j++) { const x = at[j]; while (i < n - 2 && x > xs[i + 1]) i++; const h = xs[i + 1] - xs[i], a = (xs[i + 1] - x) / h, b = 1 - a; o[j] = a * ys[i] + b * ys[i + 1] + ((a * a * a - a) * m[i] + (b * b * b - b) * m[i + 1]) * h * h / 6; }
  return o;
}
// slow random changes along the crest: when each stretch breaks, and how tall it is. Repeats every 2048 m.
export const NX = 256, NSTEP = 8, PERIOD = NX * NSTEP, vary = new Float32Array(NX * 4);
{ let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, k = [[], [], [], []]; for (let c = 0; c < 4; c++) for (let i = 0; i < NX; i++) k[c].push(r() * 2 - 1); for (let c = 0; c < 4; c++) for (let i = 0; i < NX; i++) vary[i * 4 + c] = (k[c][(i + NX - 1) % NX] + 2 * k[c][i] + k[c][(i + 1) % NX]) / 3; }
export function varyAt(x, c) { x = x / NSTEP; const i = Math.floor(x), f = sm(x - i), a = ((i % NX) + NX) % NX, b = (a + 1) % NX; return vary[a * 4 + c] * (1 - f) + vary[b * 4 + c] * f; }

export class Wave {
  /** spill: a mushy wave whose crest tumbles down the face instead of throwing a lip */
  constructor(d, spill = 0, back = [9, 13]) {
    const raw = b64(d.data), n = d.m * d.k, dv = new DataView(raw.buffer), i16 = (o, s) => Float64Array.from({ length: n }, (_, i) => dv.getInt16((o * n + i) * 2, true) * s), u8 = (o, a, b) => Float64Array.from({ length: n }, (_, i) => a + raw[n * 6 + o * n + i] / 255 * (b - a));
    const ch = [i16(0, .0008), i16(1, .0002), i16(2, .0008), u8(0, 0, Math.PI), u8(1, 0, Math.PI), u8(2, 0, 2), u8(3, -1, 4), u8(4, -2, 2)];
    this.c = d.c; this.td = spill ? .15 : d.td; this.spill = spill; this.t0 = d.ta; this.K = Math.floor((d.tc - d.ta) / DT) + 1; const K = this.K;
    const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / n), tt = [...lin(d.ta, 0, d.na), ...lin(0, d.td, d.nb), ...Array.from({ length: d.nc }, (_, i) => d.td + (d.tc - d.td) * i / (d.nc - 1))];
    const mi = Array.from({ length: d.m }, (_, i) => i), at = Float64Array.from({ length: M }, (_, i) => i * (d.m - 1) / (M - 1)), ta = Float64Array.from({ length: K }, (_, i) => d.ta + i * DT);
    const f = this.f = ch.map((a, c) => { const wide = new Float64Array(d.k * M), out = new Float32Array(K * M); for (let k = 0; k < d.k; k++) wide.set(spline(mi, a.subarray(k * d.m, (k + 1) * d.m), at), k * M); const col = new Float64Array(d.k); for (let i = 0; i < M; i++) { for (let k = 0; k < d.k; k++) col[k] = wide[k * M + i]; const r = spline(tt, col, ta); for (let k = 0; k < K; k++) out[k * M + i] = r[k]; } return out; });
    const sc = (M - 1) / (d.m - 1); this.inner = d.inner * sc; this.tip = d.tip * sc; this.crest = d.crest * sc;
    // light and thickness must stay in range after smoothing
    for (let i = 0; i < K * M; i++) { f[1][i] = Math.max(f[1][i], -.02); f[3][i] = cl(f[3][i], 0, Math.PI); f[4][i] = cl(f[4][i], 0, Math.PI); f[5][i] = Math.max(f[5][i], .004); }
    // the front of the broken wave stands on the flat water: no fold under its foot
    for (let k = 0; k < K; k++) { let w = spill ? cl((ta[k] + .5) / .5, 0, 1) : cl((ta[k] - d.td - .35) / .45, 0, 1); w = w * w * (3 - 2 * w); if (w <= 0) continue; let m = f[0][k * M + M - 1], y = f[1][k * M + M - 1]; const lean = spill ? .6 : .35, top = (() => { let b = 0; for (let i = 1; i < M; i++) if (f[1][k * M + i] > f[1][k * M + b] + 1e-5) b = i; return b; })(); for (let i = M - 2; i >= 0; i--) { const j = k * M + i, y0 = f[1][j], y1 = i < top ? Math.min(y, y0) : y0; m = Math.max(m + lean * Math.max(0, i < top ? y - y1 : 0), f[0][j]); y = y1; f[0][j] += (m - f[0][j]) * w; f[1][j] += (y1 - y0) * w; } }
    // far behind the crest the sea is level again (from back[0] to back[1] wave heights, and from back[2] to back[3] in front), so the next wave can take over without a step
    for (let i = 0; i < K * M; i++) { const e = cl((-f[0][i] - back[0]) / (back[1] - back[0]), 0, 1); if (e > 0) f[1][i] *= 1 - e * e * (3 - 2 * e); if (back[2]) { const g = cl((f[0][i] - back[2]) / (back[3] - back[2]), 0, 1); f[1][i] *= 1 - g * g * (3 - 2 * g); } }
    const A = new Float32Array(K * M * 4), B = new Float32Array(K * M * 4);
    for (let k = 0; k < K; k++) for (let i = 0; i < M; i++) { const j = k * M + i, a = k * M + Math.max(0, i - 1), b = k * M + Math.min(M - 1, i + 1); A.set([f[0][j], f[1][j], f[2][j], f[5][j]], j * 4); B.set([f[3][j], f[4][j], f[0][b] - f[0][a], f[1][b] - f[1][a]], j * 4); }
    const tex = (a, w, h) => { const t = new T.DataTexture(a, w, h, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; };
    this.A = tex(A, M, K); this.B = tex(B, M, K); this.N = tex(vary, NX, 1);
    // how the wave is laid out in metres and seconds; a beach sets these
    this.H = 2; this.power = 1; this.peel = 8; this.sect = .35; this.lump = .12; this.x = 0; this.adv = 0;
  }
  get ts() { return Math.sqrt(this.H / G); }
  /** speed towards the beach, m/s */
  get speed() { return this.c * Math.sqrt(G * this.H); }
  /** scaled time since the water at x went vertical: below 0 it is still a rising shoulder, past `td` the lip has landed */
  tau(x) { return ((this.x - x) / this.peel + varyAt(x, 0) * this.sect) / this.ts; }
  size(x, tau) { return this.H * (1 + varyAt(x, 1) * this.lump) * (1 - .42 * sm((-3 - tau) / 12)) * (1 - .5 * sm((tau - this.td - 3) / 14)); }
  /** one value of the table: channel c, at crest time tau and point u (0..M-1) */
  read(c, tau, u) { const a = this.f[c], k = cl((tau - this.t0) / DT, 0, this.K - 1.001), k0 = Math.floor(k), g = k - k0, v = cl(u, 0, M - 1.001), i = Math.floor(v), h = v - i, j = k0 * M + i; return (a[j] * (1 - h) + a[j + 1] * h) * (1 - g) + (a[j + M] * (1 - h) + a[j + M + 1] * h) * g; }
  /** the water surface at (x, u): position, and the direction of the surface across the wave */
  at(x, u, o = {}) { const t = this.tau(x), h = this.size(x, t); o.tau = t; o.h = h; o.s = this.read(0, t, u) * h; o.y = this.read(1, t, u) * h; return o; }
  /** is this place in the air, with a little room to spare? */
  dry(x, s, y, room = .18) { const o = {}; let c = 0, ps, py; for (let u = 0; u < M; u += 2) { this.at(x, u, o); if (u) { if ((py > y) !== (o.y > y)) { const at = ps + (o.s - ps) * (y - py) / (o.y - py); if (at > s) c++; } if (Math.hypot(o.s - s, o.y - y) < room) return false; } ps = o.s; py = o.y; } return y > room && c % 2 === 0; }
}
