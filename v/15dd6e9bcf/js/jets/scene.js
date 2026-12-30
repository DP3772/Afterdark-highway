// Sky, mountains and camera of the jet game, and the finished picture.
import * as T from 'three';
import { Sky } from '../surf/sky.js';
import { bakeTextures } from '../surf/water.js';
import { drawLook } from '../surf/look.js';
import { Land } from './land.js';
import { Trees } from './trees.js';
export class Scene_ {
  constructor(R, P) { this.R = R; this.P = P; this.noise = Scene_.noise ||= bakeTextures(R).noise; this.sky = new Sky(R, this.noise); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(62, 2, 1.2, 40000); this.sky.dome.scale.setScalar(20000); this.scene.add(this.sky.dome); this.land = new Land(R, this.sky, this.noise); this.scene.add(this.land.mesh); this.trees = new Trees(this.land); this.scene.add(this.trees.mesh); this.time = 0; this.asp = 2; this.fade = 1; this.hour = 10; }
  async setValley(v) { if (this.valley === v) return; await this.land.load(await v.load(), v.look); this.valley = v; const l = v.look; this.hour = l.hour; this.sky.u.cl.value.set(l.clouds[0], l.clouds[1], 1, .3); this.baked = 0; }
  light(dt, force) { const l = this.valley.look; this.sky.set(this.hour, l.lat, l.day, l.head); this.sky.bake(this.time, dt, !this.baked || force); this.land.light(!this.baked || force); this.baked = 1; this.land.u.uTime.value = this.time % 600; }
  draw() { const c = this.cam; c.aspect = this.asp; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.land.place(c); this.trees.place(c); drawLook(this.P, this.scene, c, { time: this.time, sky: this.sky, fade: this.fade, sat: 1.06 }); }
}
