// Progress: kept in this browser, and in the page's private per-person storage when available.
import { BIKES, PARTS, PAINTS, GLOWS } from './bikes.js';
const KEY = 'afterdark-save-v1';
const fresh = () => ({ coins: 0, xp: 0, t: 0, cur: 'sparrow', map: 'tokyo', tilt: 0, sens: 1, sound: 1, side: 1, gfx: 0, fps: 0, best: {}, maps: { tokyo: 1 }, bikes: { sparrow: { up: {}, parts: {}, own: {}, paint: 0, glow: 0 } } });
export let S = fresh();
try { const j = JSON.parse(localStorage.getItem(KEY)); if (j?.bikes) S = { ...fresh(), ...j }; } catch { }
let ref = null, timer = 0;
export function save() { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } if (ref) { clearTimeout(timer); timer = setTimeout(() => ref.set({ json: JSON.stringify(S) }).catch(() => { }), 900); } }
export async function connect(onLoad) {
  try {
    const [db, user] = await Promise.all([undefined?.use('db'), undefined?.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
    const r = db.doc(`data/users/${id}/save`), s = await r.get(); if (s.exists) { const j = JSON.parse(s.data().json); if (j?.bikes && (j.xp > S.xp || (j.xp === S.xp && j.t > S.t))) { S = { ...fresh(), ...j }; onLoad(); } } else if (s.metadata?.fromCache) return; ref = r;
  } catch { }
}
export const needXP = l => Math.round(260 * (l - 1) ** 1.55);
export const level = (xp = S.xp) => { let l = 1; while (xp >= needXP(l + 1)) l++; return l; };

// Upgrade tree. at: [column, row]; need: earlier nodes
export const TREE = {
  intake: { n: 'Open intake', ev: 'Cell cooling', at: [0, 0], cost: 200, d: 'Pull', fx: { acc: .7 } },
  cams: { n: 'Race cams', ev: 'Hairpin motor', at: [0, 1], cost: 700, need: ['intake'], d: 'Top speed', fx: { top: 11, acc: .3 } },
  turbo: { n: 'Turbo', ev: 'Dual inverter', at: [0, 2], cost: 2100, need: ['cams', 'pads'], d: 'Big pull', fx: { acc: 2.1, top: 6 } },
  tyres: { n: 'Soft tyres', at: [1, 0], cost: 180, d: 'Steering', fx: { grip: .7 } },
  susp: { n: 'Race forks', at: [1, 1], cost: 650, need: ['tyres'], d: 'Steering', fx: { grip: .8 } },
  slick: { n: 'Rain slicks', at: [1, 2], cost: 1700, need: ['susp'], d: 'Bend hold', fx: { grip: 1, hold: .45 } },
  pads: { n: 'Sintered pads', at: [2, 0], cost: 160, d: 'Braking', fx: { brake: 2.5 } },
  abs: { n: 'Cornering ABS', at: [2, 1], cost: 600, need: ['pads'], d: 'Braking', fx: { brake: 3.5 } },
  guard: { n: 'Crash bars', at: [2, 2], cost: 1900, need: ['abs', 'susp'], d: 'Survive 1 hit', fx: { life: 1 } },
  nos: { n: 'Boost tank', at: [3, 0], cost: 260, d: 'Longer boost', fx: { tank: .5 } },
  jet: { n: 'Fast refill', at: [3, 1], cost: 800, need: ['nos'], d: 'Near-miss refill', fx: { fill: .6 } },
  twin: { n: 'Twin boost', at: [3, 2], cost: 2300, need: ['jet', 'cams'], d: 'Boost speed', fx: { kick: 28 } },
};
/** Ride stats of a bike; `parts` swaps in other fitted parts, for previews. */
export function stats(id = S.cur, parts) {
  const B = BIKES[id], o0 = S.bikes[id] || { up: {}, parts: {} }, o = parts ? { ...o0, parts: { ...o0.parts, ...parts } } : o0, r = { top: B.top, acc: B.acc, grip: B.grip, brake: B.brake, hold: 0, life: 0, tank: 1, fill: 1, kick: 34 };
  const put = f => { for (const k in f || {}) r[k] += f[k]; }; for (const k in o.up) put(TREE[k]?.fx); for (const k in PARTS) put(PARTS[k].opt[o.parts[k] || 0][3]); return r;
}
export function cfgOf(id = S.cur, over = {}) { const o = S.bikes[id] || { parts: {} }, c = {}; for (const k in PARTS) c[k] = over[k] ?? o.parts[k] ?? 0; c.paint = PAINTS[over.paint ?? o.paint ?? 0][0]; c.glow = GLOWS[over.glow ?? o.glow ?? 0][0]; return c; }
