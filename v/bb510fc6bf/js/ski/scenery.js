// The mountains around the run: the jets' Swiss valley in winter, turned so that our slope comes down its side.
import * as T from 'three';
import { Land, unpack } from '../jets/land.js';
import { fall, mid, LEN } from './run.js';
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const ROW = 1144, TOPX = 5480; // where in the valley: this row, from 5480 m down to the river
export const LOOK = { lat: 46.5, day: 40, clouds: [.34, .22], woods: [760, 520, .58, .55], snow: [-900, 300, .50, 1], band: [60, .25, .9, 1], fog: .00005, rock: [[.085, .082, .080], [.27, .26, .245]], grass: [[.3, .3, .3], [.4, .4, .4]], tree: [.030, .046, .030], soil: [.30, .31, .33], sea: [.030, .070, .085] };
export class Scenery {
  constructor(R, sky, noi) { this.land = new Land(R, sky, noi); const m = this.land.mat; m.fragmentShader = m.fragmentShader.replace('*uSnow.w; a=mix', '*uSnow.w*(1.-wd*smoothstep(420.,1100.,D)*.92*smoothstep(.30,.62,texture2D(noi,P.xz*.083).a*.55+texture2D(noi,P.xz*.023).b*.35+texture2D(noi,P.xz*.0061).a*.30)); a=mix'); this.scene = new T.Scene(); this.scene.add(sky.dome, this.land.mesh); this.cam = new T.PerspectiveCamera(60, 2, 2, 40000); this.off = new T.Vector3(0, 0, TOPX); }
  async load() {
    const mod = await import('../jets/land/alps.js'), h = await unpack(mod), W = mod.N, N = mod.W, H = new Float32Array(W * N), sh = W / 2 - ROW;
    for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) H[j * W + i] = h[((i - sh + W) % W) * N + j];
    // the run's own slope takes over around it and melts into the mountain at its sides, above its top and below its end
    for (let j = 0; j < N; j++) { const s = TOPX - j * 10; if (s < -500 || s > LEN + 320) continue; const e = sm((s + 480) / 420) * (1 - sm((s - LEN - 60) / 250)); for (let i = W / 2 - 70; i <= W / 2 + 70; i++) { const x = (i - W / 2) * 10, a = Math.abs(x - mid(s)), k = e * (1 - sm((a - 130) / 380)); if (k <= 0) continue; const o = j * W + i, y = fall(s) + (s < 0 ? -s * .42 : 0) + Math.max(0, a - 30) * .12 - 3; H[o] += (y - H[o]) * k; } }
    await this.land.load({ W, N, h: H, AXIS: mod.AXIS }, LOOK);
  }
  draw(R, cam) { const c = this.cam; c.fov = cam.fov; c.aspect = cam.aspect; c.position.copy(cam.position).add(this.off); c.quaternion.copy(cam.quaternion); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.land.place(c); R.render(this.scene, c); }
}
