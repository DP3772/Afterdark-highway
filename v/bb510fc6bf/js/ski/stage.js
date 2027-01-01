// Light, shadows and the finished picture.
import * as T from 'three';
import { Sky } from '../surf/sky.js';
import { bakeTextures } from '../surf/water.js';
import { drawLook } from '../surf/look.js';
import { Snow, uniforms } from './snow.js';
import { Woods } from './woods.js';
import { Props } from './props.js';
import { Scenery, LOOK } from './scenery.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
export class Stage {
  constructor(R, P) { this.R = R; this.P = P; this.noise = Stage.noise ||= bakeTextures(R).noise; this.sky = new Sky(R, this.noise); this.sky.haze = .55; this.sky.dome.scale.setScalar(20000); this.u = uniforms(this.sky, this.noise); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 2, .12, 3200); this.time = 0; this.asp = 2; this.fade = 1; this.hour = 10.4; this.det = 2; }
  async load() {
    this.view = new Scenery(this.R, this.sky, this.noise); await Promise.all([this.view.load(), Woods.load()]); this.snow = new Snow(this.u); this.woods = new Woods(this.u); this.props = new Props(this.u); this.scene.add(this.snow.g, this.woods.g, this.props.g); this.sky.u.cl.value.set(LOOK.clouds[0], LOOK.clouds[1], 1, .3);
    const map = n => { const t = new T.WebGLRenderTarget(n, n, { depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); t.depthTexture.minFilter = t.depthTexture.magFilter = T.NearestFilter; return t; }; this.mapOf = map; this.A = { rt: map(2048), c: new T.OrthographicCamera(-24, 24, 24, -24, 1, 260), w: 48 }; this.B = { rt: map(2048), c: new T.OrthographicCamera(-130, 130, 130, -130, 1, 900), w: 260 }; this.light(0, 1);
  }
  light(dt, force) { this.sky.set(this.hour, LOOK.lat, LOOK.day, 196); this.sky.bake(this.time, dt, force || !this.baked); this.view.land.light(force || !this.baked); this.view.land.u.uTime.value = this.time % 600; this.baked = 1; }
  detail(d) { if (d === this.det) return; this.det = d; this.u.uDet.value = d; this.view.land.u.uDet.value = d; this.view.land.min = d < 1 ? 1 : 0; this.snow.low = d < 1 ? 1 : 0; const n = d < 1 ? 1024 : 2048; if (this.A.rt.width !== n) { for (const q of [this.A, this.B]) { q.rt.depthTexture.dispose(); q.rt.dispose(); q.rt = this.mapOf(n); } this.first = 0; } }
  /** one shadow map around a point, moved in whole dots so edges stand still */
  cast(q, x, y, z, wide, key) {
    const c = q.c, L = this.sky.L, n = q.rt.width; c.up.set(0, 1, 0); c.position.set(0, 0, 0); c.lookAt(-L.x, -L.y, -L.z); c.updateMatrixWorld(); const px = q.w / n, e = c.quaternion, r = new T.Vector3(1, 0, 0).applyQuaternion(e), u = new T.Vector3(0, 1, 0).applyQuaternion(e), p = new T.Vector3(x, y, z), a = Math.round(p.dot(r) / px) * px, b = Math.round(p.dot(u) / px) * px, d = p.dot(L) + c.far * .5; c.position.copy(r).multiplyScalar(a).addScaledVector(u, b).addScaledVector(L, d); c.updateMatrixWorld(); this.u[key === 'A' ? 'mA' : 'mB'].value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const list = []; this.scene.traverseVisible(o => { if (!o.isMesh) return; const m = o.userData.depth; if (m && !(wide && !o.userData.wide && !o.userData.big)) list.push([o, o.material, m]); else list.push([o, null]); }); for (const [o, a_, m] of list) if (a_) o.material = m; else o.visible = false; this.u.sA.value = this.u.sB.value = null; const R = this.R; R.setRenderTarget(q.rt); R.clear(); R.render(this.scene, c); R.setRenderTarget(null); for (const [o, a_] of list) if (a_) o.material = a_; else o.visible = true; this.u.sA.value = this.A.rt.depthTexture; this.u.sB.value = this.B.rt.depthTexture;
  }
  /** gives the big shadow pictures back while another game is open; they are made again on the next visit */
  free() { for (const q of [this.A, this.B]) { q.rt.depthTexture.dispose(); q.rt.dispose(); } this.first = 0; }
  /** at: the skier's place */
  draw(at, o = {}) {
    const C = this.cam, R = this.R, s = -C.position.z; C.aspect = this.asp; C.updateProjectionMatrix(); C.updateMatrixWorld(); this.u.uTime.value = this.time % 600; this.u.uHero.value.copy(at); this.snow.place(s, !this.first); this.woods.place(s, 720); this.props.lift(this.time); this.scene.updateMatrixWorld();
    const f = new T.Vector3(); C.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1; this.k = (this.k || 0) + 1; { const x = at.x + f.x / fl * 9, z = at.z + f.z / fl * 9; this.cast(this.A, x, at.y - 2, z, 0, 'A'); } if (!this.first || this.k % 2 === 0) { const x = at.x + f.x / fl * 95, z = at.z + f.z / fl * 95; this.cast(this.B, x, at.y - 28, z, 1, 'B'); } this.first = 1;
    drawLook(this.P, this.scene, C, { time: this.time, sky: { expo: this.sky.expo * .80 }, sat: 1.06, bloom: .07, fade: this.fade, first: () => { const P = this.P; R.setRenderTarget(P.mix); R.clear(); this.view.draw(R, C); R.autoClear = false; R.clearDepth(); R.render(this.scene, C); R.autoClear = true; }, ...o });
  }
}
void cl;
