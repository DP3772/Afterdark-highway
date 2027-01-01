// What a skier owns and has learned, how the save keeps it, and what it all does to the ride. Coins are shared with the other games; skiing has its own level.
import { S, save, needXP } from '../save.js';
import { SKIS, TOPS, DEFAULT } from './skis.js';
import { BASE } from './tricks.js';
/** the skill tree. at: [column, row]; need: earlier skills; fx adds to the numbers of stats(), own opens a trick */
export const TREE = {
  tuck: { n: 'Race tuck', at: [0, 0], cost: 220, d: 'Crouching low cuts more wind, so you go faster', fx: { tuck: .10 } },
  carve: { n: 'Clean carve', at: [0, 1], cost: 700, need: ['tuck'], d: 'Turns cost you much less speed', fx: { scrub: -.45, grip: .06 } },
  glide: { n: 'Long glide', at: [0, 2], cost: 1700, need: ['carve'], d: 'Your skis run on over flat snow', fx: { mu: -.008, drag: -.0004 } },
  wind: { n: 'Second wind', at: [0, 3], cost: 3400, need: ['glide'], d: 'After a fall you are up sooner and back at speed', fx: { start: 7, rise: -.9 } },
  legs: { n: 'Strong legs', at: [1, 0], cost: 240, d: 'Jump higher', fx: { pop: .35 } },
  knees: { n: 'Soft knees', at: [1, 1], cost: 750, need: ['legs'], d: 'Hard landings cost you less speed', fx: { hard: 1.4 } },
  send: { n: 'Big send', at: [1, 2], cost: 1900, need: ['knees', 'carve'], d: 'Jump much higher off a ramp', fx: { pop: .55 } },
  save: { n: 'Saved it', at: [1, 3], cost: 3600, need: ['send'], d: 'One fall in every run does not cost you your points', fx: { saves: 1 } },
  quick: { n: 'Quick turn', at: [2, 0], cost: 260, d: 'Spin and flip faster', fx: { spin: .10 } },
  dback: { n: 'Double backflip', at: [2, 1], cost: 900, need: ['quick'], own: 'dback' },
  dfront: { n: 'Double front flip', at: [2, 2], cost: 1600, need: ['dback'], own: 'dfront' },
  dcork: { n: 'Double cork', at: [2, 3], cost: 3200, need: ['dfront', 'send'], own: 'dcork' },
  feet: { n: 'Steady feet', at: [3, 0], cost: 200, d: 'Rails and butters wobble less', fx: { bal: .35 } },
  eye: { n: 'Rail eye', at: [3, 1], cost: 650, need: ['feet'], d: 'You hop onto rails from further off the line', fx: { eye: .45 } },
  flow: { n: 'Flow', at: [3, 2], cost: 1800, need: ['eye'], d: 'The circle fills faster, so combos multiply sooner', fx: { flow: .35, bal: .2 } },
  triple: { n: 'Triple flips', at: [3, 3], cost: 5000, need: ['flow', 'dcork'], own: 'triple' },
};
/** gear that gets better step by step; it goes with you from one pair of skis to the next */
export const UPS = { wax: { n: 'Wax', d: 'More speed' }, edge: { n: 'Edges', d: 'Tighter turns' }, boot: { n: 'Boots', d: 'Higher jumps' }, bind: { n: 'Bindings', d: 'Harder landings held' } }, UCOST = [200, 450, 850, 1400, 2200], UMAX = 5;
const num = (v, d, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), O = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
/** the skiing part of the save, always complete and in range whatever an old save or a pasted code holds */
export function mine() {
  const j = O(S.ski); if (j.ok === 1 && mine.last === j) return j; const own = (o, list, first) => { const r = {}; for (const k of first) r[k] = 1; for (const k of list) if (has(O(o), k) && o[k]) r[k] = 1; return r; }, ju = O(j.up), up = {}; for (const k in UPS) up[k] = Math.floor(num(ju[k], 0, 0, UMAX));
  const skis = own(j.skis, Object.keys(SKIS), [DEFAULT.ski]), tops = own(j.tops, Object.keys(TOPS), [DEFAULT.top]), tree = own(j.tree, Object.keys(TREE), []), goals = {}; for (const k in tree) if ((TREE[k].need || []).some(n => !tree[n])) delete tree[k]; for (const k in O(j.goals)) if (/^[a-z]\w{0,20}$/.test(k) && j.goals[k]) goals[k] = 1;
  return mine.last = S.ski = { ok: 1, xp: num(j.xp, 0, 0, 1e9), ski: typeof j.ski === 'string' && has(skis, j.ski) ? j.ski : DEFAULT.ski, skis, top: typeof j.top === 'string' && has(tops, j.top) ? j.top : DEFAULT.top, tops, tree, up, goals, best: Math.round(num(j.best, 0, 0, 1e9)), fast: num(j.fast, 0, 0, 3600), runs: Math.round(num(j.runs, 0, 0, 1e9)), seen: num(j.seen, 0, 0, 99), music: j.music === 0 ? 0 : 1 };
}
export const slevel = () => { const x = mine().xp; let l = 1; while (x >= needXP(l + 1)) l++; return l; };
export const can = (k, tree = mine().tree) => (TREE[k].need || []).every(n => tree[n]);
/** the five bars of a pair with your gear on, 1 to 10 and over: speed, grip, pop, spin, landing */
export const bars = (ski, up = mine().up) => { const [a, b, c, d, e] = SKIS[ski].st; return [a + up.wax * .7, b + up.edge * .7, c + up.boot * .7, d, e + up.bind * .7]; };
/** the numbers the ride goes by, for these skis with this gear and these skills */
export function stats(ski = mine().ski, m = mine()) {
  const [v, g, p, s, l] = bars(ski, m.up), r = { ...BASE, drag: .0088 - .00025 * v, mu: .0486 - .0009 * v, grip: 1 + (g - 5) * .055, pop: 3.5 + (p - 5) * .13, spin: 1 + (s - 5) * .05, hard: 17 + (l - 4) * .40, bal: 1, own: {} };
  for (const k in m.tree) { const t = TREE[k]; if (t.own) r.own[t.own] = 1; for (const q in t.fx || {}) r[q] += t.fx[q]; } return r;
}
export { S, save, needXP };
