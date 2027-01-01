// From a few wishes (where the hips, feet and arms should be) to every joint. Bones never stretch, knees only bend forwards and elbows only one way.
import * as T from 'three';
import { B } from './figure.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a, b) => Math.min(b, Math.max(a, x));
export const LEG = B.thigh + B.shin, ARM = B.upper + B.fore;
const frame = o => { o.u.normalize(); o.f.addScaledVector(o.u, -o.f.dot(o.u)).normalize(); o.r = V().crossVectors(o.u, o.f); return o; };
/** turn direction b so that it is no further than `max` from a */
export const within = (b, a, max) => { const d = Math.acos(cl(a.dot(b), -1, 1)); if (d <= max) return b; const ax = V().crossVectors(a, b); if (ax.lengthSq() < 1e-8) ax.set(0, 1, 0); return b.copy(a).applyAxisAngle(ax.normalize(), max); };
/** two bones from A towards C with the joint pushed out towards `pole` */
function joint(A, C, a, b, pole) { const d = C.clone().sub(A), l = cl(d.length(), Math.abs(a - b) + .01, (a + b) * .9985); d.normalize(); const x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize(); return { J: A.clone().addScaledVector(d, x).addScaledVector(p, h), C: A.clone().addScaledVector(d, l), p, l }; }
/**
 * w: { pel:{p,u,f}, chest:{u,f}, head:{u,f}, L/R:{ sole, toe, fup, knee, arm:{raise, head, bend, roll}, hand, curl } }
 * arm angles: raise 0 hangs, 1.57 is level; head 0 points out to the side, positive to the front; bend 0 is straight.
 */
export function solve(w) {
  const k = { pel: frame({ p: w.pel.p.clone(), u: w.pel.u.clone(), f: w.pel.f.clone() }), L: {}, R: {} }, P = k.pel, hip = s => P.p.clone().addScaledVector(P.r, s * B.hipW).addScaledVector(P.u, -B.hipD), sides = [['L', 1], ['R', -1]];
  for (const [s] of sides) { const g = w[s]; g.fup.normalize(); g.toe.addScaledVector(g.fup, -g.toe.dot(g.fup)).normalize(); k[s].ank = g.sole.clone().addScaledVector(g.fup, B.ankle); }
  // hips move so that both legs reach, and never fold flat
  for (let n = 0; n < 8; n++) for (const [s, sg] of sides) { const h = hip(sg), d = h.clone().sub(k[s].ank), l = d.length(), hi = LEG * .990, lo = .30; if (l > hi) P.p.addScaledVector(d, (hi - l) / l * .7); else if (l < lo) P.p.addScaledVector(l > .01 ? d : V(0, 1, 0), (lo - l) / Math.max(l, .01) * .7); }
  const C = k.chest = { u: within(w.chest.u.clone().normalize(), P.u, 1.0), f: w.chest.f.clone() }; { const flat = C.f.clone().addScaledVector(C.u, -C.f.dot(C.u)).normalize(), base = P.f.clone().addScaledVector(C.u, -P.f.dot(C.u)).normalize(); C.f = within(flat, base, .80); } frame(C);
  C.p = P.p.clone().addScaledVector(P.u, .14).addScaledVector(C.u, .165); k.neck = { p: C.p.clone().addScaledVector(C.u, .195) }; const H = k.head = { u: within(w.head.u.clone().normalize(), C.u, .75), f: w.head.f.clone() }; { const flat = H.f.clone().addScaledVector(H.u, -H.f.dot(H.u)).normalize(), base = C.f.clone().addScaledVector(H.u, -C.f.dot(H.u)).normalize(); H.f = within(flat, base, 1.25); } frame(H); H.p = k.neck.p.clone().addScaledVector(C.u, .030).addScaledVector(H.u, .045); H.c = H.p.clone().addScaledVector(H.u, .090).addScaledVector(H.f, .022);
  for (const [s, sg] of sides) {
    const g = w[s], o = k[s]; o.hip = hip(sg); const pole = (g.knee || g.toe).clone(); let q = joint(o.hip, o.ank, B.thigh, B.shin, pole); { const an = Math.asin(cl(q.J.clone().sub(o.ank).normalize().dot(g.toe), -1, 1)) - .78; if (an > 0) { /* deep knees lift the heel, the ball of the foot stays */ const ax = V().crossVectors(g.fup, g.toe).normalize(), ball = g.sole.clone().addScaledVector(g.toe, .12), e = Math.min(an * 1.35, .6); g.toe.applyAxisAngle(ax, e); g.fup.applyAxisAngle(ax, e); g.sole.copy(ball).addScaledVector(g.toe, -.12); o.ank = g.sole.clone().addScaledVector(g.fup, B.ankle); g.toeUp = (g.toeUp || 0) + Math.tan(Math.min(e, .5)) * .8; q = joint(o.hip, o.ank, B.thigh, B.shin, pole); } } o.knee = q.J; o.kneeF = q.p; o.toe = g.toe; o.fup = g.fup; o.sole = g.sole; o.toeUp = g.toeUp || 0;
    const a = g.arm, up = cl((a.raise - .9) / 1.2, 0, 1), sd = C.r.clone().multiplyScalar(sg), dir = C.u.clone().multiplyScalar(-Math.cos(a.raise)).addScaledVector(sd, Math.sin(a.raise) * Math.cos(a.head)).addScaledVector(C.f, Math.sin(a.raise) * Math.sin(a.head)).normalize(); o.sho = C.p.clone().addScaledVector(C.u, .140 + .035 * up).addScaledVector(sd, B.shW - .012 * up);
    // the forearm folds to the front, up and a little inwards
    let fl = C.f.clone().multiplyScalar(.85).addScaledVector(C.u, .55 + (a.roll || 0)).addScaledVector(sd, -.30); fl.addScaledVector(dir, -fl.dot(dir)); if (fl.lengthSq() < .02) fl.copy(C.f); fl.normalize(); const e = cl(a.bend, .06, 2.45), fa = dir.clone().multiplyScalar(Math.cos(e)).addScaledVector(fl, Math.sin(e)); o.elb = o.sho.clone().addScaledVector(dir, B.upper); o.wri = o.elb.clone().addScaledVector(fa, B.fore); o.elbB = fl.clone();
    if (g.hand && g.hand.w > .001) { const t = o.wri.clone().lerp(g.hand.p, g.hand.w), pl = dir.clone().multiplyScalar(.4).addScaledVector(C.u, -.8).addScaledVector(sd, .5).addScaledVector(C.f, -.25), r = joint(o.sho, t, B.upper, B.fore, pl); o.elb = r.J; o.wri = r.C; o.elbB = r.p.clone().multiplyScalar(-1); }
    const f = o.wri.clone().sub(o.elb).normalize(); o.finger = f.clone(); if (g.hand?.f) o.finger.lerp(g.hand.f, g.hand.w * .8).normalize(); const pa = C.u.clone().multiplyScalar(-Math.sin(cl(a.raise, 0, 1.57))).addScaledVector(sd, -1 + .5 * Math.sin(cl(a.raise, 0, 1.57))).addScaledVector(C.f, -.15); pa.addScaledVector(o.finger, -pa.dot(o.finger)); if (pa.lengthSq() < .01) pa.copy(o.elbB).addScaledVector(o.finger, -o.elbB.dot(o.finger)); o.palm = pa.normalize(); o.curl = g.curl ?? .45;
  }
  return k;
}
/** what a doctor would check: every angle a real joint cannot make comes back as a line of text */
export function check(k) {
  const bad = [], deg = x => Math.round(x * 57.3), ang = (a, b) => Math.acos(cl(a.clone().normalize().dot(b.clone().normalize()), -1, 1));
  for (const s of ['L', 'R']) {
    const g = k[s], th = g.knee.clone().sub(g.hip), sh = g.ank.clone().sub(g.knee), kb = ang(th, sh), ax = V().crossVectors(th, sh), side = V().crossVectors(k.pel.u, k.pel.f); if (Math.abs(th.length() - B.thigh) > .004 || Math.abs(sh.length() - B.shin) > .004) bad.push(`${s} leg stretched ${th.length().toFixed(3)} ${sh.length().toFixed(3)}`); if (kb > 2.62) bad.push(`${s} knee folded ${deg(kb)}`);
    const tf = g.toe.clone().addScaledVector(g.fup, 0), kn = g.kneeF.clone(), flat = v => v.clone().addScaledVector(g.fup, -v.dot(g.fup)); if (kb > .35 && ang(flat(kn), tf) > 1.05) bad.push(`${s} knee points ${deg(ang(flat(kn), tf))} off the toes`); // knee over the toes
    const shin = g.knee.clone().sub(g.ank).normalize(), an = Math.asin(cl(shin.dot(g.toe), -1, 1)), si = Math.asin(cl(shin.dot(V().crossVectors(g.fup, g.toe)), -1, 1)); if (an > .93 || an < -1.0) bad.push(`${s} ankle bent ${deg(an)}`); if (Math.abs(si) > .76) bad.push(`${s} ankle tipped ${deg(si)}`);
    const hu = th.clone().normalize(), fwd = Math.atan2(hu.dot(k.pel.f), -hu.dot(k.pel.u)), out = Math.asin(cl(hu.dot(side) * (s === 'L' ? 1 : -1), -1, 1)); if (fwd < -.75 || fwd > 2.42) bad.push(`${s} hip swung ${deg(fwd)}`); if (out < -.50 || out > 1.05) bad.push(`${s} hip spread ${deg(out)}`);
    const tw = ang(flat(g.toe), k.pel.f.clone().addScaledVector(g.fup, -k.pel.f.dot(g.fup))); if (tw > 1.6) bad.push(`${s} foot turned ${deg(tw)} from the hips`);
    const ua = g.elb.clone().sub(g.sho), fa = g.wri.clone().sub(g.elb), eb = ang(ua, fa); if (Math.abs(ua.length() - B.upper) > .004 || Math.abs(fa.length() - B.fore) > .004) bad.push(`${s} arm stretched`); if (eb > 2.55) bad.push(`${s} elbow folded ${deg(eb)}`); const un = ua.clone().normalize(), back = -un.dot(k.chest.f); if (back > .80) bad.push(`${s} arm behind the back`); const hinge = fa.clone().addScaledVector(un, -fa.dot(un)); if (eb > .5) { const h = hinge.normalize(), ok = h.dot(k.chest.f) * .8 + h.dot(k.chest.u) * .6; if (ok < -.45) bad.push(`${s} elbow bends backwards ${ok.toFixed(2)}`); }
    for (const [n, p] of [['hand', g.wri], ['elbow', g.elb]]) { const d = p.clone().sub(k.chest.p), u = d.dot(k.chest.u); if (u > -.22 && u < .12 && Math.hypot(d.dot(k.chest.r) / .13, d.dot(k.chest.f) / .09) < 1) bad.push(`${s} ${n} inside the chest`); }
  }
  const tw = ang(k.head.f, k.chest.f); if (tw > 1.45) bad.push('head turned ' + deg(tw)); return bad;
}
