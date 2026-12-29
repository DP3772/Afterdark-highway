// What skaters can buy and choose: decks, clothes, upgrades, and how the save keeps them. Coins are shared with the other games; skating has its own level.
import { S, save, needXP } from '../save.js';
import { CITIES } from './cities.js';
export const BOARDS = {
  maple: { n: 'Maple classic', line: 'A solid first deck. Does everything.', level: 1, price: 0, st: { top: 7.6, pop: 1, spin: 1, balance: 1, turn: 1 } },
  sun: { n: 'Sunbeam', line: 'Light tail, more height on every ollie.', level: 2, price: 700, st: { top: 7.7, pop: 1.12, spin: 1.03, balance: .97, turn: 1.04 } },
  night: { n: 'Nightline', line: 'Narrow and quick. Flips and spins come round fast.', level: 3, price: 1500, st: { top: 7.8, pop: 1.05, spin: 1.16, balance: .94, turn: 1.1 } },
  moss: { n: 'Mossback', line: 'Wide and steady. Grinds hold for ages.', level: 4, price: 2300, st: { top: 7.9, pop: 1.04, spin: .99, balance: 1.28, turn: .97 } },
  ice: { n: 'Glacier', line: 'Hard, fast wheels for long streets.', level: 6, price: 3600, st: { top: 9.0, pop: 1.08, spin: 1.05, balance: 1.06, turn: 1.03 } },
  gold: { n: 'Gold plate', line: 'The best of everything.', level: 9, price: 7000, st: { top: 9.2, pop: 1.2, spin: 1.2, balance: 1.3, turn: 1.12 } },
};
export const BARS = [['Speed', s => (s.top - 6.4) / 4.4], ['Pop', s => (s.pop - .7) / .95], ['Flip and spin', s => (s.spin - .7) / .85], ['Balance', s => (s.balance - .6) / 1.35], ['Turning', s => (s.turn - .6) / .65]];
export const UPS = {
  pop: { n: 'Pop', max: 5, cost: [250, 600, 1200, 2000, 3200], say: l => l ? `Ollies ${l * 7}% higher` : 'How high you ollie' },
  push: { n: 'Push', max: 5, cost: [200, 500, 1000, 1800, 2900], say: l => l ? `Top speed ${l * 5}% higher, stronger pushes` : 'Top speed and push strength' },
  flick: { n: 'Flick', max: 4, cost: [250, 600, 1200, 2000], say: l => l ? `Flips and spins ${l * 6}% quicker` : 'How quickly the board and you turn' },
  wax: { n: 'Wax', max: 4, cost: [200, 500, 1000, 1700], say: l => l ? `Grinds slide ${l * 22}% longer` : 'How far you slide on a grind' },
  balance: { n: 'Balance', max: 4, cost: [250, 600, 1200, 2000], say: l => l ? `${l * 14}% steadier on grinds and manuals` : 'Steadier on grinds and manuals' },
  grip: { n: 'Car grip', max: 4, cost: [250, 600, 1200, 2000], say: l => l ? `Car rides score ${l * 25}% more` : 'More points for holding onto cars' },
};
const num = (v, d, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const FITS = { street: { n: 'Everyday', price: 0 }, black: { n: 'Black tee', price: 200 }, forest: { n: 'Forest', price: 300 }, sky: { n: 'Washed blue', price: 300 }, rust: { n: 'Rust', price: 400 } };
/** the skate part of the save, always complete and in range whatever an old save or a pasted code holds */
export function mine() {
  const j = S.skate && typeof S.skate === 'object' ? S.skate : {}, own = (o, list, first) => { const r = { [first]: 1 }; for (const k of list) if (o && typeof o === 'object' && has(o, k) && o[k]) r[k] = 1; return r; }; if (j.ok === 1 && mine.last === j) return j;
  const u = {}, ju = j.up && typeof j.up === 'object' ? j.up : {}; for (const k in UPS) u[k] = Math.floor(num(ju[k], 0, 0, UPS[k].max)); const boards = own(j.boards, Object.keys(BOARDS), 'maple'), cities = own(j.cities, CITIES.map(c => c.id), CITIES[0].id), fits = own(j.fits, Object.keys(FITS), 'street'), best = {}; for (const c of CITIES) if (j.best && has(j.best, c.id)) best[c.id] = Math.round(num(j.best[c.id], 0, 0, 1e9));
  return mine.last = S.skate = { ok: 1, xp: num(j.xp, 0, 0, 1e9), board: has(boards, j.board) ? j.board : 'maple', city: has(cities, j.city) && !CITIES.find(c => c.id === j.city).soon ? j.city : CITIES[0].id, fit: has(fits, j.fit) ? j.fit : 'street', boards, cities, fits, up: u, best, combo: Math.round(num(j.combo, 0, 0, 1e9)), hour: j.hour == null ? null : num(j.hour, 15, 5, 20), seen: num(j.seen, 0, 0, 9) };
}
export const slevel = () => { const x = mine().xp; let l = 1; while (x >= needXP(l + 1)) l++; return l; };
export const stats = (id = mine().board) => { const s = { ...BOARDS[id].st }, u = mine().up; s.pop *= 1 + u.pop * .07; s.top *= 1 + u.push * .05; s.push = 1 + u.push * .08; s.spin *= 1 + u.flick * .06; s.slide = 1 + u.wax * .22; s.balance *= 1 + u.balance * .14; s.hold = 1 + u.grip * .25; return s; };
export { S, save, needXP };
