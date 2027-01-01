// What pilots can buy and choose: jets, paint, upgrades, and how the save keeps them. Coins are shared with the other games; flying has its own level.
import { S, save, needXP } from '../save.js';
import { VALLEYS } from './valleys.js';
import { PAINTS } from './paints.js';
import { PARTS, FINISH, TINTS, AREAS } from './parts.js';
export const JETS = {
  swift: { n: 'Swift', line: 'Two engines, twin tails and four missiles. Easy to fly.', level: 1, price: 0, st: { speed: 200, boost: 130, turn: .80, agility: 1, armor: 3, tank: 1, dmg: 1, miss: 4 } },
  scout: { n: 'Swift Scout', line: 'Stripped down to two missiles. Quick, with thin armor.', level: 2, price: 800, st: { speed: 216, boost: 155, turn: .86, agility: 1.16, armor: 2, tank: 1.15, dmg: 1, miss: 2 } },
  striker: { n: 'Swift Striker', line: 'All six missiles and extra armor.', level: 4, price: 2200, st: { speed: 206, boost: 145, turn: .84, agility: 1.04, armor: 4, tank: 1.2, dmg: 1.2, miss: 6 } },
  ace: { n: 'Swift Ace', line: 'New engines and sharper controls. The best there is.', level: 7, price: 5500, st: { speed: 228, boost: 175, turn: .94, agility: 1.26, armor: 5, tank: 1.35, dmg: 1.35, miss: 6 } },
};
export const BARS = [['Speed', s => (s.speed + s.boost * .5 - 200) / 160], ['Turning', s => (s.turn - .5) / .65], ['Tricks', s => (s.agility - .6) / 1.05], ['Boost', s => (s.boost * .5 + s.tank * 55 - 60) / 190], ['Armor', s => s.armor / 8], ['Guns', s => (s.dmg - .4) / 1.7]];
export const UPS = {
  engine: { n: 'Engine', max: 5, cost: [250, 600, 1200, 2100, 3300], say: l => l ? `${l * 3}% faster, boost lasts ${l * 12}% longer` : 'Speed, and how long boost lasts' },
  guns: { n: 'Guns', max: 5, cost: [300, 700, 1300, 2200, 3400], say: l => l ? `${l * 14}% more damage` : 'Damage per hit' },
  aim: { n: 'Aim help', max: 4, cost: [250, 600, 1200, 2000], say: l => l ? `Shots bend ${l * 18}% wider, locks on ${l * 15}% sooner` : 'How far shots bend towards a jet' },
  racks: { n: 'Missiles', max: 4, cost: [300, 700, 1400, 2400], say: l => l ? `${l} more, reloading ${l * 12}% faster` : 'How many you carry, and reloading' },
  armor: { n: 'Armor', max: 3, cost: [500, 1300, 2600], say: l => l ? `Takes ${l} more ${l > 1 ? 'hits' : 'hit'}` : 'How many hits you can take' },
  stick: { n: 'Controls', max: 4, cost: [250, 600, 1200, 2000], say: l => l ? `Turns and tricks ${l * 5}% quicker` : 'How quickly you turn and roll' },
};
export const COLORS = Object.keys(PAINTS);
const num = (v, d, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/** the flying part of the save, always complete and in range whatever an old save or a pasted code holds */
export function mine() {
  const j = S.jets && typeof S.jets === 'object' ? S.jets : {}, own = (o, list, first) => { const r = { [first]: 1 }; for (const k of list) if (o && typeof o === 'object' && has(o, k) && o[k]) r[k] = 1; return r; }; if (j.ok === 1 && mine.last === j) return j;
  const u = {}, ju = j.up && typeof j.up === 'object' ? j.up : {}; for (const k in UPS) u[k] = Math.floor(num(ju[k], 0, 0, UPS[k].max)); const jets = own(j.jets, Object.keys(JETS), 'swift'), valleys = own(j.valleys, VALLEYS.map(c => c.id), VALLEYS[0].id), fit = {}, bought = {}, tint = {}, best = {}; for (const c of VALLEYS) if (j.best && typeof j.best === 'object' && has(j.best, c.id)) best[c.id] = Math.round(num(j.best[c.id], 0, 0, 1e9));
  const jf = j.fit && typeof j.fit === 'object' ? j.fit : {}, jb = j.bought && typeof j.bought === 'object' ? j.bought : {}, jt = j.tint && typeof j.tint === 'object' ? j.tint : {}; for (const k in PARTS) { PARTS[k].opt.forEach((o, i) => { if (i && jb[k + i]) bought[k + i] = 1; }); const i = Math.floor(num(jf[k], 0, 0, PARTS[k].opt.length - 1)); fit[k] = i && !bought[k + i] ? 0 : i; } for (const [k] of AREAS) if (typeof jt[k] === 'number' && TINTS[jt[k]]) tint[k] = jt[k];
  return mine.last = S.jets = { ok: 1, xp: num(j.xp, 0, 0, 1e9), jet: has(jets, j.jet) ? j.jet : 'swift', valley: has(valleys, j.valley) ? j.valley : VALLEYS[0].id, paint: COLORS.includes(j.paint) ? j.paint : 'steel', finish: Math.floor(num(j.finish, 0, 0, FINISH.length - 1)), jets, valleys, fit, bought, tint, up: u, best, kills: Math.round(num(j.kills, 0, 0, 1e9)), combo: Math.round(num(j.combo, 0, 0, 1e9)), hour: j.hour == null ? null : num(j.hour, 9.4, 4, 21), inv: j.inv ? 1 : 0, seen: num(j.seen, 0, 0, 9) };
}
export const jlevel = () => { const x = mine().xp; let l = 1; while (x >= needXP(l + 1)) l++; return l; };
/** the jet's numbers with everything fitted; tryOn swaps parts in for a preview, up for upgrades */
export const stats = (id = mine().jet, tryOn = {}, more = {}) => { const s = { ...JETS[id].st }, m = mine(), u = { ...m.up, ...more }, fit = { ...m.fit, ...tryOn }; for (const k in PARTS) { const fx = PARTS[k].opt[fit[k] || 0][3]; for (const q in fx) s[q] *= 1 + fx[q]; } s.speed *= 1 + u.engine * .03; s.boost *= 1 + u.engine * .03; s.tank *= 1 + u.engine * .12; s.dmg *= 1 + u.guns * .14; s.assist = .13 * (1 + u.aim * .18); s.lock = 1.5 * (1 + u.aim * .15); s.miss += u.racks; s.reload = 7 / (1 + u.racks * .12); s.armor += u.armor; s.turn *= 1 + u.stick * .05; s.agility *= 1 + u.stick * .05; return s; };
/** colours of your own choosing on top of the paint scheme */
export const ownTints = () => { const t = mine().tint, o = {}; for (const k in t) o[k] = TINTS[t[k]][1]; return Object.keys(o).length ? o : null; };
export { S, save, needXP, PAINTS, PARTS, FINISH, TINTS, AREAS };
