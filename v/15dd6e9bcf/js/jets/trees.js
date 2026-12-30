// Woods: thousands of conifers that stand wherever the ground's own colouring says there are woods. The chip places them,
// so the trees and the ground always agree.
import * as T from 'three';
import { SKYUV } from '../surf/sky.js';
import { GROUND, AIR } from './land.js';
/** four spruces drawn branch by branch: red = light and dark needles, green = which way they face, alpha = shape */
function picture() {
  const w = 256, h = 512, c = document.createElement('canvas'); c.width = w * 4; c.height = h; const x = c.getContext('2d'); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; x.lineCap = 'round';
  for (let k = 0; k < 4; k++) { const cx = w * (k + .5), top = 14 + k * 9, fat = [.40, .33, .44, .36][k], hw = w * .96 / 2; x.strokeStyle = 'rgb(38,128,0)'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, h); x.lineTo(cx, top + 20); x.stroke(); const n = 120;
    for (let i = 0; i < n; i++) { const t = i / n, y = top + (h - 34 - top) * t ** .92, len = Math.min(hw, (6 + w * fat * t ** .85 * (.72 + .28 * Math.sin(i * 1.7 + k)) * (.72 + r() * .42))); for (const sd of r() < .5 ? [-1, 1] : [1, -1]) { const L = len * (.75 + r() * .3), dr = L * (.30 + r() * .16), m = 9 + L / 5 | 0; for (let j = m; j > 0; j--) { const q = j / m, px = cx + sd * L * q, py = y + dr * q ** 1.4 - 3, lit = Math.floor(70 + 95 * q * (.6 + .4 * r()) + 40 * (1 - t) - 26 + r() * 30), g = Math.floor(128 + sd * 96 * q); x.strokeStyle = `rgb(${lit},${g},0)`; x.lineWidth = 2.2 + 2.2 * (1 - q); x.beginPath(); x.moveTo(px, py); x.lineTo(px + sd * (4 + r() * 6), py + 7 + r() * 9 + L * .03); x.stroke(); } } } }
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = false; t.anisotropy = 2; return t;
}
export class Trees {
  constructor(land) {
    const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const NEAR = 5200, FAR = 15000, n = NEAR + FAR, a = new Float32Array(n * 4); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // even spacing with a jitter, in random order, so a phone can draw fewer without leaving holes
    for (const [o, m] of [[0, NEAR], [NEAR, FAR]]) { const q = Math.ceil(Math.sqrt(m)), id = Array.from({ length: q * q }, (_, i) => i); for (let i = id.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[id[i], id[j]] = [id[j], id[i]]; } for (let i = 0; i < m; i++) { const c = id[i]; a.set([(c % q + r()) / q, (Math.floor(c / q) + r()) / q, r(), o ? 1 : 0], (o + i) * 4); } } this.all = a; this.NEAR = NEAR; this.FAR = FAR; this.at = new T.InstancedBufferAttribute(new Float32Array(a), 4); g.setAttribute('seed', this.at);
    const L = land.u; this.u = { ...L, tT: { value: Trees.t ||= picture() }, uWin: { value: new T.Vector4() }, uWf: { value: new T.Vector4() }, uSize: { value: 1 } };
    this.mat = new T.ShaderMaterial({ uniforms: this.u, side: T.DoubleSide, alphaToCoverage: true, vertexShader: `attribute vec4 seed; precision highp sampler2D; uniform sampler2D noi; uniform vec4 uWin,uWf; uniform vec3 uCam; uniform float uSize; varying vec2 q; varying vec3 P,X; varying vec4 K; ${GROUND}
      void main(){ vec4 w=seed.w<.5?uWin:uWf; vec2 c=(fract(seed.xy-w.xy/w.z)-.5)*w.z+w.xy; float h=hAt(c); vec2 uv=mapUV(c); vec4 t=textureLod(tN,uv,0.); vec2 nn=t.xy*2.-1.; float ny=sqrt(max(0.,1.-dot(nn,nn))); vec4 n1=textureLod(noi,c*.000716146,0.),n2=textureLod(noi,c*.006119792+.3,0.);
        float k=woods(c,h,ny,n1,n2); vec2 e=abs(c-w.xy)/w.z; float edge=1.-smoothstep(.40,.49,max(e.x,e.y)); if(seed.w>.5){ vec2 g=abs(c-uWin.xy)/uWin.z; } float on=step(.12+seed.z*.75,k); float s=(11.+15.*fract(seed.z*7.3))*(.55+.45*k)*edge*on*uSize; if(h>uWoods.x*.8) s*=.75;
        vec3 b=vec3(c.x,h-.6,c.y), f=normalize(uCam-b); vec3 r=normalize(vec3(f.z,0.,-f.x)); vec3 up=normalize(vec3(0.,1.,0.)+cross(f,r)*.45*max(f.y,0.)); if(fract(seed.z*31.)<.5) q=vec2(position.x+.5,position.y); else q=vec2(.5-position.x,position.y); P=b+r*position.x*s*.5+up*position.y*s; X=r*(fract(seed.z*31.)<.5?1.:-1.); K=vec4(floor(fract(seed.z*13.7)*4.),fract(seed.z*91.),textureLod(tS,uv,0.).r,t.z); gl_Position=s<.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.); }`,
      fragmentShader: `precision highp float; precision highp sampler2D; varying vec2 q; varying vec3 P,X; varying vec4 K; uniform sampler2D tT,env; uniform vec3 L,sunC,uCam,uTreeC; ${SKYUV}${AIR} void main(){ vec2 u=vec2((clamp(q.x,.01,.99)+K.x)*.25,q.y); vec4 t=texture2D(tT,u); float a=clamp((t.a-.4)/max(fwidth(t.a),.08)+.5,0.,1.); if(a<.06) discard; t.rgb/=max(t.a,.2); vec3 V=uCam-P; float D=length(V); V/=D; vec3 N=normalize(X*(t.g*2.-1.)*1.3+vec3(0.,.55,0.)+V*.55);
        vec3 I=textureLod(env,vec2(.5,.72),8.).rgb; vec3 c=uTreeC*mix(vec3(.85,.95,.8),vec3(1.35,1.15,.9),K.y)*(.45+2.6*t.r); c*=I*(.55+.65*q.y)*K.w+sunC*.42*max(dot(N,L)*.75+.25,0.)*K.z*(.35+.65*q.y)+sunC*.10*pow(max(dot(-V,L),0.),4.)*K.z*q.y; gl_FragColor=vec4(safe(airy(c,-V,D,.5*(P.y+uCam.y))),a); }` });
    this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = -1; this.amount(1);
  }
  /** k 0..1: how many trees */
  amount(k) { if (k === this.k) return; this.k = k; const a = this.all, o = this.at.array, n = Math.floor(this.NEAR * k), f = Math.floor(this.FAR * k); o.set(a.subarray(0, n * 4), 0); o.set(a.subarray(this.NEAR * 4, (this.NEAR + f) * 4), n * 4); this.g.instanceCount = n + f; this.at.needsUpdate = true; }
  place(cam) { const d = Trees.d ||= new T.Vector3(); cam.getWorldDirection(d); const l = Math.hypot(d.x, d.z) || 1, x = d.x / l, z = d.z / l, p = cam.position; this.u.uWin.value.set(p.x + x * 200, p.z + z * 200, 614.4, 0); this.u.uWf.value.set(p.x + x * 620, p.z + z * 620, 15360 / 9, 0); }
}
