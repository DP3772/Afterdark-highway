// Explosions with real depth: fire and soot marched through a small 3D cloud that curls, rises and thins out. Also the curling air that carries smoke puffs.
import * as T from 'three';
import { SKYUV } from '../surf/sky.js';
import { AIR } from './land.js';
const N = 48, POOL = 6; let vol;
/** a repeating block of noise: how thick the cloud is, and which way the air curls (the curl of three smooth fields, so it never piles up) */
export function volume() {
  if (vol) return vol; let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, M = N * N * N, at = (x, y, z) => ((z + N) % N * N + (y + N) % N) * N + (x + N) % N;
  const field = (freqs, bill) => { const o = new Float32Array(M); let a = 1, tot = 0; for (const f of freqs) { const g = new Float32Array(f * f * f).map(r), k = f / N, I = [], F = []; for (let i = 0; i < N; i++) { const q = i * k, b = Math.floor(q), t = q - b; I.push([b % f, (b + 1) % f]); F.push(t * t * (3 - 2 * t)); } for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) { const [z0, z1] = I[z], [y0, y1] = I[y], fz = F[z], fy = F[y], A = (z0 * f + y0) * f, B = (z0 * f + y1) * f, C = (z1 * f + y0) * f, D = (z1 * f + y1) * f; for (let x = 0; x < N; x++, i++) { const [x0, x1] = I[x], u = F[x], l = (p) => g[p + x0] * (1 - u) + g[p + x1] * u, v = (l(A) * (1 - fy) + l(B) * fy) * (1 - fz) + (l(C) * (1 - fy) + l(D) * fy) * fz; o[i] += a * (bill ? 1 - Math.abs(v * 2 - 1) : v); } } tot += a; a *= .55; } for (let i = 0; i < M; i++) o[i] /= tot; return o; };
  const d = field([4, 8, 16, 24], 1), A = field([3, 6]), B = field([3, 6]), C = field([3, 6]), c = new Float32Array(M * 3), o = new Uint8Array(M * 4), b = v => Math.max(0, Math.min(255, Math.round(v * 255))); let hi = 0;
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const D = (F, a, b, e) => F[at(x + a, y + b, z + e)] - F[at(x - a, y - b, z - e)]; c[i * 3] = D(C, 0, 1, 0) - D(B, 0, 0, 1); c[i * 3 + 1] = D(A, 0, 0, 1) - D(C, 1, 0, 0); c[i * 3 + 2] = D(B, 1, 0, 0) - D(A, 0, 1, 0); hi = Math.max(hi, Math.abs(c[i * 3]), Math.abs(c[i * 3 + 1]), Math.abs(c[i * 3 + 2])); }
  let mu = 0, sd = 0; for (const v of d) mu += v / M; for (const v of d) sd += (v - mu) ** 2 / M; sd = Math.sqrt(sd);
  for (let i = 0; i < M; i++) { o[i * 4] = b(.5 + (d[i] - mu) / sd * .19); for (let k = 0; k < 3; k++) { c[i * 3 + k] /= hi; o[i * 4 + 1 + k] = b(c[i * 3 + k] * .5 + .5); } }
  const t = new T.Data3DTexture(o, N, N, N); t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.needsUpdate = true; return vol = { t, c };
}
/** the curling air at a place in metres; one swirl is about k metres across. Adds amp metres a second */
export function curl(o, k, amp) { const c = volume().c, q = N / (k * 3), m = v => ((Math.floor(v * q) % N) + N) % N, i = ((m(o.z) * N + m(o.y)) * N + m(o.x)) * 3; o.vx += c[i] * amp; o.vy += c[i + 1] * amp; o.vz += c[i + 2] * amp; }
export class Blasts {
  constructor(land) {
    this.g = new T.Group(); this.steps = { value: 26 }; const L = land.u, box = new T.BoxGeometry(2, 2, 2); this.on = Array.from({ length: POOL }, () => {
      const u = { ...L, vol: { value: volume().t }, uP: { value: new T.Vector4(0, 0, 0, 1) }, uA: { value: new T.Vector4() }, uN: this.steps }; const m = new T.Mesh(box, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'uniform vec4 uP; varying vec3 P; void main(){ P=uP.xyz+position*uP.w; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }',
        fragmentShader: `precision highp float; precision highp sampler3D; varying vec3 P; uniform sampler3D vol; uniform sampler2D env; uniform vec4 uP,uA; uniform vec3 uCam,L,sunC; uniform float uN; ${SKYUV}${AIR}
        // uA: age 0..1, seed, how much fire, unused
        float body(vec3 p,out float heat){ float t=uA.x, R=.20+.40*(1.-exp(-t*10.))+.10*t; vec3 sd=uA.y*vec3(3.1,1.7,2.3), q=p*.60+sd; vec3 c=texture(vol,q*.50+vec3(0.,-t*.10,0.)).gba*2.-1.; q-=c*(.04+.20*t)+vec3(0.,t*.13,0.); float r=length(p); if(r>1.){ heat=0.; return 0.; }
          float n1=texture(vol,q*.55).r, n2=texture(vol,q*1.45+.3).r, n3=uN>14.?texture(vol,q*3.9+c*.05).r:.5; float n=n1*.52+n2*.32+n3*.16, m=(n-.5); float d=(R-r)*2.1+m*(1.65+.4*t); float wear=smoothstep(.32,1.,t); d-=wear*(.12+.95*(1.-n)); d-=smoothstep(.72,1.,r)*1.4;
          heat=clamp(1.02-t*2.6-(n2*.6+n3*.4-.45)*(2.3+2.6*t)+clamp(d,0.,.6)*.7*(1.-t),0.,1.5)*uA.z; return clamp(d*6.5,0.,1.)*(1.-smoothstep(.74,1.,t)); }
        vec3 glow(float h){ vec3 c=mix(vec3(.50,.035,.004),vec3(1.9,.42,.035),smoothstep(.10,.50,h)); c=mix(c,vec3(3.6,1.75,.42),smoothstep(.50,1.05,h)); return c*smoothstep(.03,.30,h); }
        void main(){ vec3 ro=(uCam-uP.xyz)/uP.w, rd=normalize(P-uCam); vec3 a=(-1.-ro)/rd, b=(1.-ro)/rd, lo=min(a,b), hi=max(a,b); float t0=max(max(lo.x,lo.y),max(lo.z,0.)), t1=min(hi.x,min(hi.y,hi.z)); float q=dot(ro,rd), disc=q*q-dot(ro,ro)+1.; if(disc<=0.) discard; disc=sqrt(disc); t0=max(t0,-q-disc); t1=min(t1,-q+disc); if(t1<=t0) discard;
          float ds=2./uN, j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s=t0+ds*mix(.5,j,uN>22.?1.:.4), T0=1.; vec3 I=textureLod(env,vec2(.5,.72),8.).rgb, col=vec3(0.);
          for(float i=0.;i<32.;i++){ if(i>=uN||s>t1||T0<.03) break; vec3 p=ro+rd*s; float h,d=body(p,h); if(d>.01){ float al=1.-exp(-d*ds*17.); float h2, sh=exp(-body(p+L*.16,h2)*1.3-(uN>14.?body(p+L*.40,h2)*1.5:0.)); vec3 soot=mix(vec3(.040,.034,.030),vec3(.17,.16,.15),smoothstep(.25,.95,uA.x)); vec3 e=soot*(sunC*sh*.55+I*(.55+.45*p.y))+glow(h)*1.15; col+=T0*al*e; T0*=1.-al; } s+=ds; }
          float A=1.-T0; if(A<.004) discard; float D=length(uP.xyz-uCam); vec3 c=airy(col/A,rd,D,uP.y); c=vec3(c.r>0.?c.r:0.,c.g>0.?c.g:0.,c.b>0.?c.b:0.); gl_FragColor=vec4(min(c,vec3(22.))*A,A); }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 7.8; this.g.add(m); return { m, u, l: 0 }; }); this.n = 0;
  }
  add(p, v, size, life, fire = 1) { const o = this.on.find(b => b.l <= 0) || this.on.reduce((a, b) => a.l < b.l ? a : b); o.l = o.L = life; o.x = p.x; o.y = p.y; o.z = p.z; o.vx = v.x; o.vy = v.y; o.vz = v.z; o.s = size; o.u.uA.value.set(0, Math.random() * 9, fire, 0); return o; }
  update(dt) { for (const o of this.on) { if (o.l <= 0) continue; o.l -= dt; const f = Math.exp(-dt * 1.5); o.vx *= f; o.vy = o.vy * f + dt * 5; o.vz *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; } }
  shift(dz) { for (const o of this.on) o.z += dz; }
  cut() { for (const o of this.on) o.l = 0; }
  draw(C) { for (const o of this.on) { const on = o.m.visible = o.l > 0; if (!on) continue; o.u.uP.value.set(o.x, o.y, o.z, o.s); o.u.uA.value.x = 1 - o.l / o.L; const inside = Math.max(Math.abs(C.x - o.x), Math.abs(C.y - o.y), Math.abs(C.z - o.z)) < o.s + 1.5, side = inside ? T.BackSide : T.FrontSide; if (o.m.material.side !== side) { o.m.material.side = side; o.m.material.needsUpdate = false; } o.m.material.depthTest = !inside; } }
}
