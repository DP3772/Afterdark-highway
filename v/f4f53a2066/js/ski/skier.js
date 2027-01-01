// The skier: the surfer himself (same body, face, hair, skeleton and joint limits) in ski clothes, on two skis with poles in hand.
import * as T from 'three';
import { Surfer } from '../surf/surfer.js';
import { BONES, BOX, REST, PARTS, SKIN, HAIR } from '../surf/surfer-hi.js';
import { LIB } from './snow.js';
import { Kit, SOLID_FS, solidMat } from './props.js';
import { skiGeo, topPicture, BINDING, SKIS } from './skis.js';
const N = BONES.length, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a, b) => Math.min(b, Math.max(a, x));
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
function geo(p) {
  const n = p.n, raw = bytes(p.d).buffer, g = new T.BufferGeometry(); let at = 0; const take = (A, c, out = c) => { const s = new A(raw.slice(at, at += n * c * A.BYTES_PER_ELEMENT)), o = new A(n * out); for (let k = 0; k < c; k++) for (let i = 0; i < n; i++) o[i * out + k] = s[k * n + i]; return new T.BufferAttribute(o, out, true); };
  g.setAttribute('position', take(Uint16Array, 3, 4)); g.setAttribute('uv', take(Uint16Array, 2)); g.setAttribute('normal', take(Int8Array, 3, 4)); const bi = take(Uint8Array, 4); bi.normalized = false; g.setAttribute('bi', bi); g.setAttribute('bw', take(Uint8Array, 4)); g.setAttribute('ex', take(Uint8Array, 3, 4));
  const t = new Uint16Array(bytes(p.i).buffer), m = t.length / 3, ix = new Uint16Array(t.length); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) ix[i * 3 + k] = t[k * m + i]; g.setIndex(new T.BufferAttribute(ix, 1)); return g;
}
/** only the triangles whose three corners pass the test, with only the points they use */
function some(g, ok) {
  const p = g.attributes.position, ix = g.index.array, mp = new Map(), out = [], id = i => { if (!mp.has(i)) mp.set(i, mp.size); return mp.get(i); }; for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (t.every(j => ok(p.getX(j) * BOX[1] + BOX[0][0], p.getY(j) * BOX[1] + BOX[0][1]))) t.forEach(j => out.push(id(j))); }
  const o = new T.BufferGeometry(); for (const k in g.attributes) { const s = g.attributes[k], n = s.itemSize, A = new s.array.constructor(mp.size * n); for (const [i, j] of mp) for (let q = 0; q < n; q++) A[j * n + q] = s.array[i * n + q]; o.setAttribute(k, new T.BufferAttribute(A, n, s.normalized)); } o.setIndex(out); return o;
}
const grey = (r, g, b) => { const t = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
const picture = b64 => new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; ok(t); }; im.onerror = () => ok(null); im.src = 'data:image/webp;base64,' + b64; });
/** the edge of the hat round the head, as it was knitted in Blender (head.py) */
const HAT = `float sm(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); } float hatEdge(vec3 p){ float c=cos(atan(p.x,p.z-.0555)); return 1.674+1.006*(.030+.014*sm(c*1.5)+.020*c*c*c-.022*sm((-c-.1)/.9)); }`;
/* parts: 0 jacket, 1 trousers, 2 gloves, 3 boots, 4 hat, 5 goggles, 6 head and neck, 7 hair, 8 eyes; 9 any of them in the shadow map */
const SKINNED = `attribute vec4 bi,bw,ex; uniform vec4 dq[${N * 2}]; uniform vec3 thA[2],thB[2],uFront; uniform float uUp; varying vec3 N,P,R; varying vec4 X; varying vec2 U; ${HAT}
  void main(){ vec3 p0=position.xyz*${BOX[1].toFixed(1)}+vec3(${BOX[0].map(x => x.toFixed(4)).join(',')}), n0=normalize(normal.xyz); R=p0; X=ex; U=uv;
    #if PART == 5
      /* off the run the goggles sit up on the hat */
      { float f=ex.z*uUp,a=f*.70,c=cos(a),s=sin(a); vec3 o=vec3(0.,1.690,.045),q=p0-o; p0=o+vec3(q.x*(1.+.08*f),q.y*c+q.z*s+.010*f,q.z*c-q.y*s+.012*f); n0=vec3(n0.x,n0.y*c+n0.z*s,n0.z*c-n0.y*s); }
    #elif PART == 7
      { float e=hatEdge(p0),k=smoothstep(e-.045,e+.004,p0.y)*.055; p0.xz-=vec2(p0.x,p0.z-.0555)*k; }
    #endif
    ivec4 b=ivec4(bi)*2; vec4 q0=dq[b.x],r=q0*bw.x,d=dq[b.x+1]*bw.x; for(int k=1;k<4;k++){ int i=k==1?b.y:k==2?b.z:b.w; float w=k==1?bw.y:k==2?bw.z:bw.w; if(w>0.){ w*=dot(q0,dq[i])<0.?-1.:1.; r+=dq[i]*w; d+=dq[i+1]*w; } } float l=1./length(r); r*=l; d*=l;
    vec3 p=p0+2.*cross(r.xyz,cross(r.xyz,p0)+r.w*p0)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz)); N=n0+2.*cross(r.xyz,cross(r.xyz,n0)+r.w*n0);
    #if PART == 0
      /* the jacket hangs free below the waist and always lies over the thighs */
      float lo=smoothstep(1.36,1.20,p0.y)*step(abs(p0.x),.27),fold=0.; for(int i=0;i<2;i++){ vec3 a=thB[i]-thA[i]; fold=max(fold,dot(normalize(a),uFront)); float t=clamp(dot(p-thA[i],a)/dot(a,a),0.,1.); vec3 q=p-thA[i]-a*t; float e=length(q),w=mix(.084,mix(.150*(1.+.16*smoothstep(.55,1.,fold)),.118,smoothstep(0.,.5,t)),smoothstep(-.35,.45,dot(q,uFront)/max(e,.001))); p+=q/max(e,.001)*max(w-e,0.)*lo; }
    #elif PART == 1
      p-=N*.024*smoothstep(.78,.95,p0.y);
    #endif
    P=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    #if PART == 0
      { vec4 q=projectionMatrix*viewMatrix*vec4(p+normalize(cameraPosition-p)*(.024+.120*smoothstep(.45,1.,fold))*max(lo*smoothstep(-.10,-.03,p0.z),smoothstep(.25,.30,abs(p0.x))),1.); gl_Position.z=q.z/q.w*gl_Position.w; }
    #endif
  }`;
const v3 = a => `vec3(${a.map(x => x.toFixed(4)).join(',')})`;
/** clothes: main colour, second colour, trousers, hat, lens; skin and hair are the surfer's */
export const WEAR = { a: 0xd8472c, b: 0x23313f, c: 0x2a3138, h: 0xd99a2b, l: [.95, .38, .10], s: 0xb0764f, x: 0x20140c };
const FS = `varying vec3 N,P,R; varying vec4 X; varying vec2 U; uniform vec3 cA,cB,cC,cH,cL,cS,cX; uniform sampler2D tSkin,tHair; ${LIB} ${HAT}
  vec3 cloth(vec3 a,vec3 n,vec3 V,float ao,float sh,float sheen){ float nl=dot(n,L); vec3 c=a*(skyIn(n)*ao+bounce(n)*(.5+.5*ao)+sunC*SK*max((nl+.06)/1.06,0.)*sh); float fr=pow(1.-max(dot(n,V),0.),4.); c+=(skyIn(n)*.10+a*sunC*.06*sh)*fr*sheen*ao; vec3 H=normalize(V+L); c+=sunC*pow(max(dot(n,H),0.),22.)*.035*sheen*sh*step(0.,nl); return c; }
  vec3 hard(vec3 a,vec3 n,vec3 V,float ao,float sh,float g,float f0){ float nl=dot(n,L); vec3 r=reflect(-V,n); float fr=f0+(1.-f0)*pow(1.-max(dot(n,V),0.),5.); vec3 s=r.y>-.05?textureLod(env,skyUV(normalize(vec3(r.x,max(r.y,.02),r.z))),(1.-g)*6.).rgb:bounce(vec3(0.,-1.,0.))*1.2; vec3 c=a*(skyIn(n)*ao+bounce(n)*ao+sunC*SK*max(nl,0.)*sh); c+=s*fr*ao*(f0>.4?a*1.5+.1:vec3(1.)); vec3 H=normalize(V+L); c+=sunC*pow(max(dot(n,H),0.),mix(20.,300.,g))*g*.9*sh*step(0.,nl); return c; }
  /* skin lets a little red light through where sun and shade meet; cold air reddens nose, cheeks and ears */
  vec3 flesh(vec3 a,vec3 n,vec3 V,float ao,float sh){ float nl=dot(n,L); vec3 d=max((vec3(nl)+vec3(.34,.14,.08))/vec3(1.34,1.14,1.08),0.); vec3 c=a*(skyIn(n)*ao+bounce(n)*(.4+.6*ao)+sunC*SK*d*mix(vec3(1.),vec3(1.,.92,.88),1.-sh)*sh); vec3 H=normalize(V+L); float nh=max(dot(n,H),0.),q=nh*nh*(.10-1.)+1.,f=.028+.97*pow(1.-max(dot(V,H),0.),5.); c+=sunC*SK*sh*max(nl,0.)*f*min(.10/(3.14*q*q)*.25,3.); c+=skyIn(n)*pow(1.-max(dot(n,V),0.),4.)*.07*ao*ao; return c; }
  float ln(float d,float w){ float f=max(fwidth(d),1e-4); return 1.-smoothstep(w,w+f,abs(d)); }
  /* small creases in the cloth, on top of the big folds that were simulated */
  vec3 crease(vec3 n,float s,out float k){ vec4 a=texture2D(noi,vec2(R.x+R.z*.8,R.y*.9)*1.5*s),b=texture2D(noi,vec2(R.x*.9-R.z,R.y)*3.7*s); k=a.a; vec3 t=normalize(cross(vec3(0.,1.,0.),n)+1e-4),u=cross(n,t); return normalize(n+(t*(a.r-.5)+u*(a.g-.5))*.20+(t*(b.r-.5)+u*(b.g-.5))*.13); }
  void main(){ vec3 n=normalize(N),V=normalize(cameraPosition-P),c; float ao=X.x, sh=shade(P,n,.0010), in_=0.; if(!gl_FrontFacing&&dot(n,V)<-.04){ n=-n; in_=1.;
    #if PART == 0
      in_=1.-smoothstep(.55,.95,X.z); ao*=mix(.85,.45,in_);
    #else
      ao*=.45;
    #endif
  } vec3 q=vec3(abs(R.x),R.yz);
  #if PART == 0
    /* jacket: yoke and sleeves in the second colour, a zip, pocket flaps, a stitched hem; the collar stands up and is soft inside */
    float k1; n=crease(n,1.,k1); float e=max(fwidth(R.y),1e-4); vec3 a;
    if(X.y>.5){ a=mix(cB,cB*1.7+.02,step(.5,U.y)); a*=1.-.45*ln(U.y-.08,.02); a=mix(a,vec3(.03),step(0.,R.z)*ln(R.x,.0035)); a*=.9+.2*k1; c=cloth(a,n,V,ao,sh,mix(1.,.4,step(.5,U.y))); }
    else { float arm=smoothstep(.225,.235,q.x-(1.40-q.y)*.10)*step(.98,q.y); float along=dot(q-${v3(REST.shL)},normalize(${v3(REST.wrL.map((x, i) => x - REST.shL[i]))}));
    float yoke=smoothstep(1.375-e,1.375+e,R.y+q.x*.28-(R.z<0.?.03:0.))*(1.-arm), cuff=arm*smoothstep(.30,.302,along); a=mix(cA,cB,max(yoke,cuff));
    float band=arm*(1.-smoothstep(.016,.016+e,abs(along-.16))); a=mix(a,vec3(.85),band*.9); float zip=step(0.,R.z)*ln(R.x,.0035); a=mix(a,vec3(.03),zip); float flap=step(0.,R.z)*ln(R.x-.016,.0012); float pk=step(0.,R.z)*(ln(R.y-(1.035+(q.x-.09)*.35),.0028)*step(.045,q.x)*step(q.x,.135)+ln(R.y-1.255,.0026)*step(.05,R.x)*step(R.x,.125)); a=mix(a,a*.35,pk); float rimd=X.z*.10; float seam=ln(R.y-(1.375-q.x*.28+(R.z<0.?.03:0.)),.0014)*(1.-arm)+ln(along-.301,.0014)*arm+ln(rimd-.024,.0012)+flap*.8+step(R.z,0.)*ln(q.x-.105-(1.25-R.y)*.10,.0013)*step(R.y,1.36)*(1.-arm); a*=1.-.45*min(seam,1.); a*=.92+.16*k1;
    /* a small mountain badge on the back */
    if(R.z<-.04){ vec2 b=vec2(R.x,R.y-1.30); float m=max(-b.y-.022,b.y+abs(b.x)*1.15-.030); float k=max(-b.y-.022,b.y+abs(b.x-.026)*1.5-.012); float s=1.-smoothstep(0.,max(fwidth(m),1e-4),min(m,k)); a=mix(a,vec3(.86),s); }
    a=mix(a,cB*.5,in_); c=cloth(a,n,V,ao,sh,1.-in_); }
  #elif PART == 1
    float k1; n=crease(n,1.1,k1); vec3 a=cC; float e=max(fwidth(R.y),1e-4); float sd=ln(R.z-.012,.0016)*step(.20,q.x)*step(R.y,.86); a*=1.-.5*sd; float knee=(1.-smoothstep(0.,e,max(abs(R.y-.50)-.085,abs(q.x-.152)-.060)))*step(.03,R.z); a=mix(a,a*.72,knee); a=mix(a,cA,(1.-smoothstep(.010,.010+e,abs(R.y-.155-.02*R.z)))*.95); float pk=step(.155,q.x)*(1.-smoothstep(0.,e,abs(R.y-.700)-.0022))*step(abs(R.z-.012),.062); a*=1.-.55*pk; a*=1.-.4*ln(X.z*.10-.020,.0012); a*=.88+.24*k1;
    /* snow that sticks low on the legs */
    float sn=smoothstep(.50,.95,texture2D(noi,vec2(R.x+R.z,R.y)*6.3).a*.7+texture2D(noi,vec2(R.x-R.z,R.y)*17.).a*.3+.22*(.20-R.y)/.20)*smoothstep(.34,.10,R.y)*.55; a=mix(a,vec3(.86,.89,.92),sn); c=cloth(a,n,V,ao,sh,.8);
  #elif PART == 2
    float k1; n=crease(n,2.2,k1); vec3 a=cB*(.62+.2*k1); c=cloth(a,n,V,ao,sh,.9);
  #elif PART == 3
    int k=int(X.y*10.2+.5); if(k<=1){ vec3 a=k==0?vec3(.035,.038,.043):vec3(.05,.054,.06); c=hard(a,n,V,ao,sh,.45,.04); } else c=hard(vec3(.55,.56,.58),n,V,1.,sh,.7,.5);
  #elif PART == 4
    /* knitted: ribs run up the hat and round the turned-up edge, with a darker stripe */
    float w=sin(U.x*6.2832*(X.y>.4?84.:72.)),near_=1.-smoothstep(.10,.55,fwidth(U.x)*80.),k1=texture2D(noi,R.xy*3.+R.z).a; vec3 t=normalize(cross(vec3(0.,1.,0.),n)+1e-4); n=normalize(n+t*w*.35*near_); vec3 a=cH; if(X.y<.4) a=mix(a,cB,(1.-smoothstep(.030,.034,abs(U.y-.40)))); a*=(.90+.18*k1)*(1.-.30*near_*(.5-.5*w)); c=cloth(a,n,V,ao,sh,.5)+a*(skyIn(n)*.5+sunC*.10*sh)*pow(1.-max(dot(n,V),0.),3.)*ao;
  #elif PART == 5
    int k=int(X.y*3.+.5);
    if(k==0){ vec3 r=reflect(-V,n); float f=.35+.65*pow(1.-max(dot(n,V),0.),3.); vec3 s=r.y>0.?textureLod(env,skyUV(r),.6).rgb:bounce(vec3(0.,-1.,0.))*1.5; vec3 tint=mix(cL,vec3(cL.b,cL.r*.6,cL.g+.5),smoothstep(-.1,.7,r.x*.5+r.y*.6)); c=s*tint*f*1.3+vec3(.01); vec3 H=normalize(V+L); c+=sunC*pow(max(dot(n,H),0.),420.)*2.5*sh; }
    else if(k==1) c=hard(vec3(.03),n,V,ao,sh,.3,.04);
    else { float y=abs(U.y-.5); c=cloth(mix(vec3(.05),vec3(.75),1.-smoothstep(.10,.12,y)),n,V,ao,sh,.5); }
  #elif PART == 6
    float e=hatEdge(R)-R.y; if(e<-.012) discard; vec3 t=texture2D(tSkin,vec2(U.x,1.-U.y)).rgb; vec3 a=cS*t*t; a=mix(vec3(dot(a,vec3(.3,.59,.11))),a,.84)*1.80; float hk=smoothstep(-.006,.020,R.y-1.592-max(R.z+.085,0.)*.62-.10*smoothstep(.030,.062,R.z))*step(R.z,.085); hk*=smoothstep(.25,.6,texture2D(noi,vec2(atan(R.x,-R.z)*2.3,R.y*3.1)).a*.5+hk*.8); a=mix(a,cX*(.42+.5*texture2D(noi,vec2(atan(R.x,-R.z)*9.,R.y*2.2)).a),hk); ao*=mix(.35,1.,smoothstep(-.004,.026,e))*mix(.55,1.,smoothstep(1.50,1.57,R.y));
    vec3 o=vec3(q.x-.052,R.y-1.632,R.z-.125); float red=exp(-dot(o,o)*900.)*.40+exp(-dot(vec2(R.x,R.y-1.640),vec2(R.x,R.y-1.640))*3200.)*step(.14,R.z)*.18+smoothstep(.078,.090,q.x)*step(1.60,R.y)*.5; a*=mix(vec3(1.),vec3(1.08,.84,.80),min(red,1.)); c=flesh(a,n,V,ao,sh);
  #elif PART == 7
    float e=hatEdge(R)-R.y; if(e<-.006) discard; vec3 h=texture2D(tHair,U).rgb; float lod=clamp(fwidth(U.x)*256.,0.,1.); if(h.r<mix(.42,.25,lod)) discard; if(dot(n,V)<0.) n=normalize(n-V*dot(n,V)*1.3); vec3 dx=dFdx(P),dy=dFdy(P); float a1=dFdx(U.y),a2=dFdy(U.y); vec3 Tn=dx*a1+dy*a2; Tn-=n*dot(n,Tn); Tn=normalize(Tn+vec3(0.,-1e-6,0.));
    vec3 a=cX*(.30+1.35*h.g)*(.62+.75*X.y); ao*=.55+.45*h.g; ao*=mix(.45,1.,smoothstep(0.,.03,e)); vec3 H=normalize(L+V); float th=dot(Tn,H),nl=dot(n,L),s1=pow(max(1.-th*th,0.),70.),s2=pow(max(1.-(th+.12)*(th+.12),0.),18.); c=a*(skyIn(n)*ao+bounce(n)*ao*.7+sunC*SK*max((nl+.3)/1.3,0.)*sh*ao)+sunC*max(nl*.6+.4,0.)*sh*ao*(vec3(.020)*s1+a*.35*s2);
  #else
    vec2 e=(U-.5)*2.; float r=length(e-vec2(0.,-.02)); vec3 a=mix(vec3(.62,.58,.55),vec3(.10,.045,.018)*(.7+.8*texture2D(noi,e*.7).a),(1.-smoothstep(.46,.50,r))); a=mix(a,vec3(.004),(1.-smoothstep(.18,.21,r))); a*=mix(.25,1.,(1.-smoothstep(.25,.75,e.y+.1)))*.9; c=hard(a,n,V,.6,sh,.8,.03);
  #endif
    gl_FragColor=vec4(safe(c),1.); }`;
const SVS = `attribute float part; varying vec3 P,N; varying vec2 q; varying float K; uniform vec2 uBend; void main(){ vec3 p=position; float z=p.z; p.y+=(z>0.?uBend.x:uBend.y)*z*z; vec4 w=modelMatrix*vec4(p,1.); vec3 n=normal; n=normalize(n-vec3(0.,0.,1.)*2.*(z>0.?uBend.x:uBend.y)*z*n.y); P=w.xyz; N=mat3(modelMatrix)*n; q=uv; K=part; gl_Position=projectionMatrix*viewMatrix*w; }`;
export class Skier {
  /** clothes, skin and hair are all there before he is first seen */
  static async load() { const [c, skin, hair] = await Promise.all([Skier.C || import('./clothes.js'), Skier.skin || picture(SKIN), Skier.hair || picture(HAIR)]); Skier.C = c; Skier.skin = skin; Skier.hair = hair; }
  constructor(u) {
    this.m = BONES.map(() => new T.Matrix4()); this.dq = Array.from({ length: N * 2 }, () => new T.Vector4(0, 0, 0, 1)); this.g = new T.Group(); const c = k => ({ value: new T.Color(WEAR[k]) }); this.u = { ...u, dq: { value: this.dq }, thA: { value: [V(), V()] }, thB: { value: [V(), V()] }, uFront: { value: V(0, 0, 1) }, uUp: { value: 0 }, tSkin: { value: Skier.skin || grey(220, 219, 219) }, tHair: { value: Skier.hair || grey(255, 128, 128) }, cA: c('a'), cB: c('b'), cC: c('c'), cH: c('h'), cS: c('s'), cX: c('x'), cL: { value: new T.Color().setRGB(...WEAR.l) } };
    const H = this.hi = Object.fromEntries(Object.entries(Skier.C.HI).map(([k, p]) => [k, geo(p)])); H.head = some(geo(PARTS.body), (x, y) => y > 1.43 && Math.abs(x) < .125); H.hair = some(geo(PARTS.hair), (x, y) => y < 1.745); H.eyes = geo(PARTS.eyes);
    const dep = [5, 7, 9].map(i => new T.ShaderMaterial({ uniforms: this.u, vertexShader: SKINNED, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', defines: { PART: i }, side: T.DoubleSide })); this.parts = {}; ['jacket', 'pants', 'gloves', 'boots', 'hat', 'gog', 'head', 'hair', 'eyes'].forEach((k, i) => { const m = this.parts[k] = new T.Mesh(H[k], new T.ShaderMaterial({ uniforms: this.u, vertexShader: SKINNED, fragmentShader: FS, defines: { PART: i }, side: T.DoubleSide })); m.frustumCulled = false; m.userData.depth = dep[i === 5 ? 0 : i === 7 ? 1 : 2]; this.g.add(m); });
    // skis and poles
    this.bend = { value: new T.Vector2() }; this.tex = { value: null }; this.skis = [0, 1].map(i => { const q = new T.Group(), b = { value: new T.Vector2() }, su = { ...u, uBend: b, t: this.tex }, mat = new T.ShaderMaterial({ uniforms: su, vertexShader: SVS, side: T.DoubleSide, fragmentShader: `varying vec3 P,N; varying vec2 q; varying float K; uniform sampler2D t; ${LIB}${SOLID_FS} void main(){ vec3 V=normalize(cameraPosition-P),n=normalize(N); if(dot(n,V)<0.) n=-n; vec3 a; float g; if(K<.5){ a=texture2D(t,q).rgb; a*=a; g=.42; } else if(K<1.5){ a=vec3(.018); g=.35; } else { a=vec3(.6); g=.85; } float d=min(q.y,1.-q.y); float dust=smoothstep(.55,.9,texture2D(noi,P.xz*.0+q*vec2(1.3,7.)).a+(.2-d)*.6)*step(K,.5)*.55; vec3 c=solid(P,n,V,a,vec4(g,0.,1.,0.),shade(P,n,.0010)); c=mix(c,vec3(.9)*(skyIn(n)+sunC*SK*max(dot(n,L),0.)),dust); gl_FragColor=vec4(safe(c),1.); }` }), m = new T.Mesh(skiGeo('switchback'), mat); m.userData.depth = new T.ShaderMaterial({ uniforms: su, vertexShader: SVS, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide }); m.frustumCulled = false; q.add(m); q.ski = m; q.bend = b.value; q.matrixAutoUpdate = false; this.g.add(q); return q; });
    const K = new Kit(); for (const [m, z, c_, t] of BINDING) { const s = Math.sin(t), k = Math.cos(t); K.box(V(m[0], m[1] + .021, m[2]), V(z[0] / 2, 0, 0), V(0, k * z[1] / 2, s * z[1] / 2), V(0, -s * z[2] / 2, k * z[2] / 2), c_, c_ > 0x800000 ? .8 : .3, 0, .8); } const bg = K.geo(), bm = solidMat(u), dp = new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' }); for (const s of this.skis) { const m = new T.Mesh(bg, bm); m.frustumCulled = false; m.userData.depth = dp; s.add(m); }
    const Q = new Kit(); Q.tube([V(0, .035, 0), V(0, .02, 0), V(0, -.10, 0), V(0, -.115, 0)], [.014, .019, .016, .010], 0x16181b, .2, 0, 10); Q.tube([V(0, -.11, 0), V(0, -.55, 0), V(0, -1.05, 0)], [.0085, .0078, .0060], 0xc8cdd2, .7, 0, 8); Q.tube([V(0, -.34, 0), V(0, -.52, 0)], .0088, 0xd8472c, .4, 0, 8); Q.tube([V(0, -1.00, 0), V(0, -1.012, 0)], [.050, .046], 0x1a1c20, .2, 0, 14); Q.tube([V(0, -1.05, 0), V(0, -1.085, 0)], [.006, .002], 0x8d9399, .7, 0, 6); const pg = Q.geo(); this.poles = [0, 1].map(() => { const m = new T.Mesh(pg, bm); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.depth = dp; this.g.add(m); return m; }); this.tris = Object.values(H).reduce((a, g) => a + g.index.count / 3, 0);
  }
  equip(ski, top) { if (this.sk !== ski) { this.sk = ski; for (const s of this.skis) s.ski.geometry = skiGeo(ski); } const k = ski + top; if (this.tk !== k) { this.tk = k; this.tex.value?.dispose(); const t = new T.CanvasTexture(topPicture(ski, top)); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; this.tex.value = t; } this.L = (SKIS[ski] || SKIS.switchback).L; }
  detail(low) { if (this.low === low) return; this.low = low; if (low && !this.lo) this.lo = Object.fromEntries(Object.entries(Skier.C.LO).map(([k, p]) => [k, geo(p)])); for (const k in this.parts) this.parts[k].geometry = (low && this.lo[k]) || this.hi[k]; }
  /** the bones to the picture, and where the thighs are, so that the jacket lies over them */
  sync() { Surfer.prototype.sync.call(this); ['L', 'R'].forEach((s, i) => { this.u.thA.value[i].copy(this.at('hi' + s, 'hi' + s)); this.u.thB.value[i].copy(this.at('kn' + s, 'kn' + s)); }); this.u.uFront.value.set(0, 0, 1).transformDirection(this.m[0]); }
  /** ski i: place of its middle (on the base), forwards, up, and how much its tip and tail bend */
  ski(i, p, f, up, bt = 0, bl = 0) { const s = this.skis[i], z = f.clone().normalize(), x = new T.Vector3().crossVectors(up, z).normalize(), y = new T.Vector3().crossVectors(z, x); s.matrix.makeBasis(x, y, z).setPosition(p); s.matrixWorldNeedsUpdate = true; s.bend.set(bt, bl); }
  pole(i, hand, dir) { const m = this.poles[i], y = dir.clone().normalize().negate(), x = Math.abs(y.z) > .9 ? V(1, 0, 0) : V(0, 0, 1), a = new T.Vector3().crossVectors(y, x).normalize(), b = new T.Vector3().crossVectors(a, y); m.matrix.makeBasis(a, y, b).setPosition(hand); m.matrixWorldNeedsUpdate = true; }
}
for (const k of ['bone', 'at', 'front', 'reach', 'trunk', 'shoulders', 'pose']) Skier.prototype[k] = Surfer.prototype[k];
void cl;
