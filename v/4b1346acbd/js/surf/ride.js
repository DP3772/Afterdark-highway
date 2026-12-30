// Riding the wave. The board is a real body on the moving water: gravity pulls it down the slope, the water streams up the
// face under it, the hull drags along that stream and the fins and rail hold it sideways. Speed, stalling, climbing and
// dropping all come out of those forces; nothing moves the surfer along a path.
import { M, G, varyAt } from './wave.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t, wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), FLAT = .1;
/** in front of the table the water is flat: one step of u is 10 cm there */
export class Ride {
  constructor(wave) { this.w = wave; this.o = {}; this.p = {}; }
  place(x, u, o) { if (u > M - 1) { this.w.at(x, M - 1, o); o.s -= (u - M + 1) * FLAT; o.y *= Math.exp(-(u - M + 1) * FLAT * .2); return o; } if (u >= 0) return this.w.at(x, u, o); this.w.at(x, 0, o); o.s += -u * FLAT; o.y = 0; return o; }
  /** the highest water at (x, s): over the top of a lip, not under it */
  sea(x, s) { const o = this.q2 ||= {}; let y = 0, ps, py; for (let u = 0; u < M; u += 3) { this.w.at(x, u, o); if (u && (ps - s) * (o.s - s) <= 0) y = Math.max(y, py + (o.y - py) * (s - ps) / (o.s - ps || 1)); ps = o.s; py = o.y; } if (s < ps) y = Math.max(y, py * Math.exp(-(ps - s) * .2)); return y; }
  /** board: { drag, turn, grip, paddle, stable, len } */
  start(x, s, board) { const o = this.w.at(x, 0, this.o); Object.assign(this, { x, u: -(s - o.s) / FLAT, vx: 0, vu: this.w.speed, a: -Math.PI / 2, mode: 'prone', t: 0, stand: 0, lean: 0, spin: 0, pumpT: 0, pumpCd: 0, stallK: 0, tube: 0, tubeT: 0, tubeBest: 0, wash: 0, top: 0, dist: 0, load: 1, air: 0, moves: [], flow: 0, turnA: 0, turnDir: 0, lastSnap: -9, why: '', b: board, ready: 0, face: 0, high: 0, slip: 0, upT: 0, tubeRun: 0, tubeNow: false, hit: 0, turnHi: 0, turnSp: 0, slowT: 0, late: 0, sw: 0, trk: null, th: 0, yaw: 0, shove: 0, fly: null, lift: 0, want: '', note: '', leaving: 0, byHand: 0, off: 0, noRope: 0 }); this.sense(); }
  /** move to a place `s` metres in front of the wave (behind it when below 0), whatever shape the wave has there now */
  put(s) {
    const w = this.w, o = {}, a = w.at(this.x, 0, o).s, e = w.at(this.x, M - 1, o).s; if (s >= a) this.u = -(s - a) / FLAT; else if (s <= e) this.u = M - 1 + (e - s) / FLAT; else { let b = 1e9, q = a, at = 0; for (let u = 1; u < M; u++) { const c = w.at(this.x, u, o).s; if ((q - s) * (c - s) <= 0) { const v = u - 1 + (q - s) / (q - c || 1), d = Math.abs(v - this.u); if (d < b) { b = d; at = v; } } q = c; } this.u = at; }
    this.sense();
  }
  /** back down on the board where the surfer is, to wait for the next wave */
  lie() { const { x, u, vx, vu, a, b, s0, tau0 } = this; this.start(x, this.s, b); Object.assign(this, { x, u, vx: vx * .5, vu: vu * .5 + this.w.speed * .5, a, s0, tau0, mode: 'down', stand: 1, line: 1 }); this.sense(); }
  /** put the wave `secs` away, timed so its face reaches the surfer just before it throws */
  approach(x, secs, board) {
    if (this.w.tow) { const w = this.w, s = w.speed * secs + w.H; this.tau0 = -2.1 - (secs + 5) * .55 / w.ts; this.s0 = s; for (let i = 0; i < 4; i++) w.x += (this.tau0 - w.tau(x)) * w.peel * w.ts; this.lead = x - w.x; this.start(x, s, board); this.put(s); return; }
    const w = this.w, s = w.speed * secs + w.H, adv = w.adv, arrive = s / (w.speed - 2) * w.peel * .55; // how far ahead of the break the surfer waits: try it out, paddling, until the face is steep but not yet throwing
    let best = 1e9, bm = arrive + w.ts * w.peel, step = w.ts * w.peel * .9; const look = m => { w.x = x - m; this.start(x, s, board); for (let k = 0; k < 900 && this.mode === 'prone' && !this.ready; k++) { this.step(.02, { turn: 0, pump: 1, up: 0 }); } const e = this.ready ? Math.abs(this.tau + 1.05) + .5 * Math.max(0, this.t - secs - 1.4) : 99; if (e < best) { best = e; bm = m; } };
    const m0 = bm; for (let i = -5; i <= 7; i++) look(m0 + i * step); for (let i = 0; i < 4; i++) { step *= .5; const c = bm; look(c - step); look(c + step); } w.x = x - bm; w.adv = adv; this.lead = bm; this.start(x, s, board); this.s0 = s; this.tau0 = this.tau;
  }
  /** the water under the board: slope, steepness, stream speed */
  sense() {
    const w = this.w, { x, u } = this, a = this.place(x, u, this.p), e = 1.5, f = this.place(x, u + e, {}), b = this.place(x, u - e, {}), ds = f.s - b.s, dy = f.y - b.y, l = Math.hypot(ds, dy) || 1e-6, q = this.place(x + .4, u, {}), r = this.place(x - .4, u, {});
    this.tau = a.tau; this.h = a.h; this.s = a.s; this.y = a.y; this.per = l / (2 * e); this.ts = ds / l; this.ty = dy / l; // direction up the face: (ts, ty) in (s, y)
    this.gx = (q.y - r.y) / .8; this.sx = (q.s - r.s) / .8; const k = Math.sqrt(G * a.h); this.stream = u < 0 || u > M - 2 ? w.speed : Math.max(.6, (w.read(6, a.tau, u) * k - w.speed) * this.ts + w.read(7, a.tau, u) * k * this.ty);
    this.steep = Math.atan2(this.ty, -this.ts); // 0 flat, PI/2 vertical, more = overhanging
    const n2 = this.place(x, u + 8, {}), n1 = this.place(x, u - 8, {}); this.curve = cl(((Math.atan2(n2.y - a.y, a.s - n2.s) - Math.atan2(a.y - n1.y, n1.s - a.s))) / Math.max(.2, 8 * this.per), -3, 3);
  }
  update(dt, inp) { if (inp.q) this.want = 'turn'; else if (inp.e) this.want = 'spin'; else if (inp.up && this.mode === 'ride') this.want = 'jump'; if (this.mode === 'ride' && !this.fly) { // holding the turn up the face at the top takes the surfer over the back; turning down again keeps the wave
      if (this.leaving && this.byHand && inp.turn < -.3) this.leaving = this.byHand = 0; this.off = !this.leaving && inp.turn > .5 && this.a > .35 && this.tube < .3 && this.y > this.h * .5 ? this.off + dt : 0; if (this.off > .4) { this.leave(); this.byHand = 1; } }
    if (this.leaving) inp = this.exit(dt, inp); const n = Math.max(1, Math.ceil(dt / .009)); for (let i = 0; i < n && !this.done; i++) this.step(dt / n, inp); }
  get done() { return this.mode === 'fall' || this.mode === 'out'; }
  end(mode, why) { this.mode = mode; this.why = why; }
  /** the surfer has had enough of this wave: steer up the face and out over the back */
  leave() { if (this.upT && !this.done && !this.leaving) this.leaving = .001; }
  /** steering while leaving: up the face, unless the lip or the tube is in the way */
  exit(dt, inp) { this.leaving += dt; const up = this.tube < .4 ? 1.0 : .05; this.want = ''; return { ...inp, turn: cl(wrapA(up - this.a) * 2.2, -1, 1), pump: 0, stall: 0, up: 0 }; }
  step(dt, inp) {
    const w = this.w, B = this.b, tow = this.mode === 'tow', prone = this.mode === 'prone' || this.mode === 'down' || tow; this.t += dt; if (w.tow && this.mode === 'prone' && inp.up && this.line) { inp.up = 0; if (this.noRope) this.note = 'The jet ski is on its way back to you'; else if (this.u > 0 && this.s < w.speed * .9) this.note = this.s > 0 ? 'Too late for this one, let it pass' : 'Wait for the next wave'; else { this.mode = 'tow'; this.towT = 0; return; } } if (tow) return this.towed(dt, inp); if (this.mode === 'down') { this.stand -= dt / .9; if (this.stand <= 0) { this.stand = 0; this.mode = 'prone'; } } const dx = this.x - w.x, rt = this.rideT();
    // how fast the wave peels: it waits a little at the take-off, then runs; a surfer far out on the shoulder finds the next section breaking sooner
    this.run = w.peel * (prone ? .55 : .55 + .45 * sm(w.tow ? (rt - 2.5) / 3 : (rt - .5) / 1.6)) * (1 + .42 * sm((dx - 4) / 12) - .12 * sm((-dx - 5) / 5)); w.x += this.run * dt; w.adv += w.speed * dt; this.sense(); const st = this.steep, W = this.stream;
    if (this.fly) return this.flight(dt, inp);
    let rx = this.vx, ru = this.vu - W, sp = Math.hypot(rx, ru); this.speed = Math.hypot(this.vx, w.speed + this.vu * this.ts, this.vu * this.ty); // over the ground
    this.flowA = Math.atan2(ru, rx);
    // ---- steering ----
    const on = !prone, d = Math.cos(this.a), l = Math.sin(this.a);
    if (on) {
      const steer = cl(inp.turn, -1, 1), rate = B.turn * (this.trk ? .45 : 1) * (.45 + .55 * sm(sp / 9)) * (1 + .35 * cl(this.load - 1, 0, 1.2)); this.lean += (steer - this.lean) * Math.min(1, dt * 9);
      // with hands off, the surfer trims: holds a line at about half the height of the face
      const want = this.trim(), help = wrapA(want - this.a); let sp_ = this.lean * rate + cl(help * 2.6, -1.5, 1.5) * (1 - Math.min(1, Math.abs(this.lean) * 1.6)); this.spin += (sp_ - this.spin) * Math.min(1, dt * 14); this.a = wrapA(this.a + this.spin * dt);
      // the board can't point back up the stream for long: the fins swing it round
      const off = wrapA(this.a - this.flowA); if (Math.abs(off) > 1.25) this.a = wrapA(this.a - Math.sign(off) * (Math.abs(off) - 1.25) * dt * 6);
    } else if (prone) { const near = this.line ? sm((this.steep - .03) / .08) * (inp.pump ? 1 : .2) + (inp.pump && !inp.turn && this.s > 0 && this.s < w.speed * 2.6 ? .5 : 0) : 1; this.a = wrapA(this.a + wrapA(-Math.PI / 2 + .5 * sm((this.steep - .06) / .3) - this.a) * dt * 4 * Math.min(1, near) + inp.turn * (.5 + .9 * (1 - Math.min(1, near))) * dt); this.lean = 0; this.spin = 0; }
    // ---- forces ----
    const loose = this.tricks(dt, inp, sp); if (this.done) return; const rd = rx * d + ru * l, rl = -rx * l + ru * d; this.slip = rl; const dig = 1 + .55 * Math.abs(this.lean) * B.dig; this.stallK += ((on && inp.stall ? 1 : 0) - this.stallK) * Math.min(1, dt * 7);
    let drag = prone ? .30 * rd + .013 * rd * Math.abs(rd) + .7 * Math.sign(rd) * sm(Math.abs(rd)) : (.35 * Math.sign(rd) + B.drag * rd * Math.abs(rd)) * dig + this.stallK * (.9 + .32 * rd); if (loose) drag *= 1 + .35 * loose; const hold = (prone ? 2.2 : B.grip * (1 - .82 * loose)) * cl(this.load, .5, 1.6), lat = cl(rl * hold, -B.edge * G * cl(this.load, .5, 1.7), B.edge * G * cl(this.load, .5, 1.7));
    let ax = -drag * d + lat * l, au = -drag * l - lat * d; if (this.wash > 0 && on) { ax *= .6; }
    if (prone && inp.pump) { const push = B.paddle * Math.max(0, 1 - rd / 3.1); ax += push * d; au += push * l; } // paddling
    au -= G * Math.sin(Math.min(st, 1.65)) * (this.leaving ? .72 : 1); ax -= G * this.gx * .6; // down the slope
    // pumping: legs push against the extra weight at the bottom of the face, and that work becomes speed
    if (on) { this.pumpCd -= dt; if (inp.pump && this.pumpCd <= 0) { this.pumpT = .34; this.pumpCd = .62; this.pumpK = cl(this.load - .55, .12, 1.5); } if (this.pumpT > 0) { this.pumpT -= dt; const p = 5.6 * this.pumpK * B.pump; ax += p * d; au += p * l; } }
    this.vx += ax * dt; this.vu += au * dt; const load = Math.cos(st) + this.curve * this.vu * this.vu / G + .5 * Math.abs(this.spin) * sp / G; this.load += (cl(load, .15, 3) - this.load) * Math.min(1, dt * 12);
    if (this.leaving && on && this.tube < .4) { // ride the water that streams up the face over the top, keeping ahead of the break
      const k = Math.min(1, dt * 5), T = 1.1 + .11 * w.H; let d = 0; for (let u = Math.max(0, this.u), a = this.place(this.x, u, {}); u < w.crest + 14; u += 6) { const b = this.place(this.x, u + 6, {}); d += Math.hypot(b.s - a.s, b.y - a.y); a = b; } this.vu += (Math.min(w.speed * 1.1, Math.max(3.2, d / Math.max(.35, T - this.leaving))) - this.vu) * k; this.vx += (Math.max(this.vx, this.run * 1.05 + 1) - this.vx) * k; }
    this.x += this.vx * dt; this.u += this.vu * dt / Math.max(this.per, .004); this.dist += this.speed * dt; this.top = Math.max(this.top, on ? this.speed : 0);
    // ---- the lip, the top and the back ----
    const lim = this.limit(); if (this.u > lim && !(prone && this.line)) { if (this.tau < -.15 || lim >= w.crest) { if (this.u > w.crest + (this.leaving ? 3 : w.tow ? 4 : 10)) return this.end('out', on ? 'kick' : 'missed'); } else if (this.leaving && on && this.tube < .4) return this.end('out', 'kick'); else { this.u = lim; if (this.vu > 0) { this.hit = Math.max(this.hit || 0, this.vu); this.vu *= -.12; } } }
    if (prone) return this.prone(dt, inp);
    if (this.mode === 'up') { this.stand += dt / B.popup; if (this.stand >= 1) { this.stand = 1; this.mode = 'ride'; } }
    this.judge(dt, sp); this.danger(dt);
  }
  /** tricks on the face: turning round on the board, and whipping the board round with the fins let go. Returns how loose the fins are */
  tricks(dt, inp, sp) {
    if (this.mode !== 'ride') { this.want = ''; return 0; } const B = this.b, w = this.want; this.want = ''; let T = this.trk;
    if (!T) { if (w === 'turn') T = { k: 'turn', d: .62 / B.popup ** .2 * .9, n: 1 }; else if (w === 'spin') { if (sp < 3) this.note = 'Too slow to spin the board'; else T = { k: 'spin', d: 1.05 * (2.8 / B.turn) ** .5, n: 1, dir: this.lean > .2 ? 1 : -1 }; } else if (w === 'jump' && this.y > this.h * .58 && this.vu > 1.2 && this.tau > -4 && this.tau < .7 && this.tube < .3) return this.launch(), 0; if (!T) return 0; T.t = 0; T.risk = 0; this.trk = T; }
    else if (w === 'turn' && T.k === 'turn' && T.n === 1) { T.n = 2; T.d *= 1.75; T.t = T.d * (.5 - Math.sin(Math.asin(cl(1 - this.th, -1, 1)) / 3)); } // carries on from the angle already reached
    T.t += dt; const q = Math.min(1, T.t / T.d); T.risk += Math.max(0, (this.steep - 1.02) * 1.6 + (this.load - 2) * .4 + this.tube * .9 + (this.wash > 0 ? .8 : 0) - .15) * dt; if (T.risk > .20 * B.stable) return this.end('fall', 'slip'), 0;
    if (T.k === 'turn') this.th = T.n * sm(q); else this.yaw = T.dir * 2 * Math.PI * sm(q); if (q < 1) return T.k === 'spin' ? Math.sin(Math.PI * q) : 0;
    this.did(T.k === 'spin' ? 'spin' : T.n > 1 ? 'body' : 'turn'); if (T.k === 'turn' && T.n === 1) this.sw ^= 1; this.th = this.yaw = 0; this.trk = null; return 0;
  }
  did(k, v = 1) { this.moves.push({ k, v: v * (this.sw && k !== 'turn' ? 1.2 : 1), t: this.t }); }
  /** off the lip and into the air: from here only gravity acts */
  launch() { const B = this.b; this.fly = { t: 0, s: this.s, y: this.y + .02, vs: this.vu * this.ts * .22 + .7, vy: Math.min(6.5, Math.max(0, this.vu * this.ty) * .85 + 1.15 * B.pump ** .5) }; this.trk = null; this.lift = .02; this.spin *= .3; }
  flight(dt, inp) {
    const F = this.fly, B = this.b; F.t += dt; F.vy -= G * dt; F.s += F.vs * dt; F.y += F.vy * dt; this.x += this.vx * dt; this.a = wrapA(this.a + (cl(inp.turn, -1, 1) * 1.6 + cl(wrapA(-.15 - this.a) * 1.8, -1.5, 1.5)) * dt); this.lean += (inp.turn * .5 - this.lean) * Math.min(1, dt * 6); this.tube *= Math.exp(-dt * 6);
    // the point of the wave right below
    let bu = this.u, bd = 1e9; const o = {}; for (let u = this.u - 26; u <= this.u + 26; u += 2) { this.place(this.x, u, o); const e = Math.abs(o.s - F.s) + .25 * Math.abs(o.y - Math.min(F.y, this.w.H * 1.2)); if (e < bd) { bd = e; bu = u; } } this.u += (bu - this.u) * Math.min(1, dt * 30); this.place(this.x, this.u, o); this.lift = Math.max(0, F.y - o.y); this.s = F.s; this.y = F.y; this.load += (.2 - this.load) * Math.min(1, dt * 10); this.dist += this.speed * dt;
    const w = this.want; this.want = ''; if (!this.trk && (w === 'turn' || w === 'spin')) { this.trk = { k: w === 'turn' ? 'air360' : 'shove', t: 0, d: w === 'turn' ? .52 : .46, dir: this.lean > .1 ? 1 : -1 }; F.vy += .7; } const T = this.trk; if (T) { T.t += dt; const q = Math.min(1, T.t / T.d); if (T.k === 'shove') this.shove = T.dir * 2 * Math.PI * sm(q); else this.yaw = T.dir * 2 * Math.PI * sm(q); }
    if (F.y > o.y + .01 && F.t < 3) return; // back on the water
    const vt = F.vs * this.ts + F.vy * this.ty, vn = Math.sqrt(Math.max(0, F.vs * F.vs + F.vy * F.vy - vt * vt)), late = T && T.t < T.d * .74; this.fly = null; this.lift = 0; this.vu = cl(vt, -9, 5); this.load = 1 + vn * .4; this.hit = vn; this.yaw = this.shove = 0; this.trk = null; if (vn > 5.4 * B.stable ** .5 || late) return this.end('fall', 'land'); if (F.t > .28) this.did(T ? T.k : 'air', .8 + F.t); if (this.u > this.w.crest + 12) this.end('out', 'kick');
  }
  /** highest point of the face the board can hold: where it leans past vertical */
  limit() { const w = this.w; if (this.tau < 0) return w.crest + (w.tow ? 4 : 30); let u = this.u - 1; for (let i = 0; i < 14; i++, u += 2) { const a = w.read(0, this.tau, u + 1) - w.read(0, this.tau, u - 1), b = w.read(1, this.tau, u + 1) - w.read(1, this.tau, u - 1); if (Math.atan2(b, -a) > 1.62 && u > w.inner - 40) return u; } return w.crest + (w.tow ? 4 : 30); }
  /** heading that keeps the board at a comfortable height on the face */
  trim() { const f = this.y / this.h, want = .46 - .27 * sm(this.tube), up = cl((want - f) * 2.4 - this.vu * .16, -1, 1); return wrapA(this.flowA + .12 + up * .55); }
  /** on the rope: the driver keeps ahead of the wave, lets it catch up, and stays just clear of where it breaks */
  towed(dt, inp) {
    const w = this.w; let L = this.s / w.H, eta = .4; while (L > 1.72 && eta < 14) { L -= w.speed * cl((L - 1.0) * .36, .07, .7) * .1 / w.H; eta += .1; } // the driver picks the moment: the wave starts to stand up here just as it lifts the surfer
    this.run = w.peel * cl((-2.3 - this.tau) * w.ts / eta, .25, 1.8); w.x += this.run * dt; w.adv += w.speed * dt; this.sense(); this.towT += dt; this.stand = cl((this.towT - .6) / .9, 0, 1); this.load += (1 - this.load) * Math.min(1, dt * 6); this.lean += (inp.turn * .5 - this.lean) * Math.min(1, dt * 5); const lead = this.s / w.H, pull = sm((this.towT - .5) / 1.4);
    const vu = lerp(w.speed, w.speed * cl((lead - 1.0) * .36, .07, .7), pull), vx = pull * cl(this.run + (this.tau + 2.1) * w.ts * w.peel * .5 + w.peel * .35 * sm((2.2 - lead) / 1.2), -2, w.peel * 1.5) + inp.turn * 1.5 * pull, lim = 9 * dt; this.vu += cl(vu - this.vu, -lim, lim); this.vx += cl(vx - this.vx, -lim, lim); this.x += this.vx * dt; this.u += this.vu * dt / Math.max(this.per, .004); this.speed = Math.hypot(this.vx, w.speed + this.vu * this.ts, this.vu * this.ty); this.dist += this.speed * dt;
    const to = Math.atan2(-(w.speed - this.vu), this.vx + .01); this.a = wrapA(this.a + wrapA(to - this.a) * Math.min(1, dt * 3)); this.flowA = Math.atan2(this.vu - this.stream, this.vx); this.ready = this.stand >= 1 && this.steep > .27 ? 1 : 0;
    if (this.tau > w.td * .9 && this.u > w.inner - 26 && this.u < w.crest + 6) return this.end('fall', 'lip'); if (this.u > w.crest + 4) { this.mode = 'down'; return; }
    if (inp.up || this.steep > .60) { if (this.steep > .10 && this.stand >= 1) { this.mode = 'ride'; this.upT = this.t; this.late = 0; this.stand = 1; } else if (inp.up) { this.mode = 'down'; } inp.up = 0; }
  }
  prone(dt, inp) {
    const slope = -Math.sin(this.steep); this.ready = this.u > 0 && this.steep > .24 && this.vu - this.stream < -this.w.speed * .42 ? 1 : 0; // gliding fast enough down a steep enough face
    if (this.mode === 'down') return; if (this.ready && inp.up) { this.mode = 'up'; this.stand = 0; this.upT = this.t; this.late = sm((this.tau + .2) / .9); }
    if (this.u > this.w.crest - 4 && this.vu > .5 && !this.line) this.end('out', 'missed'); else if (this.tau > this.w.td * (this.w.power * this.w.H > .9 ? .85 : 1.6) && this.u > this.w.inner - 26 && this.u < this.w.crest + 6) this.end('fall', 'lip');
  }
  danger(dt) {
    const w = this.w, on = this.mode === 'ride';
    // the falling lip: does it land on the surfer?
    if (this.tau > .35 && this.tau < w.td + .4 && w.power * w.H > .9 && !w.spill) { const t = w.at(this.x, w.tip, {}), body = this.y + (this.tube > .5 ? 1.0 : 1.45); if (Math.abs(t.s - this.s) < .42 + .03 * w.H && t.y < body && t.y > this.y - .1 && this.u < w.inner - 2) return this.end('fall', 'lip'); }
    // whitewater
    const deep = this.tau - w.td - (w.spill ? .60 : .40); if (deep > 0) { this.wash += dt * (this.leaving ? .5 : 1) * (1 + deep) * (this.tubeNow ? 2.6 : 1); this.vx -= dt * 1.2; if (this.wash > this.b.stable) return this.end('fall', this.tubeNow ? 'tube' : 'foam'); } else this.wash = Math.max(0, this.wash - dt * .7);
    if (on && this.speed < w.speed * .55 && this.y < .12 * this.h && this.tau < -2.5) { this.slowT = (this.slowT || 0) + dt; if (this.slowT > 1) return this.end('out', 'lost'); } else this.slowT = 0;
    if (on && this.u < -60) return this.end('out', 'beach');
  }
  /** what a judge would see: time in the tube, turns off the top, cutbacks */
  judge(dt, sp) {
    const w = this.w, on = this.mode === 'ride', lip = this.tau > .25 ? w.at(this.x, w.tip, {}) : null, cover = lip && !w.spill && this.tau < w.td + .62 && this.u > w.inner - 46 && lip.s > this.s + .15 && lip.y < this.y + 2.6 ? sm((lip.s - this.s) / .7) * sm((this.tau - .25) / .35) : 0; this.tubeNow = cover > .6 && on; this.tube += (cover - this.tube) * Math.min(1, dt * 5);
    if (this.tubeNow) { this.tubeT += dt; this.tubeRun = (this.tubeRun || 0) + dt; this.tubeBest = Math.max(this.tubeBest, this.tubeRun); } else { if (this.tubeRun > .5) this.moves.push({ k: 'tube', v: this.tubeRun, t: this.t }); this.tubeRun = 0; }
    if (!on) return; const rel = wrapA(this.a - this.flowA + 0), hi = this.y / this.h; this.high = Math.max(this.high * (1 - dt * .8), hi);
    // a turn counts once it has swung far enough at speed
    if (Math.abs(this.spin) > .8 && Math.sign(this.spin) === this.turnDir) { this.turnA += Math.abs(this.spin) * dt; this.turnHi = Math.max(this.turnHi, hi); this.turnSp = Math.max(this.turnSp, sp); } else { if (this.turnA > .95) { const down = this.turnDir < 0, k = down && this.turnHi > .72 ? 'snap' : down && this.turnA > 1.6 ? 'cutback' : !down && this.turnHi < .6 && this.turnSp > w.speed * 1.15 ? 'bottom' : ''; if (k && this.t - this.lastSnap > .5) { this.lastSnap = this.t; this.moves.push({ k, v: this.turnA * this.turnSp / w.speed, t: this.t }); } } this.turnDir = Math.abs(this.spin) > .8 ? Math.sign(this.spin) : 0; this.turnA = 0; this.turnHi = hi; this.turnSp = sp; }
  }
  /** a wave score out of 10, the way contests are judged: difficulty, variety, speed and tube time */
  score() { if (!this.upT) return 0; const n = k => this.moves.filter(m => m.k === k), sum = a => a.reduce((s, m, i) => s + Math.min(2, m.v) / (1 + i * .55), 0), big = cl(this.w.H / 2.2, .5, 2.2), kinds = new Set(this.moves.map(m => m.k)).size, tube = n('tube').reduce((s, m) => s + Math.min(6, m.v), 0) + (this.tubeRun || 0) * (this.mode === 'fall' ? .3 : 1); const v = (.6 * Math.min(1, this.rideT() / 14) + .85 * sum(n('snap')) + .7 * sum(n('cutback')) + .22 * sum(n('bottom')) + .45 * sum(n('turn')) + .85 * sum(n('body')) + 1.0 * sum(n('spin')) + 1.1 * sum(n('air')) + 1.7 * sum(n('air360')) + 1.6 * sum(n('shove')) + 1.5 * tube ** .8 + .3 * kinds + .5 * cl(this.top / this.w.speed - 1.3, 0, 1)) * big ** .55 * (this.mode === 'fall' ? .72 : 1); return Math.round(10 * (1 - Math.exp(-v / 4.2)) * 10) / 10; }
  rideT() { return this.upT ? this.t - this.upT : 0; }
}
export const BOARD = { drag: .0215, turn: 2.6, grip: 6, edge: 1.25, dig: 1, paddle: 3.6, stable: .9, pump: 1, popup: .55, len: 1.85 };
