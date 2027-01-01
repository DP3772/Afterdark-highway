// The skier: the surfer's skeleton (and its joint limits) in ski clothes, on two skis with poles in hand.
import * as T from 'three';
import { Surfer } from '../surf/surfer.js';
import { BONES, BOX, REST } from '../surf/surfer-hi.js';
import { LIB } from './snow.js';
import { Kit, SOLID_FS, solidMat } from './props.js';
import { skiGeo, topPicture, BINDING, SKIS } from './skis.js';
const N = BONES.length, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a, b) => Math.min(b, Math.max(a, x));
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
function geo(p) {
  const n = p.n, raw = bytes(p.d).buffer, g = new T.BufferGeometry(); let at = 0; const take = (A, c, out = c) => { const s = new A(raw.slice(at, at += n * c * A.BYTES_PER_ELEMENT)), o = new A(n * out); for (let k = 0; k < c; k++) for (let i = 0; i < n; i++) o[i * out + k] = s[k * n + i]; return new T.BufferAttribute(o, out, true); };
  g.setAttribute('position', take(Uint16Array, 3, 4)); take(Uint16Array, 2); g.setAttribute('normal', take(Int8Array, 3, 4)); const bi = take(Uint8Array, 4); bi.normalized = false; g.setAttribute('bi', bi); g.setAttribute('bw', take(Uint8Array, 4)); g.setAttribute('ex', take(Uint8Array, 3, 4));
  const t = new Uint16Array(bytes(p.i).buffer), m = t.length / 3, ix = new Uint16Array(t.length); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) ix[i * 3 + k] = t[k * m + i]; g.setIndex(new T.BufferAttribute(ix, 1)); return g;
}
const SKINNED = `attribute vec4 bi,bw,ex; uniform vec4 dq[${N * 2}]; varying vec3 N,P,R; varying vec4 X;
  void main(){ vec3 p0=position.xyz*${BOX[1].toFixed(1)}+vec3(${BOX[0].map(x => x.toFixed(4)).join(',')}), n0=normalize(normal.xyz); R=p0; X=ex; ivec4 b=ivec4(bi)*2; vec4 q0=dq[b.x],r=q0*bw.x,d=dq[b.x+1]*bw.x; for(int k=1;k<4;k++){ int i=k==1?b.y:k==2?b.z:b.w; float w=k==1?bw.y:k==2?bw.z:bw.w; if(w>0.){ w*=dot(q0,dq[i])<0.?-1.:1.; r+=dq[i]*w; d+=dq[i+1]*w; } } float l=1./length(r); r*=l; d*=l;
    vec3 p=p0+2.*cross(r.xyz,cross(r.xyz,p0)+r.w*p0)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz)); N=n0+2.*cross(r.xyz,cross(r.xyz,n0)+r.w*n0); P=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const v3 = a => `vec3(${a.map(x => x.toFixed(4)).join(',')})`;
/** clothes: main colour, second colour, trousers, helmet, lens */
export const WEAR = { a: 0xd8472c, b: 0x23313f, c: 0x2a3138, h: 0xe9e6df, l: [.95, .38, .10] };
const FS = `varying vec3 N,P,R; varying vec4 X; uniform vec3 cA,cB,cC,cH,cL; ${LIB}
  vec3 cloth(vec3 a,vec3 n,vec3 V,float ao,float sh,float sheen){ float nl=dot(n,L); vec3 c=a*(skyIn(n)*ao+bounce(n)*(.5+.5*ao)+sunC*SK*max((nl+.06)/1.06,0.)*sh); float fr=pow(1.-max(dot(n,V),0.),4.); c+=(skyIn(n)*.10+a*sunC*.06*sh)*fr*sheen*ao; vec3 H=normalize(V+L); c+=sunC*pow(max(dot(n,H),0.),22.)*.035*sheen*sh*step(0.,nl); return c; }
  vec3 hard(vec3 a,vec3 n,vec3 V,float ao,float sh,float g,float f0){ float nl=dot(n,L); vec3 r=reflect(-V,n); float fr=f0+(1.-f0)*pow(1.-max(dot(n,V),0.),5.); vec3 s=r.y>-.05?textureLod(env,skyUV(normalize(vec3(r.x,max(r.y,.02),r.z))),(1.-g)*6.).rgb:bounce(vec3(0.,-1.,0.))*1.2; vec3 c=a*(skyIn(n)*ao+bounce(n)*ao+sunC*SK*max(nl,0.)*sh); c+=s*fr*ao*(f0>.4?a*1.5+.1:vec3(1.)); vec3 H=normalize(V+L); c+=sunC*pow(max(dot(n,H),0.),mix(20.,300.,g))*g*.9*sh*step(0.,nl); return c; }
  float ln(float d,float w){ float f=max(fwidth(d),1e-4); return 1.-smoothstep(w,w+f,abs(d)); }
  void main(){ vec3 n=normalize(N),V=normalize(cameraPosition-P),c; float ao=X.x, sh=shade(P,n,.0010); vec3 q=vec3(abs(R.x),R.yz);
  #if PART == 0
    /* jacket: yoke and sleeves in the second colour, a zip, pocket flaps, a powder skirt line at the hem */
    vec4 w=texture2D(noi,vec2(R.x*2.1+R.z*1.3,R.y*2.3)); n=normalize(n+vec3(w.r-.5,w.a-.5,w.g-.5)*.16); float arm=smoothstep(.225,.235,q.x-(1.40-q.y)*.10)*step(.98,q.y); float along=dot(q-${v3(REST.shL)},normalize(${v3(REST.wrL.map((x, i) => x - REST.shL[i]))})); float e=max(fwidth(R.y),1e-4);
    float yoke=smoothstep(1.375-e,1.375+e,R.y+q.x*.28-(R.z<0.?.03:0.))*(1.-arm), cuff=arm*smoothstep(.30,.302,along), sl=arm*smoothstep(.0,.004,abs(along-.235)-.0)*0.; vec3 a=mix(cA,cB,max(yoke,cuff)); float side=smoothstep(.150,.152,q.x)*(1.-arm)*(1.-yoke)*step(R.y,1.30); a=mix(a,cB,side*.0);
    float band=arm*(1.-smoothstep(.016,.016+e,abs(along-.16))); a=mix(a,vec3(.85),band*.9); float hood=step(R.z,-.075)*step(1.455,R.y)*step(q.x,.14); a=mix(a,cA*.92,hood); float zip=step(0.,R.z)*ln(R.x,.0035)*step(R.y,1.545); a=mix(a,vec3(.03),zip); float pk=step(0.,R.z)*(ln(R.y-(1.035+(q.x-.09)*.35),.0028)*step(.045,q.x)*step(q.x,.135)+ln(R.y-1.255,.0026)*step(.05,R.x)*step(R.x,.125)); a=mix(a,a*.35,pk); float seam=ln(R.y-(1.375-q.x*.28+(R.z<0.?.03:0.)),.0014)*(1.-arm)+ln(along-.301,.0014)*arm+ln(R.y-.835,.0013)+step(R.z,0.)*ln(R.x,.0013)*step(R.y,1.44); a*=1.-.45*min(seam,1.);
    /* a small mountain badge on the back */
    if(R.z<-.04){ vec2 b=vec2(R.x,R.y-1.30); float m=max(-b.y-.022,b.y+abs(b.x)*1.15-.030); float k=max(-b.y-.022,b.y+abs(b.x-.026)*1.5-.012); float s=1.-smoothstep(0.,max(fwidth(m),1e-4),min(m,k)); a=mix(a,vec3(.86),s); }
    c=cloth(a,n,V,ao,sh,1.);
  #elif PART == 1
    vec4 w=texture2D(noi,vec2(R.x*2.3+R.z*1.7,R.y*1.9)); n=normalize(n+vec3(w.r-.5,w.a-.5,w.g-.5)*.18); vec3 a=cC; float e=max(fwidth(R.y),1e-4); float out_=ln(R.z-.012,.0016)*step(.20,q.x)*step(R.y,.86); a*=1.-.5*out_; float knee=(1.-smoothstep(0.,e,max(abs(R.y-.50)-.085,abs(q.x-.152)-.060)))*step(.03,R.z); a=mix(a,a*.72,knee); a=mix(a,cA,(1.-smoothstep(.010,.010+e,abs(R.y-.155-.02*R.z)))*.95); float pk=step(.155,q.x)*(1.-smoothstep(0.,e,abs(R.y-.700)-.0022))*step(abs(R.z-.012),.062); a*=1.-.55*pk; c=cloth(a,n,V,ao,sh,.8);
  #elif PART == 2
    vec3 a=cB*.7; c=cloth(a,n,V,ao,sh,.9);
  #else
    int k=int(X.y*10.2+.5); /* 0 boot, 1 cuff, 2 metal, 3 helmet, 4 frame, 5 lens, 6 strap, 7 face, 8 neck warmer */
    if(k<=1){ vec3 a=k==0?vec3(.035,.038,.043):mix(vec3(.05,.054,.06),cA,.0); c=hard(a,n,V,ao,sh,.45,.04); }
    else if(k==2) c=hard(vec3(.55,.56,.58),n,V,1.,sh,.7,.5);
    else if(k==3){ vec3 a=cH; float v=0.; vec3 h=R-vec3(0.,1.672,.052); float an=atan(h.x,-h.z); if(h.y>.02){ float s=abs(h.x); v=(1.-smoothstep(.0055,.0070,abs(s-.030)))*step(.045,h.y)*step(h.y,.122)*step(.25,abs(sin(h.z*52.+1.))); } a=mix(a,vec3(.01),v); a=mix(a,cA,(1.-smoothstep(.004,.0045,abs(h.y-.012+h.z*.10)))*step(h.z,.06)); c=hard(a,n,V,ao*(1.-.6*v),sh,.52,.04); }
    else if(k==4) c=hard(vec3(.03),n,V,ao,sh,.3,.04);
    else if(k==5){ vec3 r=reflect(-V,n); float f=.35+.65*pow(1.-max(dot(n,V),0.),3.); vec3 s=r.y>0.?textureLod(env,skyUV(r),.6).rgb:bounce(vec3(0.,-1.,0.))*1.5; vec3 tint=mix(cL,vec3(cL.b,cL.r*.6,cL.g+.5),smoothstep(-.1,.7,r.x*.5+r.y*.6)); c=s*tint*f*1.3+vec3(.01); vec3 H=normalize(V+L); c+=sunC*pow(max(dot(n,H),0.),420.)*2.5*sh; }
    else if(k==6) c=cloth(vec3(.05),n,V,ao,sh,.5);
    else if(k==7){ vec3 a=vec3(.50,.30,.21); c=cloth(a,n,V,ao,sh,.3)+a*vec3(.9,.3,.15)*sunC*.03*sh; }
    else { vec3 a=cB*.9; c=cloth(a,n,V,ao,sh,.5); }
  #endif
    gl_FragColor=vec4(safe(c),1.); }`;
const SVS = `attribute float part; varying vec3 P,N; varying vec2 q; varying float K; uniform vec2 uBend; void main(){ vec3 p=position; float z=p.z; p.y+=(z>0.?uBend.x:uBend.y)*z*z; vec4 w=modelMatrix*vec4(p,1.); vec3 n=normal; n=normalize(n-vec3(0.,0.,1.)*2.*(z>0.?uBend.x:uBend.y)*z*n.y); P=w.xyz; N=mat3(modelMatrix)*n; q=uv; K=part; gl_Position=projectionMatrix*viewMatrix*w; }`;
export class Skier {
  static async load() { Skier.C ||= await import('./clothes.js'); }
  constructor(u) {
    this.m = BONES.map(() => new T.Matrix4()); this.dq = Array.from({ length: N * 2 }, () => new T.Vector4(0, 0, 0, 1)); this.g = new T.Group(); const c = k => ({ value: new T.Color(WEAR[k]) }); this.u = { ...u, dq: { value: this.dq }, cA: c('a'), cB: c('b'), cC: c('c'), cH: c('h'), cL: { value: new T.Color().setRGB(...WEAR.l) } };
    const H = this.hi = Object.fromEntries(Object.entries(Skier.C.HI).map(([k, p]) => [k, geo(p)])), dep = new T.ShaderMaterial({ uniforms: this.u, vertexShader: SKINNED, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide }); this.parts = {}; ['jacket', 'pants', 'gloves', 'hard'].forEach((k, i) => { const m = this.parts[k] = new T.Mesh(H[k], new T.ShaderMaterial({ uniforms: this.u, vertexShader: SKINNED, fragmentShader: FS, defines: { PART: i }, side: T.DoubleSide })); m.frustumCulled = false; m.userData.depth = dep; this.g.add(m); });
    // skis and poles
    this.bend = { value: new T.Vector2() }; this.tex = { value: null }; this.skis = [0, 1].map(i => { const q = new T.Group(), b = { value: new T.Vector2() }, su = { ...u, uBend: b, t: this.tex }, mat = new T.ShaderMaterial({ uniforms: su, vertexShader: SVS, side: T.DoubleSide, fragmentShader: `varying vec3 P,N; varying vec2 q; varying float K; uniform sampler2D t; ${LIB}${SOLID_FS} void main(){ vec3 V=normalize(cameraPosition-P),n=normalize(N); if(dot(n,V)<0.) n=-n; vec3 a; float g; if(K<.5){ a=texture2D(t,q).rgb; a*=a; g=.42; } else if(K<1.5){ a=vec3(.018); g=.35; } else { a=vec3(.6); g=.85; } float d=min(q.y,1.-q.y); float dust=smoothstep(.55,.9,texture2D(noi,P.xz*.0+q*vec2(1.3,7.)).a+(.2-d)*.6)*step(K,.5)*.55; vec3 c=solid(P,n,V,a,vec4(g,0.,1.,0.),shade(P,n,.0010)); c=mix(c,vec3(.9)*(skyIn(n)+sunC*SK*max(dot(n,L),0.)),dust); gl_FragColor=vec4(safe(c),1.); }` }), m = new T.Mesh(skiGeo('switchback'), mat); m.userData.depth = new T.ShaderMaterial({ uniforms: su, vertexShader: SVS, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide }); m.frustumCulled = false; q.add(m); q.ski = m; q.bend = b.value; q.matrixAutoUpdate = false; this.g.add(q); return q; });
    const K = new Kit(); for (const [m, z, c_, t] of BINDING) { const s = Math.sin(t), k = Math.cos(t); K.box(V(m[0], m[1] + .021, m[2]), V(z[0] / 2, 0, 0), V(0, k * z[1] / 2, s * z[1] / 2), V(0, -s * z[2] / 2, k * z[2] / 2), c_, c_ > 0x800000 ? .8 : .3, 0, .8); } const bg = K.geo(), bm = solidMat(u), dp = new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' }); for (const s of this.skis) { const m = new T.Mesh(bg, bm); m.frustumCulled = false; m.userData.depth = dp; s.add(m); }
    const Q = new Kit(); Q.tube([V(0, .035, 0), V(0, .02, 0), V(0, -.10, 0), V(0, -.115, 0)], [.014, .019, .016, .010], 0x16181b, .2, 0, 10); Q.tube([V(0, -.11, 0), V(0, -.55, 0), V(0, -1.05, 0)], [.0085, .0078, .0060], 0xc8cdd2, .7, 0, 8); Q.tube([V(0, -.34, 0), V(0, -.52, 0)], .0088, 0xd8472c, .4, 0, 8); Q.tube([V(0, -1.00, 0), V(0, -1.012, 0)], [.050, .046], 0x1a1c20, .2, 0, 14); Q.tube([V(0, -1.05, 0), V(0, -1.085, 0)], [.006, .002], 0x8d9399, .7, 0, 6); const pg = Q.geo(); this.poles = [0, 1].map(() => { const m = new T.Mesh(pg, bm); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.depth = dp; this.g.add(m); return m; }); this.tris = Object.values(Skier.C.HI).reduce((a, p) => a + p.t, 0);
  }
  equip(ski, top) { if (this.sk !== ski) { this.sk = ski; for (const s of this.skis) s.ski.geometry = skiGeo(ski); } const k = ski + top; if (this.tk !== k) { this.tk = k; this.tex.value?.dispose(); const t = new T.CanvasTexture(topPicture(ski, top)); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; this.tex.value = t; } this.L = (SKIS[ski] || SKIS.switchback).L; }
  detail(low) { if (this.low === low) return; this.low = low; if (low && !this.lo) this.lo = Object.fromEntries(Object.entries(Skier.C.LO).map(([k, p]) => [k, geo(p)])); for (const k in this.parts) this.parts[k].geometry = (low ? this.lo : this.hi)[k]; }
  /** ski i: place of its middle (on the base), forwards, up, and how much its tip and tail bend */
  ski(i, p, f, up, bt = 0, bl = 0) { const s = this.skis[i], z = f.clone().normalize(), x = new T.Vector3().crossVectors(up, z).normalize(), y = new T.Vector3().crossVectors(z, x); s.matrix.makeBasis(x, y, z).setPosition(p); s.matrixWorldNeedsUpdate = true; s.bend.set(bt, bl); }
  pole(i, hand, dir) { const m = this.poles[i], y = dir.clone().normalize().negate(), x = Math.abs(y.z) > .9 ? V(1, 0, 0) : V(0, 0, 1), a = new T.Vector3().crossVectors(y, x).normalize(), b = new T.Vector3().crossVectors(a, y); m.matrix.makeBasis(a, y, b).setPosition(hand); m.matrixWorldNeedsUpdate = true; }
}
for (const k of ['bone', 'at', 'front', 'reach', 'trunk', 'shoulders', 'pose', 'sync']) Skier.prototype[k] = Surfer.prototype[k];
void cl;
