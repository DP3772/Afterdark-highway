// The whole scene: the street in pieces that come round again, traffic, the skater, light and the camera at his side.
import * as T from 'three';
import { U, mats, sky, setHour, Shadow, picture } from './look.js';
import { Kit, rng } from './kit.js';
import { car, AUTO, signs, GY, LANE, LANE2, Z } from './street.js';
import { Person, load } from './person.js';
import { Move, TOP } from './move.js';
import { deck } from './deck.js';
import { Ride } from './ride.js';
import { bot } from './bot.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), CH = 32;
export class World {
  constructor(R, P) { this.R = R; this.P = P; this.scene = new T.Scene(); this.mat = mats(); this.sky = sky(); this.scene.add(this.sky); this.cam = new T.PerspectiveCamera(22, 2, 1, 260); this.shadow = new Shadow(1536); this.fig = new Person(); this.scene.add(this.fig.mesh); this.move = new Move(); this.board = null; this.asp = 2; this.time = 0; this.hour = 16; this.speedOfDay = 1 / 90; this.cars = []; this.bits = []; this.fade = 1; this.C = { x: 0, y: 1.4, d: 17, px: 0 }; this.low = 0; }
  /** gives a promise when this skater's shapes still have to be fetched */
  dress(look, over, dk, wh) { const wait = this.fig.look(look, over); this.move.body(this.fig.who || look); wait?.then(() => this.move.body(this.fig.who)).catch(() => { }); const key = dk + wh; if (this.bk !== key) { this.bk = key; if (this.board) { this.scene.remove(this.board); this.board.geometry.dispose(); } this.board = deck(this.mat, dk, wh); this.scene.add(this.board); } return wait; }
  setCity(mod) {
    this.mod = mod; const L = mod.info.len; for (const c of this.bits) { this.scene.remove(c.m); c.m.geometry.dispose(); } for (const c of this.cars) this.scene.remove(c.g); const K = new Kit(CH); this.course = mod.build(K, L); this.bits = [...K.bins].map(([i, b]) => { const g = K.geo(b), m = new T.Mesh(g, this.mat); m.frustumCulled = false; this.scene.add(m); const far = i >= 9000; return { m, far, x: ((far ? i - 1e4 : i) + .5) * CH }; }); this.tris = K.n; this.len = L;
    U.sgn.value?.dispose(); U.sgn.value = signs(mod.info.sign); this.ride = new Ride(this.course); const f = this.f = rng(5); this.cars = []; const lanes = [[LANE, 1, 5], [LANE2, -1, 5]]; this.shapes = {}; for (const [z, dir, n] of lanes) for (let i = 0; i < n; i++) { const k = mod.info.traffic[Math.floor(f() * mod.info.traffic.length)], c = k === 'taxi' ? 0xe3b23a : mod.info.paint[Math.floor(f() * mod.info.paint.length)], q = new Kit(); car(q, k, c, 0, 0, 0, dir); const g = q.one(this.mat); g.frustumCulled = false; this.scene.add(g); this.cars.push({ g, k, a: AUTO[k], z, dir, x: (i - 2) * 26 + f() * 8, v0: dir > 0 ? 8.2 + f() * 1.6 : 9 + f() * 3, v: 9 }); } this.ride.cars = this.cars; this.ride.reset(mod.info.start ?? 6); this.move.reset(); this.cut = 1;
  }
  /** a second skater for races */
  setRival(o) { if (this.rv) { this.scene.remove(this.rv.fig.mesh, this.rv.board); this.rv.fig.dispose(); this.rv.board.geometry.dispose(); this.rv = null; } if (!o) return; const r = new Ride(this.course); r.z0 = 1.35; r.reset(o.x); r.v = o.v; const fig = new Person(); fig.detail(this.low); fig.look(o.who)?.catch(() => { }); const board = deck(this.mat, 'night', 'red'); this.scene.add(fig.mesh, board); this.rv = { r, fig, board, v: o.v, move: new Move() }; this.rv.move.body(o.who); }
  detail(d) { const low = d <= 0 ? 1 : 0; if (this.det !== d) { this.det = d; this.low = low; this.fig.detail(low); this.rv?.fig.detail(low); U.shK.value = 1; const n = d >= 2 ? 1536 : 1024; if (this.shadow.n !== n) { this.shadow.rt.dispose(); this.shadow = new Shadow(n); } } }
  traffic(dt) {
    const r = this.ride; for (const c of this.cars) { let v = this.ride.held?.c === c ? 12.6 : c.v0; for (const o of this.cars) if (o !== c && o.z === c.z) { const gap = (o.x - c.x) * c.dir - c.a.L - 2; if (gap > 0 && gap < 9) v = Math.min(v, o.v * .95 + (gap - 3) * .5); } c.v += cl(v - c.v, -6 * dt, 2.5 * dt); c.x += c.v * c.dir * dt; const rel = c.x - r.x; if (rel > 62) { c.x -= 124; c.v = c.v0; } else if (rel < -62) { c.x += 124; } c.g.position.set(c.x, GY, c.z); }
  }
  /** idle: standing with the board in the menu */
  step(dt, inp) { this.time += dt; U.time.value = this.time; this.hour += dt * this.speedOfDay; setHour(this.hour); this.traffic(dt); this.ride.step(dt, inp || {}); if (this.rv && !this.ride.idle) { const q = this.rv; if (q.go) { if (q.r.mode === 'roll' && q.r.landT > .2) q.r.v += Math.max(-1, Math.min(1, q.v - q.r.v)) * dt * .8; bot(q.r, { v: q.v, tricks: .25 }); q.r.step(dt); q.r.ev.length = 0; } else { q.r.v = 0; q.r.idle = 1; } q.r.idle = q.go ? 0 : 1; q.k = q.move.update(dt, q.r); }  this.joints = this.move.update(dt, this.ride); this.view(dt); }
  get nightK() { return U.night.value; }
  view(dt) {
    const r = this.ride, C = this.C, st = r.street || 0, k = u => this.cut ? 1 : 1 - Math.exp(-dt * u), menu = r.idle; const d = menu ? 9.5 : 18.2 + cl(r.v - 4, 0, 9) * .42 + st * 2.0 + (r.mode === 'air' ? .6 : 0), gy = r.gy ?? r.y; C.d += (d - C.d) * k(1.3); C.px += ((menu ? (this.menuX ?? 0) : 1.9 + r.v * .24) - C.px) * k(1.6); C.y += (gy + (menu ? .95 : 2.35 + cl(r.y - gy, 0, 3) * .28) - C.y) * k(menu ? 3 : 2.6); C.z = (C.z ?? 0) + (r.z * .75 - (C.z ?? 0)) * k(2);
    const wide = cl(2 / this.asp, .62, 1.6), D = C.d * (this.asp < 1.5 ? wide : 1); C.x = r.x + C.px; this.cam.fov = 22.5; this.cam.aspect = this.asp; this.cam.position.set(C.x - .6, C.y + (menu ? .35 : 1.0) + D * .012, C.z + D); this.cam.up.set(0, 1, 0); this.cam.lookAt(C.x, C.y + .05, C.z); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.cut = 0;
  }
  draw(o = {}) {
    const r = this.ride, x = this.cam.position.x, L = this.len; for (const b of this.bits) { const n = Math.round((x - b.x) / L); b.m.position.x = n * L; b.m.visible = Math.abs(b.x + n * L - x) < (b.far ? 34 * this.asp + 30 : 8.6 * this.asp + 25); b.m.updateMatrixWorld(); }
    this.fig.wrap(this.joints); this.board.matrix.copy(this.move.M); if (this.rv?.k) { const q = this.rv, on = Math.abs(q.r.x - x) < 26; q.fig.mesh.visible = q.board.visible = on; if (on) { q.fig.wrap(q.k); q.board.matrix.copy(q.move.M); } } U.hero.value.set(r.x, r.y, r.z); U.lamp.value.set(24, 8, -2.07, 4.6 + Math.max(0, r.gy || 0)); this.scene.updateMatrixWorld();
    const far = this.bits.filter(b => b.m.visible && b.far).map(b => b.m); this.shadow.draw(this.R, this.scene, [this.sky, ...far], this.C.x, this.C.y, 17, [this.fig, ...(this.rv?.fig.mesh.visible ? [this.rv.fig] : [])]); picture(this.P, this.scene, this.cam, { fade: this.fade, ...o });
  }
}
void TOP; void Z;
export { load };
