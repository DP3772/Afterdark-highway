// The flying itself: your jet in the valley, the camera behind it, the enemies and the effects, frame by frame.
import * as T from 'three';
import { Scene_ } from './scene.js';
import { Craft } from './craft.js';
import { HeroJet } from './herojet.js';
import { Flight } from './flight.js';
import { Foes } from './foes.js';
import { Fx } from './fx.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const GEAR = { rate: 15, dmg: 1, lock: 1.5, assist: .13, mdmg: 9 };
export class World extends Scene_ {
  constructor(R, P) { super(R, P); this.fx = new Fx(this.land, this.noise); this.scene.add(this.fx.g); this.foes = new Foes(this); this.stats = { ...GEAR }; this.cp = V(); this.cl = V(); this.roll = 0; this.cut = 1; this.det = 2; this.level = 1; }
  async setValley(v) { await Promise.all([Craft.load(['kestrel', 'merlin', 'dart', 'manta', 'raven', 'heavy']), HeroJet.load()]); await super.setValley(v); if (!this.fl) this.fl = new Flight(this.land); else this.fl.reset(this.land.LEN * .97); this.cut = 1; }
  setJet(id, paint, missiles = 4) { if (!this.jet) { this.jet = new HeroJet(this.land, this.sky, this.noise, paint); this.scene.add(this.jet.g); } this.jet.missiles = missiles; this.jet.paint(paint); }
  setStats(s) { this.stats = { ...GEAR, ...s }; this.fl?.stats(s); }
  /** detail 0..2, lowered by the game when frames are slow: fewer trees and coarser hills first */
  detail(d) { if (d === this.det) return; this.det = d; this.trees.amount([.35, .65, 1][d]); this.land.min = d < 1 ? 1 : 0; this.land.u.uDet.value = d; this.fx.am = [.45, .75, 1][d]; }
  begin() { this.isIdle = 0; this.foes.clear(); this.fx.cut(); this.fl.reset(this.land.LEN * .97); this.cut = 1; this.jet.g.visible = true; this.settle(); }
  again() { const z = this.fl.p.z; this.fl.reset(z + 60, 1); this.fl.armor = this.fl.st.armor; this.fx.cut(); this.cut = 1; this.jet.g.visible = true; for (const m of this.foes.miss) if (m.foe) m.t = 9; this.settle(); }
  /** puts the camera where it belongs at once, so no picture is ever drawn from the old place */
  settle() { this.common(0); this.cut = 1; this.camera(0); this.cut = 1; }
  idle() { this.isIdle = 1; this.foes.clear(); this.fx.cut(); this.fl.reset(this.land.LEN * .62); this.cut = 1; this.it = 0; this.jet.g.visible = true; }
  idleStep(dt) { this.it += dt; const f = this.fl; f.safe = 9; f.update(dt, { x: Math.sin(this.it * .31) * .16, y: 0 }); f.ev.length = 0; this.common(dt); const a = 2.5 + Math.sin(this.it * .09) * .75 - f.psi, d = this.asp > 1 ? this.jet.half * 1.5 + 9 : this.jet.half * 2 + 16, C = this.cam, w = this.asp > 1; C.position.set(f.at.x + Math.sin(a) * d, f.at.y + 3.6 + Math.sin(this.it * .13), f.at.z + Math.cos(a) * d); C.position.y = Math.max(C.position.y, this.land.height(C.position.x, C.position.z) + 3); C.up.set(0, 1, 0); C.lookAt(f.at); C.fov = w ? 42 : 62; if (w) { C.updateMatrixWorld(); const r = V(1, 0, 0).applyQuaternion(C.quaternion); C.lookAt(V().copy(f.at).addScaledVector(r, d * .24)); } }
  update(dt, inp) {
    if (this.isIdle) return this.idleStep(dt); const f = this.fl; f.update(dt, inp); this.foes.fire = inp.fire; this.foes.update(dt, f); this.common(dt); this.camera(dt); for (const e of f.ev) if (e.k === 'dead') { this.fx.blast(f.at, V().copy(f.d).multiplyScalar(e.why === 'ground' ? 14 : f.v * .35), 1.05); this.jet.g.visible = false; this.fx.cut(); }
  }
  common(dt) {
    this.time += dt; const f = this.fl, L = this.land.LEN; if (f.p.z < 0) { f.p.z += L; f.at.z += L; this.foes.shift(L); this.fx.shift(L); this.cp.z += L; this.cl.z += L; } this.fx.update(dt); const J = this.jet, g = J.g; g.position.copy(f.at); g.quaternion.copy(f.q); g.updateMatrixWorld(); const hard = f.dead ? 0 : cl((f.g - 3.4) / 3, 0, 1); this.fx.tips(V(J.half, 0, J.len * .22).applyMatrix4(g.matrixWorld), V(-J.half, 0, J.len * .22).applyMatrix4(g.matrixWorld), hard); if (!f.dead && f.blink && !this.isIdle && f.safe > .05) g.visible = Math.sin(f.safe * 38) > -.35; else if (!f.dead) g.visible = true; J.u.uHit.value = f.hit; J.fly(f, dt); const u = this.land.u; u.uJet.value.set(f.at.x, f.dead ? -999 : f.at.y, f.at.z, 0); u.uJetF.value.set(0, 0, -1).applyQuaternion(f.q); if (!this.landT || (this.landT += dt) > 0) this.light(dt); this.lit(dt);
  }
  /** behind and a little above, swinging wide in turns, falling back when you boost and watching from below in a loop */
  camera(dt) {
    const f = this.fl, C = this.cam, e = r => this.cut ? 1 : 1 - Math.exp(-dt * r), w = this.asp > 1; if (f.dead) { const a = f.deadT * .5; this.cl.lerp(f.at, e(3)); this.cp.addScaledVector(f.d, -75 * dt * Math.exp(-f.deadT * 1.6)); this.cp.y += 16 * dt * Math.exp(-f.deadT); this.cp.y = Math.max(this.cp.y, this.land.height(this.cp.x, this.cp.z) + 6); C.position.copy(this.cp); C.up.set(0, 1, 0); C.lookAt(this.cl); return; }
    const s = Math.sin(f.psi), c = Math.cos(f.psi), th = f.th * .72, back = (w ? 18 : 27) + this.jet.len * .28 + f.k * 5 + (this.lp || 0) * 58, hi = 5.4 + (w ? 0 : 2.5), loop = f.trick && f.trick.n !== 'roll' && f.trick.t / f.trick.T < .86 ? 1 : 0; this.lp = (this.lp || 0) + (loop - (this.lp || 0)) * e(loop ? 4.5 : 4); const base = f.p, sw = f.sx * 3.2; const p = V(base.x - s * Math.cos(th) * back + c * sw * -1, base.y - Math.sin(th) * back + hi, base.z + c * Math.cos(th) * back + s * sw * -1); const l = V().copy(base).addScaledVector(f.d, 70); l.x += c * f.sx * 9; l.z += s * f.sx * 9; l.y += 2 + f.sy * 5; if (this.lp > .01) { const m = V().copy(base).addScaledVector(f.d, 8); m.y += (f.trick?.n === 'cobra' || !f.R ? 4 : f.R * .92); m.lerp(f.at, .42); l.lerp(m, this.lp); }
    // the camera follows the jet's own movement exactly and only the swing is smoothed, so nothing trembles at speed
    const rp = V().copy(p).sub(base), rl = V().copy(l).sub(base); if (this.cut) { this.rp = rp; this.rl = rl; this.roll = 0; } this.rp.lerp(rp, e(4.2)); this.rl.lerp(rl, e(6)); this.cp.copy(base).add(this.rp); this.cl.copy(base).add(this.rl); this.cp.y = Math.max(this.cp.y, this.land.height(this.cp.x, this.cp.z) + 2.5); this.roll += ((f.ph * .30) - this.roll) * e(3.5); const sh = (f.k * .05 + f.hit * .9 + cl((40 - f.agl) / 40, 0, 1) * .05) * (S_.calm ? 0 : 1), t = this.time; C.position.copy(this.cp); C.position.y += Math.sin(t * 57) * sh * .5; C.position.x += Math.sin(t * 43) * sh * .5; const up = V(Math.sin(this.roll) * c, Math.cos(this.roll), Math.sin(this.roll) * s); C.up.copy(up); C.lookAt(this.cl); C.fov += ((w ? 50 : 72) + f.k * 13 + this.lp * 10 - C.fov) * (this.cut ? 1 : e(3)); this.cut = 0;
  }
  /** is your jet in the shadow of a mountain? */
  lit(dt) { const f = this.fl, s = this.sky.L, L = this.land, h = Math.max(.02, Math.hypot(s.x, s.z)); let o = 1; for (let i = 1, d = 25; i < 26; i++, d *= 1.24) { const y = f.at.y + d / h * s.y, g = L.height(f.at.x + s.x / h * d, f.at.z + s.z / h * d); o = Math.min(o, .5 + (y - g) / (d * .05 + 6)); if (o <= 0 || y > 2200) break; } const v = this.jet.u.uLit; v.value += (cl(o, 0, 1) - v.value) * (dt ? 1 - Math.exp(-dt * 6) : 1); }
  draw() { const C = this.cam.position, f = this.fl; if (this.jet?.g.visible) this.jet.shadow(this.R); this.cam.updateMatrixWorld(); this.jet?.tick(C, this.time, f ? cl(.22 + f.k * .9 + (f.trick ? .25 : 0), 0, 1.1) : .3); this.foes.tick(C, this.time); this.fx.draw(this.cam); this.scene.updateMatrixWorld(); super.draw(); }
}
export const S_ = { calm: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches };
