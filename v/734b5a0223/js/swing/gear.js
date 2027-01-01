// What Halyard owns and has learned, how the save keeps it, and what it all does in the air. Coins are shared with the other games; swinging has its own level.
import { S, save, needXP } from '../save.js';
import { SUITS } from './suits.js';
import { BASE } from './fly.js';
/** the cities. file: where the plan of the city is kept */
export const CITIES = {
  chicago: { n: 'Chicago', d: 'Iron bridges, a deep river and trains above the street', load: () => import('./cities/chicago.js') },
  newyork: { n: 'New York', d: 'Canyons of brick and glass, a long park and a square full of lights', load: () => import('./cities/newyork.js') },
  hongkong: { n: 'Hong Kong', d: 'Thin towers, signs of light over every street and a harbor between', cost: 1500, lvl: 3, load: () => import('./cities/hongkong.js') },
  dubai: { n: 'Dubai', d: 'Needles of glass, a canal from the sea and a lake with dancing water', cost: 3000, lvl: 5, load: () => import('./cities/dubai.js') },
};
export const HOURS = ['morning', 'sunset', 'night'];
/** the skill tree. at: [column, row]; need: earlier skills; fx adds to the numbers of stats(), own opens something new */
export const TREE = {
  kick: { n: 'Clean release', at: [0, 0], cost: 220, d: 'Letting go on the way up throws you further', fx: { kick: .22 } },
  pump: { n: 'Strong swing', at: [0, 1], cost: 700, need: ['kick'], d: 'You gain speed faster on the line', fx: { pump: 4 } },
  long: { n: 'Long line', at: [0, 2], cost: 1700, need: ['pump'], d: 'The line reaches walls further away', fx: { reach: 12 } },
  full: { n: 'Full send', at: [0, 3], cost: 3400, need: ['long'], d: 'A higher top speed and an even bigger throw', fx: { top: 9, kick: .25 } },
  pull: { n: 'Second pull', at: [1, 0], cost: 240, d: 'Pull yourself forward twice before you need a new line', fx: { pulls: 1 } },
  quick: { n: 'Quick spin', at: [1, 1], cost: 750, need: ['pull'], d: 'Flips and spins turn faster, so they fit lower down', fx: { spin: .30 } },
  show: { n: 'Showtime', at: [1, 2], cost: 1900, need: ['quick'], d: 'Hold a flick in the air for the swan flip, the corkscrew and the cartwheel', own: 'show' },
  third: { n: 'Third pull', at: [1, 3], cost: 3600, need: ['show', 'long'], d: 'One more pull through the air', fx: { pulls: 1 } },
  feet: { n: 'Sure feet', at: [2, 0], cost: 200, d: 'Run up walls faster', fx: { climb: 3 } },
  far: { n: 'Far ledge', at: [2, 1], cost: 650, need: ['feet'], d: 'Zip to ledges further away', fx: { zip: 16 } },
  snap: { n: 'Snap pull', at: [2, 2], cost: 1800, need: ['far'], d: 'Zip there faster. Keep holding the line and you shoot off the ledge', fx: { zipV: 14 } },
  leap: { n: 'Big leap', at: [2, 3], cost: 3200, need: ['snap'], d: 'Jump much higher', fx: { jump: 3.2 } },
  light: { n: 'Light sail', at: [3, 0], cost: 260, d: 'The sail sinks more slowly', fx: { sail: .25 } },
  steep: { n: 'Steep dive', at: [3, 1], cost: 900, need: ['light'], d: 'Dive faster, and carry it into the next swing', fx: { dive: .28 } },
  warm: { n: 'Warm air', at: [3, 2], cost: 2100, need: ['steep'], d: 'Glide over the streets and the warm air lifts you', own: 'warm' },
  endless: { n: 'Endless glide', at: [3, 3], cost: 5000, need: ['warm', 'snap'], d: 'The sail hardly sinks at all', fx: { sail: .45 } },
};
/** gear that gets better step by step, whatever suit you wear */
export const UPS = { line: { n: 'Line', d: 'Reaches further' }, reel: { n: 'Reels', d: 'Swing faster' }, boot: { n: 'Boots', d: 'Run faster, jump higher' }, glove: { n: 'Gloves', d: 'Climb and zip faster' }, sail: { n: 'Sail', d: 'Glide longer' } }, UCOST = [200, 450, 850, 1400, 2200], UMAX = 5;
const num = (v, d, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), O = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
/** the swinging part of the save, always complete and in range whatever an old save or a pasted code holds */
export function mine() {
  const j = O(S.swing); if (j.ok === 1 && mine.last === j) return j; const own = (o, list, first) => { const r = {}; for (const k of first) r[k] = 1; for (const k of list) if (has(O(o), k) && o[k]) r[k] = 1; return r; }, ju = O(j.up), up = {}; for (const k in UPS) up[k] = Math.floor(num(ju[k], 0, 0, UMAX));
  const free = Object.keys(CITIES).filter(k => !CITIES[k].cost), suits = own(j.suits, Object.keys(SUITS), ['harbor']), cities = own(j.cities, Object.keys(CITIES), free), tree = own(j.tree, Object.keys(TREE), []); for (const k in tree) if ((TREE[k].need || []).some(n => !tree[n])) delete tree[k];
  return mine.last = S.swing = { ok: 1, xp: num(j.xp, 0, 0, 1e9), suit: typeof j.suit === 'string' && has(suits, j.suit) ? j.suit : 'harbor', suits, city: typeof j.city === 'string' && has(cities, j.city) ? j.city : free[0], cities, hour: Math.round(num(j.hour, 0, 0, 2)), tree, up, far: num(j.far, 0, 0, 1e12), fast: num(j.fast, 0, 0, 1e4), seen: num(j.seen, 0, 0, 99), music: j.music === 0 ? 0 : 1 };
}
export const slevel = () => { const x = mine().xp; let l = 1; while (x >= needXP(l + 1)) l++; return l; };
export const can = (k, tree = mine().tree) => (TREE[k].need || []).every(n => tree[n]);
/** the numbers the flying goes by, with this gear and these skills */
export function stats(m = mine()) {
  const u = m.up, r = { ...BASE, own: {} }; r.reach += u.line * 2.6; r.pump += u.reel * 1.1; r.top += u.reel * 2; r.run += u.boot * .5; r.sprint += u.boot * 1.0; r.jump += u.boot * .55; r.climb += u.glove * .9; r.zipV += u.glove * 3; r.sail += u.sail * .09;
  for (const k in m.tree) { const t = TREE[k]; if (t.own) r.own[t.own] = 1; for (const q in t.fx || {}) r[q] += t.fx[q]; } return r;
}
/** five bars, 1 to 10 and over: reach, speed, jump, climb, glide */
export const bars = (m = mine()) => { const r = stats(m); return [(r.reach - 50) / 3.6, (r.top - 30) / 2.9 + (r.pump - 12) * .12, (r.jump - 5) / 1.0, (r.climb - 3) / 1.45, (r.sail - .55) * 5.6]; };
export { S, save, needXP };
