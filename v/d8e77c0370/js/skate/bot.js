// A skater who plays by himself: the rival in a race, and the one who tries out every street in the tests.
import { FLIPS } from './tricks.js';
/** o: tricks 0..1 how often he flips or grinds, f a random source */
export function bot(r, o = {}) {
  if (r.mode !== 'roll' || r.held || r.idle) return; const f = o.f || Math.random, c = r.c, u = r.lx(r.x), L = c.len, v = Math.max(1, r.v), gap = x => (x - u + L) % L; let best = 99, at = 0, k = ''; if (!r.street) { for (const s of c.stairs) { const d = gap(s.x0); if (d < best && d < 12) { best = d; at = .10; k = 'stairs'; } } if (Math.abs(r.z) < .8) for (const b of c.blocks) { const d = gap(b.x0); if (d < best && d < 12) { best = d; at = .27 + .2 / v; k = 'block'; } } if (o.tricks && !(best / v < 1.3)) for (const g of c.rails) { const d = gap(g.x0); if (d < best && d < 12 && !g.low && r.want !== g) { if (f() < o.tricks * .5) { best = d; at = .36; k = 'rail'; } } } }
  const t = best / v; if (r.hold) { if (t <= at || (k === '' && r.hold.t > .5)) { const flip = o.tricks && k !== 'rail' && f() < o.tricks, d = flip ? [0, 1, 3, 4, 7][Math.floor(f() * 5)] : 2; if (o.tricks && f() < o.tricks * .3 && k !== 'rail') r.turn(f() < .5 ? 1 : -1); r.flick(r.hold.side, d); if (o.tricks && f() < o.tricks * .5) { r.choice = { side: f() < .5 ? 'L' : 'R', dir: Math.floor(f() * 8) }; } if (o.tricks && f() < .3 * o.tricks) r.manual(f() < .5 ? 1 : -1); } return; }
  if (t < at + .34) { r.press(f() < .7 ? 'L' : 'R'); return; } if (r.man && f() < .01) r.manual(r.man, 0); if (o.tricks && f() < o.tricks * .012 && t > 1.4) r.press('L'); if (r.pushT < 0 && r.v < (o.v ?? 5)) r.push();
}
void FLIPS;
