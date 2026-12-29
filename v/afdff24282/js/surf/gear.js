// What surfers can buy and choose: boards, upgrades, and how the save keeps them. Coins are shared with the bikes; surfing has its own level.
import { S, save, needXP } from '../save.js';
import { BEACHES } from './beaches.js';
export const BOARDS = {
  foam: { n: 'Foamie', size: "8'0\"", line: 'Big, soft and forgiving. Paddles into anything.', level: 1, price: 0, st: { drag: .0232, turn: 2.1, grip: 5, edge: 1.15, paddle: 4.7, stable: 1.35, pump: .85, popup: .5 } },
  fish: { n: 'Fish', size: "5'9\"", line: 'Short, wide and quick in small waves.', level: 2, price: 900, st: { drag: .0194, turn: 2.8, grip: 5.4, edge: 1.2, paddle: 4.0, stable: 1.0, pump: 1.2, popup: .52 } },
  short: { n: 'Shortboard', size: "6'1\"", line: 'Sharp turns off the top, needs a steeper wave.', level: 3, price: 1800, st: { drag: .0204, turn: 3.4, grip: 6.4, edge: 1.4, paddle: 3.6, stable: .85, pump: 1.3, popup: .5 } },
  step: { n: 'Step-up', size: "6'8\"", line: 'Holds its line when the waves get serious.', level: 5, price: 3000, st: { drag: .0186, turn: 2.9, grip: 7, edge: 1.6, paddle: 4.2, stable: 1.1, pump: 1.1, popup: .5 } },
  gun: { n: 'Gun', size: "9'0\"", line: 'Long and narrow, built for giant walls.', level: 8, price: 4500, st: { drag: .0166, turn: 2.2, grip: 7.5, edge: 1.8, paddle: 5.4, stable: 1.45, pump: .8, popup: .55 } },
  carbon: { n: 'Carbon pro', size: "6'0\"", line: 'Light and stiff. The quickest turns there are.', level: 10, price: 7500, st: { drag: .0180, turn: 3.8, grip: 7.2, edge: 1.7, paddle: 4.0, stable: 1.05, pump: 1.55, popup: .42 } },
};
export const BARS = [['Speed', s => (.0262 - s.drag) / .0105], ['Turning', s => s.turn / 4.1], ['Hold', s => s.edge / 1.95], ['Paddling', s => (s.paddle - 2.2) / 3.8], ['Balance', s => s.stable / 1.75]];
/** upgrades for the surfer; each has up to `max` steps */
export const UPS = {
  waves: { n: 'More waves', max: 5, cost: [300, 700, 1300, 2200, 3500], say: l => l >= 5 ? 'Every wave is worth riding' : `${60 + 8 * l}% of the waves are worth riding` },
  size: { n: 'Bigger waves', max: 5, cost: [250, 600, 1200, 2100, 3400], say: l => l ? `Sets up to ${l * 20}% bigger days` : 'Small days only' },
  paddle: { n: 'Paddle strength', max: 4, cost: [200, 500, 1000, 1800], say: l => `Catches waves ${l * 8}% earlier` },
  balance: { n: 'Balance', max: 4, cost: [250, 600, 1200, 2000], say: l => `Stands up to whitewater ${l * 15}% longer` },
  wax: { n: 'Wax and fins', max: 4, cost: [250, 600, 1200, 2000], say: l => `${l * 6}% more hold and quicker turns` },
};
export const PACES = [1, 2, 4, 8, 12, 24, 48, 96];
const num = (v, d, lo, hi) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/** the surf part of the save, always complete and in range whatever an old save or a pasted code holds */
export function mine() {
  const j = S.surf && typeof S.surf === 'object' ? S.surf : {}, own = (o, list, first) => { const r = { [first]: 1 }; for (const k of list) if (o && typeof o === 'object' && o[k]) r[k] = 1; return r; };
  if (j.ok === 1 && mine.last === j) return j; const u = {}, ju = j.up && typeof j.up === 'object' ? j.up : {}; for (const k in UPS) u[k] = Math.floor(num(ju[k], 0, 0, UPS[k].max)); const boards = own(j.boards, Object.keys(BOARDS), 'foam'), beaches = own(j.beaches, BEACHES.map(b => b.id), BEACHES[0].id), best = {}; for (const b of BEACHES) if (j.best && has(j.best, b.id)) best[b.id] = num(j.best[b.id], 0, 0, 20);
  return mine.last = S.surf = { ok: 1, xp: num(j.xp, 0, 0, 1e9), board: boards[j.board] ? j.board : 'foam', beach: beaches[j.beach] && !BEACHES.find(b => b.id === j.beach).soon ? j.beach : BEACHES[0].id, boards, beaches, up: u, best, size: Math.floor(num(j.size, u.size, 0, u.size)), hour: num(j.hour, 9, 0, 24), pace: PACES.includes(j.pace) ? j.pace : 24, seen: num(j.seen, 0, 0, 2) };
}
export const slevel = () => { const x = mine().xp; let l = 1; while (x >= needXP(l + 1)) l++; return l; };
export const stats = (id = mine().board) => { const s = { ...BOARDS[id].st }, u = mine().up; s.paddle *= 1 + u.paddle * .08; s.stable *= 1 + u.balance * .15; s.edge *= 1 + u.wax * .06; s.turn *= 1 + u.wax * .04; s.dig = 1; return s; };
export const height = (b, step = mine().size) => b.H[0] + (b.H[1] - b.H[0]) * step / 5;
export { S, save, needXP };
