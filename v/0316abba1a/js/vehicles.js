// Traffic. Every type is one merged mesh, drawn with instancing: a detailed version near the rider and a light one
// further away. Near cars get separate wheels that turn (one shared wheel mesh for all of them).
import { Geo } from './core.js';
import * as T from 'three';
const PAINT = { r: .26, m: .3, p: 1 }, GLASS = { c: 0x0a0d12, r: .16, m: .6, p: 8 }, BLK = { c: 0x0b0c0e, r: .62 }, TRIM = { c: 0x16181b, r: .35, m: .2 }, CHR = { c: 0xb8bec6, r: .24, m: 1 };
const RUB = { c: 0x111214, r: .82 }, LINER = { c: 0x050506, r: .95 }, LAMPH = { c: 0x1a1c20, r: .2, m: .7 };
// negative e: lamps the traffic shader lights per car (brake lamps, indicators); see uber mark in core.js
const RED = { c: 0xc4161c, r: .25 }, WHT = { c: 0xf0f0ec, r: .25 }, TAIL = { c: 0xff1206, e: -5 }, TAILD = { c: 0x5a0604, r: .1, e: -.35 }, HEAD = { c: 0xfff1d8, e: 7 }, DRL = { c: 0xe8f2ff, e: 3.5 }, AMB = { c: 0xff7a10, e: -1.4 }, PLATE = { c: 0xe9ecef, r: .5, e: .12 };
/** Join geometries made by Geo.done(); used so the dark liners behind the body don't darken its shading. */
function join(...gs) { const out = new T.BufferGeometry(); for (const k of ['aO', 'position', 'normal', 'aC', 'aM']) { const n = gs[0].attributes[k].itemSize, arr = new Float32Array(gs.reduce((a, g) => a + g.attributes[k].array.length, 0)); let o = 0; for (const g of gs) { arr.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(arr, n)); } return out; }
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** piecewise-linear profile through [z, value] points, smoothed */
const prof = pts => z => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [z0, a] = pts[i - 1], [z1, b] = pts[i]; return a + (b - a) * sm(0, 1, (z - z0) / (z1 - z0)); } return pts.at(-1)[1]; };

// Car shapes. Front is at -z. hl/hw: half length and width. top: centre line from bumper to bumper (hood, glass, roof, boot);
// belt: shoulder line; wheels: front and rear axle z and radius; pillars: z of the dark B and C posts; doors: z of door seams.
const CARS = {
  sedan: { hl: 2.35, hw: .91, R: .33, wz: [-1.45, 1.42], top: [[-2.35, .62], [-2.15, .8], [-1.2, .9], [-.55, 1.43], [.75, 1.45], [1.45, 1.02], [2.2, .97], [2.35, .78]], belt: [[-2.35, .6], [-2.1, .78], [-.6, .9], [1.6, .96], [2.35, .78]], pillars: [-.05, 1.2], doors: [-.62, .32, 1.18] },
  coupe: { hl: 2.25, hw: .93, R: .33, wz: [-1.38, 1.36], top: [[-2.25, .55], [-2.0, .72], [-1.0, .82], [-.25, 1.28], [.4, 1.3], [1.75, .95], [2.15, .92], [2.25, .74]], belt: [[-2.25, .55], [-1.95, .72], [-.4, .85], [1.6, .92], [2.25, .74]], pillars: [], doors: [-.45, .7] },
  taxi: null,
  suv: { hl: 2.38, hw: .96, R: .38, wz: [-1.48, 1.45], top: [[-2.38, .78], [-2.2, .98], [-1.25, 1.1], [-.62, 1.76], [1.95, 1.78], [2.3, 1.6], [2.38, 1.0]], belt: [[-2.38, .76], [-2.15, .96], [-.6, 1.12], [2.38, 1.16]], pillars: [-.02, 1.05, 2.15], doors: [-.65, .3, 1.15] },
  van: { hl: 2.45, hw: .94, R: .34, wz: [-1.6, 1.62], top: [[-2.45, .7], [-2.28, .9], [-1.75, 1.08], [-1.05, 1.82], [2.2, 1.86], [2.4, 1.7], [2.45, .95]], belt: [[-2.45, .7], [-2.2, .92], [-1.0, 1.08], [2.45, 1.12]], pillars: [-.25, .9, 2.2], doors: [-1.0, -.15, 1.3] },
  pickup: { hl: 2.7, hw: .97, R: .39, wz: [-1.7, 1.75], top: [[-2.7, .84], [-2.5, 1.05], [-1.45, 1.15], [-.85, 1.8], [.35, 1.81], [.42, 1.16], [2.6, 1.15], [2.7, 1.02]], belt: [[-2.7, .82], [-2.45, 1.04], [-.8, 1.15], [2.7, 1.15]], pillars: [-.2], doors: [-.84, .38], bed: [.45, 2.62] },
};
CARS.taxi = { ...CARS.sedan, sign: 1 };

function shell(G, C, n) {
  const T0 = prof(C.top), Bl = prof(C.belt), hl = C.hl, hw = C.hw, R = C.R;
  const W = z => hw * Math.pow(1 - Math.pow(Math.abs(z) / (hl + .02), 7), 1 / 7) * (z < 0 ? 1 - .05 * sm(.2, 1, -z / hl) : 1);
  const S = z => { let s = .3; for (const w of C.wz) { const d = z - w, a = R + .07; if (Math.abs(d) < a) s = Math.max(s, R + Math.sqrt(a * a - d * d) * .96); } return s; };
  const RW = z => W(z) * .78;
  const sec = z => { const t = T0(z), b = Math.min(Bl(z), t - .005), s = Math.min(S(z), b - .12), w = W(z), c = sm(.08, .26, t - b), rw = RW(z);
    const hood = [[w * .82, b + (t - b) * .55], [w * .5, t - (t - b) * .1], [w * .24, t - .008]], cab = [[rw + (w * .955 - rw) * .12, b + .04], [rw, t - .06], [rw * .82, t - .012]];
    const up = hood.map((h, i) => [h[0] + (cab[i][0] - h[0]) * c, h[1] + (cab[i][1] - h[1]) * c]);
    return { c, pts: [[w * .86, s], [w * .975, s + .05], [w, s + (b - s) * .42], [w * .99, b - .07], [w * .955, b], ...up, [0, t]] }; };
  const zs = []; for (let i = 0; i <= n; i++) { const u = i / n; zs.push(-hl + 2 * hl * (.5 - .5 * Math.cos(Math.PI * u))); }
  const S0 = zs.map(sec), Q = { paint: [], glass: [], trim: [] };
  const inPillar = z => (C.pillars || []).some(p => Math.abs(z - p) < .07), inBed = z => C.bed && z > C.bed[0] && z < C.bed[1];
  for (let i = 0; i < n; i++) {
    const A = S0[i].pts, B = S0[i + 1].pts, za = zs[i], zb = zs[i + 1], zm = (za + zb) / 2, cab = Math.min(S0[i].c, S0[i + 1].c), slope = Math.abs(T0(zb) - T0(za)) / (zb - za);
    for (let j = 0; j < A.length - 1; j++) {
      let k = 'paint';
      if (j === 5 && cab > .55) k = inPillar(zm) ? 'trim' : 'glass';
      if (j === 4 && cab > .55) k = 'trim';
      if (j >= 6 && cab > .3 && slope > .32) k = 'glass';
      if (j >= 5 && inBed(zm)) k = 'trim';
      for (const f of [1, -1]) { const q = [[A[j][0], A[j][1], za], [A[j + 1][0], A[j + 1][1], za], [B[j + 1][0], B[j + 1][1], zb], [B[j][0], B[j][1], zb]].map(p => [p[0] * f, p[1], p[2]]); Q[k].push(f > 0 ? q : q.reverse()); }
    }
  }
  const cap = (P, z, f) => { for (let j = 0; j < P.length - 1; j++) { const q = [[P[j][0], P[j][1], z], [P[j + 1][0], P[j + 1][1], z], [-P[j + 1][0], P[j + 1][1], z], [-P[j][0], P[j][1], z]]; Q.paint.push(f > 0 ? q : q.reverse()); } }; // end caps face outwards too (they were inside out: the rear looked see-through)
  cap(S0[0].pts, zs[0], -1); cap(S0[n].pts, zs[n], 1);
  for (const [k, M] of [['paint', PAINT], ['glass', GLASS], ['trim', TRIM]]) {
    if (!Q[k].length) continue; const map = new Map(), pos = [], idx = [], id = p => { const key = p.map(x => x.toFixed(4)).join(); if (!map.has(key)) { map.set(key, pos.length / 3); pos.push(...p); } return map.get(key); };
    for (const q of Q[k]) { const [a, b, c, d] = q.map(id); idx.push(a, b, c, a, c, d); } // faces point outwards (the old cars were inside out)
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(g, M);
  }
  return { W, S, Bl, T0 };
}

/** One wheel, radius 1, axis along x, outer face at +x. */
export function wheelGeo(detail = 1) {
  const G = new Geo(), s = detail ? 40 : 16;
  G.lathe([[.6, -.11], [.86, -.118], [.96, -.1], [1, -.055], [1, .055], [.96, .1], [.86, .118], [.66, .114]], RUB, [0, 0, 0], s);
  G.lathe([[.64, .1], [.66, .085], [.6, .07], [.2, .045], [.0, .05]], { c: 0x9aa1aa, r: .25, m: .9 }, [0, 0, 0], s);
  if (detail) { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; G.box(.035, .5, .09, .085, Math.cos(a) * .32, Math.sin(a) * .32, { c: 0xc3c9d0, r: .2, m: 1 }, a, 0, 0); }
    G.disc(.1, 0, 0, .14, .04, { c: 0x6d737b, r: .3, m: .9 }, 16); G.disc(.06, 0, 0, .58, .02, { c: 0x26282c, r: .4, m: .6 }, 24); }
  return G.done();
}

function car(kind, hi) {
  const C = CARS[kind], G = new Geo(), { W, S, Bl, T0 } = shell(G, C, hi ? 46 : 16), hl = C.hl, hw = C.hw, R = C.R;
  // arch liners and floor so nothing behind the body shows through (kept out of the shading pass)
  const L = new Geo(); for (const z of C.wz) L.disc(0, R, z, R + .06, hw * 2 - .36, LINER, hi ? 20 : 10);
  L.box(hw * 1.7, .04, hl * 2 - .5, 0, .27, 0, LINER);
  const bf = Bl(-hl + .15), br = Bl(hl - .15);
  for (const f of [1, -1]) {
    // headlights: dark housing, lit lens and a running-light strip
    const hx = f * W(-hl + .2) * .64, hy = Math.min(bf, T0(-hl + .15)) - .1;
    G.box(.4, .13, .16, hx, hy, -hl + .2, LAMPH).box(.3, .07, .04, hx, hy + .005, -hl + .1, HEAD);
    if (hi) G.box(.32, .018, .03, hx, hy - .06, -hl + .11, DRL).box(.1, .05, .03, f * W(-hl + .2) * .9, hy, -hl + .17, AMB);
    // tail lights
    const tx = f * W(hl - .15) * .66, ty = br - .1;
    G.box(.42, .12, .06, tx, ty, hl - .07, TAILD).box(.36, .05, .03, tx, ty + .02, hl - .04, TAIL);
    G.box(.16, .05, .03, f * W(hl - .15) * .86, ty - .045, hl - .05, AMB); // rear indicator, on near and far cars
    // mirrors on the doors
    const mz = C.pillars.length ? Math.min(...C.doors) + .12 : -.35, mw = W(mz);
    G.box(.05, .05, .05, f * (mw + .02), Bl(mz) + .05, mz, BLK).box(.16, .1, .08, f * (mw + .11), Bl(mz) + .08, mz, PAINT);
    if (hi) G.box(.012, .07, .06, f * (mw + .11), Bl(mz) + .08, mz + .041, { c: 0x223040, r: .05, m: 1 });
    // door seams and handles
    if (hi) for (const dz of C.doors) { const w = W(dz) + .003, s0 = S(dz) + .04, b0 = Bl(dz) - .02; G.box(.008, b0 - s0, .01, f * w, (s0 + b0) / 2, dz, LINER); }
    if (hi) for (let i = 0; i < C.doors.length - 1; i++) { const z = C.doors[i] + .35; G.box(.02, .025, .14, f * (W(z) + .008), Bl(z) - .11, z, CHR); }
    // sill trim
    if (hi) G.box(.02, .05, (C.wz[1] - C.wz[0]) - 2 * R - .2, f * (W(0) - .01), .34, (C.wz[0] + C.wz[1]) / 2, TRIM);
  }
  // bumpers, grille and plates
  G.box(W(-hl + .1) * 1.7, .14, .14, 0, .34, -hl + .06, BLK).box(W(hl - .1) * 1.7, .14, .12, 0, .36, hl - .05, BLK);
  G.box(W(-hl + .2) * .75, .12, .04, 0, Math.min(bf, T0(-hl + .15)) - .14, -hl + .1, { c: 0x07080a, r: .5 });
  if (hi) G.box(W(-hl + .2) * .75, .012, .045, 0, Math.min(bf, T0(-hl + .15)) - .12, -hl + .095, CHR);
  G.box(.42, .12, .02, 0, br - .3, hl + .005, PLATE); if (hi) G.box(.42, .11, .02, 0, .4, -hl - .005, PLATE);
  if (C.sign) G.box(.46, .14, .2, 0, T0(.3) + .07, .3, { c: 0xffc860, e: 3.2 });
  if (kind === 'coupe') G.box(1.5, .03, .22, 0, T0(hl - .2) + .06, hl - .2, PAINT);
  if (C.bed) { G.box(hw * 1.7, .5, C.bed[1] - C.bed[0], 0, Bl(1) - .26, (C.bed[0] + C.bed[1]) / 2, LINER); if (hi) G.box(.05, .5, .05, hw * .86, Bl(1) - .25, C.bed[0], TRIM).box(.05, .5, .05, -hw * .86, Bl(1) - .25, C.bed[0], TRIM); }
  if (!hi) for (const z of C.wz) for (const f of [1, -1]) G.disc(f * (hw - .14), R, z, R, .22, RUB, 12).disc(f * (hw - .03), R, z, R * .62, .02, { c: 0x9aa1aa, r: .3, m: .8 }, 10);
  return join(G.done(hi ? .09 : 0), L.done());
}

function truck(neon, hi) {
  const G = new Geo(), N = { c: 0xff2f5a, e: 5 }, box = neon ? { c: 0x15161c, r: .55, m: .1 } : { c: 0xd9d5cb, r: .55, m: .1 };
  // cab: rounded nose and a tall glass front
  G.loft([[-4.25, 1.35, .3, .55, 3, 0], [-4.15, 1.45, 1.1, .95, 5], [-3.7, 1.75, 1.18, 1.3, 6], [-2.65, 1.75, 1.18, 1.3, 6], [-2.6, 1.75, 1.1, 1.2, 6]], PAINT, hi ? 14 : 12);
  G.box(2.2, .75, .05, 0, 2.55, -4.0, GLASS, -.12).box(2.32, .3, .12, 0, 1.0, -4.22, BLK).box(1.5, .45, .05, 0, 1.45, -4.24, { c: 0x0c0d0f, r: .4, m: .5 });
  for (const f of [1, -1]) { G.box(.05, .5, .9, f * 1.19, 2.3, -3.35, GLASS); G.box(.3, .16, .1, f * .85, 1.05, -4.25, HEAD); G.box(.06, .5, .2, f * 1.38, 2.25, -3.9, BLK).rod([f * 1.18, 2.2, -3.8], [f * 1.36, 2.25, -3.85], .02, CHR); }
  G.box(2.45, 2.75, 6.5, 0, 2.3, .95, box); G.box(2.2, .22, 8, 0, .72, .1, BLK);
  if (neon) { for (const x of [1.24, -1.24]) { G.box(.05, .05, 6.5, x, 3.66, .95, N); G.box(.05, .05, 6.5, x, .95, .95, N); G.box(.05, 2.75, .05, x, 2.3, 4.2, N); } G.box(2.45, .05, .05, 0, 3.66, 4.21, N); G.box(2.45, .05, .05, 0, .95, 4.21, N);
    for (let i = 0; i < 3; i++) G.box(.9 - i * .22, .07, .03, 0, 2.6 - i * .24, 4.22, { c: 0xff2f5a, e: 3 }); }
  else { G.box(2.46, .5, 6.52, 0, 2.25, .95, PAINT); for (let i = 0; i < 6; i++) G.box(2.3, .02, .03, 0, 1.25 + i * .4, 4.21, BLK); if (hi) G.box(.04, 2.4, .04, 0, 2.3, 4.22, CHR);
    // what a rider sees following a box truck: door lock rods, red and white reflective tape along the bottom and up the corners
    if (hi) for (const x of [-.82, -.28, .28, .82]) G.box(.035, 2.5, .04, x, 2.3, 4.235, CHR);
    if (hi) for (let i = 0; i < 8; i++) G.box(.29, .07, .02, -1.04 + i * .297, 1.0, 4.225, i % 2 ? WHT : RED); if (hi) for (const x of [-1.2, 1.2]) G.box(.07, .6, .02, x, 3.2, 4.225, RED); }
  // rear underride guard on two struts, and mud flaps behind the rear wheels
  if (hi) G.box(2.3, .13, .1, 0, .52, 4.32, BLK); if (hi) for (const x of [-.7, .7]) G.box(.08, .3, .08, x, .7, 4.25, BLK);
  if (hi) for (const f of [1, -1]) G.box(.55, .55, .02, f * .98, .42, 3.62, { c: 0x111214, r: .8 });
  for (const f of [1, -1]) { G.box(.36, .12, .08, f * .92, .82, 4.2, TAIL); G.box(.1, .1, .06, f * 1.12, 3.55, 4.22, { c: 0xff1206, e: 3 }); for (let i = 0; i < 4; i++) G.box(.05, .06, .1, f * 1.24, .95, -1.6 + i * 1.6, AMB);
    if (hi) G.disc(f * .9, .75, -1.4, .28, .9, CHR, 8); }
  for (const z of [-3.1, 1.9, 3]) G.disc(0, .46, z, .52, 1.9, LINER, hi ? 8 : 12);
  G.box(.42, .14, .03, 0, .85, 4.22, PLATE); if (!hi) for (const z of [-3.1, 1.9, 3]) for (const f of [1, -1]) G.disc(f * 1.02, .46, z, .46, .3, RUB, 12);
  return G.done(hi ? .13 : 0);
}
function bus(hi) {
  const G = new Geo();
  G.loft([[-5.2, 1.75, .9, 1.2, 4, 0], [-5.12, 1.72, 1.2, 1.45, 8], [5.1, 1.72, 1.22, 1.45, 8], [5.2, 1.72, 1.0, 1.3, 5]], PAINT, hi ? 20 : 12);
  G.box(2.2, 1.05, .05, 0, 2.15, -5.17, GLASS).box(2.3, .25, .05, 0, 2.95, -5.16, { c: 0xffb347, e: 1.8 }).box(2.1, .8, .04, 0, 2.05, 5.2, GLASS);
  for (const f of [1, -1]) { G.box(.04, .85, 8.6, f * 1.215, 2.15, .2, GLASS); G.box(.2, .5, .06, f * 1.0, 1.05, 5.2, TAIL); G.box(.3, .16, .08, f * .9, .8, -5.2, HEAD); G.box(.06, .45, .18, f * 1.4, 2.5, -4.95, BLK); if (hi) G.box(.04, 1.9, .9, f * 1.225, 1.35, -3.7, { c: 0x0c0e10, r: .3, m: .4 }); }
  G.box(2.36, .3, .1, 0, .45, -5.2, BLK).box(.42, .14, .03, 0, .75, 5.22, PLATE);
  // rear: bumper, engine grille between the lamps, lit route number over the back window
  if (hi) { G.box(2.4, .3, .12, 0, .45, 5.22, BLK); for (let i = 0; i < 4; i++) G.box(1.3, .04, .03, 0, 1.12 + i * .09, 5.225, { c: 0x0b0c0e, r: .6 }); G.box(.9, .18, .03, 0, 2.62, 5.21, { c: 0xffb347, e: 1.8 }); }
  for (const z of [-3.2, 3]) G.disc(0, .48, z, .54, 2.1, LINER, hi ? 8 : 12);
  if (!hi) for (const z of [-3.2, 3]) for (const f of [1, -1]) G.disc(f * 1.08, .48, z, .48, .3, RUB, 12);
  return G.done(hi ? .13 : 0);
}
const carWheels = k => { const C = CARS[k]; return C.wz.flatMap(z => [[C.hw - .14, C.R, z, C.R], [-(C.hw - .14), C.R, z, C.R]]); };
const mk = (k, hw, hl) => ({ g: () => car(k, 1), lo: () => car(k, 0), hw, hl, wheels: carWheels(k) });
export const TYPES = {
  sedan: mk('sedan', .95, 2.35), coupe: mk('coupe', .97, 2.25), taxi: mk('taxi', .95, 2.35), suv: mk('suv', 1, 2.38), van: mk('van', .98, 2.45), pickup: mk('pickup', 1.01, 2.7),
  neonTruck: { g: () => truck(true, 1), lo: () => truck(true, 0), hw: 1.25, hl: 4.25, wheels: [-3.1, 1.9, 3].flatMap(z => [[1.02, .46, z, .46], [-1.02, .46, z, .46]]) },
  truck: { g: () => truck(false, 1), lo: () => truck(false, 0), hw: 1.25, hl: 4.25, wheels: [-3.1, 1.9, 3].flatMap(z => [[1.02, .46, z, .46], [-1.02, .46, z, .46]]) },
  bus: { g: () => bus(1), lo: () => bus(0), hw: 1.24, hl: 5.2, wheels: [-3.2, 3].flatMap(z => [[1.08, .48, z, .48], [-1.08, .48, z, .48]]) },
};
