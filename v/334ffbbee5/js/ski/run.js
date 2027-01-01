// The run: one long way down the mountain, from the summit to the village. Everything that has a shape is here, as plain sums:
// the slope, its bends and banks, the jumps and ramps of snow, rails, trees and rocks. The picture and the skis use the same numbers.
// s = metres down the run, d = metres to the right of its middle line; in the scene x is across, z = -s is downhill, y is up.
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
export const LEN = 2640;
// ---------- the slope from the side: metres down the run, how steep (degrees) ----------
const STEEP = [[-80, 2], [18, 3], [42, 17], [90, 25], [240, 27], [330, 21], [430, 24], [520, 17], [585, 14], [760, 15], [930, 14.5], [1120, 15], [1200, 19], [1290, 25], [1380, 21], [1500, 18], [1640, 21], [1760, 17], [1900, 20], [2010, 17], [2100, 14.5], [2300, 15], [2440, 13], [2510, 7], [2575, 1.5], [2800, 0]];
const table = (T, s) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < s) i++; const [a, u] = T[i], [b, v] = T[i + 1]; return mix(u, v, sm((s - a) / (b - a))); };
const Y = new Float32Array(2900); { let y = 0; for (let i = 0; i < Y.length; i++) { Y[i] = y; y -= Math.tan(table(STEEP, i - 100) * Math.PI / 180); } const end = Y[LEN + 100]; for (let i = 0; i < Y.length; i++) Y[i] += 14 - end; }
/** height of the run's middle line */
export const fall = s => { const u = cl(s + 100, 1, Y.length - 3), i = Math.floor(u), f = u - i, a = Y[i - 1], b = Y[i], c = Y[i + 1], e = Y[i + 2]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a))); };
export const TOP = fall(0);
/** the middle line swings from side to side; straight where the big jumps are */
const BEND = [[0, 0], [60, 0], [200, 26], [340, -14], [470, 10], [585, 0], [1130, 0], [1260, -30], [1400, 16], [1530, -18], [1660, 24], [1790, -10], [1900, 14], [2030, 0], [2900, 0]];
export const mid = s => table(BEND, s);
/** how wide the prepared snow is, to each side */
const WIDE = [[0, 15], [60, 20], [300, 24], [500, 20], [620, 21], [1100, 21], [1230, 15], [1420, 11], [1700, 10.5], [1900, 12], [2030, 20], [2420, 22], [2520, 34], [2700, 46]];
export const wide = s => table(WIDE, s);
/** 0 untouched snow, 1 rolled by the snowcat */
const ROLLED = [[0, 1], [40, 1], [90, .0], [500, 0], [560, 1], [1170, 1], [1250, .0], [1930, 0], [2010, 1], [2900, 1]];
export const rolled = s => table(ROLLED, s);
// ---------- noise ----------
const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); return mix(mix(h2(i, j), h2(i + 1, j), a), mix(h2(i, j + 1), h2(i + 1, j + 1), a), b) * 2 - 1; };
export const rnd = (seed = 1) => () => (seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 1831565813 | 0, ((seed ^ seed >>> 14) >>> 0) / 4294967296);
// ---------- jumps: a ramp cut by a snowcat, a flat top to clear, and a steeper landing ----------
/** H lip height, L ramp length, P how sharply it curves up, T flat top after the lip, W width of the ramp */
const SIZES = { s: { H: 1.5, L: 7.5, P: 1.9, T: 11, W: 6, D: 1.3 }, m: { H: 2.3, L: 11, P: 2.0, T: 17, W: 7, D: 2.0 }, l: { H: 3.0, L: 14, P: 2.05, T: 23, W: 8, D: 2.7 }, xl: { H: 4.1, L: 19, P: 2.1, T: 31, W: 9, D: 3.7 } };
const kick = (s, d, k, o = {}) => { const q = { ...SIZES[k], ...o }; return { k: 'kick', size: k, s, d, ...q, run: q.D * 6 + 9 }; };
/** soft shapes made by wind and shovels: a = how high, l = how long, w = how wide */
const lump = (s, d, a, l, w, o = {}) => ({ k: 'lump', s, d, a, l, w, ...o });
/** a wind lip: climbs gently and breaks off */
const lip = (s, d, H, L, W, o = {}) => ({ k: 'lip', s, d, H, L, W, ...o });
/** a ledge of rock under the snow: the ground falls away by H */
const cliff = (s, d, H, W, o = {}) => ({ k: 'cliff', s, d, H, W, ...o });
export const SHAPES = [
  // the summit: untouched snow, wind lips, two rock ledges
  lip(150, -9, 1.3, 9, 7), lip(205, 10, 1.6, 10, 8), cliff(262, -8, 3.4, 9), lip(318, 9, 1.8, 11, 8), cliff(392, 7, 4.6, 10), lip(455, -7, 1.7, 10, 9),
  // the park
  kick(598, -5.5, 's'), kick(598, 6.5, 'm'), lump(706, 0, 1.0, 9, 15), lump(724, 0, 1.0, 9, 15), lump(742, 0, 1.0, 9, 15), kick(812, -6, 'm'), kick(816, 7, 'l'), kick(992, 0, 'l', { W: 11 }), kick(1108, -8, 's', { T: 9 }), kick(1108, 8, 's', { T: 9 }),
  // the woods: natural lips between the trees, a dip to clear
  lip(1268, 5, 1.7, 10, 7), cliff(1330, -4, 3.8, 9), lip(1420, -5, 1.5, 9, 6), lip(1478, 5, 1.6, 9, 6), lump(1560, 0, 1.1, 8, 9), lump(1577, 0, 1.1, 8, 9), lip(1640, 3, 2.1, 12, 8), cliff(1725, 4, 3.0, 8), lip(1790, -4, 1.8, 10, 7), { k: 'dip', s: 1868, d: 0, H: 3.0, L: 13 },
  // above the village: the biggest jump last
  kick(2046, -7, 'm'), kick(2050, 7, 'l'), lump(2142, 0, 1.1, 10, 16), lump(2160, 0, 1.1, 10, 16), kick(2352, 0, 'xl', { W: 13 }),
];
for (const f of SHAPES) { f.x = mid(f.s) + f.d; f.a0 = f.s - (f.L ?? f.l ?? 14) - 1; f.a1 = f.k === 'kick' ? f.s + f.T + f.run + 1 : f.k === 'lump' ? f.s + f.l : f.k === 'lip' ? f.s + f.H * 5 + 1 : f.k === 'cliff' ? f.s + f.H * 9 : f.s + f.L * 2.2; f.hw = (f.W ?? f.w ?? 60) * .5 + (f.k === 'kick' ? f.D * 1.5 + 2.2 : f.k === 'dip' ? 40 : 5); }
const BINS = []; for (const f of SHAPES) for (let i = Math.floor((f.a0) / 16); i <= Math.floor(f.a1 / 16); i++) (BINS[i] ||= []).push(f);
export const near = s => BINS[Math.floor(s / 16)] || [];
/** how high the ramp itself is, u metres from its foot; its lip is at L */
export const ramp = (f, u) => f.H * (cl(u, 0, f.L) / f.L) ** f.P;
/** what one shape adds to the slope. solid: with the sharp-edged ramp, which has a model of its own in the picture */
function add(f, x, s, solid) {
  const u = s - f.s, v = x - f.x, a = Math.abs(v);
  if (f.k === 'lump') { const q = 1 - (u / f.l) ** 2, r = 1 - sm((a - f.w * .5) / 4); return q > 0 ? f.a * q * q * r : 0; }
  if (f.k === 'kick') {
    const w = f.W * .5, bank = r => { return Math.max(0, Math.min(1, 1 - (a - w) / (r + .5)) * r * .86 - .10); }; if (u <= 0) return u < -f.L ? 0 : solid && a <= w ? ramp(f, u + f.L) : bank(ramp(f, u + f.L));
    const e = u < f.T ? f.D - .10 * sm(u / f.T) * f.D : f.D * .90 * (1 - soft((u - f.T) / f.run)); const h = e * (1 - sm((a - w - .8) / (f.D * 1.35 + 1.2))); if (a <= w || u > 10) return h; const b = bank(f.H); return b + (h - b) * sm(u / 10); // beside the ramp the flat top begins gently, so nobody runs into a wall
  }
  if (f.k === 'lip') { const r = 1 - sm((a - f.W * .5 + 1.2) / 3.2); if (r <= 0) return 0; if (u <= 0) return u < -f.L ? 0 : f.H * ((u + f.L) / f.L) ** 2.1 * r; return -f.H * .16 * sm(u / .45) * (1 - sm((u - 2) / (f.H * 5 - 2))) * r + (u < .9 ? f.H * r * (1 - sm(u / .9)) : 0) * 1; }
  if (f.k === 'cliff') { const r = 1 - sm((a - f.W * .5) / 2.2), g = f.H * .42; if (r <= 0) return 0; if (u <= 0) return u < -14 ? 0 : g * sm((u + 14) / 14) * r; return ((u < .7 ? g * (1 - u / .7) : 0) - (f.H - g) * (u < .7 ? u / .7 : 1) * (1 - sm((u - 2) / (f.H * 8)))) * r; }
  if (f.k === 'dip') { if (u < -f.L) return 0; if (u <= 0) return 1.5 * ((u + f.L) / f.L) ** 2.1 * (1 - sm((a - 9) / 8)); const q = u < 8 ? sm(u / 1.6) : 1 - sm((u - 8) / 6.5); return (u < .8 ? 1.5 * (1 - u / .8) * (1 - sm((a - 9) / 8)) : 0) - f.H * q * (1 - sm((a - 34) / 20)); }
  return 0;
}
/** a landing is straight for most of its length and rounds off at both ends */
const soft = t => { t = cl(t, 0, 1); const e = .22; return t < e ? t * t / (2 * e) / (1 - e) : t > 1 - e ? 1 - (1 - t) ** 2 / (2 * e) / (1 - e) : (t - e / 2) / (1 - e); };
/** the bare slope, without jumps */
export function slope(x, s) {
  const d = x - mid(s), a = Math.abs(d), w = wide(s), o = sm((a - w) / 9), g = rolled(s), far = Math.max(0, a - w - 7), end = sm((s - 2440) / 90);
  let y = fall(s); y += (2.1 * sm((a - w + 2.5) / 9) + far * .10 + far * far * .0011) * (1 - end * .85);
  const k = mix(1, .18, g) * (1 - o) + o; y += noise(x / 41 + 3, s / 47) * (.25 + 1.9 * o) * mix(.5, 1, 1 - g * .5) * (1 - end * .8) + noise(x / 13.5, s / 15 + 9) * (.10 + .52 * o) * k + noise(x / 4.6 + 7, s / 5.1) * (.022 + .13 * o) * k; return y;
}
/** height of the snow. solid = what skis feel; otherwise what the ground mesh shows (the ramps are drawn by themselves) */
export function ground(x, s, solid = 1) { let y = slope(x, s); for (const f of near(s)) { if (s < f.a0 || s > f.a1 || Math.abs(x - f.x) > f.hw) continue; y += add(f, x, s, solid); } return y; }
/** which way the snow faces */
export function normal(x, s, out, e = .18) { const a = ground(x - e, s), b = ground(x + e, s), c = ground(x, s - e), f = ground(x, s + e); const nx = (a - b) / (2 * e), nz = (f - c) / (2 * e); const l = 1 / Math.hypot(nx, 1, nz); return out.set(nx * l, l, nz * l); }
// ---------- rails, boxes and logs: lines to slide along ----------
/** k rail (steel tube), box (wide, coloured top), log (a fallen tree); pts = [metres from s, height above the snow there, sideways] */
const rail = (k, s, d, pts, o = {}) => ({ k, s, d, pts, ...o });
export const RAILS = [
  rail('box', 676, -8, [[0, .45], [8, .45]], { c: 0 }), rail('rail', 676, 8, [[0, .55], [9, .55]], { c: 1 }),
  rail('rail', 900, -9, [[0, .6], [5, .6], [10, .35]], { c: 2 }), rail('box', 900, 0, [[0, .5], [10, .5]], { c: 3 }), rail('rail', 900, 9, [[0, .5], [4, 1.15], [8, 1.3], [12, 1.15], [16, .5]], { c: 1 }),
  rail('box', 934, -6, [[0, .5], [4, .5], [8, 1.0], [12, 1.0]], { c: 1 }), rail('rail', 934, 6, [[0, .7], [14, .7]], { c: 0 }),
  rail('log', 1302, 7, [[0, .5], [9, .8]]), rail('log', 1446, 1, [[0, .55], [11, .7]]), rail('log', 1606, -5, [[0, .5], [10, .9]]), rail('log', 1690, -5, [[0, .6], [12, .6]]), rail('log', 1826, 4, [[0, .6], [10, .8]]),
  rail('rail', 2206, -10, [[0, .6], [14, .6]], { c: 2 }), rail('box', 2206, 0, [[0, .55], [6, .55], [12, 1.1], [18, 1.1]], { c: 0 }), rail('rail', 2206, 10, [[0, .6], [5, 1.25], [10, 1.4], [15, 1.25], [20, .6]], { c: 3 }),
  rail('box', 2262, -6, [[0, .6], [16, .6]], { c: 2 }), rail('rail', 2262, 6, [[0, .8], [6, .8], [12, .4], [18, .4]], { c: 1 }),
];
for (const r of RAILS) { r.P = r.pts.map(([u, h, v = 0]) => { const s = r.s + u, x = mid(r.s) + r.d + v; return [x, slope(x, s) + h, s]; }); r.a = r.P[0][2]; r.b = r.P.at(-1)[2]; const n = r.P.length; for (let i = 1; i < n - 1; i++) void 0; }
/** place on a rail at s: [x, y, rise per metre] */
export function railAt(r, s) { const P = r.P; let i = 0; while (i < P.length - 2 && P[i + 1][2] < s) i++; const A = P[i], B = P[i + 1], t = (s - A[2]) / (B[2] - A[2]), g = (B[1] - A[1]) / (B[2] - A[2]); return [mix(A[0], B[0], t), mix(A[1], B[1], t), g]; }
// ---------- trees and rocks ----------
const WOOD = [[0, 0], [120, .02], [330, .10], [480, .25], [560, .55], [1120, .6], [1240, 1], [1960, 1], [2060, .6], [2440, .45], [2520, .2], [2700, .25]];
const clear = (x, s, r) => { for (const f of near(s).concat(near(s + 16), near(s - 16))) if (s > f.a0 - 6 && s < f.a1 + 6 && Math.abs(x - f.x) < (f.W ?? f.w ?? 30) * .5 + 3 + r) return false; for (const q of RAILS) if (s > q.a - 14 && s < q.b + 14 && Math.abs(x - q.P[0][0]) < 3.5) return false; return true; };
/** every tree: x, s, height, kind, turn. Close ones first decide where you can ski */
export function trees() {
  const r = rnd(41), out = [], put = (x, s, h) => out.push({ x, s, y: ground(x, s, 0), h, k: Math.floor(r() * 3), a: r() * 6.283, r: .16 + h * .012 });
  for (let s = 100; s < LEN + 70; s += 3.1) { const w = wide(s), t = table(WOOD, s), m = mid(s); for (const q of [-1, 1]) for (let b = 0; b < 15; b++) { const a = w + 3.5 + b * b * .62 + b * 2.6 + r() * (3 + b * 1.1), x = m + q * a, S = s + r() * 3.1, n = noise(x / 34 + 5, S / 34) * .5 + .5; if (r() > t * (.30 + .9 * n) * (b < 2 ? .6 : .85)) continue; if (a < 30 && !clear(x, S, 3)) continue; if (out.length > 40 && out.slice(-60).some(o => Math.hypot(o.x - x, o.s - S) < 2.6)) continue; put(x, S, 6.5 + 9 * r() * (.6 + .5 * n) + b * .18); } }
  // a few in the middle of the way, in the woods: you ski between them
  for (const [s, d] of [[1296, -7], [1392, 4.5], [1405, -8], [1436, 7.5], [1502, -2.5], [1524, 7], [1543, -7], [1600, 5.5], [1622, -1.5], [1672, 6], [1708, -7.5], [1752, -3], [1764, 6.5], [1812, .5], [1842, -7], [1922, -4.5], [1934, 6]]) { const x = mid(s) + d; if (clear(x, s, 1.5)) put(x, s, 9 + 5 * r()); }
  return out;
}
export function rocks() {
  const r = rnd(9), out = []; for (let s = 110; s < 2000; s += 11) { const open = s < 560 || s > 1230; for (const q of [-1, 1]) { if (r() > (open ? .55 : .18)) continue; const a = wide(s) + 4 + r() * r() * 46, S = s + r() * 11, x = mid(S) + q * a; if (!clear(x, S, 3)) continue; out.push({ x, s: S, y: ground(x, S, 0), r: .6 + 2.4 * r() ** 2, a: r() * 6.283, k: Math.floor(r() * 4) }); } }
  for (const f of SHAPES) if (f.k === 'cliff') for (let i = 0; i < 7; i++) { const v = (i / 6 - .5) * (f.W + 1.5); out.push({ x: f.x + v, s: f.s + .1, y: ground(f.x + v, f.s + 1.4, 0) + f.H * .30, r: f.H * (.36 + .12 * r()), a: r() * 6.283, k: i % 4, cliff: 1 }); } return out;
}
