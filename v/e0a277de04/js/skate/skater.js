// The skater: the surfer's Blender body and bones, dressed in a T-shirt, trousers and skate shoes.
import * as T from 'three';
import { Surfer, geo, BODYVS } from '../surf/surfer.js';
import { LIT } from '../surf/solid.js';
import { REST, BOX } from '../surf/surfer-hi.js';
import { LIGHT } from './mats.js';
import { HI, LO } from './clothes.js';
const v3 = v => `vec3(${v.map(x => x.toFixed(4)).join(',')})`, sub = (a, b) => { const d = a.map((x, i) => x - b[i]), l = Math.hypot(...d); return d.map(x => x / l); };
export const OUTFITS = { street: { shirt: 0xd9d4c8, print: 0x9d2b22, pants: 0x2a3240, shoe: 0x1a1b1e, sole: 0xe9e4d8 }, black: { shirt: 0x1b1c1f, print: 0xe8e2d2, pants: 0x9a8465, shoe: 0x7a2320, sole: 0xefeadf }, forest: { shirt: 0x37503c, print: 0xe9d9a6, pants: 0x3b3a38, shoe: 0x4b4338, sole: 0xe6e0d2 }, sky: { shirt: 0x7d9fbb, print: 0xf4f1e8, pants: 0xb7aa92, shoe: 0xeceae4, sole: 0xf4f2ec }, rust: { shirt: 0xa24a2a, print: 0x23201d, pants: 0x20242b, shoe: 0x20242b, sole: 0xd9b27a } };
/** the city's light with shadows, under the names the surfer's shaders use */
const LITC = `${LIGHT} uniform float uAo; float uSv=1.; void sunAt(vec3 p,vec3 n){ uSv=still(vec3(p.xy,mod(p.z,uLen)),1.)*moving(p+n*.022); } vec3 lit(vec3 a,vec3 N,vec3 V,float rough,float spec,float ao,float wrap){ float nl=dot(N,L); vec3 c=lit(a,N,V,rough,spec,ao*uAo,nl>0.?uSv:0.,.85); return c+a*sunC*uSv*.46*(max((nl+wrap)/(1.+wrap),0.)-max(nl,0.)); }`;
const SH = REST.shL, EL = REST.elL, AX = sub(EL, SH), CUT = SH.map((x, i) => x * .36 + EL[i] * .64);
const COVER = `vec3 Rq=vec3(abs(vR.x),vR.yz); if(Rq.x<.34&&Rq.y<1.01&&Rq.y>.085) discard; if(Rq.y>.96&&Rq.y<1.475-vR.z*.35&&dot(Rq-${v3(CUT)},${v3(AX)})<-.045) discard; if(Rq.y<.092&&Rq.x<.34) discard;`;
const CLOTH = `varying vec3 vN,vP,vR; varying vec2 vU; varying vec4 vX; uniform sampler2D noi_; uniform vec3 cA,cB; ${LITC}
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP),c;float ao=vX.x,in_=0.; if(dot(N,V)<-.02){ N=-N; in_=1.; }
#if PART == 0
 float lowH=1.-smoothstep(1.,1.15,vR.y); ao=max(ao,.75*lowH);
#elif PART == 1
 ao=max(ao,.45);
#endif
 ao*=1.-.45*in_; sunAt(vP,N); vec4 n1=texture2D(noi,vec2(vR.x+vR.z*.7,vR.y)*2.1),n2=texture2D(noi,vec2(vR.x-vR.z,vR.y*1.1)*6.3);
 vec3 up=vec3(0.,1.,0.),t1=normalize(cross(up,N)+1e-4),t2=cross(N,t1); N=normalize(N+(t1*(n1.x-.5)+t2*(n1.y-.5))*(PART==1?.10:.24)+(t1*(n2.x-.5)+t2*(n2.y-.5))*(PART==1?.07:.13));
#if PART == 0
 vec3 a=cA; vec2 q=(vU-vec2(.5,.63))*vec2(.6,.70); if(vX.y>.5){ float bar=0.; for(int i=0;i<3;i++){ float f=float(i); bar=max(bar,step(abs(q.y-.026+f*.026),.0085)*step(abs(q.x+q.y*.35+f*.012),.062-f*.014)); } a=mix(a,cB,bar*.92*(.85+.15*n2.a)); } else { vec2 b=q-vec2(0.,.05); float w=step(abs(b.x),.085)*step(abs(b.y),.012)*step(.35,fract(b.x*52.)); a=mix(a,cB,w*.9); } float hem=smoothstep(.006,.004,abs(vR.y-.935))+smoothstep(.0045,.003,abs(dot(vec3(abs(vR.x),vR.yz)-${v3(CUT)},${v3(AX)})+.018))*step(.2,abs(vR.x)); a*=1.-.28*min(hem,1.); a*=.90+.20*n1.a; c=lit(a,N,V,.92,.03,ao,.12);
#elif PART == 1
 if(vR.y>.985) discard; float s=smoothstep(.0035,.002,abs(abs(vU.x-.5)-.25)); float hem=smoothstep(.004,.002,abs(vR.y-.095)); float wear=smoothstep(.22,.02,abs(vR.y-.62))*smoothstep(.0,.09,vR.z)*.55+smoothstep(.10,.0,abs(vR.y-.46))*smoothstep(.02,.08,vR.z)*.5+hem*.25; float fw=fwidth(vR.y); vec3 a=cA*(.90+.12*n1.a); vec4 n3=texture2D(noi,vec2(vR.x*3.+vR.z*3.,vR.y*22.)),n4=texture2D(noi,vec2((vR.x+vR.z)*34.,vR.y*6.)); a*=1.+(n3.a+n4.a-1.)*.26*(1.-smoothstep(.0012,.005,fw)); a=mix(a,cA*1.7+.035,wear*(.35+.45*n2.a)); a*=1.-.40*min(s+hem,1.); float st=smoothstep(.0016,.0006,abs(abs(abs(vU.x-.5)-.25)-.012))*step(.4,fract(vR.y*170.))*(1.-smoothstep(.0006,.002,fw)); a=mix(a,vec3(.42,.26,.11),st*.6); float tw=sin((vR.x+vR.y*1.3+vR.z)*2600.); a*=1.+.10*tw*(1.-smoothstep(.0003,.0010,fw)); c=lit(a,N,V,.97,.015,ao,.10);
#else
 float so=vX.y; float u=vU.x; vec3 a=cA; float r=.86; if(so>.9){ a=vec3(.82,.80,.75); } else if(so>.4){ a=cB; a*=1.-.5*smoothstep(.0018,.0008,abs(vR.y-.0035)); r=.7; a*=.9+.2*n2.a; } else { float toe=smoothstep(.735,.742,u); float st=smoothstep(.004,.002,abs(u-.738))+smoothstep(.004,.002,abs(u-.752)); a=mix(a,a*1.18,toe); a*=1.-.35*min(st,1.); float tg=step(.42,u)*step(u,.72)*smoothstep(.80,.84,vU.y); a=mix(a,cA*.62,tg); a*=.82+.36*n2.a; if(u<.40&&vU.y>.93){ a*=.35; ao*=.5; } } c=lit(a,N,V,r,.035,ao,.05);
#endif
 vec3 Vw=cameraPosition-vP; c=haze(c,normalize(Vw),length(Vw)); gl_FragColor=vec4(safe(c),1.); }`;
export class Skater extends Surfer {
  constructor(u, sky, noise) {
    super(sky, noise); const U = this.u = { ...this.u, ...u, cSkin: this.u.cSkin, cHair: this.u.cHair }; this.cl = {}; this.lod = 0;
    for (const n of ['body', 'hair', 'eyes']) { const m = this.parts[n].material; Object.assign(m.uniforms, U, { tSkin: m.uniforms.tSkin, tHair: m.uniforms.tHair, dq: m.uniforms.dq, noi: m.uniforms.noi }); m.fragmentShader = m.fragmentShader.replace(LIT, LITC).replace('noi;', 'noi_;').replace(/uniform sampler2D tSkin,tHair,noi_?;/, 'uniform sampler2D tSkin,tHair;').replace(/uniform float uSuit;/, 'uniform float uSuit;').replace('void main(){', `void main(){ ${n === 'body' ? COVER : ''} sunAt(vP,normalize(vN));`); m.needsUpdate = true; }
    this.mesh.remove(this.parts.shorts); this.parts.shorts.visible = false; ['shirt', 'pants', 'shoes'].forEach((n, i) => { const m = new T.Mesh(geo(HI[n]), new T.ShaderMaterial({ uniforms: { ...U, dq: { value: this.dq }, cA: { value: new T.Color() }, cB: { value: new T.Color() } }, vertexShader: BODYVS, fragmentShader: CLOTH, defines: { PART: i }, side: i < 2 ? T.DoubleSide : T.FrontSide })); m.material.vertexShader = BODYVS.replace(/#if PART == 0[\s\S]*?#endif/, ['P+=n0*.026*(1.-smoothstep(.93,1.08,P.y));', 'P-=n0*.030*smoothstep(.84,.93,P.y);', ''][i]).replace(/gl_Position=([^;]+);/, i ? '$&' : '$& { vec4 q=projectionMatrix*viewMatrix*vec4(p+normalize(cameraPosition-p)*.055*(1.-smoothstep(.95,1.06,P.y)),1.); gl_Position.z=q.z/q.w*gl_Position.w; }'); m.frustumCulled = false; this.mesh.add(m); this.cl[n] = m; }); this.hiC = Object.fromEntries(Object.entries(this.cl).map(([k, m]) => [k, m.geometry]));
    this.dep = new T.ShaderMaterial({ uniforms: { dq: { value: this.dq }, uSuit: { value: 1 } }, vertexShader: BODYVS.replace(/#if PART == 0[\s\S]*?#endif/, ''), fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide }); this.outfit('street');
  }
  outfit(k) { const o = OUTFITS[k] || OUTFITS.street, s = (n, a, b) => { const u = this.cl[n].material.uniforms; u.cA.value.set(a); u.cB.value.set(b); }; s('shirt', o.shirt, o.print); s('pants', o.pants, 0); s('shoes', o.shoe, o.sole); }
  async detail(low) { await super.detail(low); if ((low || this.low) && !this.loC) this.loC = Object.fromEntries(Object.keys(this.cl).map(k => [k, geo(LO[k])])); for (const k in this.cl) this.cl[k].geometry = (this.low ? this.loC : this.hiC)[k]; this.parts.shorts.visible = false; }
  /** meshes and the plain material they use in the shadow picture */
  get casts() { return [...Object.values(this.cl), this.parts.body, this.parts.hair].map(m => [m, this.dep]); }
}
