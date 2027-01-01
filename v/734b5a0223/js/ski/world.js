// The whole scene in motion: the run, the skier, the snow thrown up, and the camera behind.
import * as T from 'three';
import { Stage } from './stage.js';
import { Skier } from './skier.js';
import { Moves } from './moves.js';
import { Ride } from './ride.js';
import { Powder } from './powder.js';
import { ground, mid } from './run.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
export class World extends Stage {
  async load() { await Promise.all([super.load(), Skier.load()]); this.skier = new Skier(this.u); this.skier.equip('switchback', 'ember'); this.scene.add(this.skier.g); this.moves = new Moves(this.skier); this.ride = new Ride(this.woods); this.powder = new Powder(this.u); this.scene.add(this.powder.mesh); this.cp = V(); this.cl = V(); this.cut = 1; this.orb = .55; }
  detail(d) { super.detail(d); this.skier?.detail(d < 1); if (this.powder) this.powder.am = d < 1 ? .5 : 1; }
  step(dt) {
    this.time += dt; const r = this.ride; r.step(dt); this.moves.update(dt, r); { const u = this.skier.u.uUp; u.value += ((r.idle ? 1 : 0) - u.value) * (this.cut ? 1 : 1 - Math.exp(-dt * 7)); } this.marks(r); this.powder.ride(r, this.moves, dt); this.powder.update(dt); this.camera(dt); this.sky.ta = 0;
  }
  /** what you see of a landing, a fall or a jump */
  react(e) { const r = this.ride, P = this.powder, soft = 1; if (e.k === 'land') { const k = cl(e.v / 13, .1, 1.3); P.burst(r.x, r.gy, -r.s, r.vx, -r.vs, 8 + 34 * k, .8 + 2.4 * k); this.jolt = Math.max(this.jolt || 0, .02 + .09 * k); } else if (e.k === 'bail' || e.k === 'thump') { P.burst(r.x, r.gy, -r.s, r.vx, -r.vs, e.k === 'bail' ? 22 : 14, 2.2); this.jolt = .12; } else if (e.k === 'pop') P.burst(r.x, r.gy, -r.s, r.vx * .6, -r.vs * .6, 8, .8); void soft; }
  /** skis leave their marks; each ski by itself */
  marks(r) { const t = this.snow.tracks, on = r.mode === 'ski' && r.v > .5 && !r.idle; for (const i of [0, 1]) { const w = this.moves.wp?.[i]; if (!on || !w) { t.put(i, 0, 0, 0); continue; } const side = Math.abs(Math.sin(this.moves.P.sy)); t.put(i, w.p.x, -w.p.z, .075 + .42 * side + .05 * Math.abs(r.edge)); } }
  /** behind and above; further back when fast and in the air, and it looks where you will come down */
  camera(dt) {
    const r = this.ride, C = this.cam, k = u => this.cut ? 1 : 1 - Math.exp(-dt * u), tall = this.asp < 1; if (r.idle) return this.look(dt); const air = r.mode === 'air' ? sm(r.popT / .5) : 0, v = r.v, fast = cl((v - 8) / 20, 0, 1), dn = r.mode === 'down' ? 1 : 0; this.air = (this.air ?? 0) + (air - (this.air ?? 0)) * k(air ? 3 : 2.2); this.hd = this.cut ? r.hd : this.hd + (r.hd - this.hd) * k(2.6);
    const course = Math.atan((mid(r.s + 30) - mid(r.s)) / 30), a = this.hd * .62 + course * .25, back = (tall ? 6.2 : 3.7) + fast * .9 + this.air * .9 + dn * 1.2, hi = (tall ? 2.5 : 1.38) + fast * .15 + this.air * .35, sh = Math.sin(a), ch = Math.cos(a), at = V(r.x, r.y, -r.s), gy = ground(r.x, r.s), base = at.clone(); base.y = Math.max(gy, r.y - 1.2 - this.air * .8) + (r.mode === 'air' ? 0 : 0);
    const p = V(at.x - sh * back, base.y + hi + back * .18, at.z + ch * back), l = V(at.x + sh * 7, r.y + .85 - 1.7 - this.air * .4, at.z - ch * 7); const rp = p.sub(at), rl = l.sub(at); if (this.cut) { this.rp = rp.clone(); this.rl = rl.clone(); } this.rp.x += (rp.x - this.rp.x) * k(5); this.rp.z += (rp.z - this.rp.z) * k(5); this.rp.y += (rp.y - this.rp.y) * k(r.mode === 'air' ? 3.5 : 6); this.rl.lerp(rl, k(6)); this.cp.copy(at).add(this.rp); this.cl.copy(at).add(this.rl); const g = ground(this.cp.x, -this.cp.z) + .75; if (this.cp.y < g) { this.cp.y = g; this.rp.y = g - at.y; }
    this.jolt = (this.jolt || 0) * Math.exp(-dt * 7); const j = this.jolt + (r.mode === 'ski' ? fast * .012 : 0), t = this.time; C.position.copy(this.cp); C.position.y += Math.sin(t * 47) * j; C.position.x += Math.sin(t * 39) * j * .6; this.roll = (this.roll || 0) + ((r.mode === 'ski' ? r.edge * -.10 : 0) - (this.roll || 0)) * k(4); C.up.set(Math.sin(-this.roll) * ch, Math.cos(this.roll), 0).normalize(); C.lookAt(this.cl); const fov = (tall ? 74 : 56) + fast * 9 + this.air * 1; C.fov = this.cut ? fov : C.fov + (fov - C.fov) * k(3); this.cut = 0;
  }
  /** in the menu: the skier stands at the top and the camera goes round slowly */
  look(dt) { const r = this.ride, C = this.cam, w = this.asp > 1; if (!this.held && !(this.rest > 0)) { this.sway = (this.sway || 0) + dt; this.orb += (2.9 + .30 * Math.sin(this.sway * .13) - this.orb) * (1 - Math.exp(-dt * .8)); } this.rest = Math.max(0, (this.rest || 0) - dt); this.near = (this.near ?? 0) + ((this.skiView ? 1 : 0) - (this.near ?? 0)) * (1 - Math.exp(-dt * 4)); const nr = this.near, d = (w ? 4.1 : 6.2) * (1 - .16 * nr), a = this.orb, at = V(r.x, r.y + .95 - .05 * nr, -r.s), p = V(at.x + Math.sin(a) * d, at.y + .45 + .50 * nr + (this.lift || 0), at.z - Math.cos(a) * d); p.y = Math.max(p.y, ground(p.x, -p.z) + .5); C.position.copy(p); C.up.set(0, 1, 0); C.fov = w ? 44 : 52; C.lookAt(at); if (w) { C.updateMatrixWorld(); const q = V(1, 0, 0).applyQuaternion(C.quaternion); C.lookAt(at.addScaledVector(q, (this.menuX ?? 1) * 1.15)); } else { at.y -= this.menuY ?? .9; C.lookAt(at); } this.cut = 1; }
  draw(o) { this.u.uHero.value.set(this.ride.x, this.ride.y + .8, -this.ride.s); this.powder.sort(this.cam); super.draw(V(this.ride.x, this.ride.y, -this.ride.s), o); }
}
