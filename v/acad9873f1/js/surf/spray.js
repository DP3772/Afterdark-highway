// Spray and splash: drops thrown where the lip lands, mist blown off the crest, and water off the board. Each puff is a real
// moving thing (thrown, slowed by the air, pulled down) and breaks up into drops as it thins.
import * as T from 'three';
import { G } from './wave.js';
import { SAFE } from './sky.js';
const N = 520;
export class Spray {
  constructor(sky, noise) {
    this.p = Array.from({ length: N }, () => ({ l: 0 })); this.n = 0; const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage); this.b = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute('a', this.a); g.setAttribute('b', this.b); this.d = new T.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(T.DynamicDrawUsage); g.setAttribute('d', this.d); g.instanceCount = 0;
    this.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { noi: { value: noise }, env: { value: sky.envRT.texture }, L: { value: sky.L }, sunC: { value: sky.sunC } },
      vertexShader: 'attribute vec4 a,b; attribute float d; varying float vD; varying vec2 q; varying vec4 vB; varying vec3 vP; void main(){ q=position.xy; vB=b; vD=d; float c=cos(b.z),s=sin(b.z); vec4 p=viewMatrix*vec4(a.xyz,1.); float near=smoothstep(.25,1.6,-p.z); p.xy+=mat2(c,s,-s,c)*position.xy*a.w; vP=a.xyz; vB.x*=near; gl_Position=projectionMatrix*p; }',
      fragmentShader: `precision highp int; ${SAFE} varying float vD; varying vec2 q; varying vec4 vB; varying vec3 vP; uniform sampler2D noi,env; uniform vec3 L,sunC;
      void main(){ float r=length(q); if(r>1.) discard; vec2 o=vec2(vB.w*7.3,vB.w*3.1); float n=texture2D(noi,q*.11+o).b, n2=texture2D(noi,q*.36+o*1.7).b, n3=texture2D(noi,q*.95+o).b; float t=1.-vB.x, mist=max(vB.y,0.), fine=max(-vB.y,0.); float body=(1.-r)*(1.-r)*1.25+(n*1.3+n2*.75-.72)*(.55+r*.5);
        float drops=smoothstep(.10+t*.62,.42+t*.62,body*(.75+.6*n3)); if(fine>.0){ float g=texture2D(noi,q*1.05+o*2.3).b, g2=texture2D(noi,q*2.9+o).b, e=(1.-r)*(1.-r); drops=e*vB.x*.42+smoothstep(.50+t*.12,.70+t*.12,g*.62+g2*.62)*(1.-smoothstep(.45,1.,r))*(.35+.5*vB.x); drops=min(drops,.85); } float soft=(1.-r)*(1.-r)*vB.x*(.6+n); float al=mix(drops*min(1.,vB.x*2.2)*.92,soft*.30,mist); if(al<.012) discard;
        vec3 V=normalize(cameraPosition-vP); float mu=max(dot(-V,L),0.); vec3 I=textureLod(env,vec2(.5,.72),8.).rgb; float sh=.55+.75*n2+q.y*.22; vec3 c=I*(.55+.35*sh)+sunC*smoothstep(-.02,.03,L.y)*(.05+(.06+.10*max(L.y,0.))*sh+.40*pow(mu,6.)*(1.-.6*drops*(1.-t))); c*=vD; gl_FragColor=vec4(safe(c)*al,al); }` });
    this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.g = g;
  }
  /** one puff: place (x, y, s), speed relative to the wave, size, life in seconds, 0 drops .. 1 mist */
  add(x, y, s, vx, vy, vs, size, life, mist = 0, grow = 1.6, lit = 1) { const o = this.p[this.n++ % N]; Object.assign(o, { x, y, s, vx, vy, vs, r: size, l: 1, k: 1 / life, m: mist, g: grow, d: lit, a: Math.random() * 6.28, w: (Math.random() - .5) * 2, id: Math.random() }); }
  /** emits from the wave itself around the rider; `wind` blows from the beach out to sea, m/s */
  wave(w, xs, dt, wind, amount = 1) {
    const ts = w.ts, H = w.H, k = Math.sqrt(G * H), len = 26, n = len * 2.6 * amount * dt * 9 / ts / 2.4; let c = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); const o = {}, r = Math.random;
    while (c--) { // along the stretch where the lip has just come down
      const t = w.td + r() ** 1.6 * 3.2, x = w.x - t * ts * w.peel + (r() - .5) * 2; if (Math.abs(x - xs) > 45) continue; const age = Math.max(0, w.tau(x) - w.td); if (w.tau(x) < w.td - .05) continue; w.at(x, age < .5 ? w.tip : w.inner + (w.crest - w.inner) * (.35 + r() * .5), o); const pw = Math.exp(-age * .55);
      this.add(x, o.y + .05 * H, o.s + (r() - .3) * .15 * H, (r() - .3) * k * .3, k * (.25 + r() * .62) * pw, k * (r() * .42 - .1) * pw, H * (.07 + r() * r() * .15), ts * (1.0 + r() * 1.3), 0, 2.1);
      if (r() < .3) this.add(x, o.y + .15 * H, o.s, 0, k * .22 * pw, -wind * .15, H * (.28 + r() * .25), ts * (2.4 + r() * 2), 1, 2); }
    { const q = 34 * amount * dt; let j = Math.floor(q) + (r() < q % 1 ? 1 : 0); while (j--) { const x = xs - 1 - r() * 16; const tq = w.tau(x); if (tq < w.td + .5) continue; w.at(x, w.inner + (w.crest - w.inner) * (.25 + r() * .8), o); const pw = Math.exp(-(tq - w.td) * .25); if (r() < .45) this.add(x, o.y, o.s + .1, (r() - .5) * 1.2, (.8 + r() * 1.6) * pw, .3 + r() * 1.2, H * (.14 + r() * .12), .9 + r() * .8, 0, 1.7); else this.add(x, o.y + .10 * H, o.s + .1, (r() - .5) * 1.2, (1 + r() * 2.4) * pw, .5 + r() * 1.6, H * (.05 + r() * .09), .5 + r() * .6, 0, 2.2); } }
    const m = 10 * amount * dt * wind / 4; c = Math.floor(m) + (r() < m % 1 ? 1 : 0); while (c--) { const x = w.x + (r() * 1.6 - .9) * w.td * ts * w.peel; if (Math.abs(x - xs) > 40) continue; const u = w.tau(x) > .3 ? w.tip + 4 : w.crest; w.at(x, u, o); this.add(x, o.y, o.s, 0, .4 + r() * .8, w.c * k * .4 - wind * .5, H * (.05 + r() * .07), .9 + r() * .8, .75, 3); } // mist off the lip
  }
  update(dt, w, wind) {
    let j = 0; const A = this.a.array, B = this.b.array, c = w.speed; for (const o of this.p) { if (o.l <= 0) continue; o.l -= dt * o.k; if (o.l <= 0) continue; const drag = o.m > .5 ? 2.2 : .5, d = Math.min(1, drag * dt); o.vy -= (o.m > .5 ? 1.2 : G) * dt; o.vx -= o.vx * d; o.vs += (-(c * .9) - wind * (o.m > .5 ? 1 : .3) - o.vs) * d * (o.m > .5 ? .35 : .25); o.vy -= o.vy * d; o.x += o.vx * dt; o.y += o.vy * dt; o.s += o.vs * dt; o.a += o.w * dt; const r = o.r * (1 + (o.g - 1) * (1 - o.l)); if (o.y < -r) { o.l = 0; continue; }
      A.set([o.x - this.x0, o.y, -o.s, r], j * 4); B.set([o.l, o.m, o.a, o.id], j * 4); this.d.array[j] = o.d; j++; }
    this.g.instanceCount = j; this.a.needsUpdate = this.b.needsUpdate = this.d.needsUpdate = true; this.mesh.visible = j > 0;
  }
}
