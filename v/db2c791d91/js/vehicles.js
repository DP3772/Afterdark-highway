// Traffic. Every type is one merged mesh, drawn with instancing.
import { Geo } from './core.js';
import * as T from 'three';
const PAINT = { r: .28, m: .35, p: 1 }, GLASS = { c: 0x05070a, r: .06, m: .6 }, BLK = { c: 0x0b0c0e, r: .7 }, CHR = { c: 0xaab0b8, r: .22, m: 1 };
const TAIL = { c: 0xff1206, e: 5 }, HEAD = { c: 0xfff1d8, e: 7 }, AMB = { c: 0xff7a10, e: 1.4 }, PLATE = { c: 0xe9ecef, r: .5, e: .12 };

/** station: [z, halfWidth, bottom, belt, roof, roofHalfWidth] */
function body(G, st) {
  const paint = [], glass = [];
  const sec = s => { const [, w, b, k, r, rw] = s, z = s[0]; return [[w * .88, b, z], [w * .985, b + .1, z], [w, b + (k - b) * .55, z], [w * .985, k - .05, z], [w * .955, k, z], [rw, r - .03, z], [rw * .9, r, z], [0, r + .025, z]]; };
  for (let i = 0; i < st.length - 1; i++) {
    const A = sec(st[i]), B = sec(st[i + 1]), ga = st[i][4] - st[i][3], gb = st[i + 1][4] - st[i + 1][3];
    for (let j = 0; j < 7; j++) {
      const side = j === 4, top = j > 4;
      const isGlass = (side && ga + gb > .25) || (top && Math.abs(ga - gb) > .22);
      for (const f of [1, -1]) { const q = [A[j], A[j + 1], B[j + 1], B[j]].map(p => [p[0] * f, p[1], p[2]]); (isGlass ? glass : paint).push(f > 0 ? q : q.reverse()); }
    }
  }
  const cap = (s, f) => { const P = sec(s); for (let j = 0; j < 7; j++) { const q = [P[j], P[j + 1], [-P[j + 1][0], P[j + 1][1], P[j + 1][2]], [-P[j][0], P[j][1], P[j][2]]]; paint.push(f > 0 ? q.reverse() : q); } };
  cap(st[0], -1); cap(st.at(-1), 1);
  for (const [Q, S] of [[paint, PAINT], [glass, GLASS]]) {
    const map = new Map(), pos = [], idx = [], id = p => { const k = p.map(x => x.toFixed(3)).join(); if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(...p); } return map.get(k); };
    for (const q of Q) { const [a, b, c, d] = q.map(id); idx.push(a, c, b, a, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); G.add(g, S);
  }
}
function wheels(G, w, zs, r = .33) { for (const z of zs) for (const x of [w, -w]) { G.disc(x, r, z, r, .22, BLK, 18); G.disc(x * 1.02, r, z, r * .62, .2, CHR, 10); G.disc(x * 1.04, r, z, r * .2, .2, BLK, 8); } }

function car(kind) {
  const G = new Geo(), L = { sedan: 2.3, coupe: 2.2, van: 1.75, suv: 2.35, pickup: 2.65, taxi: 2.3 }[kind], w = kind === 'van' ? .76 : .92;
  const S = {
    sedan: [[-2.3, .78, .3, .62, .64, .7], [-2.05, .88, .2, .74, .78, .78], [-1.05, .92, .2, .86, .93, .8], [-.35, .92, .2, .9, 1.38, .6], [.75, .92, .2, .92, 1.42, .6], [1.45, .91, .2, .95, 1.05, .74], [2.1, .88, .22, .93, .98, .76], [2.3, .82, .32, .86, .88, .74]],
    coupe: [[-2.2, .8, .22, .5, .52, .72], [-1.9, .92, .16, .62, .68, .8], [-.95, .95, .16, .74, .82, .78], [-.1, .94, .16, .8, 1.18, .54], [.55, .95, .16, .84, 1.2, .54], [1.6, .97, .16, .88, .95, .74], [2.05, .93, .22, .88, .92, .78], [2.2, .86, .3, .8, .82, .74]],
    van: [[-1.75, .68, .3, .8, .82, .62], [-1.6, .74, .22, .95, 1.0, .68], [-1.2, .76, .22, 1.05, 1.72, .66], [1.55, .76, .22, 1.08, 1.8, .67], [1.75, .74, .28, 1.05, 1.66, .64]],
    suv: [[-2.35, .84, .38, .82, .85, .76], [-2.1, .94, .3, 1.0, 1.04, .84], [-1.15, .96, .3, 1.1, 1.16, .82], [-.55, .96, .3, 1.13, 1.72, .68], [1.95, .96, .3, 1.16, 1.74, .68], [2.25, .94, .34, 1.12, 1.3, .8], [2.35, .9, .4, 1.0, 1.02, .8]],
    pickup: [[-2.65, .86, .42, .86, .9, .78], [-2.4, .95, .36, 1.04, 1.08, .84], [-1.5, .96, .36, 1.12, 1.18, .82], [-.95, .96, .36, 1.14, 1.72, .68], [.35, .96, .36, 1.15, 1.73, .68], [.5, .96, .36, 1.12, 1.14, .9], [2.55, .96, .36, 1.1, 1.12, .9], [2.65, .93, .42, 1.06, 1.08, .9]],
  };
  body(G, S[kind] || S.sedan);
  const hi = { van: .82, suv: .92, pickup: .88, coupe: .72 }[kind] ?? .76, b = L - .02;
  for (const f of [1, -1]) {
    G.box(.34, .09, .1, f * w * .68, hi - .14, -b + .02, HEAD); G.box(.32, .11, .08, f * w * .7, hi, b, TAIL); G.box(.1, .1, .08, f * w * .93, hi, b - .03, AMB);
    G.box(.06, .1, .16, f * (w + .1), hi + .25, -.62, BLK);
  }
  if (kind === 'coupe') { G.box(1.6, .03, .06, 0, hi, b + .02, TAIL); G.box(1.7, .035, .28, 0, 1.12, 1.95, PAINT); for (const f of [1, -1]) G.box(.04, .2, .12, f * .6, 1.0, 1.95, BLK); }
  if (kind === 'suv') G.box(1.3, .025, .05, 0, hi, b + .01, TAIL);
  G.box(1.62, .16, .1, 0, .34, b + .01, BLK); G.box(1.62, .14, .1, 0, .32, -b, BLK); G.box(.4, .13, .03, 0, hi - .22, b + .05, PLATE);
  if (kind === 'taxi') G.box(.42, .13, .16, 0, 1.52, .15, { c: 0xffc860, e: 3.2 });
  if (kind === 'pickup') { G.box(1.7, .03, 1.95, 0, 1.13, 1.52, BLK); G.rod([-.8, 1.1, .6], [-.6, 1.72, .5], .035, CHR); G.rod([.8, 1.1, .6], [.6, 1.72, .5], .035, CHR); G.rod([-.6, 1.72, .5], [.6, 1.72, .5], .035, CHR); }
  wheels(G, w - .08, [-L * .62, L * .6], kind === 'pickup' || kind === 'suv' ? .38 : .32); return G.done(.09);
}
function truck(neon) {
  const G = new Geo(), N = { c: 0xff2f5a, e: 5 };
  body(G, [[-4.2, 1.08, .5, 1.5, 1.56, .98], [-4.05, 1.15, .4, 1.7, 2.6, 1.02], [-2.6, 1.15, .4, 1.75, 2.75, 1.05]]);
  G.box(2.45, 2.65, 6.5, 0, 2.25, .95, { c: neon ? 0x15161c : 0xd9d5cb, r: .55, m: .1 }); G.box(2.2, .22, 8, 0, .72, .1, BLK);
  if (neon) { for (const x of [1.24, -1.24]) { G.box(.05, .05, 6.5, x, 3.58, .95, N); G.box(.05, .05, 6.5, x, .95, .95, N); G.box(.05, 2.65, .05, x, 2.25, 4.2, N); } G.box(2.45, .05, .05, 0, 3.58, 4.21, N); G.box(2.45, .05, .05, 0, .95, 4.21, N);
    for (let i = 0; i < 3; i++) G.box(.9 - i * .22, .07, .03, 0, 2.55 - i * .24, 4.22, { c: 0xff2f5a, e: 3 }); }
  else { G.box(2.46, .5, 6.52, 0, 2.2, .95, PAINT); for (let i = 0; i < 6; i++) G.box(2.3, .02, .03, 0, 1.2 + i * .4, 4.21, BLK); }
  for (const f of [1, -1]) { G.box(.36, .12, .08, f * .92, .8, 4.2, TAIL); G.box(.1, .1, .06, f * 1.12, 3.45, 4.22, { c: 0xff1206, e: 3 }); G.box(.3, .16, .1, f * .85, .85, -4.2, HEAD); G.box(.08, .4, .2, f * 1.32, 2.1, -3.9, BLK); for (let i = 0; i < 4; i++) G.box(.05, .06, .1, f * 1.24, .92, -1.6 + i * 1.6, AMB); }
  G.box(.42, .14, .03, 0, .82, 4.22, PLATE); wheels(G, 1.02, [-3.1, 1.9, 3], .46); return G.done(.13);
}
function bus() {
  const G = new Geo(); body(G, [[-5.2, 1.14, .4, 1.3, 2.7, 1.05], [-5.05, 1.22, .32, 1.35, 3.0, 1.12], [5.05, 1.22, .32, 1.4, 3.02, 1.12], [5.2, 1.15, .4, 1.35, 2.85, 1.06]]);
  G.box(1.7, .3, .05, 0, 2.7, 5.2, { c: 0xffb347, e: 1.8 }); G.box(2.1, .8, .04, 0, 1.95, 5.19, GLASS); G.box(2.0, .5, 9.6, 0, 2.2, 0, { c: 0xffe2b0, e: .5 });
  for (const f of [1, -1]) { G.box(.2, .5, .06, f * 1.0, 1.05, 5.2, TAIL); G.box(.3, .16, .08, f * .9, .8, -5.2, HEAD); } G.box(.42, .14, .03, 0, .75, 5.22, PLATE);
  wheels(G, 1.08, [-3.2, 3], .48); return G.done(.13);
}
export const TYPES = {
  sedan: { g: () => car('sedan'), hw: .95, hl: 2.3 }, coupe: { g: () => car('coupe'), hw: .97, hl: 2.2 }, van: { g: () => car('van'), hw: .8, hl: 1.75 }, suv: { g: () => car('suv'), hw: .98, hl: 2.35 },
  pickup: { g: () => car('pickup'), hw: .98, hl: 2.65 }, taxi: { g: () => car('taxi'), hw: .95, hl: 2.3 }, neonTruck: { g: () => truck(true), hw: 1.25, hl: 4.25 }, truck: { g: () => truck(false), hw: 1.25, hl: 4.25 }, bus: { g: bus, hw: 1.24, hl: 5.2 },
};
