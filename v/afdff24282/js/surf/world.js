// Everything in the water at one beach: wave, sky, surfer, spray and the camera behind the surfer.
import * as T from 'three';
import { Wave, G } from './wave.js';
import { Sky } from './sky.js';
import { Water, bakeTextures } from './water.js';
import { Ski } from './ski.js';
import { Spray } from './spray.js';
import { Ride, BOARD } from './ride.js';
import { Surfer } from './surfer.js';
import { Board } from './board.js';
import { Motion } from './motion.js';
import { drawLook } from './look.js';
import { Shore } from './shore.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, V = (x, y, z) => new T.Vector3(x, y, z);
export class World {
  constructor(R, P) { this.R = R; this.P = P; this.tex = bakeTextures(R); this.sky = new Sky(R, this.tex.noise); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(58, 2, .12, 6000); this.sky.dome.scale.setScalar(3000); this.scene.add(this.sky.dome); this.spray = new Spray(this.sky, this.tex.noise); this.scene.add(this.spray.mesh); this.surfer = new Surfer(this.sky, this.tex.noise); this.scene.add(this.surfer.mesh); this.time = 0; this.hour = 9; this.pace = 24; this.asp = 2; this.cp = V(0, 2, 0); this.ct = V(0, 0, 0); this.wind = 4; this.fade = 1; this.amount = 1; this.det = 2; }
  /** b: a line of beaches.js, data: its solved wave, big: 0 smallest day .. 1 biggest */
  setBeach(b, data, big = 0) {
    this.beach = b; const w = this.wave = new Wave(data, b.spill), H = b.H[0] + (b.H[1] - b.H[0]) * big; Object.assign(w, { H, peel: b.peel * Math.sqrt(H / b.H[0]), power: b.power, sect: b.sect ?? .35, lump: b.lump ?? .12, tow: b.tow || 0 }); if (b.tow && !this.ski) { this.ski = new Ski(this.sky); this.scene.add(this.ski.g); } if (this.ski) this.ski.g.visible = false; if (this.water) this.water.setWave(w); else { this.water = new Water(this.R, this.sky, this.tex, w); this.scene.add(this.water.mesh); }
    const u = this.water.u; u.uScat.value.setRGB(...b.scat); u.uDeep.value.setRGB(...b.deep); this.water.gap = Math.min(60 + H * 9, this.wave.speed * 11); u.uSh.value.set(-Math.sin(b.ang), Math.cos(b.ang), b.dist, 34); this.sd = b.dist; this.sky.u.cl.value.set(b.clouds[0], b.clouds[1], 1, .3); this.sky.u.aur.value = b.aurora || 0;
    if (this.shore?.b !== b) { if (this.shore) { this.scene.remove(this.shore.g); this.shore.dispose(); } this.shore = new Shore(this.sky, b); this.scene.add(this.shore.g); } this.surfer.dress(b.look); this.ride = new Ride(w); this.wind = b.wind ?? 4; this.along = 0; this.baked = 0;
  }
  setBoard(kind, stats = {}) { if (this.board) { this.scene.remove(this.board.mesh); this.board.dispose(); } this.board = new Board(this.sky, kind); this.scene.add(this.board.mesh); this.stats = { ...BOARD, ...stats, len: this.board.S.L }; this.motion = new Motion(this.surfer, this.board); }
  setStats(st) { this.stats = { ...BOARD, ...st, len: this.board.S.L }; }
  /** detail 0..2, lowered by the game when frames are slow */
  detail(d) { if (d === this.det) return; this.det = d; this.amount = [.45, .75, 1][d]; this.water?.detail(d); this.surfer.detail(d < 1); }
  /** the beach behind the menu: an empty wave peeling past, or the chosen board up close */
  idle() { this.isIdle = 1; this.sd = this.beach.dist; this.water.u.uSh.value.z = this.sd; this.water.u.uPv.value.set(1e4, 0, 0); this.old = null; this.cut = 1; this.hour0 = 0; this.along = 60; this.surfer.mesh.visible = false; this.spray.p.forEach(o => o.l = 0); this.water.first = 1; const w = this.wave; w.x = 400; w.adv = 0; this.ix = w.x + w.peel * .4; this.lx = this.ix; this.lad = 0; this.water.u.uBp.value.set(0, -99, 0); this.water.u.uHd.value.set(0, -99, 0); this.water.u.uBl.value.z = 0; }
  idleStep(dt) {
    const w = this.wave, b = this.beach, H = w.H; this.time += dt; this.hour = (this.hour + dt * this.pace / 3600) % 24; w.x += w.peel * dt; w.adv += w.speed * dt; const x0 = this.x0 = this.ix = w.x + w.peel * .4; this.sky.set(this.hour, b.lat, b.day, b.head, b.dir); this.sky.bake(this.time, dt, !this.baked); this.baked = 1; this.spray.x0 = x0; this.spray.wave(w, x0, dt, this.wind, this.amount); this.spray.update(dt, w, this.wind); this.water.update(x0, this.time, dt);
    const c = Math.cos(b.ang), sn = Math.sin(b.ang); this.along += (x0 - this.lx) * c + (w.adv - this.lad) * sn; this.lx = x0; this.lad = w.adv; this.shore.place(this.along % 700, b.ang, b.dist); const C = this.cam, m = this.board.mesh; m.visible = !!this.show; C.up.set(0, 1, 0);
    if (this.show) { C.position.set(-6.2 - H, .95 + .16 * H, -3.0 - H * 1.3); C.lookAt(4, 1.0 + .1 * H, -2.6 - H * .7); C.fov = this.asp > 1 ? 44 : 64; const f = V(0, 0, 0); C.updateMatrixWorld(); C.getWorldDirection(f); const rt = new T.Vector3().crossVectors(f, C.up).normalize(), L = this.board.S.L, p = C.position.clone().addScaledVector(f, 2.0 + L * .62).addScaledVector(rt, this.asp > 1 ? -.62 : 0); p.y = C.position.y + (this.asp > 1 ? .02 : .35); m.matrixAutoUpdate = false; m.matrix.makeRotationY(this.time * .55 * 1).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2 + .06)).setPosition(p); m.matrixWorldNeedsUpdate = true; for (const u of [this.board.u]) { u.uSv.value = 1; u.uAo.value = 1; } }
    else { const t = Math.sin(this.time * .05); C.position.set(-9 - H * 3.2 + t * 1.5, 1.05 + .42 * H, -4.6 - H * 2.3); C.lookAt(4, .9 + .2 * H, -2.4 - H * .9); C.fov = this.asp > 1 ? 50 : 70; }
    C.aspect = this.asp; C.updateProjectionMatrix(); C.updateMatrixWorld();
  }
  /** out in the line-up. fresh: start over at a new spot with a good wave `secs` away; otherwise lie down where the ride ended */
  lineup(fresh = 1, secs = 2.6) {
    this.isIdle = 0; this.surfer.mesh.visible = this.board.mesh.visible = true; const r = this.ride, w = this.wave; this.endT = 0; this.inside = 0; this.good = 1; this.set = 0;
    if (fresh) { const x = r.x ?? 100; r.approach(x + 30, 2.6, this.stats); r.line = 1; if (secs > 2.6) { const more = (secs - 2.6) * w.speed; r.u -= more / .1; r.sense(); this.aim(); } this.motion.reset(); this.cut = 1; this.prev = null; this.lx = r.x; this.lad = w.adv; this.along = 40 + Math.random() * 160; this.sd = this.beach.dist; this.old = null; if (this.ski) { this.ski.fresh = this.ski.reset = 1; } } else { r.lie(); this.prev = null; }
  }
  ready(secs = 4) { this.lineup(1, secs); this.ride.line = 0; }
  /** where the next wave starts to break: right for the surfer if it is a good one, too far along if not */
  aim() { const r = this.ride, w = this.wave, t = r.tau0 - Math.max(0, r.s - r.s0) / w.speed * .55 / w.ts - (this.good ? 0 : 4.6); for (let i = 0; i < 4; i++) w.x += (t - w.tau(r.x)) * w.peel * w.ts; r.sense(); }
  /** seconds until the next wave reaches the surfer */
  get next() { const s = this.ride.s; return Math.max(0, (s > 0 ? s : s + this.water.gap) / this.wave.speed); }
  /** the wave has rolled on: the next one behind it becomes the wave the sea is worked out for. Nothing moves on screen */
  roll() {
    const w = this.wave, r = this.ride, g = this.water.gap; this.old = { x: w.x, v: w.peel }; w.adv -= g; this.lad -= g; this.sd += g; const s = r.s + g; r.u = -(s - w.at(r.x, 0, {}).s) / .1; r.sense(); this.cp.z -= g; this.ct.z -= g; for (const o of this.spray.p) o.s += g; this.motion.shift(-g); if (this.ski) { this.ski.p.z += g; if (this.ski.end) this.ski.end.z -= g; } this.set = 0;
    const l = this.lull = (this.lull || 0); this.good = Math.random() < 2 - 1 / (this.rate ?? .6) || l >= 1 ? 1 : 0; this.lull = this.good ? 0 : l + 1; this.aim();
  }
  update(dt, inp) {
    if (this.isIdle) return this.idleStep(dt);
    this.hour = (this.hour + dt * this.pace / 3600) % 24; if (this.ride.mode === 'fall') { this.endT += dt; dt *= .42 + .58 * sm((this.endT - .7) / .6); } else if (this.ride.done) this.endT += dt; this.time += dt; const r = this.ride, w = this.wave, b = this.beach; if (!r.done) r.update(dt, inp); else { w.x += w.peel * dt; w.adv += w.speed * dt; }
    if (r.line && !r.done && r.mode !== 'ride' && r.mode !== 'up' && r.mode !== 'tow') { if (r.s < -this.water.gap * .68) this.roll(); else if (!this.set && r.s <= r.s0 && r.s > 0) { this.set = 1; if (this.good) this.aim(); } } { const run = r.upT && !r.done ? cl(r.rideT() / b.len, 0, 1) : 0; if (run >= 1) r.end('out', 'beach'); this.sd = run > 0 ? Math.min(this.sd, b.dist * (1 - .55 * run)) : Math.max(b.dist, (this.sd ?? b.dist) - w.speed * dt); } this.water.u.uSh.value.z = this.sd; { const o = this.old; if (o) o.x += o.v * dt; this.water.u.uPv.value.set(o ? o.x - r.x : 1e4, o ? 1 : 0, 0); }
    this.sky.set(this.hour, b.lat, b.day, b.head, b.dir); this.sky.bake(this.time, dt, !this.baked); this.baked = 1; const x0 = this.x0 = r.x; if (!r.done) this.motion.update(dt, r, x0, this.time, inp); else if (r.mode === 'fall') { this.motion.fall(dt, r, this.endT); const p = this.motion.splash; if (p) { const R = Math.random; for (let i = 0; i < 46; i++) this.spray.add(x0 + p.x + (R() - .5) * .8, Math.max(p.y, .05) + .1, -p.z + (R() - .5) * .8, (R() - .5) * 4, 1.4 + R() * 4.4, (R() - .4) * 3, .07 + R() * .2, .6 + R() * .7, R() < .5 ? -1 : 0, 2.3); this.motion.splash = null; } } else this.motion.glide?.(dt, r, x0, this.time); if (this.ski) { if (w.tow) this.ski.update(dt, r, this.motion, x0, this.time, this.spray); else this.ski.g.visible = false; } this.trail(dt); this.spray.x0 = x0; this.spray.wave(w, x0, dt, this.wind, this.amount); this.spray.update(dt, w, this.wind); this.water.update(x0, this.time, dt); this.camera(dt); this.shade(); { const m = this.motion, W = this.water.u, F = m.F; W.uBp.value.copy(F ? F.bp : m.bp || W.uBp.value); if (m.fw) { W.uBf.value.copy(m.fw); W.uBr.value.copy(m.rt); } W.uBl.value.set(this.board.S.L, this.board.S.W, r.done ? 0 : r.mode === 'prone' || r.mode === 'down' ? .28 + .3 * (inp?.pump || 0) : cl(Math.hypot(r.vx, r.vu - r.stream) / 9, .4, 1)); W.uHd.value.copy(F ? F.p : this.surfer.headAt || W.uHd.value); } const c = Math.cos(b.ang), sn = Math.sin(b.ang); this.along += (r.x - this.lx) * c + (w.adv - this.lad) * sn; this.lx = r.x; this.lad = w.adv; this.shore.place(this.along, b.ang, this.sd);
  }
  /** foam and water thrown by the board */
  trail(dt) {
    const r = this.ride, w = this.wave, L = this.board.S.L; if (r.done) return; const ca = Math.cos(r.a), sa = Math.sin(r.a), o = {}, still = (al, sd) => { const a = al * ca - sd * sa, b = al * sa + sd * ca, u = r.u + b / Math.max(r.per, .006); r.place(r.x + a, u, o); return [r.x + a, (u >= 0 ? w.read(2, o.tau, u) * o.h : o.s) + w.adv, o.y, o.s]; };
    const q = still(-L * .42, 0), lp = still(-L * .1, .24), rp = still(-L * .1, -.24), v = Math.hypot(r.vx, r.vu - r.stream), on = r.mode === 'ride' || r.mode === 'up'; if (this.prev && Math.hypot(q[0] - this.prev[0][0], q[1] - this.prev[0][1]) < 4) { const d = on ? 1 : .45, turn = Math.abs(r.lean), P = this.prev; this.water.mark(P[0][0], P[0][1], q[0], q[1], .20 + .30 * turn, .74 * d, .8 * d); if (on) { this.water.mark(P[1][0], P[1][1], lp[0], lp[1], .09 + .12 * turn, (r.lean > 0 ? .8 : .55), .3); this.water.mark(P[2][0], P[2][1], rp[0], rp[1], .09 + .12 * turn, (r.lean < 0 ? .8 : .55), .3); } } this.prev = [q, lp, rp];
    if (!on) return; const lit = .22 + .78 * (this.ao ?? 1) ** 1.6, R = Math.random, m = this.motion, ts = r.ts, ty = r.ty; // drops leave the rail that digs in, along the board's slip
    const n = (Math.max(0, v - 4) * 2.2 + Math.abs(r.spin) * v * 3.2 + Math.min(8, Math.abs(r.slip)) * 5) * dt; let c = Math.floor(n) + (R() < n % 1 ? 1 : 0); const side = r.lean >= 0 ? 1 : -1, big = cl(Math.abs(r.spin) * v / 28, 0, 1); while (c--) { const at = m.bp.clone().addScaledVector(m.fw, -L * (.18 + R() * .3)).addScaledVector(m.rt, side * .2), out = V(0, 0, 0).addScaledVector(m.rt, -side * (1.0 + 4.2 * big * R())).addScaledVector(m.up, .5 + R() * (1.1 + 3.4 * big)).addScaledVector(m.fw, -1.2 - R() * 2); this.spray.add(r.x + at.x, at.y + .03, -at.z, r.vx * .55 + out.x, out.y + r.vu * ty * .4, -out.z + r.vu * ts * .4, .035 + R() * (.05 + .17 * big), .30 + R() * (.30 + .45 * big), -1, 2.6, lit); }
    if (r.hit) { for (let i = 0; i < 14; i++) this.spray.add(r.x + (R() - .5) * 1.2, r.y + .1, r.s, r.vx * .5 + (R() - .5) * 2, 1 + R() * r.hit * .9, 1 + R() * 2, .08 + R() * .16, .5 + R() * .5, -1, 2.4, lit); r.hit = 0; }
  }
  /** light on the surfer and the board: how much sky and sun the wave leaves */
  shade() { const r = this.ride, w = this.wave, a = w.read(3, r.tau, r.u), b = w.read(4, r.tau, r.u), L = this.sky.L, th = Math.atan2(Math.max(L.y, .004), -L.z), k = .08 + .8 * sm((Math.abs(L.x) - .6) / .38), up = 1.0; const sv = r.u < 0 ? 1 : (a < .05 ? 1 : sm((th - a + k) / (2 * k))) * (b > 3.1 ? 1 : 1 - sm((th - b + k) / (2 * k))); const ao = r.u < 0 ? 1 : .30 + .70 * cl((Math.cos(a) - Math.cos(b)) / 2 * 1.15, 0, 1); this.sv = (this.sv ?? sv) + (sv - (this.sv ?? sv)) * .2; this.ao = (this.ao ?? ao) + (ao - (this.ao ?? ao)) * .2; for (const u of [this.surfer.u, this.board.u]) { u.uSv.value = this.sv * sm((L.y + .02) / .05); u.uAo.value = this.ao; } }
  /** behind the surfer: far enough to see the wave, inside the tube when the surfer is */
  camera(dt) {
    const r = this.ride, w = this.wave, o = {}, H = w.H, hip = this.motion.hips || V(0, 1, 0), big = cl((H - 1) / 3, 0, 1);
    // outside: behind and a little towards the beach, looking down the line
    const tall = Math.max(0, H - 5), back = 3.7 + big * 1.6 + tall * .22, X = -back, cx = r.x + X, tc = w.tau(cx); let s = r.s + 1.7 + big * 1.2 + tall * .30, y = Math.max(r.y * .75 + .95 + .06 * H, .95); // keep clear of the falling lip and the whitewater
    let edge = -9; if (tc > .2) { for (let u = w.inner - 20; u < w.crest; u += 6) { w.at(cx, u, o); if (o.y > .1 && o.s > edge) edge = o.s; } edge += .7 + Math.min(.42 * H, 2.4) * sm((tc - w.td) / .8); s = Math.max(s, edge); }
    const out = V(X, y, -s), look = V(3.4, hip.y * .7 + .16 * H + .12, hip.z * .85 - .5); if (r.mode === 'prone') look.z += 1.1 * (this.motion.sit || 0); if (r.mode === 'tow') { out.set(-10.5, y + 1.2, -(r.s + 2.6)); look.set(hip.x + 1, hip.y * .8 + .4, hip.z - 4.2); } // on the rope: from behind, with the ski in view
    // inside: low in the tube behind the surfer
    const bi = cl((w.td + .62 - r.tau) * w.ts * w.peel, 1.25, 2.6), bx = r.x - bi, ti = w.tau(bx); let ms = 0, my = 0, nn = 0, roof = 9; for (let u = w.inner - 11; u <= w.tip - 5; u += 2) { w.at(bx, u, o); ms += o.s; my += o.y; nn++; if (u > w.inner + 4) roof = Math.min(roof, o.y); } ms /= nn; my /= nn;
    const inn = V(-bi, Math.max(.35, my - .02 * H), -(ms + .03 * H)), can = ti < w.td + .75 && ti > .45 && H > 1.5 && w.dry(bx, ms + .03 * H, Math.max(.35, my - .02 * H), .12) ? 1 : 0, li = V(3, hip.y * .85 + .12, hip.z * .75);
    // going in or out of the tube is a cut, like a second cameraman: moving there would pass through the lip
    const was = this.inside; if (!this.inside && r.tube > .6 && can && !r.done) this.inside = 1; else if (this.inside && (r.tube < .3 || !can || r.done)) this.inside = 0; if (was !== this.inside && was !== undefined) this.cut = 1; this.inside ||= 0; this.cin = this.inside;
    const p = this.inside ? inn : out, l = this.inside ? li : look, k = this.cut ? 1 : Math.min(1, dt * (this.inside ? 9 : 5.5)); this.cut = 0; this.cp.lerp(p, k); this.ct.lerp(l, Math.min(1, k * 1.5)); for (let i = 0; i < 6 && !w.dry(r.x + this.cp.x, -this.cp.z, this.cp.y); i++) this.cp.lerp(p, .4);
    const c = this.cam; c.position.copy(this.cp); c.position.y += Math.sin(this.time * 1.3) * .02; c.up.set(cl(-r.lean * .03, -.05, .05), 1, 0); c.lookAt(this.ct); c.fov = this.asp > 1 ? 50 + 12 * sm(this.cin) + cl((r.speed - w.speed) * .8, 0, 8) : 74; c.aspect = this.asp; c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  draw() { this.surfer.sync(); this.scene.updateMatrixWorld(); drawLook(this.P, this.scene, this.cam, { time: this.time, sky: this.sky, fade: this.fade, mir: this.beach.dir }); }
}
