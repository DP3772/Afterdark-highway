// The hangar: your jet on its wheels in a lit shed high above the valley, with the doors open. The room's light was worked out in Blender; the floor shines and mirrors the jet.
import * as T from 'three';
import { SKYUV } from '../surf/sky.js';
import { HANGAR } from './hangarpic.js';
import { ADDONS, GROUND_Y } from './addons.js';
import { picture } from './herojet.js';
const bytes = async d => { const s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); };
let room, extra;
/** wheels, front wings and tanks: small solid meshes with a colour class per point */
export async function addons() {
  if (extra) return extra; const o = {}; for (const [n, h] of Object.entries(ADDONS)) { const b = await bytes(h.d), V = h.v, q = new Int16Array(b, 0, V * 3), m = new Int8Array(b, V * 6, V * 3), c = new Uint8Array(b, V * 9, V), g = new T.BufferGeometry(), P = new Float32Array(V * 3), N = new Float32Array(V * 3), K = new Float32Array(V); for (let i = 0; i < V; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = q[k * V + i] * h.sc; N[i * 3 + k] = m[k * V + i] / 120; } K[i] = c[i]; } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('k', new T.BufferAttribute(K, 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(V * 10, V * 10 + h.t * 6)), 1)); o[n] = g; } return extra = o;
}
async function load() {
  if (room) return room; const H = HANGAR, b = await bytes(H.d), V = H.v, q = new Int16Array(b, 0, V * 3), u = new Uint16Array(b, V * 6, V * 2), n = new Int8Array(b, V * 10, V * 3), s = new Uint8Array(b, V * 13, V), f = new Uint16Array(b.slice(V * 14, V * 14 + H.t * 6)), g = new T.BufferGeometry(), P = new Float32Array(V * 3), N = new Float32Array(V * 3), U = new Uint16Array(V * 2), S = new Float32Array(V); for (let i = 0; i < V; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = q[k * V + i] * H.sc; N[i * 3 + k] = n[k * V + i] / 127; } U[i * 2] = u[i]; U[i * 2 + 1] = u[V + i]; S[i] = s[i] / 255; }
  const A = [], B = []; for (let i = 0; i < f.length; i += 3) (S[f[i]] > .9 ? B : A).push(f[i], f[i + 1], f[i + 2]); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2, true)); g.setAttribute('gl', new T.BufferAttribute(S, 1)); g.setIndex(new T.BufferAttribute(new Uint16Array([...A, ...B]), 1)); g.addGroup(0, A.length, 0); g.addGroup(A.length, B.length, 1); const [C, I] = await Promise.all([picture(H.C, 4), picture(H.I, 4)]); return room = { g, C, I };
}
export class Hangar {
  static load = async () => { await Promise.all([load(), addons()]); };
  constructor(w) {
    this.w = w; const D = room, L = w.land.u, J = w.jet; this.g = new T.Group(); this.g.visible = false; const u = this.u = { tC: { value: D.C }, tI: { value: D.I }, top: { value: HANGAR.top }, env: L.env, uCam: L.uCam, uGain: { value: 1.35 }, uAt: { value: new T.Vector3() } };
    const vs = `attribute float gl; varying vec3 P,N,O; varying vec2 q; varying float G; void main(){ O=position; q=uv; G=gl; vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; N=normal; gl_Position=projectionMatrix*viewMatrix*w; }`, head = `precision highp float; varying vec3 P,N,O; varying vec2 q; varying float G; uniform sampler2D tC,tI,env; uniform float top,uGain; uniform vec3 uCam; ${SKYUV}`;
    const walls = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: vs, fragmentShader: `${head} void main(){ vec3 c=texture2D(tC,q).rgb; c*=c; vec3 i=texture2D(tI,q).rgb; i*=i*top*uGain; vec3 V=normalize(uCam-P),n=normalize(N); float f=pow(1.-abs(dot(n,V)),4.); if(abs(O.x)>14.3||O.z>18.9){ float r=abs(O.x)>14.3?O.z:O.x; c*=.90+.10*smoothstep(-.2,.4,sin(r*20.)); } gl_FragColor=vec4(safe(c*i+i*G*(.05+.35*f)),1.); }` });
    const floor = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, transparent: true, depthWrite: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, vertexShader: vs, fragmentShader: `${head}
      float h1(vec2 p){ p=fract(p*vec2(.1031,.1137)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
      float band(float d,float w){ float a=fwidth(d)*.75+.003; return smoothstep(w+a,w-a,abs(d)); }
      void main(){ vec3 i=texture2D(tI,q).rgb; i*=i*top*uGain; vec2 p=O.xz; float n=vn(p*.6)*.5+vn(p*2.7)*.3+vn(p*11.)*.2; vec3 c=vec3(.17,.18,.19)*(.78+.45*n); float wear=smoothstep(.35,.55,vn(p*5.)*.6+vn(p*23.)*.4);
        vec3 ye=vec3(.70,.42,.02), rd=vec3(.50,.045,.03), wt=vec3(.62); c=mix(c,ye,band(p.x,.075)*mix(.55,1.,wear)*step(-20.,p.y)); float b=band(abs(p.x)-7.7,.06)*step(-13.,p.y); c=mix(c,wt,b*mix(.5,1.,wear)); float hz=step(abs(p.y+15.2),.35)*step(abs(p.x),11.); c=mix(c,mix(vec3(.02),ye,step(.5,fract((p.x+p.y)*.8))),hz*mix(.6,1.,wear)); c=mix(c,ye,band(length(p-vec2(0.,-3.3))-.75,.05)*mix(.55,1.,wear)); vec2 j=abs(fract(p/5.)-.5); c*=1.-.45*max(band(j.x*5.-2.5,.012),band(j.y*5.-2.5,.012)); c=mix(c,rd,band(abs(p.x)-12.6,.05)*step(-12.,p.y)*.9); c*=1.-.16*smoothstep(.55,.85,vn(p*.9+7.)*.6+vn(p*3.1)*.4);
        vec3 V=normalize(uCam-P); float f=.035+.55*pow(1.-max(V.y,0.),4.), gl=f*(.65+.5*n); vec3 r=vec3(-V.x,V.y,-V.z); // what the shine shows: lamps overhead, the bright door ahead, dim walls elsewhere
        vec3 hit=P+r*(8.6/max(r.y,.02)); vec2 a=O.xz+r.xz*(8.6/max(r.y,.02)); float lamp=0.; for(int k=0;k<4;k++){ float x=k==0?-8.4:k==1?-3.1:k==2?3.1:8.4; lamp+=smoothstep(.75,.15,abs(a.x-x))*smoothstep(2.6,1.3,abs(mod(a.y+13.+3.5,7.)-3.5))*step(-15.5,a.y)*step(a.y,17.); } float t=(-17.-O.z)/min(r.z,-.001), dy=t*r.y, dx=O.x+t*r.x; float door=step(r.z,-.001)*smoothstep(7.6,6.6,dy)*smoothstep(10.6,9.8,abs(dx)); vec3 I=textureLod(env,vec2(.5,.72),8.).rgb; vec3 mir=vec3(.16,.17,.18)*uGain*(1.-door)+door*I*1.1+lamp*vec3(5.,4.7,4.2)*(1.-door); 
        float A=1.-gl*(1.-door*.7)*1.6; A=clamp(A,.25,1.); gl_FragColor=vec4(safe(c*i+mir*gl),A); }` });
    this.room = new T.Mesh(D.g, [walls, floor]); this.room.frustumCulled = false; this.room.renderOrder = 3; this.g.add(this.room); this.room.position.y = 0;
    const lg = new T.InstancedMesh(new T.BoxGeometry(.4, .03, 3.5), new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(7.,6.6,5.9,1.); }' }), 20), m = new T.Matrix4(); let k = 0; for (const [x, z] of [[-8.4, 7.55], [-3.1, 8.75], [3.1, 8.75], [8.4, 7.55]]) for (let i = 0; i < 5; i++) lg.setMatrixAt(k++, m.makeTranslation(x, z - .07 + GROUND_Y, -(-15 + i * 7))); lg.frustumCulled = false; this.g.add(lg);
    // the jet again, upside down under the shiny floor
    this.mir = new T.Group(); this.mir.scale.y = -1; this.mir.position.y = GROUND_Y * 2; this.g.add(this.mir); w.scene.add(this.g);
  }
  /** a spot high over the valley floor with a long view ahead */
  place() { const L = this.w.land, z = L.LEN * .905, x = L.mid(z); let y = 0; for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) y = Math.max(y, L.height(x + i * 8, z + j * 8)); this.g.position.set(x, y + 58, z); this.u.uAt.value.copy(this.g.position); }
  show(on) { if (this.g.visible === on) return; this.g.visible = on; const J = this.w.jet; J.inside(on); if (on) this.mirror(); }
  /** the mirrored jet always wears what the real one wears */
  mirror() { const J = this.w.jet; this.mir.clear(); for (const o of [J.mesh, ...J.worn()]) { const c = new T.Mesh(o.geometry, o.material); c.position.copy(o.position); c.rotation.copy(o.rotation); c.frustumCulled = false; c.renderOrder = 2; this.mir.add(c); } }
}
