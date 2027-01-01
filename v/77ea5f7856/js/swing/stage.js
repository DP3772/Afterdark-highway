// Light, shadows and the finished picture of a city.
import * as T from 'three';
import { Sky } from '../surf/sky.js';
import { bakeTextures } from '../surf/water.js';
import { drawLook } from '../surf/look.js';
import { uniforms, stone, road, waterMat, depthOf } from './stone.js';
import { Town } from './town.js';
import { Spouts } from './spouts.js';
import { Green } from './green.js';
import { Life } from './life.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const HOURS = { morning: { n: 'Morning', h: 9.3, cl: [.45, .34] }, sunset: { n: 'Sunset', h: 18.72, cl: [.62, .36] }, night: { n: 'Night', h: 21.9, cl: [.3, .2] } };
export class Stage {
  constructor(R, P) { this.R = R; this.P = P; this.noise = Stage.noise ||= bakeTextures(R).noise; this.sky = new Sky(R, this.noise); this.sky.haze = .9; this.sky.dome.scale.setScalar(20000); this.u = uniforms(this.sky, this.noise); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 2, .25, 6000); this.time = 0; this.asp = 2; this.fade = 1; this.hour = 'morning'; this.det = 2; this.mS = stone(this.u); this.mR = road(this.u); this.mW = waterMat(this.u); this.mD = depthOf(); this.scene.add(this.sky.dome); this.lit = 0; this.see = 260; }
  mapRT(n) { const t = new T.WebGLRenderTarget(n, n, { depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); t.depthTexture.minFilter = t.depthTexture.magFilter = T.NearestFilter; return t; }
  /** builds a city and puts it in the scene; the one before it is given back */
  async open(spec, tick) {
    if (this.town) this.close(); const t = this.town = await Town.make(spec, tick), g = this.g = new T.Group(); this.scene.add(g); this.big = []; this.small = []; const mesh = (geo, m, list) => { const q = new T.Mesh(geo, m); q.matrixAutoUpdate = false; q.userData.depth = this.mD; g.add(q); list?.push(q); return q; };
    for (const c of t.chunks) { if (c.geoK) mesh(c.geoK, this.mS, this.big); if (c.geoD) { const q = mesh(c.geoD, this.mS, this.small); q.userData.r = c.geoD.boundingSphere.radius; } }
    mesh(t.geoG, this.mR).userData.depth = null; if (t.geoF) mesh(t.geoF, this.mS).userData.depth = null; const E = 9000; for (const w of spec.water || []) { const a = [cl(w[0], -t.half - 60, t.half + 60), w[1], w[2], w[3]], x0 = w[0], x1 = w[2] >= 999 ? E : w[2], z0 = w[1] <= -999 ? -E : w[1], z1 = w[3] >= 999 ? E : w[3]; void a; const p = new T.PlaneGeometry(x1 - x0, z1 - z0); p.rotateX(-Math.PI / 2); p.translate((x0 + x1) / 2, w[4], (z0 + z1) / 2); mesh(p, this.mW).userData.depth = null; } for (const b of t.basins || []) { const p = b[3] ? new T.CircleGeometry(b[3], 28) : new T.PlaneGeometry(b[4] * 2, b[5] * 2); p.rotateX(-Math.PI / 2); p.translate(b[0], b[1], b[2]); mesh(p, this.mW).userData.depth = null; }
    this.mW.uniforms.uDeep.value.setRGB(...(spec.deep || [.022, .060, .052])); this.green = new Green(this.u, t); g.add(this.green.g); this.life = new Life(this.u, t, this.mS, this.mD); g.add(this.life.g); if (t.jets?.length) { this.spouts = new Spouts(this.u, t.jets); g.add(this.spouts.m); } this.u.tMap.value = t.map; this.u.uHalf.value = t.half; this.A ||= { rt: this.mapRT(2048), c: new T.OrthographicCamera(-30, 30, 30, -30, 1, 460), w: 60 }; const w = t.half * 2.06; if (this.B) { this.B.rt.depthTexture.dispose(); this.B.rt.dispose(); } this.B = { rt: this.mapRT(this.det < 1 ? 2048 : 4096), c: new T.OrthographicCamera(-w / 2, w / 2, w / 2, -w / 2, 10, 2600), w }; this.light(this.hour);
  }
  close() { this.scene.remove(this.g); this.town.free(); this.green.dispose(); this.life.free(); this.spouts?.free(); this.spouts = null; for (const o of this.g.children) o.geometry?.dispose(); this.town = null; }
  /** the hour of the day: where the sun stands, and the big shadow picture of the whole city */
  light(hour) { this.hour = hour; const q = HOURS[hour], sp = this.town.spec, S = this.sky; S.haze = sp.haze ?? 1; S.u.cl.value.set(q.cl[0], q.cl[1], 1, .3); S.set(sp.hours?.[hour] ?? q.h, sp.lat, sp.day, sp.turn || 0); S.bake(this.time, 0, true); this.u.uNight.value = cl((.10 - S.sun.y) / .16, 0, 1); this.night = this.u.uNight.value; if (sp.lamp) this.u.uLamp.value.setRGB(...sp.lamp); this.cast(this.B, 0, 40, 0, 1); }
  /** one shadow picture around a place, moved in whole dots so that edges stand still */
  cast(q, x, y, z, whole) {
    const c = q.c, L = this.sky.L, n = q.rt.width; c.up.set(0, 1, 0); c.position.set(0, 0, 0); c.lookAt(-L.x, -L.y, -L.z); c.updateMatrixWorld(); const px = q.w / n, e = c.quaternion, r = new T.Vector3(1, 0, 0).applyQuaternion(e), u = new T.Vector3(0, 1, 0).applyQuaternion(e), p = new T.Vector3(x, y, z), a = Math.round(p.dot(r) / px) * px, b = Math.round(p.dot(u) / px) * px, d = p.dot(L) + c.far * .5; c.position.copy(r).multiplyScalar(a).addScaledVector(u, b).addScaledVector(L, d); c.updateMatrixWorld(); (whole ? this.u.mB : this.u.mA).value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const list = [], vis = []; if (whole) for (const o of [...this.big, ...this.small]) { vis.push([o, o.visible]); o.visible = this.big.includes(o); } this.scene.traverseVisible(o => { if (!o.isMesh && !o.isPoints && !o.isLine) return; const m = o.userData.depth; if (m && !(whole && o.userData.moves)) list.push([o, o.material, m]); else list.push([o, null]); }); for (const [o, a_, m] of list) if (a_) o.material = m; else o.visible = false; this.u.sA.value = this.u.sB.value = null; const R = this.R; R.setRenderTarget(q.rt); R.clear(); R.render(this.scene, c); R.setRenderTarget(null); for (const [o, a_] of list) if (a_) o.material = a_; else o.visible = true; for (const [o, v] of vis) o.visible = v; this.u.sA.value = this.A.rt.depthTexture; this.u.sB.value = this.B.rt.depthTexture;
  }
  detail(d) { if (d === this.det) return; this.det = d; this.u.uDet.value = d; this.see = d > 1 ? 260 : d ? 200 : 130; if (this.B) { const n = d < 1 ? 2048 : 4096; if (this.B.rt.width !== n) { this.B.rt.depthTexture.dispose(); this.B.rt.dispose(); this.B.rt = this.mapRT(n); if (this.town) this.cast(this.B, 0, 40, 0, 1); } } }
  /** gives the big pictures back while another game is open */
  free() { for (const q of [this.A, this.B]) if (q) { q.rt.depthTexture.dispose(); q.rt.dispose(); } this.gone = 1; }
  back() { if (!this.gone) return; this.gone = 0; this.sky.bake(this.time, 0, true); this.cast(this.B, 0, 40, 0, 1); }
  /** at: the hero's place */
  draw(at, o = {}) {
    const C = this.cam, R = this.R; C.aspect = this.asp; C.updateProjectionMatrix(); C.updateMatrixWorld(); this.u.uTime.value = this.time % 600; this.u.uPx.value = 2 * Math.tan(C.fov * .00873) / this.P.H; for (const q of this.small) { const s = q.geometry.boundingSphere; q.visible = s.center.distanceTo(C.position) - s.radius < this.see; } this.green.place(C, this.see, this.time); this.life.place(C, this.see); this.scene.updateMatrixWorld();
    const f = new T.Vector3(); C.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1; this.cast(this.A, at.x + f.x / fl * 10, at.y, at.z + f.z / fl * 10, 0);
    const n = this.night, v = this.town.skyAt(C.position); this.eye = this.eye == null ? v : this.eye + (v - this.eye) * .04; drawLook(this.P, this.scene, C, { time: this.time, sky: { expo: this.sky.expo * mix(mix(1.55, 1.02, this.eye), mix(.125, .105, this.eye), n) }, sat: 1.08, bloom: n > .5 ? .13 : .07, fade: this.fade, ...o });
  }
}
