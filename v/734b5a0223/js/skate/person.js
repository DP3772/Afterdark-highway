// The skater: a person modelled in Blender, the surfer's body and skeleton in street clothes. Takes the joints found in bones.js and moves the skin, cloth and hair with them.
import * as T from 'three';
import { U, NOISE, LIGHT } from './look.js';
import { BONES, RESTS, joints } from './rests.js';
const N = BONES.length, ID = Object.fromEntries(BONES.map((b, i) => [b, i])), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = (x, a, b) => Math.min(b, Math.max(a, x)), Q = T.Quaternion, M4 = T.Matrix4, UP = V(0, 1, 0), Z = V(0, 0, 1);
/** everyone's own colours */
export const LOOKS = { noel: { skin: 0x9a6846, hair: 0x1c1714, top: 0xd8cdb6, pants: 0x3d4a5c, shoe: 0x2a2b2e, sole: 0xe8e2d4, hat: 0xb0472f }, mara: { skin: 0xd9a785, hair: 0x5a3320, top: 0x3f6b5c, pants: 0xb79f78, shoe: 0xe6e1d6, sole: 0xf3efe5, hat: 0x2b2d33 }, theo: { skin: 0x5b3a28, hair: 0x14110f, top: 0xd59a3a, pants: 0x2b2c31, shoe: 0x9c3b2c, sole: 0xefe9dc, hat: 0x23344f }, iris: { skin: 0xdcb08e, hair: 0x23201f, top: 0x8c4a5c, pants: 0x5e6b52, shoe: 0x2c2d31, sole: 0xe9e4d8, hat: 0xe0d4bd } };
const FILES = { noel: () => import('./people/noel.js'), mara: () => import('./people/mara.js'), theo: () => import('./people/theo.js'), iris: () => import('./people/iris.js') }, HAVE = {};
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
function geo(p) {
  const n = p.n, raw = bytes(p.d).buffer, g = new T.BufferGeometry(); let at = 0; const take = (A, c, out = c) => { const s = new A(raw.slice(at, at += n * c * A.BYTES_PER_ELEMENT)), o = new A(n * out); for (let k = 0; k < c; k++) for (let i = 0; i < n; i++) o[i * out + k] = s[k * n + i]; return new T.BufferAttribute(o, out, true); };
  g.setAttribute('position', take(Uint16Array, 3, 4)); g.setAttribute('uv', take(Uint16Array, 2)); g.setAttribute('normal', take(Int8Array, 3, 4)); const bi = take(Uint8Array, 4); bi.normalized = false; g.setAttribute('bi', bi); g.setAttribute('bw', take(Uint8Array, 4)); g.setAttribute('ex', take(Uint8Array, 3, 4));
  const t = new Uint16Array(bytes(p.i).buffer), m = t.length / 3, ix = new Uint16Array(t.length); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) ix[i * 3 + k] = t[k * m + i]; g.setIndex(new T.BufferAttribute(ix, 1)); return g;
}
/** fetches a skater once; the shapes are kept for the next time */
export const load = who => HAVE[who]?.hi ? Promise.resolve(HAVE[who]) : (HAVE[who] = (FILES[who] || FILES.noel)().then(d => { const m = o => Object.fromEntries(Object.entries(o).map(([k, p]) => [k, geo(p)])), hi = m(d.HI), h = { hi, lo: { ...hi, ...m(d.LO) }, tex: null, n: Object.values(d.HI).reduce((s, p) => s + p.t, 0) }; return new Promise(ok => { const im = new Image(), done = () => ok(HAVE[who] = h); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; h.tex = t; done(); }; im.onerror = done; im.src = 'data:image/webp;base64,' + d.SKIN; }); }, e => { delete HAVE[who]; throw e; }));
const WHITE = new T.DataTexture(new Uint8Array([219, 219, 219, 255]), 1, 1); WHITE.needsUpdate = true;
const ORDER = ['body', 'top', 'pants', 'shoes', 'hat', 'hair', 'hood', 'eyes'];
const VS = `attribute vec4 bi,bw,ex; uniform vec4 dq[${N * 2}]; uniform vec3 thA[2],thB[2],uSway,uF; uniform vec4 yy; uniform float time,uGust,uFold; varying vec3 vN,vP,vR; varying vec2 vU; varying vec4 vX;
  void main(){ vec3 P=position.xyz*2.+vec3(-.75,-.05,-.45), n0=normalize(normal.xyz); vR=P; vU=uv; vX=ex;
    #if PART == 1
      P.y+=uFold*.120*smoothstep(yy.y,yy.x-.05,P.y)*smoothstep(-.15,.05,P.z)*step(abs(P.x),yy.w); /* sitting low, the front of the shirt gathers over the belt */
    #endif
    ivec4 b=ivec4(bi)*2; vec4 q0=dq[b.x],r=q0*bw.x,d=dq[b.x+1]*bw.x; for(int k=1;k<4;k++){ int i=k==1?b.y:k==2?b.z:b.w; float w=k==1?bw.y:k==2?bw.z:bw.w; if(w>0.){ w*=dot(q0,dq[i])<0.?-1.:1.; r+=dq[i]*w; d+=dq[i+1]*w; } } float l=1./length(r); r*=l; d*=l;
    vec3 p=P+2.*cross(r.xyz,cross(r.xyz,P)+r.w*P)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz)); vec3 n=n0+2.*cross(r.xyz,cross(r.xyz,n0)+r.w*n0);
    #if PART == 1
      /* the shirt hangs free below the chest: it swings, flutters, and lies over the thighs */
      float lo=smoothstep(yy.y,yy.x,P.y)*step(abs(P.x),yy.w); p+=uSway*lo*lo+n*sin(time*21.+P.x*26.+P.y*17.)*uGust*lo*step(P.z,.02); for(int i=0;i<2;i++){ vec3 a=thB[i]-thA[i]; float t=clamp(dot(p-thA[i],a)/dot(a,a),0.,1.); vec3 q=p-thA[i]-a*t; float e=length(q),R=mix(mix(.120,.150,smoothstep(-.35,.45,dot(q,uF)/max(e,.001))),.116,smoothstep(.0,.55,t)); p+=q/max(e,.001)*max(R-e,0.)*smoothstep(yy.y,yy.x+.06,P.y)*step(abs(P.x),yy.w); }
    #elif PART == 2
      p-=n*.020*smoothstep(yy.x-.06,yy.x+.05,P.y);
    #endif
    vec4 w=modelMatrix*vec4(p,1.); vN=n; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
    #if PART == 1
      { /* the hem always lies over the trousers */ vec4 q=projectionMatrix*viewMatrix*vec4(w.xyz+normalize(cameraPosition-w.xyz)*(.034*smoothstep(yy.x+.12,yy.x+.03,P.y)+uFold*.11*smoothstep(yy.y+.05,yy.x+.10,P.y))*step(abs(P.x),yy.w),1.); gl_Position.z=q.z/q.w*gl_Position.w; }
    #endif
  }`;
const FS = `varying vec3 vN,vP,vR; varying vec2 vU; varying vec4 vX; uniform sampler2D tSkin; uniform vec3 cA,cB; uniform vec4 yy; uniform float uHood; ${NOISE} ${LIGHT}
  vec3 pal(vec3 c){ return c*c*(.6+.4*c); } float ln(float d,float w){ float f=max(fwidth(d),1e-5); return 1.-smoothstep(w,w+f*1.2,abs(d)); }
  vec3 amb(vec3 N,float ao){ return mix(gndC*.62,skyC,.5+.5*N.y)*ao*1.02+lampL(vP,N)*ao; }
  /* skin lets a little red light through where sun and shade meet; cloth is matt with a soft rim */
  vec3 skin(vec3 a,vec3 N,vec3 V,float ao,float s,float ro){ float nl=dot(N,sunD); vec3 d=max((vec3(nl)+vec3(.34,.14,.08))/vec3(1.34,1.14,1.08),0.); vec3 c=a*(sunC*d*mix(vec3(1.),vec3(1.,.93,.90),1.-s)*s*.80+amb(N,ao)); vec3 H=normalize(V+sunD); float nh=max(dot(N,H),0.),a2=ro*ro*ro*ro,q=nh*nh*(a2-1.)+1.,f=.028+.97*pow(1.-max(dot(V,H),0.),5.); c+=sunC*s*max(nl,0.)*f*min(a2/(3.14*q*q)*.25,3.); float fr=pow(1.-max(dot(N,V),0.),4.); c+=mix(hazC,skyC,.5)*fr*.16*ao; return c; }
  vec3 cloth(vec3 a,vec3 N,vec3 V,float ao,float s,float fuzz){ float nl=dot(N,sunD); vec3 c=a*(sunC*max((nl+.08)/1.08,0.)*s*.82+amb(N,ao)); float fr=pow(1.-max(dot(N,V),0.),3.); return c+(a*.6+.02)*fr*fuzz*(amb(N,ao)+sunC*s*.25*max(nl+.3,0.)); }
  void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP),c; float ao=vX.x; if(dot(N,V)<-.04&&!gl_FrontFacing){ N=-N; ao*=.45; } float s=shade(vP+N*.012,N); vec3 a; float fine=1.-smoothstep(.0009,.0030,length(fwidth(vR)));
  #if PART == 0
    vec3 t=texture2D(tSkin,vec2(vU.x,1.-vU.y)).rgb; a=pal(cA); a=mix(vec3(dot(a,vec3(.3,.59,.11))),a,.80)*.80*t*t*1.35; float sock=step(vR.y,.27); if(sock>.5){ a=vec3(.62,.61,.58)*(.85+.15*sin(atan(vR.z,abs(vR.x)-yy.z)*40.)*fine); c=cloth(a,N,V,ao,s,.4); } else { float n=n2(vR.xy*240.+vR.z*200.); a*=1.+(n-.5)*.10*fine; c=skin(a,N,V,ao,s,.56); }
  #elif PART == 1 || PART == 6
    /* T-shirt or hoodie: soft creases, a sewn hem, ribbed edges on the hoodie, a pocket in front */
    float rim=vX.z*.10; vec2 q=vU*vec2(.6,.7); float k1=n2(vec2(vR.x+vR.z*.8,vR.y)*21.),k2=n2(vec2(vR.x-vR.z,vR.y*1.1)*58.); vec3 t1=normalize(cross(vec3(0.,1.,0.),N)+1e-4),t2=cross(N,t1); N=normalize(N+(t1*(k1-.5)+t2*(n2(vR.yz*19.+4.)-.5))*.16+(t1*(k2-.5))*.07);
    a=pal(cA); float g=(n2(vR.xy*vec2(900.,900.))-.5)*fine; a*=.94+.10*k1+.10*g; float rib=0.,st=0.;
    #if PART == 1
      float neck=step(1.44,.85+q.y),az=atan(vR.z,vR.x); if(uHood>.5){ rib=(1.-smoothstep(.046,.049,rim))*(1.-neck); st=ln(rim-.049,.0012)*(1.-neck); float u=abs(vU.x-.5)*.6,y=.85+q.y; float pk=vX.y*step(u,.145)*(ln(y-1.155,.0013)*step(u,.085)+ln((u-.085)-(1.155-y)*.50,.0013)*step(y,1.155)*step(1.03,y)+ln(u-.145,.0013)*step(y,1.035)); st=max(st,min(pk,1.)*step(.05,rim)); float arm=step(yy.w,abs(vR.x)); a*=1.-rib*.10; a*=1.-rib*.30*(.5+.5*sin(mix(az*78.,(vR.y+vR.z)*900.,arm)))*(1.-smoothstep(.002,.006,length(fwidth(vR)))); }
      else { rib=neck*(1.-smoothstep(.016,.018,rim)); st=max(ln(rim-.018,.0010),ln(rim-.021,.0006)*(1.-neck)); a*=1.-rib*.12; }
    #else
      st=step(.9,vX.y)*ln(vU.y-.40,.006)*.5; if(vX.y<.7){ a=mix(a*1.25,vec3(.75),.65); }
    #endif
    a*=1.-.34*st; c=cloth(a,N,V,ao,s,uHood>.5?.55:.35);
  #elif PART == 2
    float rim=vX.z*.10,y=vU.y*1.1,sd=abs(vU.x-.5); float k1=n2(vec2(vR.x+vR.z*.7,vR.y)*19.),k2=n2(vec2(vR.x-vR.z,vR.y)*64.),k3=n2(vec2((vR.x+vR.z)*420.,vR.y*60.)); vec3 t1=normalize(cross(vec3(0.,1.,0.),N)+1e-4),t2=cross(N,t1); N=normalize(N+(t1*(k1-.5)+t2*(n2(vR.zy*17.)-.5))*.16+t1*(k2-.5)*.08); a=pal(cA); float seam=ln((sd-.25)*.55,.0011),hem=ln(rim-.022,.0011); float wear=smoothstep(.20,.02,abs(y-.62))*smoothstep(.0,.09,vR.z)*.5+smoothstep(.09,.0,abs(y-.47))*smoothstep(.02,.08,vR.z)*.45; a*=.90+.12*k1+.16*(k3-.5)*fine; a=mix(a,a*1.45+.012,wear*(.35+.5*k2)); float u=abs(vR.x)-yy.z; float pk=step(vR.z,-.01)*step(.80,y)*(ln(max(abs(u)-.062,abs(y-.875)-.066),.0011)); a*=1.-.38*min(seam+hem+pk,1.); c=cloth(a,N,V,ao,s,.22);
  #elif PART == 3
    float so=vX.y,u=vU.x,k=n2(vR.xz*90.+vR.y*70.); float f=.25; if(so>.9) a=vec3(.70,.68,.63); else if(so>.4){ a=pal(cB)*(1.-.45*ln(vR.y+.004,.0009))*(.92+.14*k); f=.15; } else { a=pal(cA); float toe=smoothstep(.735,.742,u); a=mix(a,a*1.2+.004,toe); a*=1.-.38*min(ln(u-.738,.003)+ln(u-.752,.003),1.); float tg=step(.42,u)*step(u,.72)*smoothstep(.80,.84,vU.y); a=mix(a,a*.6,tg); a*=.84+.32*k; if(u<.40&&vU.y>.93){ a*=.35; ao*=.5; } } c=cloth(a,N,V,ao,s,f);
  #elif PART == 4
    float k=vX.y; a=pal(cA); float k1=n2(vR.xy*40.+vR.z*33.); vec3 t1=normalize(cross(vec3(0.,1.,0.),N)+1e-4);
    #ifdef KNIT
      float w=sin(vU.x*6.2832*(k>.4?84.:72.)),near_=1.-smoothstep(.10,.55,fwidth(vU.x)*80.); N=normalize(N+t1*w*.35*near_); a*=(.90+.16*k1)*(1.-.30*near_*(.5-.5*w)); if(k>.4) a*=.96; c=cloth(a,N,V,ao,s,.7);
    #else
      a*=.93+.12*k1; if(k<.1){ float p=abs(fract(vU.x*6.)-.5); a*=1.-.35*ln((p-.5)*.1,.0011); a*=1.-.22*ln((p-.44)*.1,.0006)*fine; } else if(k>.9){ a*=vX.z>.5?.55:1.; a*=1.-.20*ln(fract(vU.y*6.)-.5,.03)*fine; } c=cloth(a,N,V,ao,s,.2);
    #endif
  #elif PART == 5
    if(vX.z>.5){ c=cloth(vec3(.02),N,V,ao,s,.3); } else { vec2 h=vec2(vU.x*HF,vU.y*2.6); float h1=n2(h+vec2(n2(h*.31)*1.5,0.)),h2_=n2(h*vec2(2.7,1.3)+9.),lod=1.-smoothstep(.35,1.6,fwidth(h.x)); float edge=vX.y*EDGE; if(edge<.9&&edge<n2(vec2(h.x*3.1,h.y*.6))*.95) discard; vec3 dx=dFdx(vP),dy=dFdy(vP); float a1=dFdx(vU.y),a2=dFdy(vU.y); vec3 Tn=dx*a1+dy*a2; Tn-=N*dot(N,Tn); Tn=normalize(Tn+vec3(0.,-1e-6,0.)); N=normalize(N+cross(N,Tn)*(h1-.5)*.9*lod);
    a=pal(cA); a=mix(vec3(dot(a,vec3(.3,.59,.11))),a,.66)*(1.+(h1-.5)*.9*lod+(h2_-.5)*.5*lod); vec3 H=normalize(V+sunD); float th=dot(Tn,H)+(h1-.5)*.16,nl=dot(N,sunD),s1=pow(max(1.-th*th,0.),60.),s2=pow(max(1.-(th+.12)*(th+.12),0.),14.); c=a*(sunC*max((nl+.25)/1.25,0.)*s*.72+amb(N,ao)); c+=sunC*s*max(nl*.6+.4,0.)*(vec3(.035)*s1+a*.55*s2)*ao; float tb=dot(Tn,normalize(V+vec3(0.,1.,0.))); c+=skyC*(vec3(.02)+a*.3)*pow(max(1.-tb*tb,0.),24.)*ao; }
  #else
    vec2 e=(vU-.5)*2.; float r=length(e-vec2(0.,-.02)); a=mix(vec3(.52,.48,.45),vec3(.07,.033,.015),1.-smoothstep(.46,.50,r)); a=mix(a,vec3(.004),1.-smoothstep(.18,.21,r)); a*=mix(.25,1.,1.-smoothstep(.25,.75,e.y+.1))*.9; c=a*(sunC*max(dot(N,sunD),0.)*s*.8+amb(N,ao)); vec3 R=reflect(-V,N); c+=mix(lowC,topC,clamp(R.y,0.,1.))*.05*smoothstep(.0,.3,R.y);
  #endif
    c=haze(c,vP); gl_FragColor=vec4(clamp(c,0.,20.),1.); }`;
const DEPTH = 'void main(){ gl_FragColor=vec4(1.); }';
const A1 = new M4(), A2 = new M4(), fr = (m, p, q) => { const z = p.clone().normalize(), x = q.clone().addScaledVector(z, -q.dot(z)); if (x.lengthSq() < 1e-8) x.set(z.y, z.z, z.x).addScaledVector(z, -(z.y * z.x + z.z * z.y + z.x * z.z)); x.normalize(); return m.makeBasis(x, V().crossVectors(z, x), z); };
/** the turn that carries direction a0 to a, and side b0 towards b */
const align = (a0, b0, a, b) => { fr(A1, a0, b0); fr(A2, a, b); return new Q().setFromRotationMatrix(A2.multiply(A1.transpose())); }, mul = (a, b) => a.clone().multiply(b), about = (ax, g) => new Q().setFromAxisAngle(ax.clone().normalize(), g), twist = (q, ax) => { const a = ax.clone().normalize(), g = 2 * Math.atan2(q.x * a.x + q.y * a.y + q.z * a.z, q.w); return Math.atan2(Math.sin(g), Math.cos(g)); }, basis = o => new Q().setFromRotationMatrix(A1.makeBasis(o.r, o.u, o.f)), soft = (g, m) => { const a = Math.abs(g), k = m * .7; return a < k ? g : Math.sign(g) * (k + (m - k) * (1 - Math.exp(-(a - k) / (m - k)))); };
export class Person {
  constructor() {
    this.mesh = new T.Group(); this.mesh.name = 'skater'; this.cast = new T.Scene(); this.cg = new T.Group(); this.cast.add(this.cg); this.who = ''; this.low = 0; this.m = BONES.map(() => new M4()); this.dq = Array.from({ length: N * 2 }, () => new T.Vector4(0, 0, 0, 1)); this.v = { dq: { value: this.dq }, thA: { value: [V(), V()] }, thB: { value: [V(), V()] }, uSway: { value: V() }, uF: { value: V(0, 0, 1) }, uGust: { value: 0 }, uFold: { value: 0 }, yy: { value: new T.Vector4(.95, 1.2, .1, .2) } }; this.sw = V(); this.parts = {}; this.shad = {};
    ORDER.forEach((n, i) => { const u = { ...U, ...this.v, tSkin: { value: WHITE }, cA: { value: new T.Vector3(1, 1, 1) }, cB: { value: new T.Vector3(1, 1, 1) }, uHood: { value: 0 } }, mk = (fs, d, side) => { const m = new T.Mesh(undefined, new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, defines: { PART: i, ...d }, side })); m.frustumCulled = false; m.visible = false; return m; }; const m = this.parts[n] = mk(FS, { HF: '170.', EDGE: '16.' }, i && i < 7 ? T.DoubleSide : T.FrontSide); this.mesh.add(m); if (n !== 'eyes') { const c = this.shad[n] = mk(DEPTH, {}, T.DoubleSide); this.cg.add(c); } });
  }
  /** who it is and what they wear; over holds colours chosen instead of their own. Gives a promise when the shapes still have to be fetched */
  look(who, over = {}) { who = LOOKS[who] ? who : 'noel'; this.want = [who, over]; const h = HAVE[who]; if (h?.hi) { this.dress(who, over, h); return null; } return load(who).then(() => { if (this.want[0] === who) this.look(...this.want); }); }
  dress(who, over, h) {
    const o = this.L = { ...LOOKS[who], ...over }, set = (n, k, x) => this.parts[n].material.uniforms[k].value.set((x >> 16 & 255) / 255, (x >> 8 & 255) / 255, (x & 255) / 255); this.who = who; this.h = h; this.J = joints(who); const J = this.J, j = J.J; this.K = null; this.v.yy.value.set(j.pelvis.y - .04, j.chest.y + .03, j.knL.x, j.shL.x * .96); for (const n of ['top', 'hood']) { set(n, 'cA', o.top); this.parts[n].material.uniforms.uHood.value = h.hi.hood ? 1 : 0; } set('pants', 'cA', o.pants); set('shoes', 'cA', o.shoe); set('shoes', 'cB', o.sole); set('hat', 'cA', o.hat); set('hair', 'cA', o.hair); set('body', 'cA', o.skin); this.parts.body.material.uniforms.tSkin.value = h.tex || WHITE;
    const knit = who === 'noel', hm = this.parts.hat.material; if (!!hm.defines.KNIT !== knit) { if (knit) hm.defines.KNIT = 1; else delete hm.defines.KNIT; hm.needsUpdate = true; } const bob = who === 'iris', hr = this.parts.hair.material; if (hr.defines.HF !== (bob ? '210.' : '170.')) { hr.defines.HF = bob ? '210.' : '170.'; hr.defines.EDGE = bob ? '20.' : '16.'; hr.needsUpdate = true; } this.shapes();
  }
  shapes() { const g = this.low ? this.h.lo : this.h.hi; for (const n of ORDER) { const m = this.parts[n]; if (m.visible = !!g[n]) m.geometry = g[n]; const c = this.shad[n]; if (c && (c.visible = !!this.h.lo[n])) c.geometry = this.h.lo[n]; } }
  detail(low) { if (this.low === low) return; this.low = low; if (this.h) this.shapes(); }
  dispose() { for (const m of [...Object.values(this.parts), ...Object.values(this.shad)]) m.material.dispose(); }
  bone(n, at, q) { const r = this.J.J[n].clone().applyQuaternion(q); this.m[ID[n]].makeRotationFromQuaternion(q).setPosition(at.x - r.x, at.y - r.y, at.z - r.z); }
  at(n, j) { return this.J.J[j].clone().applyMatrix4(this.m[ID[n]]); }
  /** k: the joints from bones.js, for this same person */
  wrap(k) {
    if (!this.h) return; const J = this.J, j = J.J, o = k.pel.p, rel = p => p.clone().sub(o), qp = basis(k.pel), qc = basis(k.chest), qh = basis(k.head); this.mesh.position.copy(o); this.cg.position.copy(o); this.mesh.updateMatrixWorld(); this.cg.updateMatrixWorld();
    this.v.uF.value.copy(k.pel.f); this.bone('pelvis', V(), qp); this.bone('spine', rel(k.j1), qp.clone().slerp(qc, .5)); this.bone('chest', rel(k.j2), qc); this.bone('neck', rel(k.neck.p), qc.clone().slerp(qh, .45)); const hd = rel(k.head.p); this.bone('head', hd, qh);
    { const t = k.tail || V(0, -1, 0), a = V(0, -1, 0), q1 = mul(new Q().setFromUnitVectors(a.clone().applyQuaternion(qh), t.clone().normalize()), qh), t2 = t.clone().addScaledVector(UP, -.55).addScaledVector(k.chest.f, -.18).normalize(), q2 = mul(new Q().setFromUnitVectors(a.clone().applyQuaternion(qh), t2), qh); this.bone('tail', this.at('head', 'tail'), q1); this.bone('tail2', this.at('tail', 'tail2'), q2); }
    for (const s of ['L', 'R']) {
      const g = k[s], R = J[s], n = R.k, sh = rel(g.sho), el = rel(g.elb), wr = rel(g.wri), u = el.clone().sub(sh).normalize(), f = wr.clone().sub(el).normalize(); const c0 = rel(g.cla), d0 = j['sh' + s].clone().sub(j['clav' + s]).normalize(), qk = mul(new Q().setFromUnitVectors(d0.applyQuaternion(qc), sh.clone().sub(c0).normalize()), qc); this.bone('clav' + s, c0, qk);
      let h = u.clone().cross(f); if (h.lengthSq() < 4e-3) h = u.clone().cross(g.elbB); h.normalize(); const qx = align(R.u, R.h, u, h), qw = mul(new Q().setFromUnitVectors(R.u.clone().applyQuaternion(qk), u), qk), tw = twist(mul(qw.clone().invert(), qx), R.u); this.bone('sh' + s, sh, mul(qw, about(R.u, tw * .35))); this.bone('sx' + s, sh, mul(qw, about(R.u, tw * .8))); const qe = align(R.f, R.h, f, h); this.bone('el' + s, el, qe);
      let qr = mul(qe, about(R.f, .5 * n)).multiply(about(R.h, .12)); { const w = align(R.g, R.p, g.finger, g.palm), tt = twist(mul(qe.clone().invert(), w), R.f); qr = qr.slerp(mul(mul(qe, about(R.f, soft(tt, 1.45))).multiply(about(R.h, .12)), new Q()), .75); if (g.grip) qr = qr.slerp(w, g.grip); const gg = R.g.clone().applyQuaternion(qr), a = Math.acos(cl(gg.dot(f), -1, 1)), b = soft(a, 1.2); if (a > b + 1e-4) qr = about(gg.clone().cross(f), a - b).multiply(qr); } const tq = twist(mul(qe.clone().invert(), qr), R.f); this.bone('ex' + s, el, mul(qe, about(R.f, tq * .5))); this.bone('wr' + s, wr, qr);
      const cu = (g.curl ?? .45) * .9 + .05, qa = mul(qr, about(j['ka' + s], -cu * 1.1 * n)); this.bone('fa' + s, this.at('wr' + s, 'fa' + s), qa); this.bone('fb' + s, this.at('fa' + s, 'fb' + s), mul(qa, about(j['kb' + s], -cu * 1.3 * n)));
      const hip = rel(g.hip), kn = rel(g.knee), an = rel(g.ank), a = kn.clone().sub(hip).normalize(), b = an.clone().sub(kn).normalize(), fw = g.kneeF, qy = align(R.hu, Z, a, fw), qz = mul(new Q().setFromUnitVectors(R.hu.clone().applyQuaternion(qp), a), qp); this.bone('hi' + s, hip, mul(qz, about(R.hu, twist(mul(qz.clone().invert(), qy), R.hu) * .45))); this.bone('hp' + s, hip, qy); this.bone('kn' + s, kn, align(R.hf, Z, b, fw));
      const qf = align(R.t, UP, g.toe, g.fup); this.bone('an' + s, an, qf); this.bone('to' + s, this.at('an' + s, 'to' + s), mul(qf, about(V().crossVectors(UP, R.t), -Math.atan(g.toeUp || 0)))); const i = s === 'L' ? 0 : 1; if (!i) this.v.uFold.value = 0; this.v.uFold.value = Math.max(this.v.uFold.value, cl((a.dot(k.chest.u) - .15) / .5, 0, 1)); this.v.thA.value[i].copy(hip); this.v.thB.value[i].copy(kn);
    }
    // the shirt and its hem follow a moment late
    const t = U.time.value, K = this.K; if (K && t > K.t && t - K.t < .1) { const dt = t - K.t, v = o.clone().sub(K.o).divideScalar(dt), g = V(cl(-v.x * .0042, -.05, .05), cl(-v.y * .012, -.030, .045), cl(-v.z * .012, -.02, .02)), n = Math.max(1, Math.ceil(dt / .01)), h = dt / n, w = 14; for (let i = 0; i < n; i++) { K.v.addScaledVector(g.clone().sub(this.sw), w * w * h).multiplyScalar(Math.exp(-2 * .45 * w * h)); this.sw.addScaledVector(K.v, h); } this.v.uSway.value.copy(this.sw); this.v.uGust.value += (cl(v.length() / 9, 0, 1.3) * .0045 - this.v.uGust.value) * Math.min(1, dt * 5); K.o.copy(o); K.t = t; } else if (!K || t !== K.t) { this.K = { o: o.clone(), t, v: V() }; this.sw.set(0, 0, 0); }
    this.sync();
  }
  sync() { const q = new Q(), p = V(), s = V(); this.m.forEach((m, i) => { m.decompose(p, q, s); const a = this.dq[i * 2], b = this.dq[i * 2 + 1]; a.set(q.x, q.y, q.z, q.w); b.set(.5 * (p.x * q.w + p.y * q.z - p.z * q.y), .5 * (p.y * q.w + p.z * q.x - p.x * q.z), .5 * (p.z * q.w + p.x * q.y - p.y * q.x), -.5 * (p.x * q.x + p.y * q.y + p.z * q.z)); }); }
}
