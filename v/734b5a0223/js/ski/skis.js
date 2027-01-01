// The skis themselves: every model's shape, colours and numbers, and a function that builds a pair. The garage uses this file too (see GARAGE.md).
import * as T from 'three';
/** L length (m), w widths at tip, waist and tail (mm), up how far the tips turn up (m), st: speed, grip, pop, spin, landing (1 to 10) */
export const SKIS = {
  switchback: { n: 'Switchback', d: 'Twin tips for the park. Good at everything, best backwards', L: 1.71, w: [117, 86, 117], up: [.10, .10], st: [4, 5, 5, 5, 4], lvl: 1, cost: 0, look: 'bands' },
  ridgeline: { n: 'Ridgeline', d: 'All-mountain ski that holds its speed and its landings', L: 1.77, w: [130, 96, 120], up: [.11, .05], st: [6, 6, 4, 4, 6], lvl: 2, cost: 900, look: 'peaks' },
  razor: { n: 'Razor', d: 'Narrow race ski. Bites in turns and runs fast', L: 1.68, w: [122, 68, 104], up: [.07, .02], st: [8, 9, 3, 3, 4], lvl: 3, cost: 1800, look: 'race' },
  featherbed: { n: 'Featherbed', d: 'Wide and soft. Floats over deep snow and forgives landings', L: 1.84, w: [142, 118, 134], up: [.17, .11], st: [5, 4, 6, 5, 8], lvl: 5, cost: 3200, look: 'waves' },
  wisp: { n: 'Wisp', d: 'Feather light. Jumps high and spins fast', L: 1.64, w: [114, 84, 112], up: [.10, .10], st: [5, 5, 8, 9, 4], lvl: 7, cost: 5200, look: 'dots' },
  anvil: { n: 'Anvil', d: 'Long and stiff, for the biggest jumps at full speed', L: 1.90, w: [138, 106, 126], up: [.13, .07], st: [9, 7, 7, 6, 9], lvl: 10, cost: 9000, look: 'bolt' },
};
/** colours of the top: main, second, letters. The first is free with the ski */
export const TOPS = { ember: ['Ember', '#d9482b', '#1d2126', '#f6efe2', 0], glacier: ['Glacier', '#2f8fc4', '#e9f1f4', '#10273a', 150], moss: ['Moss', '#3d7a55', '#e3c25a', '#f3f0e4', 150], night: ['Night', '#1a1d24', '#7b5cd6', '#eceaf6', 300], sunrise: ['Sunrise', '#f0a02c', '#d63a6a', '#2a1420', 300], pearl: ['Pearl', '#eeebe4', '#b9a06a', '#3a342a', 600] };
export const DEFAULT = { ski: 'switchback', top: 'ember' };
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
/** width of a ski at q, 0 tail to 1 tip, in metres */
export const widthAt = (S, q) => { const [a, b, c] = S.w, t = q < .5 ? b + (c - b) * Math.abs((q - .5) / .40) ** 2.1 : b + (a - b) * ((q - .5) / .38) ** 2.1, e = q > .88 ? Math.sqrt(Math.max(0, 1 - ((q - .88) / .12) ** 2.4)) : q < .10 ? Math.sqrt(Math.max(0, 1 - ((.10 - q) / .10) ** (S.up[1] > .06 ? 2.4 : 4))) : 1; return Math.min(t, q < .5 ? c : a) * Math.max(.06, e) / 1000; };
/** height of the base at q: tips turned up, a slight arch between */
export const riseAt = (S, q) => S.up[0] * Math.max(0, (q - .80) / .20) ** 1.9 + S.up[1] * Math.max(0, (.16 - q) / .16) ** 1.9 + .004 * Math.sin(Math.PI * cl((q - .16) / .64, 0, 1));
const geos = {};
/** one ski: its middle at 0, tip towards +z, base at y = 0. Attributes: position, normal, uv (top picture), part (0 top, 1 side and base, 2 steel edge) */
export function skiGeo(id) {
  if (geos[id]) return geos[id]; const S = SKIS[id] || SKIS.switchback, N = 44, p = [], uv = [], k = [], ix = []; const ring = (q, k_) => { const w = widthAt(S, q) / 2, y = riseAt(S, q), t = .007 + .013 * sm(Math.sin(Math.PI * q) * 1.4), z = (q - .5) * S.L; return { w, y, t, z, q, k_ }; };
  const strip = (f, n, kind) => { const o = p.length / 3; for (let i = 0; i <= N; i++) { const q = i / N, r = ring(q); for (let j = 0; j <= n; j++) { const [x, y] = f(r, j / n); p.push(x, r.y + y, r.z); uv.push(r.w ? .5 - x / .145 : .5, q); k.push(kind); } } for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; ix.push(a, c, b, b, c, d); } };
  strip((r, t) => { const x = (2 * t - 1) * r.w * .93; return [x, r.t + .0025 * (1 - (2 * t - 1) ** 4)]; }, 6, 0); // top
  strip((r, t) => [r.w * (1 - .07 * (1 - t)), r.t * (1 - t) + .0022 * t], 1, 1); strip((r, t) => [-r.w * (.93 + .07 * (1 - t)), .0022 * (1 - t) + r.t * t], 1, 1); strip((r, t) => [r.w, .0022 * (1 - t)], 1, 2); strip((r, t) => [-r.w, .0022 * t], 1, 2); strip((r, t) => [(1 - 2 * t) * r.w, 0], 2, 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('part', new T.Float32BufferAttribute(k, 1)); g.setIndex(ix); g.computeVertexNormals(); return geos[id] = g;
}
/** the picture on top: canvas 160 by 1920, tip at the top edge */
export function topPicture(id, top) {
  const S = SKIS[id] || SKIS.switchback, [, A, B, C] = TOPS[top] || TOPS.ember, c = document.createElement('canvas'), W = c.width = 160, H = c.height = 1920, x = c.getContext('2d'); x.fillStyle = A; x.fillRect(0, 0, W, H); x.fillStyle = B; const poly = (...q) => { x.beginPath(); q.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  if (S.look === 'bands') { for (const [y, h] of [[150, 46], [214, 18], [1560, 18], [1596, 46], [1690, 120]]) poly([0, y + 30], [W, y - 30], [W, y - 30 + h], [0, y + 30 + h]); }
  else if (S.look === 'peaks') { for (let i = 0; i < 7; i++) { const y = 140 + i * 74; poly([0, y + 90], [44 + i % 2 * 50, y], [W, y + 96], [W, y + 118], [44 + i % 2 * 50, y + 30], [0, y + 112]); } poly([0, 1500], [W, 1440], [W, H], [0, H]); }
  else if (S.look === 'race') { x.fillRect(0, 0, 34, H); x.fillRect(W - 14, 0, 14, H); poly([0, 300], [W, 220], [W, 520], [0, 600]); }
  else if (S.look === 'waves') { for (let i = 0; i < 9; i++) { x.beginPath(); x.lineWidth = 9 + i * 1.5; x.strokeStyle = B; for (let y = 60; y <= 760; y += 10) { const a = i * 22 - 8 + Math.sin(y * .011 + i * .55) * 26; y > 60 ? x.lineTo(a, y) : x.moveTo(a, y); } x.stroke(); } x.fillRect(0, 1660, W, H); }
  else if (S.look === 'dots') { for (let j = 0; j < 26; j++) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(20 + i * 40 + j % 2 * 20, 90 + j * 30, 12 * (1 - j / 30), 0, 7); x.fill(); } for (let j = 0; j < 10; j++) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(20 + i * 40 + j % 2 * 20, 1860 - j * 30, 11 * (1 - j / 12), 0, 7); x.fill(); } }
  else poly([70, 90], [W, 90], [96, 520], [W, 520], [28, 1020], [70, 620], [0, 620]), poly([0, 1500], [W, 1380], [W, H], [0, H]);
  x.save(); x.translate(W / 2, S.look === 'race' ? 1480 : 1290); x.rotate(-Math.PI / 2); x.fillStyle = C; x.font = '700 96px "Saira Semi Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(S.n.toUpperCase(), 0, 4); x.restore(); return c;
}
/** simple solids of one binding, boot toe towards +z: [middle, size, colour, tilt] in metres, standing on the ski's top */
export const BINDING = [[[0, .008, .165], [.062, .016, .075], 0x1b1e22, 0], [[0, .034, .182], [.056, .042, .048], 0x2b3036, 0], [[0, .054, .168], [.064, .014, .030], 0xc9ced3, 0], [[0, .008, -.130], [.064, .016, .130], 0x1b1e22, 0], [[0, .046, -.150], [.058, .070, .044], 0x2b3036, .12], [[0, .088, -.168], [.030, .018, .058], 0xc9ced3, .25], [[.052, .012, -.085], [.008, .008, .120], 0x9aa0a6, 0], [[-.052, .012, -.085], [.008, .008, .120], 0x9aa0a6, 0]];
export const STAND = .020 + .038; // from the ski's base to the sole of the boot
/**
 * A finished pair for any scene with ordinary three.js lights.
 * state: { ski, top } as saved; returns a Group: two skis side by side on the ground, tips towards +z, `gap` metres between their middles.
 * Call dispose() on it when it goes. The same look as in the game, in MeshStandardMaterial.
 */
export function buildSkis(state = DEFAULT, { gap = .22, bindings = true, small = 0 } = {}) {
  const id = SKIS[state?.ski] ? state.ski : 'switchback', top = TOPS[state?.top] ? state.top : 'ember', g = new T.Group(), t = new T.CanvasTexture(small ? shrink(topPicture(id, top)) : topPicture(id, top)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  const src = skiGeo(id), geo = src.toNonIndexed(), part = geo.attributes.part, a = { 0: [], 1: [], 2: [] }; for (let i = 0; i < part.count; i += 3) a[part.getX(i)].push(i, i + 1, i + 2); geo.setIndex([...a[0], ...a[1], ...a[2]]); geo.clearGroups(); let o = 0; for (const k of [0, 1, 2]) { geo.addGroup(o, a[k].length, k); o += a[k].length; }
  const mats = [new T.MeshStandardMaterial({ map: t, roughness: .28, metalness: 0 }), new T.MeshStandardMaterial({ color: 0x17191c, roughness: .55 }), new T.MeshStandardMaterial({ color: 0xbfc5ca, roughness: .3, metalness: .9 })], own = [geo, t, ...mats]; const bm = {};
  for (const s of [-1, 1]) { const q = new T.Group(); q.position.x = s * gap / 2; q.add(new T.Mesh(geo, mats)); if (bindings) for (const [m, z, c, tilt] of BINDING) { const bg = new T.BoxGeometry(...z), mt = bm[c] ||= new T.MeshStandardMaterial({ color: c, roughness: c > 0x800000 ? .35 : .6, metalness: c > 0x800000 ? .8 : 0 }), b = new T.Mesh(bg, mt); b.position.set(m[0], m[1] + .022, m[2]); b.rotation.x = tilt; q.add(b); own.push(bg); } g.add(q); }
  own.push(...Object.values(bm)); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.dispose = () => own.forEach(x => x.dispose()); return g;
}
/** the top's picture in a size that is kind to a phone's memory */
const shrink = c => { const q = document.createElement('canvas'); q.width = 64; q.height = 512; q.getContext('2d').drawImage(c, 0, 0, 64, 512); return q; };
/** two ski poles standing on their tips, grips up, x = -apart and +apart; the same look as in the game. dispose() when they go */
export function buildPoles(apart = .30) {
  const g = new T.Group(), own = [], mat = (color, roughness, metalness = 0) => { const m = new T.MeshStandardMaterial({ color, roughness, metalness }); own.push(m); return m; }, dark = mat(0x16181b, .6), steel = mat(0xc8cdd2, .35, .8), red = mat(0xd8472c, .45);
  for (const s of [-1, 1]) for (const [a, b, r0, r1, m] of [[0, .035, .002, .006, steel], [.07, .082, .046, .050, dark], [.03, .97, .0060, .0085, steel], [.56, .74, .0092, .0092, red], [.97, 1.10, .016, .019, dark], [1.10, 1.12, .019, .012, dark]]) { const q = new T.CylinderGeometry(r1, r0, b - a, 12), o = new T.Mesh(q, m); own.push(q); o.position.set(s * apart, (a + b) / 2, 0); o.castShadow = true; g.add(o); }
  g.dispose = () => own.forEach(x => x.dispose()); return g;
}
