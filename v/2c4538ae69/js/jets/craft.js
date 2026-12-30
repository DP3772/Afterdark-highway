// The jets: unpacks the hulls, draws their panel lines, and paints, lights and burns them.
import * as T from 'three';
import { light, LIT } from '../surf/solid.js';
import { HULLS } from './hulls.js';
import { PAINTS } from './paints.js';
import { PIECES } from './pieces.js';
import { Shards, SHARD } from './shards.js';
const cache = {};
async function hull(id) {
  if (cache[id]) return cache[id]; const h = HULLS[id], s = atob(h.d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); const buf = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(), V = h.v, q = new Int16Array(buf, 0, V * 3), n = new Int8Array(buf, V * 6, V * 3), ao = new Uint8Array(buf, V * 9, V), m = new Uint8Array(buf, V * 10, V), f = new Uint16Array(buf.slice(V * 11, V * 11 + h.t * 6));
  const g = new T.BufferGeometry(), P = new Float32Array(V * 3), N = new Float32Array(V * 3), K = new Float32Array(V * 2); for (let i = 0; i < V; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = q[k * V + i] * h.sc; N[i * 3 + k] = n[k * V + i] / 127; } K[i * 2] = ao[i] / 255; K[i * 2 + 1] = m[i]; } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('ak', new T.BufferAttribute(K, 2)); g.setIndex(new T.BufferAttribute(f, 1)); g.computeBoundingBox(); const bb = g.boundingBox, half = bb.max.x;
  return cache[id] = { g, frac: await pieces(id), h, half, z0: bb.min.z, z1: bb.max.z, y0: bb.min.y, y1: bb.max.y, sheet: sheet(h, half, bb) };
}
/** the same jet cut into closed pieces */
async function pieces(id) {
  const h = PIECES[id], s = atob(h.d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); const buf = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(), V = h.v, q = new Int16Array(buf, 0, V * 3), a = new Uint16Array(buf, V * 6, V), n = new Int8Array(buf, V * 10, V * 3), m = new Uint8Array(buf, V * 13, V), p = new Uint8Array(buf, V * 14, V), o = V * 15 + (V * 15) % 2, f = new Uint16Array(buf.slice(o, o + h.t * 6)), P = new Float32Array(V * 3), N = new Float32Array(V * 3), K = new Float32Array(V * 2), C = new Float32Array(V * 4);
  for (let i = 0; i < V; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = q[k * V + i] * h.sc; N[i * 3 + k] = n[k * V + i] / 127; C[i * 4 + k] = h.c[p[i]][k]; } K[i * 2] = a[i] / 255; K[i * 2 + 1] = m[i]; C[i * 4 + 3] = p[i]; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('ak', new T.BufferAttribute(K, 2)); g.setAttribute('fc', new T.BufferAttribute(C, 4)); g.setIndex(new T.BufferAttribute(f, 1)); return g;
}
/** panel lines, hatches and rivets: seen from above on the left half of the sheet (one wing, mirrored), from the side on the right */
function sheet(h, half, bb) {
  const W = 1024, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, L = bb.max.z - bb.min.z, X = v => v / half * 508, Z = v => (v - bb.min.z) / L * 1020 + 2, Y = v => 516 + (v - bb.min.y) / (bb.max.y - bb.min.y) * 504; x.fillStyle = 'rgb(0,128,0)'; x.fillRect(0, 0, W, H);
  const line = (p, w = 1.7, a = 1) => { x.strokeStyle = `rgba(255,128,0,${a})`; x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }, tone = (a, b, w, d) => { x.fillStyle = `rgba(0,${r() < .5 ? 96 : 160},0,.35)`; x.fillRect(a, b, w, d); };
  // body: hoops, long seams, hatches
  for (const side of [0, 1]) { const at = side ? Y : X, lo = side ? bb.min.y : 0, hi = side ? bb.max.y : half; let z = bb.min.z + 1.1; while (z < bb.max.z) { const d = L * (.035 + r() * .05), a = at(lo), b = at(side ? .75 : 1.5); tone(a, Z(z), (b - a) * r(), Z(z + d) - Z(z)); line([[a, Z(z)], [b, Z(z)]]); if (r() < .75) { const k = lo + r() * ((side ? .7 : 1.3) - lo); line([[at(k), Z(z)], [at(k), Z(z + d)]]); } if (r() < .7) { const k = at(lo + r() * ((side ? .5 : 1.2) - lo)), w = 9 + r() * 22; x.strokeStyle = 'rgba(255,128,0,.8)'; x.lineWidth = 1.3; x.strokeRect(k, Z(z + d * .25), w, 8 + r() * 16); } z += d; } }
  // wings, tails and fins: hinge lines, slats, ribs and rivets that follow their outline
  const plan = (P, U) => { const xs = P.map(p => p[0]), a = Math.min(...xs), b = Math.max(...xs), cut = u => { const z = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p[0] - u) * (q[0] - u) <= 0 && p[0] !== q[0]) z.push(p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0])); } return z.length > 1 ? [Math.min(...z), Math.max(...z)] : null; }, along = (k, w, al, u0 = 0, u1 = 1) => { const l = []; for (let i = 0; i <= 14; i++) { const u = a + (b - a) * (u0 + (u1 - u0) * i / 14) * .998 + .001, c = cut(u); if (c) l.push([U(u), Z(c[0] + (c[1] - c[0]) * k)]); } if (l.length > 1) line(l, w, al); };
    along(.10, 1.8, 1, .1, .96); along(.76, 2.4, 1, .12, .95); along(.42, 1.4, .8); along(.58, 1.2, .6, .1, .8); const n = Math.max(3, Math.round((b - a) / (half * .13))); for (let i = 1; i < n; i++) { const u = a + (b - a) * (i + (r() - .5) * .4) / n, c = cut(u); if (c) { const k0 = r() < .4 ? .1 : .0, k1 = r() < .5 ? .76 : 1; line([[U(u), Z(c[0] + (c[1] - c[0]) * k0)], [U(u), Z(c[0] + (c[1] - c[0]) * k1)]], 1.5); x.fillStyle = 'rgba(120,128,255,.8)'; for (let k = .14; k < .74; k += .035) x.fillRect(U(u) + 4, Z(c[0] + (c[1] - c[0]) * k), 1.4, 1.4); } } };
  h.plan.forEach(p => plan(p, X)); h.fin.forEach(p => plan(p, Y)); const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}
const C = a => new T.Color().setRGB(...a);
export class Craft {
  static async load(ids) { await Promise.all(ids.map(hull)); }
  constructor(id, sky, noise, paint = 'steel') {
    const H = this.H = cache[id], L = light(sky); this.id = id; this.noz = H.h.noz; this.gun = H.h.gun; this.half = H.half; this.len = H.h.L; L.uTeal.value.setRGB(.16, .19, .12);
    this.u = { ...L, uCam: { value: new T.Vector3() }, tP: { value: H.sheet }, noi: { value: noise }, uBox: { value: new T.Vector4(H.half, H.z0, H.z1 - H.z0, H.y0) }, uTall: { value: H.y1 - H.y0 }, cA: { value: C([.2, .2, .2]) }, cB: { value: C([.1, .1, .1]) }, cC: { value: C([.3, .3, .3]) }, cD: { value: C([.5, .1, .1]) }, uCamo: { value: 1 }, uBurn: { value: 0 }, uHit: { value: 0 }, uSoot: { value: 0 }, uLift: { value: 0 }, ...(this.sh = new Shards(PIECES[id].c, H.half)).u, uFog: { value: .00006 } };
    this.mat = new T.ShaderMaterial({ uniforms: this.u, vertexShader: `attribute vec2 ak; attribute vec4 fc; varying vec3 P,N,O,M; varying vec2 K; ${SHARD(12)} void main(){ O=position; M=normal; K=ak; vec3 p=position,n=normal; shard(int(fc.w+.5),fc.xyz,p,n); vec4 w=modelMatrix*vec4(p,1.); P=w.xyz; N=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `precision highp float; varying vec3 P,N,O,M; varying vec2 K; uniform float fT; uniform vec3 uCam,cA,cB,cC,cD; uniform sampler2D tP,noi; uniform vec4 uBox; uniform float uTall,uCamo,uBurn,uHit,uSoot,uLift; ${LIT}
      void main(){ vec3 V=uCam-P; float D=length(V); V/=D; vec3 n=normalize(N), m=normalize(M); if(dot(n,V)<-.25) n=-n; float ao=K.x, mt=floor(K.y+.5); vec2 z=vec2(abs(O.x)/uBox.x*.496,(O.z-uBox.y)/uBox.z*.996+.002), s=vec2(.504+(O.y-uBox.w)/uTall*.492,z.y); float up=smoothstep(.45,.6,abs(m.y)); vec4 tx=mix(texture2D(tP,s),texture2D(tP,z),up); float ln=tx.r*(1.-smoothstep(60.,240.,D)); vec4 q=texture2D(noi,O.xz*.11+O.y*.07), q2=texture2D(noi,vec2(O.x*.9+O.y,O.z*.12)*.5);
        vec3 c; float ro=.52, sp=.045;
        if(mt<.5||mt>3.5&&mt<5.5){ float cam=smoothstep(.02,-.02,(q.a-.52)+.06*sin(O.z*1.1+abs(O.x)*1.7))*min(uCamo,1.); c=mix(cA,cB,cam*step(.01,uCamo)); c=mix(cC,c,smoothstep(-.35,-.05,m.y+(q.a-.5)*.3)); if(mt>3.5&&mt<4.5){ float t=(O.y-uBox.w)/uTall; c=mix(c,cD,smoothstep(.80,.805,t)); } if(O.z<uBox.y+uBox.z*.115&&mt<.5) c=mix(vec3(.055,.06,.065),c,.12); if(mt>4.5){ c=vec3(.52,.53,.54); ln=0.; }
          c*=.86+.28*(tx.g-.5)*2.*.5+.16*q2.a; c*=1.-.58*ln; c=mix(c,c*.6,uSoot*q.b); ro=.46+.18*q2.b; }
        else if(mt<1.5){ float fr=smoothstep(.12,.09,abs(fract(O.z*.42+.12)-.5)*2.*.9); c=mix(vec3(.018,.014,.008),cB*.5,step(.97,fr)*0.); ro=.05; sp=.16; }
        else if(mt<2.5){ c=vec3(.20,.19,.18)*(.6+.7*q2.a); ro=.32; sp=.5; if(O.z>0.) c*=mix(vec3(1.),vec3(.75,.62,.55),.6); }
        else { c=vec3(.012); ro=.9; } if(mt>5.5){ c=vec3(.05,.048,.045)*(.5+q2.a); ro=.6; sp=.3; } else if(fT>0.) c*=mix(1.,.25+.6*q.a,smoothstep(.35,.7,q2.a+.2));
        vec3 o=lit(c,n,V,ro,sp,mix(.18,1.,ao*ao*(1.6-.6*ao)),.06); if(uLift>0.) o+=(c+.035)*textureLod(env,vec2(.5,.72),8.).rgb*uLift; if(mt<1.5&&mt>.5){ o+=vec3(.05,.035,.012)*lit(vec3(1.),n,V,.9,.0,1.,.3); }
        if(mt>2.5&&mt<3.5&&O.z>uBox.y+uBox.z*.5) o+=vec3(2.6,.75,.18)*(.10+uBurn*1.5)*(1.-ao*.5)*2.;
        if(mt>5.5) o+=mix(vec3(1.6,.22,.02),vec3(4.5,1.7,.35),q2.b)*smoothstep(.42,.75,q.a*.5+q2.a*.6)*exp(-fT*1.1)*1.4; o=mix(o,vec3(3.,2.6,2.2),uHit*.55); o=haze(o,V,D); gl_FragColor=vec4(safe(o),.5); }` });
    this.g = new T.Group(); this.mesh = new T.Mesh(H.g, this.mat); this.mesh.frustumCulled = false; this.g.add(this.mesh); this.paint(paint);
    this.fl = []; for (const [x, y, z, r] of this.noz) { const f = new T.Mesh(Craft.fg ||= flameGeo(), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide, uniforms: { k: { value: 0 }, t: { value: 0 }, amt: this.amt ||= { value: 1 } }, vertexShader: `uniform float k,t; varying vec2 q; varying float F; void main(){ q=vec2(position.z,0.); float w=mix(1.,.16,pow(position.z,1.25))*(1.+.05*sin(position.z*40.-t*60.)); vec3 p=vec3(position.xy*w,position.z*(1.2+8.5*k)/${r.toFixed(3)}); vec4 m=modelViewMatrix*vec4(p*${r.toFixed(3)},1.); vec3 n=normalize(normalMatrix*vec3(position.xy,.0)); F=abs(dot(n,normalize(-m.xyz))); gl_Position=projectionMatrix*m; }`, fragmentShader: `varying vec2 q; varying float F; uniform float k,t,amt; void main(){ float z=q.x; float d=.55+.45*cos(z*38.); float core=pow(F,1.6); vec3 c=mix(vec3(1.5,1.35,1.9),vec3(2.4,.80,.22),smoothstep(.0,.55,z)); float a=core*(1.-smoothstep(.15,1.,z))*(.35+1.3*d*(1.-z))*(.15+k)*amt; gl_FragColor=vec4(min(c*a*1.5,vec3(6.)),1.); }` })); f.position.set(x, y, z - .1); f.frustumCulled = false; f.renderOrder = 7; this.g.add(f); this.fl.push(f); }
  }
  /** breaks into its pieces; whole() puts it back together */
  shatter(k = 1) { this.mesh.geometry = this.H.frac; this.sh.go(k); for (const f of this.fl) f.visible = false; }
  whole() { this.mesh.geometry = this.H.g; this.sh.stop(); for (const f of this.fl) f.visible = true; }
  paint(p) { const c = PAINTS[p] || PAINTS.steel; this.u.cA.value.setRGB(...c.a); this.u.cB.value.setRGB(...c.b); this.u.cC.value.setRGB(...c.c); this.u.cD.value.setRGB(...c.d); this.u.uCamo.value = c.k; }
  /** burn: 0 idle .. 1 full afterburner */
  tick(cam, time, burn) { this.u.uCam.value.copy(cam); this.u.uBurn.value = burn; for (const f of this.fl) { f.material.uniforms.k.value = burn; f.material.uniforms.t.value = time % 100; } }
  dispose() { this.mat.dispose(); this.fl.forEach(f => f.material.dispose()); }
}
function flameGeo() { const g = new T.CylinderGeometry(1, 1, 1, 18, 14, true); g.rotateX(Math.PI / 2); g.translate(0, 0, .5); return g; }
