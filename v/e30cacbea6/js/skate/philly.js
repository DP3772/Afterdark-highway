// Philadelphia: a loop of three blocks. A granite plaza full of benches, a shopping street, brick rowhouses with marble steps.
import { L } from './kit.js';
import * as P from './parts.js';
import { SW, RX, RB, LB, WALK, PAV, road, sidewalk, corners, plaza, row, square, curbside } from './street.js';
export const LEN = 288, SEC = 48, START = [8.6, 76, 0];
export const look = { name: 'Philadelphia', lat: 39.95, day: 285, head: 10, hour: 15.4, clouds: [.38, .30], bounce: [.40, .30, .24], fog: .0010, leaves: [[.62, .64, .24], [.74, .66, .24], [.82, .60, .20], [.80, .47, .17], [.50, .60, .25]], lanes: [-1.15, 3.25], traffic: ['sedan', 'suv', 'sedan', 'van', 'taxi', 'pickup', 'coupe'], paint: [0x23262a, 0xc9ccd0, 0x7b1f1f, 0x20385c, 0xe8e8e4, 0x55595e, 0x2c4636, 0x8f959b] };
export function build(K) {
  const sec = z => 's' + Math.floor(z / SEC); // meshes are cut every 48 m so what is behind you is skipped
  for (const hi of [1, 0]) {
    for (let i = 0; i < 6; i++) { K.into('g' + i, hi); road(K, i * 48, i * 48 + 48); }
    const keep = [K.boxes, K.ramps, K.rails, K.trees, K.cars]; if (!hi) { K.boxes = []; K.ramps = []; K.rails = []; K.trees = []; K.cars = []; }
    for (let b = 0; b < 3; b++) { K.into('w' + b, hi); sidewalk(K, b, 1, RB, 46); sidewalk(K, b, -1, LB, 46, b === 1 ? PAV : WALK); corners(K, b); }
    K.into('r0', hi); plaza(K, 0); K.into('l0', hi); row(K, -1, 2.6, 81.4, 11, 'row'); K.into('r1', hi); row(K, 1, 98.6, 177.4, 23, 'shop', 0); K.into('l1', hi); square(K, 1); K.into('r2', hi); row(K, 1, 194.6, 273.4, 37, 'row'); K.into('l2', hi); row(K, -1, 194.6, 273.4, 41, 'shop', 5);
    K.into('w0', hi); curbside(K, 0, 1, 1, { tree: 0 }); curbside(K, 0, -1, 2, { meters: 1 }); K.into('w1', hi); curbside(K, 1, 1, 3); curbside(K, 1, -1, 4, { meters: 1 }); K.into('w2', hi); curbside(K, 2, 1, 5); curbside(K, 2, -1, 6, { meters: 1 });
    // benches along the shops and the houses: the lines you skate
    K.into('w1', hi); K.at('W', 0, SW, 0); for (const z of [112.5, 121.5, 129.5, 146.5, 155, 163.5]) P.stoneBench(K, z, -7.7, 2.6, { c: 0xe9e3da }); for (const z of [138, 171]) P.planter(K, z, -7.7, 2.6, 1.0, .5, { bush: 1 }); K.home(); K.into('w2', hi); K.at('W', 0, SW, 0); for (const z of [206, 216, 226.5, 243, 252, 260]) P.slatBench(K, z, -7.6, 2.2); P.ledge(K, 232, 238, -8.0, -7.5, .4); K.home(); K.at('E', 0, SW, 0); for (const z of [203, 214, 224, 246, 257]) P.stoneBench(K, -z, -7.7, 2.6, { c: 0xdfd8cf }); K.home(); K.into('w0', hi); K.at('E', 0, SW, 0); for (const z of [27.3, 44.6, 61.4]) P.slatBench(K, -z, -7.2, 2.1); K.home();
    for (let z = 9; z < 280; z += 6.1) { const b = Math.floor(z / 96), q = z - b * 96; if (q > 8 && q < 76 && (z * 7.3 | 0) % 5 !== 0) K.cars.push({ x: -4.42, z, d: 1, k: ['sedan', 'suv', 'sedan', 'coupe', 'van', 'pickup'][(z * 3.7 | 0) % 6], c: look.paint[(z * 1.9 | 0) % 8] }); }
    if (!hi) [K.boxes, K.ramps, K.rails, K.trees, K.cars] = keep;
  }
}
/** the skyline: stays far ahead however long you ride. City Hall's clock tower stands in the middle of the street */
export function skyline(K) {
  K.into('far', 1); K.home(); const S = { k: L.ashlar, c: 0xe2dccb, r: .9 }, z = -430, c = 0, Y = -6, b = (w, y0, y1, o = {}) => K.box(c - w / 2, c + w / 2, Y + y0, Y + y1, z - w / 2, z + w / 2, { ...S, ...o });
  b(64, 0, 30); b(66, 30, 32); b(60, 32, 40, { c: 0x5d6468 }); b(24, 0, 78); b(26, 78, 80); b(23, 80, 98); b(25, 98, 99.6); for (const [x, zz] of [[0, 1], [1, 0], [-1, 0]]) K.rod([c + x * 11.4, Y + 90, z + zz * 11.4], [c + x * 11.7, Y + 90, z + zz * 11.7], 4.2, { k: 0, c: 0xf6edd0, r: .6 }, 24, 4.2, 1); for (const x of [-1, 1]) for (const q of [-1, 1]) K.rod([c + x * 10.5, Y + 98, z + q * 10.5], [c + x * 10.5, Y + 108, z + q * 10.5], 2.2, S, 8, .6); for (let i = -1; i < 2; i++) K.box(c + i * 6.4 - 1.5, c + i * 6.4 + 1.5, Y + 48, Y + 70, z + 11.8, z + 12.3, { k: 0, c: 0x3b3d3e });
  const D = { k: 0, c: 0x8d9a94, r: .6 }; let py = 99.6, pr = 11; for (const [y, r] of [[106, 10.4], [113, 9], [120, 6.6], [125, 5], [131, 4.8], [135, 3.2], [138, 2.2]]) { K.rod([c, Y + py, z], [c, Y + y, z], pr, D, 12, r); py = y; pr = r; } K.rod([c, Y + 138, z], [c, Y + 147, z], 1.3, { ...D, c: 0x4c5a55 }, 8, .9, 1).rod([c, Y + 147, z], [c, Y + 149.4, z], .9, { ...D, c: 0x4c5a55 }, 8, .5, 1); // the founder on top
  const T_ = (x, zz, w, d, h, col, k) => P.tower(K, x - w / 2, x + w / 2, zz - d / 2, zz + d / 2, h, col, k); T_(-74, -330, 34, 34, 150, 0x9fb2c2, 0); T_(82, -390, 38, 36, 190, 0x8fa9bd, 0); T_(-120, -470, 44, 40, 215, 0x7f98ad, 0); T_(58, -520, 30, 30, 120, 0xd8cdb8, L.ashlar); T_(140, -300, 40, 40, 120, 0xcfc2ae, L.ashlar); T_(-60, -560, 30, 30, 140, 0xb9a692, L.brown); T_(-90, 330, 40, 40, 110, 0xc9bca6, L.ashlar); T_(75, 400, 36, 36, 160, 0x93a8b8, 0); T_(30, 520, 40, 30, 130, 0xb7a48e, L.brown); T_(-40, 480, 34, 34, 95, 0xd4c9b6, L.ashlar);
}
