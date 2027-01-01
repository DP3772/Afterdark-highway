// The ride: gliding, carving, crouching and jumping, turning and flipping in the air, rails, presses, falls, and the points for all of it.
// x across, s down the run, y up. hd = where you are heading, 0 straight down, + to the right; th = how far the body is turned from that (half turns: skiing backwards).
import { ground, near, mid, wide, rolled, RAILS, railAt, LEN } from './run.js';
import { FLIPS, SPECIAL, GRABS, GRAB_AT, SLIDES, SP, BASE, END } from './tricks.js';
export { BASE, END };
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, PI = Math.PI, G = 9.8, TAU = 2 * PI;
export class Ride {
  constructor(solid) { this.solid = solid; this.st = { ...BASE }; this.ev = []; this.score = 0; this.reset(6); }
  reset(s, x = mid(s)) {
    Object.assign(this, { s, x, v: 0, vx: 0, vy: 0, vs: 0, hd: 0, th: 0, thTo: 0, mode: 'ski', steer: 0, want: 0, lean: 0, brakeK: 0, brakeOn: 0, brakeSide: 1, hold: null, crouch: 0, armed: null, flip: null, spun: 0, spin: 0, spinReq: 0, spinHold: 0, grab: null, grabK: 0, grabT: 0, grabs: [], popT: 9, landT: 9, landV: 0, man: 0, manReq: 0, manT: 0, manS: null, bal: 0, bv: 0, rail: null, gk: '', gT: 0, slide: 0, choice: null, late: null, downT: 0, airLeft: 1, airS: s, air0: 0, top: 0, offT: 0, idle: 0, done: 0, tr: null, w: 0, edge: 0, hitT: 0, wrongT: 0, hopT: 0, swapF: 0, swapT: 0 });
    this.combo = null; this.recent = []; this.y = ground(x, s); this.gy = this.y; this.vg = 0; this.fst = 1;
  }
  say(k, o = {}) { this.ev.push({ k, ...o }); }
  get sw() { return Math.cos(this.th) < 0; }
  // ---- what thumbs and keys can do ----
  press() { if (this.mode === 'down' || this.done) return; this.hold = { t: 0, dir: null, at: 0 }; }
  /** the same direction held for a while: the circle is gold, and a learnt double comes out */
  get gold() { const h = this.hold; return !!h && h.dir != null && h.t - h.at > .55; }
  aim(dir) { const h = this.hold; if (h && h.dir !== dir) { h.dir = dir; h.at = h.t; } if (this.mode === 'air') this.choice = dir; }
  cancel() { this.hold = null; }
  /** let go: on the snow a jump with the trick of that direction (null = a plain jump); in the air a short flick starts a flip, a long hold was a grab */
  flick(dir) {
    const h = this.hold, long = this.gold && h.dir === dir; this.hold = null; if (!h || this.mode === 'down' || this.done) return; if (this.mode === 'air') { this.choice = dir; if (dir != null && this.tr && !this.tr.pop && !this.flip && this.popT < .5 && h.t > this.popT) { this.vy += this.st.pop * .45; this.tr.pop = 1; this.grab = null; this.grabK = 0; if (this.grabT < .4) { this.grabs = []; this.grabT = 0; } const q = this.fit(dir, long); this.startFlip(q, dir); this.say('whoosh'); } else if (h.t < .24 && dir != null) this.addFlip(dir); return; }
    const c = cl(h.t / .30, 0, 1), j = { dir, c, long, t: 0 }; if (this.mode === 'ski' && !this.man) { const u = this.lipAhead(); if (u != null && u > this.v * .03) { this.armed = j; return; } } this.pop(j);
  }
  turn(d, on = 1) { this.spinHold = on ? d : 0; if (!on) return; if (this.mode === 'air') this.spinReq += d; else if (this.mode === 'rail') this.swap(d); else if (this.man) this.pivot(d); else this.spinReq = d; }
  manual(k, on = 1) { if (!on) { if (this.manReq === k) this.manReq = 0; if (this.man === k) this.endMan(); return; } this.manReq = k; if (this.mode === 'ski' && !this.hold && this.v > 3 && !this.done) this.toMan(k); }
  brake(on) { if (on && !this.brakeOn) this.brakeSide = this.steer < -.1 ? -1 : this.steer > .1 ? 1 : -this.brakeSide; this.brakeOn = on ? 1 : 0; }
  /** metres to the edge of the jump you are on, or null */
  lipAhead() { const R = this.v * .50 + 1; for (const q of [this.s, this.s + R]) for (const f of near(q)) { if (f.k === 'lump') continue; const u = f.s - this.s; if (u > 0 && u < Math.min(R, f.L ?? 9) && Math.abs(this.x - f.x) < (f.W ?? 20) * .5 + .3) return u; } return null; }
  // ---- points ----
  start(n, p) { const C = this.combo ||= { pts: 0, times: 1, ring: 0, list: [] }, same = this.recent.slice(-5).filter(q => q === n).length, k = same ? Math.max(.2, .55 ** same) : 1; p = Math.round(p * k); C.pts += p; C.list.push(n); this.recent.push(n); if (this.recent.length > 12) this.recent.shift(); this.offT = 0; this.say('trick', { n, p, stale: same }); return C; }
  fill(dt, rate, per) { const C = this.combo; if (!C) return; C.pts += per * dt; this.ring(dt * rate); }
  ring(q) { const C = this.combo; if (!C) return; C.ring += q * this.st.flow; while (C.ring >= 1) { C.ring -= 1; if (C.times < 10) { C.times++; this.say('times', { n: C.times }); } } }
  bank() { const C = this.combo; if (!C) return; const p = Math.round(C.pts * C.times); this.score += p; this.combo = null; this.say('bank', { p, times: C.times, list: C.list }); }
  // ---- leaving the snow ----
  pop(j, late = 0) {
    const was = this.mode, S = this.st; let sp = null;
    if (was === 'rail') { this.say('railend', { len: this.s - this.railS, n: this.gk, full: 0 }); this.th = this.thTo = Math.round(this.th / PI) * PI; } if (this.man) this.endMan(); const up = S.pop * (.72 + .28 * j.c) * (late ? .75 : 1) * (was === 'rail' ? .9 : 1);
    if (was === 'ski') this.leave(); this.mode = 'air'; if (was === 'rail') { this.vx = 0; this.vs = this.v; this.vy = Math.max(0, this.railSl * this.v); this.fresh(); } this.vy += up; this.rail = null; this.armed = null; this.crouch = 0; this.tr = { from: was, sw: this.sw, pop: 1 }; if (j.dir != null) { sp = this.fit(j.dir, j.long); this.startFlip(sp, j.dir); } else if (this.spinHold || Math.abs(this.want) > .45) { this.A = null; for (let i = 0; i < 7 && this.ahead().t < .8; i++) this.vy += .15; } if (this.spinReq || this.spinHold) this.spinReq ||= this.spinHold; this.say('pop', { n: sp?.n });
  }
  /** the speed along the snow becomes speed through the air */
  leave() { const c = 1 / Math.hypot(1, this.gd || 0); this.vx = this.v * c * Math.sin(this.hd); this.vs = this.v * c * Math.cos(this.hd); this.vy = this.vg; this.fresh(); }
  fresh() { Object.assign(this, { mode: 'air', popT: 0, spun: 0, spinLeft: 0, flip: null, grabs: [], grab: null, grabT: 0, choice: null, airS: this.s, air0: this.y, top: this.y, late: null, tr: { from: 'ski', sw: this.sw } }); this.y += .01; }
  /** the trick of a direction, and the height it needs: the legs push harder when there is little speed or only flat snow. A double without room for two turns becomes one */
  fit(dir, long) {
    const q = SPECIAL[dir], two = long && q && this.st.own[q.id], lift = (need, most) => { for (let i = 0; i < most / .15 && this.ahead().t < need; i++) this.vy += .15; return this.ahead().t; }; this.A = null;
    if (two && lift(1.45, 1.2) > 1.2) return { ...FLIPS[q.of], n: q.n, p: q.p, t: 2, deg: q.deg || 0 }; lift(1.0, 2.1); return FLIPS[dir];
  }
  startFlip(f, dir) { this.flip = { f, dir, a: 0, to: TAU * f.t, n: f.t, w: 0 }; }
  /** another flick in the air adds a flip, or one more turn of the same */
  addFlip(dir) { const F_ = this.flip; const left = this.ahead().t; if (!F_) { if (left > .55) { this.startFlip(FLIPS[dir], dir); this.say('whoosh'); } return; } if (F_.dir === dir && F_.a > F_.to * .18) { const q = SPECIAL[dir], can = F_.n + 1 === 2 ? q && this.st.own[q.id] : F_.n + 1 === 3 ? this.st.own.triple && q && this.st.own[q.id] : 0; if (!can) { this.say('nope', { t: F_.n + 1 === 2 ? 'Learn doubles in Skills first' : 'Learn triples in Skills first' }); return; } if ((F_.to - F_.a + TAU) / (TAU * 1.9) + .14 > left) { this.say('nope', { t: 'Not enough air for one more turn' }); return; } F_.n++; F_.to += TAU; this.say('whoosh'); } }
  // ---- coming down ----
  /** the flight ahead: when and where it ends, on snow or on a rail */
  ahead() { let t = 0, y = this.y, vy = this.vy; for (; t < 4; t += .04) { vy -= G * .04; y += vy * .04; const x = this.x + this.vx * t, s = this.s + this.vs * t; if (vy < .5) { for (const r of RAILS) { if (s < r.a - .2 || s > r.b - .9) continue; const q = railAt(r, s), dx = Math.abs(x - q[0]); if (dx < 1.15 + Math.min(.5, t * .6) && y < q[1] + .12 && y > q[1] - .75) return { t, x, s, rail: r }; } } if (y <= ground(x, s)) return { t, x, s, rail: null }; } return { t, x: this.x + this.vx * t, s: this.s + this.vs * t, rail: null }; }
  name() {
    const F_ = this.flip, half = Math.round(Math.abs(this.spun) / PI), g = this.grabs, t = this.tr; let n = '', p = 0, deg = half * 180; if (F_) { const f = F_.f, k = F_.n; const many = k === 3 ? 'Triple ' : k === 2 && !/^Double/.test(f.n) ? 'Double ' : '', b = many ? f.n[0].toLowerCase() + f.n.slice(1) : f.n; const d = (f.deg / f.t) * k + deg; n = many + b + (d ? ' ' + d : ''); p = f.p * (k / f.t) ** 1.45 + deg * .9; } else if (half) { n = `${deg}`; p = 110 * half ** 1.28; }
    const big = this.airT > 1.2; if (!n && (g.length || big)) n = g.length ? '' : 'Big air'; if (g.length) { const q = g.slice(0, 2).map(k => GRABS[k].n); n = n ? `${n} ${q.join(' to ').toLowerCase()}` : q.join(' to '); p += g.reduce((a, k) => a + GRABS[k].p, 0) + 130 * Math.min(1.6, this.grabT); } if (!n) return null; if (t?.sw) { n = 'Switch ' + n[0].toLowerCase() + n.slice(1); p *= 1.25; } p = p * (.7 + .3 * cl((this.airT - .7) / .6, 0, 1)) + Math.max(0, this.airT - .8) * 110; return { n: n[0].toUpperCase() + n.slice(1), p, half, gt: this.grabT, deg: deg + (F_ ? F_.f.deg / F_.f.t * F_.n : 0), flip: F_ ? F_.n : 0, g };
  }
  land(rail) {
    const F_ = this.flip, left = Math.abs(this.thTo - this.th), fl = F_ ? F_.to - F_.a : 0; this.airT = this.popT; if (F_ && fl > 2.1) return this.bail('Upside down'); if (left > PI / 2) { const k = Math.round((this.thTo - this.th) / PI) * PI; this.thTo -= k; }
    const q = this.name(), clean = left < .30 && fl < .35; const from = this.th - this.thTo; this.thTo = Math.cos(this.thTo) < 0 ? PI : 0; if (!rail && Math.abs(from) > .2) { this.th = this.swapF = this.thTo + from; this.swapT = this.swap0 = .24; } else this.th = this.thTo; this.flip = null; if (q) { this.start(q.n, q.p * (clean ? 1.1 : 1)); this.ring(.18 * q.half + .5 * q.flip + .15 * q.g.length); this.say('landed', { ...q, clean, air: this.airT, len: this.s - this.airS, drop: this.air0 - this.y, sw: this.tr?.sw, rail: !!rail }); } this.grab = null; this.spinReq = 0; this.spin = 0; this.tr = null; return 1;
  }
  /** a rail or a bump touched just after take-off, with the trick hardly begun: you push off it and carry on. up = how fast that surface climbs under you */
  early(up) { const F_ = this.flip; if (!F_ || F_.to - F_.a < 2.1 || this.popT > .42 && F_.a > 2.2) return 0; this.y += .02; this.vy = Math.max(this.vy, up + 2.6); this.A = null; for (let i = 0; i < 12 && this.ahead().t < .85; i++) this.vy += .15; this.say('pop', {}); return 1; }
  /** the skill that keeps your points in one fall of every run */
  saved() { if (!(this.left > 0)) return 0; this.left--; this.say('saved'); return 1; }
  bail(why) { if (this.mode === 'down') return 0; if (this.combo && this.saved()) this.bank(); const c = this.combo; this.combo = null; if (this.mode === 'ski') { const k = 1 / Math.hypot(1, this.gd || 0); this.vx = this.v * k * Math.sin(this.hd); this.vs = this.v * k * Math.cos(this.hd); this.vy = this.vg; } else if (this.mode === 'rail') { this.vx = (Math.random() < .5 ? -1 : 1) * 1.4; this.vs = this.v; this.vy = .5; } this.wasFlip = this.flip; this.mode = 'down'; this.downT = 0; this.hold = null; this.armed = null; this.man = this.manReq = 0; this.rail = null; this.grab = null; this.spin = 0; this.brakeOn = 0; this.say('bail', { why, lost: c ? Math.round(c.pts * c.times) : 0 }); return 0; }
  /** back on your feet, a little further down where there is room */
  up() { let s = this.s + 2; const bad = s => RAILS.some(r => s > r.a - 16 && s < r.b + 1) || near(s).concat(near(s + 16)).some(f => s > f.s - (f.L ?? 10) - 7 && s < f.s + 3); for (let i = 0; i < 80 && bad(s); i++) s += 1; let x = mid(s) + cl(this.x - mid(s), -wide(s) * .6, wide(s) * .6); for (let i = 0; i < 14 && [0, 4, 8, 12, 16].some(q => this.solid?.hit(x, s + q, 1.2)); i++) x = mid(s) + ((i % 2 ? 1 : -1) * Math.ceil(i / 2)) * 1.5; const k = this.score, st = this.st, S = this.solid; this.reset(Math.min(s, END + 20), x); this.score = k; this.st = st; this.solid = S; this.v = st.start; this.say('up'); }
  // ---- presses on the snow: the same as a manual on a board ----
  toMan(k) { if (this.man) return; this.man = k; this.bal = 0; this.bv = .2; this.manT = 0; this.manS = this.s; this.start((this.sw ? 'Switch ' : '') + (k > 0 ? 'tail butter' : 'nose butter'), k > 0 ? 90 : 110); const L = this.combo.list; L[L.length - 1] = L.at(-1)[0].toUpperCase() + L.at(-1).slice(1); this.say('press'); }
  endMan() { if (!this.man) return; this.man = 0; this.say('manend', { len: this.s - this.manS }); this.manS = null; if (this.swapT > 0) { this.th = this.thTo = Math.cos(this.thTo) < 0 ? PI : 0; this.swapT = 0; } }
  pivot(d) { if (this.swapT > 0) return; this.swapT = this.swap0 = .55; this.swapF = this.th; this.thTo = this.th + d * PI; this.start('Butter 180', 130); this.ring(.2); this.say('whoosh'); }
  // ---- rails ----
  toRail(r) { if (!this.land(r)) return; const c = this.choice; this.mode = 'rail'; this.rail = r; this.gk = c == null ? (r.k === 'box' ? 'Slide' : 'Slide') : SLIDES[c]; if (c === 2 || c === 6) void 0; this.gT = 0; this.bal = 0; this.bv = (Math.random() < .5 ? -1 : 1) * .22; this.v = Math.min(26, this.vs); this.railS = this.s; this.vy = 0; this.hd = 0; this.slide = 0; this.slideD = Math.random() < .5 ? -1 : 1; this.hopT = 0; this.choice = null; this.say('rail', { n: this.gk, rail: r }); this.start((this.sw ? 'Switch ' : '') + (this.sw ? this.gk.toLowerCase() : this.gk) + (r.k === 'log' ? ' on a log' : ''), SP[this.gk]); }
  swap(d) { if (this.hopT > 0) return; this.hopT = this.hop0 = .42; this.hopF = this.th; this.hopTo = this.th + d * PI; this.bv *= .3; this.bal *= .5; this.start('Swap on the ' + (this.rail.k === 'rail' ? 'rail' : this.rail.k), 260); this.ring(.25); this.say('whoosh'); }
  offRail() { this.say('railend', { len: this.s - this.railS, n: this.gk, full: 1 }); const th = Math.round(this.th / PI) * PI; this.th = this.thTo = th; this.vx = 0; this.vs = this.v; this.vy = this.railSl * this.v; this.rail = null; const hp = this.hopT; this.fresh(); this.tr.from = 'rail'; void hp; }
  // ---- time ----
  step(dt) { const n = Math.max(1, Math.ceil(dt / (1 / 120))); for (let i = 0; i < n; i++) this.tick(dt / n); }
  tick(dt) {
    this.landT += dt; this.popT += dt; this.steer += (this.want - this.steer) * Math.min(1, dt * 11); if (this.hold) this.hold.t += dt; this.brakeK += ((this.brakeOn ? 1 : 0) - this.brakeK) * Math.min(1, dt * 7); if (this.idle) { this.v = 0; this.gy = this.y = ground(this.x, this.s); this.slopeAt(); this.crouch *= Math.exp(-dt * 6); return; }
    const wc = this.hold && this.mode !== 'air' ? sm(this.hold.t / .30) : this.armed ? 1 : 0; this.crouch += (wc - this.crouch) * Math.min(1, dt * 14);
    if (this.mode === 'ski') this.ski(dt); else if (this.mode === 'air') this.fly(dt); else if (this.mode === 'rail') this.onRail(dt); else this.fall(dt);
    this.gy = ground(this.x, this.s); if (this.mode === 'ski') { const c = 1 / Math.hypot(1, this.gd || 0); this.vxw = this.v * c * Math.sin(this.hd); this.vzw = -this.v * c * Math.cos(this.hd); }
  }
  slopeAt() { const e = .22, x = this.x, s = this.s; this.gx = (ground(x + e, s) - ground(x - e, s)) / (2 * e); this.gs = (ground(x, s + e) - ground(x, s - e)) / (2 * e); this.gx = cl(this.gx, -1.3, 1.3); this.gs = cl(this.gs, -1.5, .8); }
  ski(dt) {
    const S = this.st, e = .20, sh = Math.sin(this.hd), ch = Math.cos(this.hd), g0 = ground(this.x, this.s), gb = ground(this.x - sh * e, this.s - ch * e), gd = this.gd = (g0 - gb) / e, c = 1 / Math.hypot(1, gd), pow = 1 - rolled(this.s), off = Math.abs(this.x - mid(this.s)) - wide(this.s), tuck = this.crouch * (this.hold ? 1 : 0), fin = this.s > END ? 1 : 0;
    // turning: quick when slow, wide arcs at speed; left alone you drift back to the way the run goes
    const wr = S.grip * 1.5 / (1 + this.v / 24) * (this.man ? .45 : 1) * (1 - .35 * tuck), course = Math.atan((mid(this.s + 7) - mid(this.s - 7)) / 14), back = Math.abs(this.steer) < .12 ? .95 : .12; let w = this.steer * wr * (.35 + .65 * sm(this.v / 5)) + (course - this.hd) * back; if (Math.abs(off) > 0 && off > 24) w += (-Math.sign(this.x - mid(this.s)) * .5 - this.hd) * cl((off - 24) / 20, 0, 1.5); if (fin) w = (course - this.hd) * 1.2 + this.steer * .3; this.w += (w - this.w) * Math.min(1, dt * 9); this.hd = cl(this.hd + this.w * dt, -1.15, 1.15);
    if (this.fst) { this.fst = 0; this.vg = this.v * c * gd; } const mu = S.mu + .020 * pow + (off > 0 ? .02 : 0), drag = S.drag * (1 - S.tuck * tuck), br = this.brakeK * 7.5 + fin * cl((this.s - END) / 40, .15, 1) * 7; let a = -G * gd * c - mu * G * c - drag * this.v * this.v - Math.abs(this.w) * this.v * .085 * S.scrub / S.grip - (this.v > .2 ? br : 0) - (this.man ? .5 : 0); if (this.v < 4.5 && !this.brakeOn && !fin) a = Math.max(a, 1.6 + (4.5 - this.v) * .4); // poles push you off when you stand still
    this.v = cl(this.v + a * dt, 0, 36); if (fin && this.v < .6) { this.v = 0; if (!this.done) { this.done = 1; if (this.combo) this.bank(); this.say('finish'); } }
    this.edge += (cl(Math.atan(this.v * this.w / G) * 1.15, -1.0, 1.0) - this.edge) * Math.min(1, dt * 8); this.lean = this.edge;
    const vg0 = this.vg, nx = this.x + this.v * c * sh * dt, ns = this.s + this.v * c * ch * dt, ny = ground(nx, ns), by = this.y + vg0 * dt, vg = dt > 0 ? Math.min((ny - this.y) / dt, this.v * .9) : 0;
    // the snow falls away under you: fly, unless legs can soak it up
    if (this.v > 3 && ny < by - .5 * G * dt * dt - .0005) { const q = .16, ax = nx + this.v * c * sh * q, as = ns + this.v * c * ch * q, gap = ny + vg0 * q - .5 * G * q * q - ground(ax, as), lim = this.armed ? .05 : .16 - .0; if (gap > lim && !this.man || gap > .45) { this.x = nx; this.s = ns; this.y = by; this.vg = vg0; const j = this.armed; if (j) { this.pop(j); return; } const h = this.hold; this.leave(); this.late = h ? .16 : 0; if (this.spinHold || this.spinReq) this.spinReq ||= this.spinHold; if (this.manReq) void 0; this.say('air'); return; } }
    this.x = nx; this.s = ns; this.y = ny; this.vg += (vg - this.vg) * Math.min(1, dt * 60); this.vy = this.vg;
    if (this.armed) { this.armed.t += dt; const u = this.lipAhead(); if (this.armed.t > .62 || u == null && this.armed.t > .05 || u != null && u < this.v * dt * 1.5) { this.pop(this.armed); return; } }
    if (this.man) { const k = this.st.bal; this.manT += dt; this.bv += (this.bal * 1.25 + .30 + .07 * this.manT + Math.sin(this.s * .7) * .3) / k * dt; this.bv -= this.steer * 0; if (Math.abs(this.want) > .2) this.bv -= Math.sign(this.bal) * 2.6 * dt * Math.min(1, Math.abs(this.bal) * 4); this.bv *= Math.exp(-dt * .9); this.bal += this.bv * dt; this.fill(dt, .30 + .02 * k, 55); if (Math.abs(this.bal) > 1.05) { this.manReq = 0; this.say('manend', { len: this.s - this.manS, over: 1 }); this.man = 0; this.landT = .1; this.landV = 3; this.swapT && (this.th = this.thTo = Math.cos(this.thTo) < 0 ? PI : 0, this.swapT = 0); } }
    if (this.swapT > 0) { this.swapT -= dt; this.th = this.swapF + (this.thTo - this.swapF) * sm(1 - this.swapT / this.swap0); if (this.swapT <= 0) this.th = this.thTo = Math.cos(this.thTo) < 0 ? PI : 0; }
    this.bump(dt); if (this.mode !== 'ski') return; if (!this.hold && !this.armed && !this.man && this.v > 6) for (const r of RAILS) { const u = r.a - this.s; if (u > this.v * .18 && u < this.v * .24 && Math.abs(this.x + Math.tan(this.hd) * u - r.P[0][0]) < S.eye) { this.leave(); this.vy += 2.9; this.tr.hop = 1; this.say('hop'); return; } }
    if (this.combo && !this.man) { this.offT += dt; if (this.offT > 1.0) this.bank(); } else this.offT = 0;
  }
  /** trees, rocks and the ends of rails */
  bump() {
    const o = this.solid?.hit(this.x, this.s, .27); if (o && this.y < o.top) { if (this.v > 5) { this.hitT = 1; this.v *= .25; this.vs *= .2; this.vx *= -.2; return this.bail(o.k === 'tree' ? 'Into a tree' : 'Into a rock'); } this.x += Math.sign(this.x - o.x || 1) * .05; } const n = this.solid?.hit(this.x, this.s, 1.25); if (n && n !== this.brush && this.y < n.top && (this.mode === 'air' || this.v > 9) && n.k === 'tree') { this.brush = n; if (this.combo) { this.start('Brushed a tree', 60); this.ring(.2); } }
    if (this.mode === 'ski') for (const r of RAILS) { if (this.s < r.a - .3 || this.s > r.b) continue; const q = railAt(r, this.s), d = this.x - q[0]; if (Math.abs(d) < .42) { this.x = q[0] + Math.sign(d || 1) * .44; } }
  }
  fly(dt) {
    const S = this.st, A = this.A = (this.aN = (this.aN || 0) + 1) % 3 === 1 || !this.A || this.popT < .03 ? this.ahead() : { ...this.A, t: this.A.t - dt }; this.airLeft = A.t; if (this.late > 0) { this.late -= dt; if (!this.hold && !this.flip && this.tr && !this.tr.pop) this.late = 0; }
    // spins: half turns, as many as asked for, just fast enough to finish
    const turn = Math.abs(this.want) > .45 ? Math.sign(this.want) : 0, sh = this.spinHold || turn, rate = TAU * .98 * S.spin; if (turn && !this.turnWas) this.spinReq = turn; this.turnWas = turn; if (this.spinReq) { const s = Math.sign(this.spinReq); if (A.t < PI / rate + .04) this.spinReq = 0; else if (Math.abs(this.thTo - this.th) < .5) { this.thTo += s * PI; this.spinReq -= s; } } if (sh && !this.spinReq && Math.abs(this.thTo - this.th) < .12 && A.t > PI / rate * .92 && this.popT > .06) this.thTo += sh * PI;
    const d = this.thTo - this.th, wn = Math.abs(d) / Math.max(.06, A.t - .12), w = Math.min(rate * (A.t < .35 ? 2.6 : 1.3), Math.max(wn, Math.abs(d) > .01 ? 4.2 : 0)), q = Math.sign(d) * Math.min(Math.abs(d), w * dt); this.th += q; this.spun += q; this.spin = dt ? q / dt : 0;
    const F_ = this.flip; if (F_) { const left = F_.to - F_.a, mx = TAU * (A.t < .3 ? 3 : 1.75) * S.spin, want = left > 0 ? cl(left / Math.max(.05, A.t - .15), 3.4, mx) : 0; F_.w += (want - F_.w) * Math.min(1, dt * (left < 1 || A.t < .4 ? 24 : 12)); F_.a = Math.min(F_.to, F_.a + F_.w * dt); }
    // a grab is a held thumb, in the direction it points
    const gw = this.hold && this.hold.t > .12 && A.t > .22 && !A.rail ? GRAB_AT[this.hold.dir ?? 0] : null; if (gw) { if (this.grab !== gw && this.grabK < .25) { this.grab = gw; } if (this.grab === gw) { this.grabK = Math.min(1, this.grabK + dt * 5); if (this.grabK > .8) { if (!this.grabs.includes(gw)) { this.grabs.push(gw); this.say('grab', { n: GRABS[gw].n }); } this.grabT += dt; } } else this.grabK = Math.max(0, this.grabK - dt * 7); } else this.grabK = Math.max(0, this.grabK - dt * 6); if (!this.grabK && !gw) this.grab = null;
    if (A.rail) { const r = railAt(A.rail, cl(A.s, A.rail.a, A.rail.b)); const dx = r[0] - (this.x + this.vx * A.t); this.vx += dx / Math.max(.10, A.t) * Math.min(1, dt * 9); } else if (!this.flip) this.vx += this.want * 1.2 * dt;
    const y0 = this.y; this.vy -= G * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.s += this.vs * dt; this.top = Math.max(this.top, this.y); this.v = Math.hypot(this.vx, this.vs, this.vy); this.hd += (Math.atan2(this.vx, this.vs) - this.hd) * Math.min(1, dt * 4); this.edge *= Math.exp(-dt * 5); this.lean = this.edge;
    if (this.vy < .6) for (const r of RAILS) { if (this.s < r.a - .15 || this.s > r.b - .7) continue; const q = railAt(r, this.s); if (Math.abs(this.x - q[0]) < .34 && y0 >= q[1] - .30 && this.y <= q[1] + .02) { this.y = q[1]; if (this.early(q[2] * this.vs)) break; this.x = q[0]; return this.toRail(r); } }
    const g = ground(this.x, this.s); if (this.y <= g) {
      this.slopeAt(); const sl = this.gx * this.vx + this.gs * this.vs; if (this.early(sl)) { this.y = g; return; } const vn = (sl - this.vy) / Math.hypot(1, this.gx, this.gs); this.y = g; this.landV = vn; if (vn > S.hard + (this.hold ? -.5 : 0)) { this.say('slam', { v: vn }); return this.bail('Landed too flat'); } if (!this.land()) return; this.mode = 'ski'; this.landT = 0; this.hd = cl(Math.atan2(this.vx, this.vs), -1.1, 1.1); const hv = Math.hypot(this.vx, this.vs), c = 1 / Math.hypot(1, sl / Math.max(hv, .1)), nv = (hv + this.vy * sl / Math.max(hv, .1)) * c; this.v = cl(nv, 2, 36) * (vn > S.hard * .8 ? .86 : 1); this.vg = sl; this.w = 0; this.offT = 0; this.say('land', { v: vn, len: this.s - this.airS, air: this.airT }); if (this.manReq && this.v > 3) this.toMan(this.manReq); return;
    }
    this.bump();
  }
  onRail(dt) {
    const r = this.rail, q = railAt(r, this.s), g = this.railSl = q[2]; this.gT += dt; this.v = Math.max(3, this.v + (-.35 - G * g / Math.hypot(1, g) * .9) * dt); this.s += this.v / Math.hypot(1, g) * dt; const p = railAt(r, this.s); this.x = p[0]; this.y = p[1]; this.vg = this.v * g; this.slide = Math.min(1, this.slide + dt * 6);
    if (this.hopT > 0) { this.hopT -= dt; const k = 1 - this.hopT / this.hop0; this.th = this.hopF + (this.hopTo - this.hopF) * sm(k); this.y += .16 * Math.sin(PI * cl(k, 0, 1)); if (this.hopT <= 0) this.th = this.thTo = Math.cos(this.hopTo) < 0 ? PI : 0; }
    this.bv += (this.bal * 1.1 + Math.sin(this.s * .8 + this.railS) * .6) / this.st.bal * dt + this.want * 2.2 * dt; this.bv *= Math.exp(-dt * .8); this.bal += this.bv * dt; if (Math.abs(this.bal) > 1.05) return this.bail('Lost your balance'); this.fill(dt, .55 + .03 * this.st.bal, 90); this.offT = 0; if (this.s > r.b - .05) this.offRail();
  }
  fall(dt) { this.downT += dt; const k = Math.exp(-dt * (this.y > ground(this.x, this.s) + .05 ? .2 : 1.5)); this.vx *= k; this.vs *= k; this.vy -= G * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.s += this.vs * dt; const g = ground(this.x, this.s); if (this.y <= g) { this.slopeAt(); const sl = this.gx * this.vx + this.gs * this.vs; if (this.vy < sl - 2) this.say('thump', { v: sl - this.vy }); this.y = g; this.vy = Math.max(sl, -(this.vy - sl) * .18 + sl); } this.v = Math.hypot(this.vx, this.vs); if (this.downT > this.st.rise) this.up(); }
}
void LEN;
