// What a skater owns and has learned, and how the save keeps it. Coins are shared with the other games; skating has its own level.
import { S, save, needXP } from '../save.js';
import { CITIES } from './cities.js';
import { DECKS, WHEELS } from './deck.js';
import { SPECIAL } from './tricks.js';
export const SKATERS = { noel: { n: 'Noel', cost: 0 }, mara: { n: 'Mara', cost: 0 }, theo: { n: 'Theo', cost: 500 }, iris: { n: 'Iris', cost: 500 } };
export const TOPS = { own: ['Own', 0, 0], ash: ['Ash', 0x8d9296, 120], ink: ['Ink', 0x25272c, 120], sage: ['Sage', 0x7f9a7c, 160], clay: ['Clay', 0xb5603f, 160], sky: ['Sky', 0x7fa6c4, 200], butter: ['Butter', 0xe3c367, 200], plum: ['Plum', 0x6d4a68, 240] };
export const PANTS = { own: ['Own', 0, 0], denim: ['Denim', 0x3f5470, 120], black: ['Black', 0x27282c, 120], sand: ['Sand', 0xbfa67d, 160], olive: ['Olive', 0x5f6844, 160], brick: ['Brick', 0x8a4334, 200] };
export const HATS = { own: ['Own', 0, 0], red: ['Red', 0xb0472f, 80], navy: ['Navy', 0x26385a, 80], cream: ['Cream', 0xe5dbc4, 120], moss: ['Moss', 0x4d6b48, 120] };
export const DCOST = { maple: 0, night: 300, moss: 300, sun: 500, ice: 700, gold: 1500 }, WCOST = { cream: 0, red: 150, mint: 150, black: 150 };
export const UPS = { speed: { n: 'Speed', d: 'Push harder and roll faster' }, pop: { n: 'Pop', d: 'Jump higher and further' }, spin: { n: 'Spin', d: 'Turn faster in the air' }, bal: { n: 'Balance', d: 'Steadier grinds and manuals' } }, UCOST = [200, 450, 800, 1300, 2000], UMAX = 5;
const num = (v, d, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), O = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
/** the skating part of the save, always complete and in range whatever an old save or a pasted code holds */
export function mine() {
  const j = O(S.skate); if (j.ok === 2 && mine.last === j) return j; const own = (o, list, first) => { const r = {}; for (const k of first) r[k] = 1; for (const k of list) if (has(O(o), k) && o[k]) r[k] = 1; return r; }, ju = O(j.up), up = {}; for (const k in UPS) up[k] = Math.floor(num(ju[k], 0, 0, UMAX));
  const cities = own(j.cities, CITIES.map(c => c.id), ['philly']), boards = own(j.boards, Object.keys(DECKS), ['maple']), wheels = own(j.wheels, Object.keys(WHEELS), ['cream']), skaters = own(j.skaters, Object.keys(SKATERS), ['noel', 'mara']), tricks = own(j.tricks, Object.values(SPECIAL).map(t => t.id), []), wear = {}, goals = {}, stars = {}, best = {}, tot = {}; for (const [t, L] of [['t', TOPS], ['p', PANTS], ['h', HATS]]) for (const k in L) if (O(j.wear)[t + k]) wear[t + k] = 1;
  for (const c of CITIES) { goals[c.id] = {}; for (const k in O(O(j.goals)[c.id])) if (/^[a-z]\w{0,20}$/.test(k)) goals[c.id][k] = 1; stars[c.id] = {}; for (const k in O(O(j.stars)[c.id])) if (/^[a-z]\w{0,20}$/.test(k)) stars[c.id][k] = Math.round(num(j.stars[c.id][k], 0, 0, 3)); if (has(O(j.best), c.id)) best[c.id] = Math.round(num(j.best[c.id], 0, 0, 1e9)); } for (const k of ['grind', 'man', 'car']) tot[k] = Math.round(num(O(j.tot)[k], 0, 0, 1e9));
  const pickw = (t, L) => { const k = O(j.on)[t]; return typeof k === 'string' && has(L, k) && (k === 'own' || wear[t + k]) ? k : 'own'; };
  return mine.last = S.skate = { ok: 2, xp: num(j.xp, 0, 0, 1e9), city: has(cities, j.city) ? j.city : 'philly', cities, board: has(boards, j.board) ? j.board : 'maple', boards, wheel: has(wheels, j.wheel) ? j.wheel : 'cream', wheels, who: has(skaters, j.who) ? j.who : 'noel', skaters, tricks, wear, on: { t: pickw('t', TOPS), p: pickw('p', PANTS), h: pickw('h', HATS) }, up, goals, stars, best, tot, hour: j.hour == null ? null : num(j.hour, 16.6, 0, 24), music: j.music === 0 ? 0 : 1, seen: num(j.seen, 0, 0, 99) };
}
export const slevel = () => { const x = mine().xp; let l = 1; while (x >= needXP(l + 1)) l++; return l; };
/** colours chosen over the skater's own clothes */
export const wearing = (on = mine().on) => { const o = {}; if (on.t !== 'own') o.top = TOPS[on.t][1]; if (on.p !== 'own') o.pants = PANTS[on.p][1]; if (on.h !== 'own') o.hat = HATS[on.h][1]; return o; };
export { S, save, needXP };
