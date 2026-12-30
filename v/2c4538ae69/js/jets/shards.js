// How a broken jet flies apart: every piece is thrown away from the middle, slows in the air and tumbles. The chip moves the pieces; this knows where they are, for the smoke.
import * as T from 'three';
export const SHARD = n => `uniform float fT; uniform vec4 fD[${n}],fA[${n}]; vec3 spin(vec3 p,vec3 a,float w){ float s=sin(w),c=cos(w); return p*c+cross(a,p)*s+a*dot(a,p)*(1.-c); }
  void shard(int i,vec3 c,inout vec3 p,inout vec3 n){ if(fT<=0.) return; float w=fD[i].w*(1.-exp(-fT*.7))/.7; p=spin(p-c,fA[i].xyz,w)+c+fD[i].xyz*(1.-exp(-fT*1.3))/1.3; n=spin(n,fA[i].xyz,w); }`;
export class Shards {
  constructor(c, size) { this.c = c; this.size = size; this.u = { fT: { value: 0 }, fD: { value: c.map(() => new T.Vector4()) }, fA: { value: c.map(() => new T.Vector4(0, 1, 0, 0)) } }; }
  go(k = 1) { const r = () => Math.random() * 2 - 1, V = Shards.v ||= new T.Vector3(); this.u.fT.value = .001; this.c.forEach((c, i) => { V.set(c[0] * 1.2, c[1] * 1.6, c[2] * .8).multiplyScalar(1.6 / this.size).add(new T.Vector3(r() * .7, r() * .7 + .25, r() * .6)); const s = (10 + Math.random() * 16) * k; this.u.fD.value[i].set(V.x * s, V.y * s, V.z * s, (2 + Math.random() * 6) * (Math.random() < .5 ? -1 : 1)); V.set(r(), r(), r()).normalize(); this.u.fA.value[i].set(V.x, V.y, V.z, 0); }); }
  stop() { this.u.fT.value = 0; }
  at(i, m, o) { const c = this.c[i], d = this.u.fD.value[i], k = (1 - Math.exp(-this.u.fT.value * 1.3)) / 1.3; return o.set(c[0] + d.x * k, c[1] + d.y * k, c[2] + d.z * k).applyMatrix4(m); }
}
