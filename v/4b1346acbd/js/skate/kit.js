// Building with simple shapes: everything a street needs, gathered in pieces of the street that are drawn only near the skater.
import * as T from 'three';
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
export const M = { plain: 0, pave: 1, brick: 2, asphalt: 3, window: 4, leaf: 5, sign: 6, lampglass: 7, boards: 8, water: 9, metal: 10, grass: 11, paint: 12, block: 13 };
export const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** one lighter or darker colour */
export const tone = (h, k) => { const c = rgb(h).map(v => Math.max(0, Math.min(255, Math.round(v * k)))); return c[0] << 16 | c[1] << 8 | c[2]; };
export class Kit {
  constructor(size = 1e9) { this.size = size; this.bins = new Map(); this.n = 0; }
  bin(x, z = 0) { const k = this.size > 1e8 ? 0 : Math.floor(x / this.size) + (z < -44 ? 1e4 : 0); let b = this.bins.get(k); if (!b) this.bins.set(k, b = { p: [], n: [], c: [], m: [], i: [] }); return b; }
  /** four corners, counter-clockwise from outside; o: c colour, m material, r random 0..255, ao one number or four, uv [u0,v0,u1,v1] */
  q(a, b, c, d, o = {}) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...n) < 1e-9) n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...n) < 1e-9) n = [w[1] * v[2] - w[2] * v[1], w[2] * v[0] - w[0] * v[2], w[0] * v[1] - w[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
    const B = this.bin((a[0] + b[0] + c[0] + d[0]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4), s = B.p.length / 3, C = rgb(o.c ?? 0xffffff), uv = o.uv && [[o.uv[0], o.uv[1]], [o.uv[2], o.uv[1]], [o.uv[2], o.uv[3]], [o.uv[0], o.uv[3]]]; [a, b, c, d].forEach((p, i) => { B.p.push(...p); const N = o.ns ? o.ns[i] : n; B.n.push(...N); const ao = Math.round(255 * (Array.isArray(o.ao) ? o.ao[i] : o.ao ?? 1)); if (uv) B.c.push(uv[i][0] * 255, uv[i][1] * 255, o.k ?? 255, ao); else B.c.push(C[0], C[1], C[2], ao); B.m.push(o.m || 0, o.r || 0, 0, 0); }); B.i.push(s, s + 1, s + 2, s, s + 2, s + 3); this.n += 2; return this;
  }
  /** a box; no: faces left out (x X y Y z Z); a floor shade when it stands on something */
  box(x0, x1, y0, y1, z0, z1, o = {}, no = 'y') {
    const lo = o.foot ?? 1, S = { ...o, ao: [lo, lo, 1, 1].map(v => v * (Array.isArray(o.ao) ? 1 : o.ao ?? 1)) }, h = f => !no.includes(f);
    if (h('Z')) this.q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], S); if (h('z')) this.q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], S); if (h('X')) this.q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], S); if (h('x')) this.q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], S);
    const t = o.top ? { ...o, ...o.top } : o; if (h('Y')) this.q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], t); if (h('y')) this.q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], o); return this;
  }
  /** a box with worn, rounded-off edges, for things close to the camera */
  bev(x0, x1, y0, y1, z0, z1, o = {}, e = .02) {
    const X = [x0 + e, x1 - e], Y = y1 - e, Z = [z0 + e, z1 - e], lo = o.foot ?? .72, S = { ...o, ao: [lo, lo, 1, 1] }, w = { ...o, c: tone(o.c ?? 0xffffff, 1.12), ...(o.edge || {}) }, t = { ...o, ...(o.top || {}) };
    this.q([X[0], y0, z1], [X[1], y0, z1], [X[1], Y, z1], [X[0], Y, z1], S).q([X[1], y0, z0], [X[0], y0, z0], [X[0], Y, z0], [X[1], Y, z0], S).q([x1, y0, Z[1]], [x1, y0, Z[0]], [x1, Y, Z[0]], [x1, Y, Z[1]], S).q([x0, y0, Z[0]], [x0, y0, Z[1]], [x0, Y, Z[1]], [x0, Y, Z[0]], S).q([X[0], y1, Z[1]], [X[1], y1, Z[1]], [X[1], y1, Z[0]], [X[0], y1, Z[0]], t);
    this.q([X[0], Y, z1], [X[1], Y, z1], [X[1], y1, Z[1]], [X[0], y1, Z[1]], w).q([X[1], Y, z0], [X[0], Y, z0], [X[0], y1, Z[0]], [X[1], y1, Z[0]], w).q([x1, Y, Z[1]], [x1, Y, Z[0]], [X[1], y1, Z[0]], [X[1], y1, Z[1]], w).q([x0, Y, Z[0]], [x0, Y, Z[1]], [X[0], y1, Z[1]], [X[0], y1, Z[0]], w);
    for (const [xa, xb, za, zb, f] of [[x1, X[1], z1, Z[1], 1], [x1, X[1], z0, Z[0], 0], [x0, X[0], z0, Z[0], 1], [x0, X[0], z1, Z[1], 0]]) { const A = [xb, y0, za], B = [xa, y0, zb], C = [xa, Y, zb], D = [xb, Y, za], E = [xb, y1, zb], g = { ...w, ao: [lo, lo, 1, 1] }; f ? this.q(A, B, C, D, g).q(D, C, E, E, w) : this.q(B, A, D, C, g).q(C, D, E, E, w); } return this;
  }
  /** a round bar or a cone between two points */
  rod(a, b, r0, r1 = r0, o = {}, n = 8, caps = 1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, w = d.map(v => v / l), up = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nm = v => { const k = Math.hypot(...v) || 1; return v.map(x => x / k); }, u = nm(cr(up, w)), v = cr(w, u), at = (P, r, i) => { const t = i / n * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); return P.map((x, k) => x + (u[k] * c + v[k] * s) * r); }, nn = i => { const t = i / n * 2 * Math.PI; return u.map((x, k) => x * Math.cos(t) + v[k] * Math.sin(t)); };
    for (let i = 0; i < n; i++) { const N = [nn(i), nn(i + 1), nn(i + 1), nn(i)]; this.q(at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), at(b, r1, i), { ...o, ns: N }); if (caps && r1 > .001) this.q(b, at(b, r1, i), at(b, r1, i + 1), b, o); } return this;
  }
  /** turned on a lathe round a standing line: rows of [radius, height] */
  turn(x, z, rows, o = {}, n = 10) { for (let j = 0; j < rows.length - 1; j++) { const [r0, y0] = rows[j], [r1, y1] = rows[j + 1], sl = (r0 - r1) / (Math.abs(y1 - y0) + 1e-4), k = 1 / Math.hypot(1, sl), N = t => [Math.cos(t) * k, sl * k * Math.sign(y1 - y0 || 1), Math.sin(t) * k], P = (r, y, t) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; const flat = Math.abs(y1 - y0) < 1e-3; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI; this.q(P(r0, y0, b), P(r0, y0, a), P(r1, y1, a), P(r1, y1, b), { ...o, ...(rows[j][2] || {}), ns: flat ? undefined : [N(b), N(a), N(a), N(b)] }); } } return this; }
  /** a clump of leaves: a lumpy ball */
  blob(x, y, z, rx, ry, rz, o = {}, seed = 1, n = 9, m = 6) { const f = rng(Math.round(seed * 977 + x * 31)), a0 = f() * 7, wob = (a, b) => 1 + .16 * Math.sin(a * 3 + a0) * Math.sin(b * 2.3 + a0 * 2) + .10 * Math.sin(a * 5 + b * 4 + a0 * 3), P = (i, j) => { const a = i / n * 2 * Math.PI, b = j / m * Math.PI, k = wob(a * 1, b), s = Math.sin(b); return [x + Math.cos(a) * s * rx * k, y - Math.cos(b) * ry * k, z + Math.sin(a) * s * rz * k]; }, N = p => { const v = [(p[0] - x) / rx, (p[1] - y) / ry, (p[2] - z) / rz], l = Math.hypot(...v) || 1; return v.map(q => q / l); }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = [P(i + 1, j), P(i, j), P(i, j + 1), P(i + 1, j + 1)], ao = [j, j, j + 1, j + 1].map(q => .45 + .55 * q / m); this.q(...p, { m: M.leaf, ...o, ns: p.map(N), ao }); } return this; }
  /** hills on the horizon, one soft line */
  hills(x0, x1, z, h, c, seed = 1) { const n = Math.round((x1 - x0) / 6), y = x => h * (.55 + .25 * Math.sin(x * .021 + seed) + .14 * Math.sin(x * .053 + seed * 3) + .06 * Math.sin(x * .13 + seed * 5)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; this.q([a, -1, z], [b, -1, z], [b, y(b), z], [a, y(a), z], { c }); } return this; }
  geo(b) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(b.n.map(v => Math.round(v * 127))), 3, true)); g.setAttribute('col', new T.BufferAttribute(new Uint8Array(b.c.map(Math.round)), 4, true)); g.setAttribute('mt', new T.BufferAttribute(new Uint8Array(b.m), 4, true)); g.setIndex(b.p.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(b.i), 1) : new T.BufferAttribute(new Uint16Array(b.i), 1)); g.computeBoundingSphere(); return g; }
  one(mat) { const b = this.bins.values().next().value; return new T.Mesh(this.geo(b), mat); }
}
