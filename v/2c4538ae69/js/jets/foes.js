// The other jets: they glide in from the sides of the screen, cross in front of you, weave, and leave. Also the guns and missiles, both ways.
import * as T from 'three';
import { Craft } from './craft.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, V = () => new T.Vector3(), rnd = (a, b) => a + Math.random() * (b - a);
export const KINDS = {
  dart: { n: 'Dart', hp: 3, pts: 150, paint: 'desert', v: 1.1 }, kestrel: { n: 'Kestrel', hp: 4, pts: 200, paint: 'forest', v: 1.05 }, merlin: { n: 'Merlin', hp: 6, pts: 300, paint: 'ocean', v: 1, arms: 1 },
  manta: { n: 'Manta', hp: 4, pts: 260, paint: 'night', v: .95 }, raven: { n: 'Raven', hp: 8, pts: 420, paint: 'night', v: 1.15, arms: 1 }, heavy: { n: 'Heavy bomber', hp: 34, pts: 1500, paint: 'forest', v: .45 },
};
export class Foes {
  constructor(w) { this.w = w; this.on = []; this.pool = {}; this.shots = []; this.miss = []; this.ev = []; this.lock = null; this.lockT = 0; this.mpool = []; }
  clear() { for (const f of this.on) this.park(f); this.on.length = 0; for (const m of this.miss) m.g.visible = false; this.miss.length = 0; this.shots.length = 0; this.ev.length = 0; this.lock = this.aim = null; this.lockT = 0; this.wave = 0; this.gap = 2.2; this.plan = []; this.cool = 0; }
  park(f) { f.c.g.visible = false; (this.pool[f.k] ||= []).push(f.c); }
  /** pattern: cross, weave, dive, pass (overtakes you from behind). side: the edge of the screen it comes from */
  spawn(k, o = {}) { const K = KINDS[k], c = (this.pool[k] ||= []).pop() || new Craft(k, this.w.sky, this.w.noise, K.paint); if (!c.g.parent) this.w.scene.add(c.g); c.g.visible = true; c.whole(); c.amt.value = 1; c.u.uLift.value = .9; c.g.scale.setScalar(1.3); const f = { k, K, c, hp: K.hp * (o.hp || 1), t: -(o.wait || 0), side: o.side || (Math.random() < .5 ? -1 : 1), pat: o.pat || 'cross', f: o.f ?? rnd(95, 150), u: o.u ?? rnd(-14, 26), dr: o.dr || 0, du: o.du || 0, df: o.df || 0, ph: rnd(0, 6), T: o.T || rnd(5.5, 7) / K.v, p: V(), v: V(), at: V(), yaw: 0, roll: 0, hit: 0, size: c.half * 1.3, arm: K.arms || o.arms ? rnd(1.6, 3.2) : 0, fresh: 1 }; this.on.push(f); return f; }
  /** what comes in each wave: more kinds and bigger groups as it goes */
  next() {
    const n = ++this.wave, l = this.w.level || 1, d = n + (l - 1) * .5, S = (Math.random() < .5 ? -1 : 1), pick = a => a[Math.floor(Math.random() * a.length)], small = d < 3 ? ['dart', 'kestrel'] : d < 6 ? ['dart', 'kestrel', 'manta', 'merlin'] : ['kestrel', 'manta', 'merlin', 'raven'], P = this.plan = []; const add = (k, o) => P.push([k, o]);
    if (n % 6 === 0) { add('heavy', { side: S, pat: 'cross', T: 17, f: 190, u: 24 }); for (const q of [-1, 1]) add(pick(small), { side: q, pat: 'weave', wait: 2 + q, T: 9, arms: d > 7 }); }
    else if (n % 6 === 1) { const k = pick(small); for (let i = 0; i < Math.min(4, 2 + (d > 3)); i++) add(k, { side: S, pat: 'cross', wait: i * .75, dr: 0, du: i * 7, f: 95 + i * 16, u: 4, T: 6.5 }); }
    else if (n % 6 === 2) { for (const q of [-1, 1]) add(pick(small), { side: q, pat: 'weave', wait: q > 0 ? 0 : 1.1, T: 8.5, u: 6 + q * 9 }); }
    else if (n % 6 === 3) { const k = pick(small); for (const [r, b] of [[0, 0], [-1, 1], [1, 1], ...(d > 5 ? [[-2, 2], [2, 2]] : [])]) add(k, { side: S, pat: 'cross', dr: r * 19, df: b * 17, du: -b * 3, f: 115, u: 10, T: 7.5 }); }
    else if (n % 6 === 4) { for (let i = 0; i < 2 + (d > 6); i++) add(pick(small), { side: i % 2 ? 1 : -1, pat: 'pass', wait: i * 1.2, u: 2 + i * 6, T: 9 }); }
    else { for (let i = 0; i < 3 + (d > 6); i++) add(pick(small), { side: i % 2 ? 1 : -1, pat: i % 2 ? 'dive' : 'cross', wait: i * 1.3, T: 6.5 }); }
    for (const [k, o] of P) { const m = KINDS[k]; o.arms = o.arms || (d > 4 && Math.random() < .3); o.hp = 1 + Math.max(0, d - 6) * .06; this.spawn(k, o); } this.ev.push({ k: 'wave', n, heavy: n % 6 === 0 });
  }
  update(dt, fl) {
    const w = this.w, L = w.land, P = fl.p; this.ry = (this.ry ?? P.y) + (P.y - (this.ry ?? P.y)) * (1 - Math.exp(-dt * .55)); if (Math.abs(this.ry - P.y) > 260) this.ry = P.y + Math.sign(this.ry - P.y) * 260;
    if (!fl.dead && !this.calm) { if (!this.on.some(f => !f.down)) { this.gap -= dt; if (this.gap <= 0) { this.gap = 2.4; this.next(); } } }
    const hf = Math.tan(w.cam.fov * Math.PI / 360) * w.asp;
    for (let i = this.on.length - 1; i >= 0; i--) {
      const f = this.on[i], o = f.p; f.t += dt; f.hit = Math.max(0, f.hit - dt * 6); if (f.t < 0) { f.c.g.visible = false; continue; } f.c.g.visible = true;
      if (f.gone) { this.fallApart(f, dt, i); continue; }
      if (f.down) { f.down += dt; f.v.y -= 26 * dt; o.addScaledVector(f.v, dt); f.roll += f.spin * dt; f.pit = (f.pit || 0) + (-.5 - (f.pit || 0)) * dt * .8; if (Math.random() < dt * 38) { w.fx.puff(3, o.x, o.y, o.z, f.v.x * .5, 4, f.v.z * .5, 2.5, 6, 1.6); w.fx.puff(1, o.x, o.y, o.z, f.v.x * .7, 2, f.v.z * .7, 1.8, 3, .5); } const g = L.height(o.x, o.z); if (f.down > f.fall || o.y < g + 3) { w.fx.blast(o, f.v.clone().multiplyScalar(.4), f.size > 12 ? 2.4 : 1.1); this.ev.push({ k: 'boom', at: o, big: f.size > 12 }); this.burst(f, o.y < g + 8); continue; } this.pose(f, dt); continue; }
      const u = f.t / f.T, F0 = f.f + f.df, edge = hf * F0 + 26 + f.size * 1.5; let r, a = f.u, z = F0; const s = f.side;
      if (f.pat === 'cross') { r = s * edge * (1 - 2 * (u * .7 + sm(u) * .3)); a += Math.sin(f.t * 1.1 + f.ph) * 6; z = F0 + 24 * (1 - u) - 22 * Math.sin(u * 3.14); }
      else if (f.pat === 'weave') { const e = sm(u / .22), l = sm((u - .82) / .18); r = s * edge * (1 - e) + Math.sin(f.t * 1.05 + f.ph) * 44 * e * (1 - l) - s * edge * l * 1.15; a += Math.sin(f.t * .8 + f.ph) * 15 * e + l * 40; }
      else if (f.pat === 'dive') { r = s * edge * (1 - 2 * u); a += 95 * (1 - sm(u / .55)) + 26 * sm((u - .6) / .4); }
      else { const e = sm(u / .28), l = sm((u - .78) / .22); z = -46 + (F0 + 46) * e + l * 300; r = s * (24 + 8 * Math.sin(f.t)) * (1 - .4 * e) + Math.sin(f.t * .9 + f.ph) * 34 * e; a = a * e + 5 + l * 80; }
      if (u >= 1.02) { this.ev.push({ k: 'gone' }); this.park(f); this.on.splice(i, 1); continue; }
      // the formation keeps level with you along the valley, so steering really moves your aim
      const zz = P.z - z, near = f.pat === 'pass' ? 1 - sm(u / .3) : 0, base = L.mid(zz) + (P.x - L.mid(P.z)) * (near + (1 - near) * .35), see = f.pat === 'pass' ? 0 : 1 - sm((u - .12) / .4), ps = cl(fl.psi, -1.2, 1.2), sp = Math.sin(ps), cp = Math.cos(ps), x = (base + r + f.dr) * (1 - see) + (P.x + sp * z + cp * (r + f.dr)) * see, zw = zz * (1 - see) + (P.z - cp * z + sp * (r + f.dr)) * see; let y = (this.ry * (1 - near) + P.y * near) + a + f.du; const vx = f.fresh ? 0 : f.v.x; let g = 0; for (const q of [0, .5, 1, 1.6]) g = Math.max(g, L.height(x + vx * q, zw - fl.v * q * .6) - q * 22); y = Math.max(y, g + 34 + f.size); f.y = f.fresh ? y : f.y + (y - f.y) * (1 - Math.exp(-dt * (y > f.y ? 3.2 : 1.5))); f.y = Math.max(f.y, L.height(x, zw) + 9);
      const nx = x, ny = f.y, nz = zw; if (!f.fresh && dt > 0) { const k = 1 - Math.exp(-dt * 9); f.v.x += ((nx - o.x) / dt - f.v.x) * k; f.v.y += ((ny - o.y) / dt - f.v.y) * k; f.v.z += ((nz - o.z) / dt - f.v.z) * k; } else f.v.set(0, 0, -fl.v); o.set(nx, ny, nz); f.fresh = 0; this.pose(f, dt);
      if (f.hp < f.K.hp * .5 && Math.random() < dt * 22) w.fx.puff(3, o.x, o.y, o.z, f.v.x * .7, 2, f.v.z * .7, 1.6, 4, 1.1, .8);
      if (f.arm && !fl.dead && u > .15 && u < .8) { f.arm -= dt; if (f.arm <= 0) { f.arm = 0; if (this.miss.filter(m => m.foe).length < 2) this.launch(f, null, fl); } }
      if (!fl.dead && !fl.safe && o.distanceToSquared(fl.at) < (f.size * .7 + 4) ** 2) { this.hurt(f, 99, fl); fl.damage(); }
    }
    this.guns(dt, fl); this.missiles(dt, fl);
  }
  /** the jet comes apart: its pieces keep its speed for a moment, trail smoke and fall */
  burst(f, low) { f.gone = .001; f.c.shatter(f.size > 12 ? 1.5 : 1); if (low) { f.v.multiplyScalar(.25); f.v.y = 16; } else f.v.multiplyScalar(.75); }
  fallApart(f, dt, i) {
    const w = this.w, S = f.c.sh, g = w.land.height(f.p.x, f.p.z), q = Foes.q ||= V(); f.gone += dt; const k = Math.exp(-dt * .55); f.v.x *= k; f.v.z *= k; f.v.y -= 22 * dt; f.p.addScaledVector(f.v, dt); if (f.p.y < g) { f.p.y = g; f.v.set(0, 0, 0); } S.u.fT.value = f.gone; f.c.g.position.copy(f.p); f.c.g.updateMatrixWorld(); f.c.u.uHit.value = 0;
    if (f.gone < 1.7) for (let n = 0; n < S.c.length; n += 2) if (Math.random() < dt * 26 * w.fx.am) { S.at(n, f.c.g.matrixWorld, q); w.fx.puff(f.gone < .5 && Math.random() < .5 ? 1 : 3, q.x, q.y, q.z, f.v.x * .6, f.v.y * .4 + 3, f.v.z * .6, .8, 3.4, .9, .7); } if (f.gone > 3.2 || f.v.lengthSq() === 0 && f.gone > .8) { this.park(f); this.on.splice(i, 1); }
  }
  pose(f, dt) { const v = f.v, h = Math.hypot(v.x, v.z) || 1, ya = Math.atan2(v.x, -v.z), e = Foes.e ||= new T.Euler(); if (!f.down) { const dy = Math.atan2(Math.sin(ya - f.yaw), Math.cos(ya - f.yaw)); f.yaw += dy * (1 - Math.exp(-dt * 6)); f.tr = (f.tr || 0) + (dy / Math.max(dt, .001) * .06 * 6 * dt * 8 - (f.tr || 0)) * (1 - Math.exp(-dt * 3)); const want = cl(f.yaw * 1.5 + f.tr * 2, -1.35, 1.35); f.roll += (want - f.roll) * (1 - Math.exp(-dt * 3)); f.pit = Math.atan2(v.y, h) * .8; } e.set(f.pit || 0, -f.yaw, -f.roll, 'YXZ'); f.c.g.quaternion.setFromEuler(e); f.c.g.position.copy(f.p); f.c.u.uHit.value = f.hit; }
  hurt(f, d, fl, by) { if (f.down) return; f.hp -= d; f.hit = 1; if (f.hp <= 0) { f.down = .001; f.fall = f.size > 12 ? 2.6 : rnd(.5, 1.5); f.spin = rnd(3, 7) * (Math.random() < .5 ? -1 : 1) * (f.size > 12 ? .12 : 1); this.w.fx.blast(f.p, f.v, f.size > 12 ? 1.6 : .8); if (f.size <= 12 && (by === 'missile' || d > 50 || Math.random() < .45)) this.burst(f); this.ev.push({ k: 'kill', f, by, p: f.K.pts }); if (this.lock === f) { this.lock = null; this.lockT = 0; } } }
  /** picks what the guns help you aim at, and what a missile can lock on to */
  target(fl) { const d = Foes.d ||= V(), n = Foes.n ||= V(); n.set(0, 0, -1).applyQuaternion(fl.q); if (fl.trick) n.copy(fl.d); let best = null, bs = 9; for (const f of this.on) { if (f.down || f.t < 0) continue; d.copy(f.p).sub(fl.at); const D = d.length(); if (D < 20 || D > 900) continue; const a = Math.acos(cl(d.dot(n) / D, -1, 1)), s = a + D * .00012; if (a < .62 && s < bs) { bs = s; best = f; f.off = a; f.D = D; } } return best; }
  guns(dt, fl) {
    const w = this.w, b = this.aim = fl.dead ? null : this.target(fl), s = w.stats; if (b && b.off < .42) { if (this.lock !== b) { this.lock = b; this.lockT = 0; } this.lockT += dt * s.lock; } else { this.lock = null; this.lockT = 0; } this.cool -= dt; if (b) { const t = b.D / 1250; b.at.copy(b.p).addScaledVector(b.v, t).addScaledVector(fl.d, -fl.v * t * 0); }
    if (this.fire && !fl.dead && this.cool <= 0) { this.cool = Math.max(this.cool, -.05) + 1 / s.rate; const n = V().set(0, 0, -1).applyQuaternion(fl.q), g = w.jet.gun, m = V().set(this.sd = -(this.sd || 1), 0, 0); m.set(g[0] * this.sd, g[1], g[2]).applyQuaternion(fl.q).add(fl.at); if (fl.trick) n.copy(fl.d); const vel = V().copy(n).multiplyScalar(1250); if (b && b.off < s.assist) { const q = V().copy(b.at).sub(m).normalize(), k = 1 - .55 * sm(b.off / s.assist); n.lerp(q, b.off < s.assist * .55 ? 1 : k).normalize(); vel.copy(n).multiplyScalar(1250); } n.x += rnd(-1, 1) * .0035; n.y += rnd(-1, 1) * .0035; vel.copy(n).multiplyScalar(1250); const o = w.fx.shot(m, vel, .95); this.shots.push(o); w.fx.puff(2, m.x + n.x * 2, m.y + n.y * 2, m.z + n.z * 2, fl.d.x * fl.v, fl.d.y * fl.v, fl.d.z * fl.v, .75, 2, .05, .8); this.ev.push({ k: 'gun' }); }
    for (let i = this.shots.length - 1; i >= 0; i--) { const o = this.shots[i]; if (o.l <= 0) { this.shots.splice(i, 1); continue; } const a = V().set(o.x - o.vx * dt, o.y - o.vy * dt, o.z - o.vz * dt), c = V().set(o.x, o.y, o.z), ab = c.clone().sub(a), ll = ab.lengthSq(); let dead = 0; for (const f of this.on) { if (f.down || f.t < 0) continue; const rel = f.p.clone().sub(a), t = cl(rel.dot(ab) / ll, 0, 1), d2 = a.clone().addScaledVector(ab, t).distanceToSquared(f.p), R = f.size * .55 + 2.6; if (d2 < R * R) { this.hurt(f, s.dmg, fl, 'gun'); const h = a.addScaledVector(ab, t); for (let q = 0; q < 3; q++) w.fx.puff(2, h.x, h.y, h.z, f.v.x + rnd(-30, 30), f.v.y + rnd(-10, 30), f.v.z + rnd(-30, 30), .8, -1, .25, 1); this.ev.push({ k: 'hit' }); dead = 1; break; } } if (!dead && o.y < w.land.height(o.x, o.z)) { w.fx.puff(0, o.x, o.y + 1, o.z, 0, 9, 0, 1.5, 9, .7, .7); dead = 1; } if (dead) { o.l = 0; this.shots.splice(i, 1); } }
  }
  launch(from, to, fl) { let g = this.mpool.pop(); if (!g) { g = new T.Mesh(Foes.mg ||= rocket(), new T.MeshBasicMaterial({ color: 0x9aa0a6 })); g.frustumCulled = false; this.w.scene.add(g); } g.visible = true; const p = (from ? from.p : fl.at).clone(), v = from ? from.v.clone().multiplyScalar(.85) : fl.d.clone().multiplyScalar(fl.v + 90); if (!from) p.add(V().set((this.ms = -(this.ms || 1)) * 3, -1, 0).applyQuaternion(fl.q)); else v.y += 10; this.miss.push({ g, p, v, to, foe: !!from, t: 0, sm: 0 }); this.ev.push({ k: from ? 'warn' : 'launch' }); }
  missiles(dt, fl) {
    const w = this.w; for (let i = this.miss.length - 1; i >= 0; i--) {
      const m = this.miss[i], tgt = m.foe ? fl.at : m.to && !m.to.down && this.on.includes(m.to) ? m.to.p : null; m.t += dt; let end = m.t > 6; const sp = m.foe ? 90 + m.t * 40 : Math.min(760, fl.v + 120 + m.t * 420);
      if (tgt) { const tv = m.foe ? V().copy(fl.d).multiplyScalar(fl.v) : m.to.v, D = m.p.distanceTo(tgt), rel = V().copy(tgt).sub(m.p); let d; if (m.foe) { d = rel.normalize().multiplyScalar(sp).add(tv.multiplyScalar(m.lost ? .55 : .97)); if (!m.lost) m.v.lerp(d, 1 - Math.exp(-dt * 3.2)); } else { d = rel.addScaledVector(tv, D / sp * .6).normalize().multiplyScalar(sp); m.v.lerp(d, 1 - Math.exp(-dt * 7)); }
        if (m.foe && !m.lost && D < 34 && fl.evading) { m.lost = 1; m.v.addScaledVector(V().set(rnd(-1, 1), rnd(.3, 1), 0).normalize(), 90); this.ev.push({ k: 'dodge' }); m.t = Math.max(m.t, 5); }
        if (!m.lost && D < (m.foe ? 9 : m.to.size * .5 + 9)) { end = 2; if (m.foe) { if (fl.damage()) this.ev.push({ k: 'struck' }); } else this.hurt(m.to, w.stats.mdmg, fl, 'missile'); w.fx.blast(m.p, m.foe ? V().copy(fl.d).multiplyScalar(fl.v) : m.to.v, .55); } m.D = D; }
      m.p.addScaledVector(m.v, dt); if (m.p.y < w.land.height(m.p.x, m.p.z) + 1) { end = 2; w.fx.blast(m.p, V(), .7); } m.sm += dt; while (m.sm > .016) { m.sm -= .016; const b = Math.random(); w.fx.puff(0, m.p.x - m.v.x * .016 * b, m.p.y - m.v.y * .016 * b, m.p.z - m.v.z * .016 * b, m.v.x * .12, m.v.y * .12, m.v.z * .12, .55, 2.4, m.foe ? 1.5 : 1.2, .9); } w.fx.puff(2, m.p.x, m.p.y, m.p.z, m.v.x, m.v.y, m.v.z, 1.5, 0, .03, 1); m.g.position.copy(m.p); m.g.lookAt(V().copy(m.p).add(m.v)); if (end) { if (end !== 2 && m.lost) w.fx.blast(m.p, m.v, .5); m.g.visible = false; this.mpool.push(m.g); this.miss.splice(i, 1); }
    }
  }
  shift(dz) { for (const f of this.on) { f.p.z += dz; f.at.z += dz; } for (const m of this.miss) m.p.z += dz; }
  tick(cam, t) { for (const f of this.on) if (f.t >= 0) f.c.tick(cam, t + f.ph, f.down ? .1 : f.pat === 'pass' ? .9 : .35); }
}
function rocket() { const g = new T.CylinderGeometry(.09, .11, 3, 8); g.rotateX(Math.PI / 2); return g; }
