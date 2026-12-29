// Building tools for the skate cities: flat pieces with real-size textures, gathered into a few big meshes, plus the list of
// what a skateboard can hit, stand on and grind.
import * as T from 'three';
import { L, TILE } from './mats.js';
import { rng } from '../core.js';
export { L, rng };
const FACE = { E: [[0, 0, -1], [1, 0, 0]], W: [[0, 0, 1], [-1, 0, 0]], S: [[1, 0, 0], [0, 0, 1]], N: [[-1, 0, 0], [0, 0, -1]] }; // which way a front looks: E = +x, W = -x, S = +z, N = -z
const hexc = new Map(), rgb = c => { if (Array.isArray(c)) return c; let v = hexc.get(c); if (!v) hexc.set(c, v = [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]); return v; };
export const tone = (c, k) => rgb(c).map(v => Math.min(1, v * k));
class Pack { constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.i = []; } }
export class Kit {
  constructor(len) { this.len = len; this.packs = new Map(); this.boxes = []; this.ramps = []; this.rails = []; this.trees = []; this.cars = []; this.key = 'x'; this.hi = 1; this.T = null; this.home(); }
  /** pieces that follow go into this mesh; hi 1 = the full version, 0 = the light one for far away */
  into(key, hi = 1) { this.key = key + (hi ? '' : '~'); this.hi = hi; return this; }
  home() { this.X = [1, 0, 0]; this.Z = [0, 0, 1]; this.O = [0, 0, 0]; return this; }
  /** stand at x, y, z looking `face`: from here on x runs along the front, z comes out of it */
  at(face, x, y, z) { [this.X, this.Z] = FACE[face]; this.O = [x, y, z]; return this; }
  w(p) { const { X, Z, O } = this; return [O[0] + X[0] * p[0] + Z[0] * p[2], O[1] + p[1], O[2] + X[2] * p[0] + Z[2] * p[2]]; }
  dir(n) { const { X, Z } = this; return [X[0] * n[0] + Z[0] * n[2], n[1], X[2] * n[0] + Z[2] * n[2]]; }
  pack() { let k = this.packs.get(this.key); if (!k) this.packs.set(this.key, k = new Pack()); return k; }
  /** four corners, anticlockwise seen from outside. m: {k surface, c tint, r roughness, m metal, f special, ao, uv own picture place} */
  quad(a, b, c, d, m, uv) {
    const P = this.pack(), at = P.p.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1; for (let i = 0; i < 3; i++) n[i] /= l; const N = m.n || this.dir(n), k = m.k ?? 0, t = TILE[k], C = rgb(m.c ?? 0xffffff), q = [a, b, c, d], ax = Math.abs(n[1]) > .7 ? 1 : Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2, s = m.s || 1, ou = m.ou || 0, ov = m.ov || 0;
    q.forEach((p, i) => { P.p.push(...this.w(p)); P.n.push(...(m.ns ? this.dir(m.ns[i]) : N)); let u = ax === 1 ? [p[0], -p[2]] : ax === 0 ? [-p[2] * Math.sign(n[0]), p[1]] : [p[0] * Math.sign(n[2] || 1), p[1]]; if (m.rot) u = [u[1], u[0]]; if (uv) P.u.push(...uv[i]); else P.u.push((u[0] / s + ou) / t[0], (u[1] / s + ov) / t[1]); const o = Array.isArray(m.ao) ? m.ao[i] : m.ao ?? 1; P.c.push(C[0], C[1], C[2], m.f === 1 || m.f === 2 ? C[3] : o); P.m.push(k, (m.r ?? .8) * 255, (m.m ?? 0) * 255, m.f ?? 0); });
    P.i.push(at, at + 1, at + 2, at, at + 2, at + 3); return this;
  }
  /** box from corner to corner. skip: letters of faces left out (l r b t f k = left right bottom top front back) */
  box(x0, x1, y0, y1, z0, z1, m, skip = 'b') {
    const h = (f, a, b, c, d) => { if (!skip.includes(f)) this.quad(a, b, c, d, m); };
    h('f', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); h('k', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); h('l', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); h('r', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); h('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); h('b', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return this;
  }
  flat(x0, x1, z0, z1, y, m) { return this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], m); }
  /** a box whose edges are cut at a slant, for stone and curbs: catches the light like real edges */
  block(x0, x1, y0, y1, z0, z1, m, e = .015) { this.box(x0, x1, y0, y1 - e, z0, z1, m, 'bt'); const M = { ...m, c: tone(m.c ?? 0xffffff, 1.06) }; this.flat(x0 + e, x1 - e, z0 + e, z1 - e, y1, m); const a = y1 - e; this.quad([x0, a, z1], [x1, a, z1], [x1 - e, y1, z1 - e], [x0 + e, y1, z1 - e], M).quad([x1, a, z0], [x0, a, z0], [x0 + e, y1, z0 + e], [x1 - e, y1, z0 + e], M).quad([x0, a, z0], [x0, a, z1], [x0 + e, y1, z1 - e], [x0 + e, y1, z0 + e], M).quad([x1, a, z1], [x1, a, z0], [x1 - e, y1, z0 + e], [x1 - e, y1, z1 - e], M); return this; }
  /** round bar between two points, radius r (to r2) */
  rod(a, b, r, m, n = 8, r2 = r, cap = 0) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, z = d.map(v => v / l), u = Math.abs(z[1]) < .9 ? [0, 1, 0] : [1, 0, 0], x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]], xl = Math.hypot(...x); for (let i = 0; i < 3; i++) x[i] /= xl; const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], ring = (p, q, i) => { const g = i / n * 6.28318, c = Math.cos(g), s = Math.sin(g), N = [0, 1, 2].map(k => x[k] * c + y[k] * s); return [[0, 1, 2].map(k => p[k] + N[k] * q), N]; }; for (let i = 0; i < n; i++) { const [A, na] = ring(a, r, i), [B, nb] = ring(a, r, i + 1), [C, nc] = ring(b, r2, i + 1), [D, nd] = ring(b, r2, i); this.quad(A, B, C, D, { ...m, ns: [na, nb, nc, nd] }, [[i / n * 6.28 * r / .6, 0], [(i + 1) / n * 6.28 * r / .6, 0], [(i + 1) / n * 6.28 * r2 / .6, l], [i / n * 6.28 * r2 / .6, l]]); if (cap) this.quad(b, D, C, b, { ...m, n: this.dir(z) }); } return this; }
  /** smooth bent bar through points */
  tube(pts, r, m = { k: 0, c: 0x191b1e, r: .5 }, n = 14) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'centripetal'), P = c.getPoints(this.hi ? n : 5); for (let i = 0; i < P.length - 1; i++) this.rod(P[i].toArray(), P[i + 1].toArray(), r, m, this.hi ? 7 : 4); return this; }
  /** wall 0..w wide from y0 to y1 with openings [x, y, width, height] left out */
  wall(w, y0, y1, holes, m, z = 0, x0 = 0) {
    const xs = [...new Set([x0, x0 + w, ...holes.flatMap(h => [h[0], h[0] + h[2]])])].sort((a, b) => a - b), ys = [...new Set([y0, y1, ...holes.flatMap(h => [h[1], h[1] + h[3]])])].filter(y => y >= y0 && y <= y1).sort((a, b) => a - b);
    for (let j = 0; j < ys.length - 1; j++) { let run = null; const flush = e => { if (run !== null) { this.quad([run, ys[j], z], [e, ys[j], z], [e, ys[j + 1], z], [run, ys[j + 1], z], m); run = null; } }; for (let i = 0; i < xs.length - 1; i++) { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2, open = holes.some(h => cx > h[0] && cx < h[0] + h[2] && cy > h[1] && cy < h[1] + h[3]); if (open) flush(xs[i]); else run ??= xs[i]; } flush(x0 + w); } return this;
  }
  /** glass with a room behind it. shop: 1 for a shop window */
  glass(x, y, w, h, z, id, shop = 0) { return this.quad([x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], { f: shop ? 2 : 1, c: [(id * 37 % 255) / 255, (id * 91 % 255) / 255, w / 8, h / 8], r: .05 }, [[0, 0], [w, 0], [w, h], [0, h]]); }
  // ---- what the board meets (places in the city, not in the local frame) ----
  solid(x0, x1, y0, y1, z0, z1, o = {}) { const a = this.w([x0, y0, z0]), b = this.w([x1, y1, z1]); this.boxes.push({ x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: a[1], y1: b[1], z0: Math.min(a[2], b[2]), z1: Math.max(a[2], b[2]), ...o }); if (o.grind) { const B = this.boxes.at(-1), y = B.y1, long = B.x1 - B.x0 > B.z1 - B.z0; if (long) this.rails.push({ a: [B.x0, y, B.z0], b: [B.x1, y, B.z0], ledge: 1, out: [0, -1] }, { a: [B.x0, y, B.z1], b: [B.x1, y, B.z1], ledge: 1, out: [0, 1] }); else this.rails.push({ a: [B.x0, y, B.z0], b: [B.x0, y, B.z1], ledge: 1, out: [-1, 0] }, { a: [B.x1, y, B.z0], b: [B.x1, y, B.z1], ledge: 1, out: [1, 0] }); } return this; }
  /** slope: height ya at its low-coordinate end, yb at the other, along 'x' or 'z' (of the city) */
  slope(x0, x1, z0, z1, ya, yb, ax) { this.ramps.push({ x0, x1, z0, z1, ya, yb, ax }); return this; }
  rail(a, b, o = {}) { this.rails.push({ a: this.w(a), b: this.w(b), ...o }); return this; }
  geometry(key) {
    const P = this.packs.get(key); if (!P) return null; const n = P.p.length / 3, g = new T.BufferGeometry(), u8 = (a, k) => { const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.max(0, Math.min(255, a[i] * k + .5)); return o; }, nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nn[i * 4 + k] = Math.round(P.n[i * 3 + k] * 127);
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P.p), 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.u), 2)); g.setAttribute('tint', new T.BufferAttribute(u8(P.c, 255), 4, true)); g.setAttribute('mat', new T.BufferAttribute(u8(P.m, 1), 4, true)); g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(P.i) : new Uint16Array(P.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  /** how much open air each corner sees: the city as small cubes, looked at from every corner in ten directions */
  shade(keys, h = .22) {
    const Ps = keys.map(k => this.packs.get(k)).filter(Boolean); if (!Ps.length) return; const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const P of Ps) for (let i = 0; i < P.p.length; i++) { const k = i % 3, v = P.p[i]; if (v < a[k]) a[k] = v; if (v > b[k]) b[k] = v; } b[1] = Math.min(b[1], 16); a[1] = Math.max(a[1], -.2); for (let k = 0; k < 3; k++) a[k] -= h; const S = b.map((v, k) => Math.ceil((v - a[k]) / h) + 2), V = new Uint8Array(S[0] * S[1] * S[2]), ix = (x, y, z) => { const i = (x - a[0]) / h | 0, j = (y - a[1]) / h | 0, k = (z - a[2]) / h | 0; return i < 0 || j < 0 || k < 0 || i >= S[0] || j >= S[1] || k >= S[2] ? -1 : (k * S[1] + j) * S[0] + i; };
    for (const P of Ps) for (let q = 0; q < P.i.length; q += 6) { const A = P.i[q] * 3, B = P.i[q + 1] * 3, D = P.i[q + 5] * 3, p = P.p, e = Math.hypot(p[B] - p[A], p[B + 1] - p[A + 1], p[B + 2] - p[A + 2]), f = Math.hypot(p[D] - p[A], p[D + 1] - p[A + 1], p[D + 2] - p[A + 2]); if (e * f < .02 || p[A + 1] > 16 && p[D + 1] > 16) continue; const nu = Math.min(400, Math.ceil(e / h * 1.2)), nv = Math.min(400, Math.ceil(f / h * 1.2)); for (let u = 0; u <= nu; u++) for (let v = 0; v <= nv; v++) { const s = u / nu, t = v / nv, w = 1 - s - t, k = ix(p[A] * w + p[B] * s + p[D] * t, p[A + 1] * w + p[B + 1] * s + p[D + 1] * t, p[A + 2] * w + p[B + 2] * s + p[D + 2] * t); if (k >= 0) V[k] = 1; } }
    const dirs = Array.from({ length: 14 }, (_, i) => { const y = 1 - (i + .5) / 7, r = Math.sqrt(1 - y * y), g = i * 2.39996; return [Math.cos(g) * r, y, Math.sin(g) * r]; }), ST = [1.2, 2.4, 4, 6.5, 10];
    for (const P of Ps) { const seen = new Map(); for (let i = 0, c = 3; i < P.p.length; i += 3, c += 4) { if (P.m[c] === 1 || P.m[c] === 2 || P.p[i + 1] > 15) continue; const nx = P.n[i], ny = P.n[i + 1], nz = P.n[i + 2], x = P.p[i] + nx * h * 1.5, y = P.p[i + 1] + ny * h * 1.5, z = P.p[i + 2] + nz * h * 1.5; if (ny > .7 && P.p[i + 1] < 1.6) continue; const key = ((x * 8 | 0) * 73856093) ^ ((y * 8 | 0) * 19349663) ^ ((z * 8 | 0) * 83492791) ^ ((nx * 3 + ny * 5 + nz * 7) * 7 | 0); let o = seen.get(key); if (o === undefined) { let oc = 0, W = 0; for (const d of dirs) { const w = d[0] * nx + d[1] * ny + d[2] * nz; if (w < .15) continue; W += w; for (let k = 0; k < 5; k++) { const v = ix(x + d[0] * h * ST[k], y + d[1] * h * ST[k], z + d[2] * h * ST[k]); if (v >= 0 && V[v]) { oc += w * (1 - ST[k] / 14); break; } } } o = Math.max(.35, 1 - oc / (W || 1) * .75); seen.set(key, o); } P.c[c] *= o; } }
  }
}
