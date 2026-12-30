// The surfer: a body modelled in Blender (surfer-hi.js, and a lighter one for slow phones), moved by its skeleton.
// Feet stay planted on the board; hips, back, arms and head follow the forces of the ride.
import * as T from 'three';
import { light, LIT } from './solid.js';
import { BONES, REST, BOX, EYE, PARTS, SKIN, HAIR } from './surfer-hi.js';
const V = (x, y, z) => new T.Vector3(x, y, z), cl = (x, a, b) => Math.min(b, Math.max(a, x)), ID = Object.fromEntries(BONES.map((b, i) => [b, i])), J = Object.fromEntries(Object.entries(REST).map(([k, v]) => [k, V(...v)])), N = BONES.length;
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
/** a packed part: each number stored channel by channel */
function geo(p) {
  const n = p.n, raw = bytes(p.d).buffer, g = new T.BufferGeometry(); let at = 0; const take = (A, c, out = c) => { const s = new A(raw.slice(at, at += n * c * A.BYTES_PER_ELEMENT)), o = new A(n * out); for (let k = 0; k < c; k++) for (let i = 0; i < n; i++) o[i * out + k] = s[k * n + i]; return new T.BufferAttribute(o, out, true); };
  g.setAttribute('position', take(Uint16Array, 3, 4)); g.setAttribute('uv', take(Uint16Array, 2)); g.setAttribute('normal', take(Int8Array, 3, 4)); const bi = take(Uint8Array, 4); bi.normalized = false; g.setAttribute('bi', bi); g.setAttribute('bw', take(Uint8Array, 4)); g.setAttribute('ex', take(Uint8Array, 3, 4));
  const t = new Uint16Array(bytes(p.i).buffer), m = t.length / 3, ix = new Uint16Array(t.length); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) ix[i * 3 + k] = t[k * m + i]; g.setIndex(new T.BufferAttribute(ix, 1)); return g;
}
const grey = (r, g, b, a = 255) => { const t = new T.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
function picture(u, b64, wrap) { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; t.wrapS = t.wrapT = wrap || T.ClampToEdgeWrapping; u.value.dispose(); u.value = t; }; im.src = 'data:image/webp;base64,' + b64; }
/** clothes: shorts colours, or a wetsuit (suit 1 = short arms and legs, 2 = full) with its stripe */
export const LOOKS = { trunks: { shorts: 0x10283f, panel: 0x1f6f86, band: 0xe0a93a, suit: 0 }, spring: { band: 0x2c7f9f, suit: 1 }, full: { band: 0xb8432f, suit: 2 } };
const VS = `attribute vec4 bi,bw,ex; uniform vec4 dq[${N * 2}]; uniform float uSuit; varying vec3 vN,vP,vR; varying vec2 vU; varying vec4 vX;
  void main(){ vec3 P=position.xyz*${BOX[1].toFixed(1)}+vec3(${BOX[0].map(x => x.toFixed(4)).join(',')}), n0=normalize(normal.xyz); vR=P; vU=uv; vX=ex;
    #if PART == 0
      if(uSuit<.5) P-=n0*.022*ex.y; else P+=n0*.0035;
    #endif
    ivec4 b=ivec4(bi)*2; vec4 q0=dq[b.x],r=q0*bw.x,d=dq[b.x+1]*bw.x; for(int k=1;k<4;k++){ int i=k==1?b.y:k==2?b.z:b.w; float w=k==1?bw.y:k==2?bw.z:bw.w; if(w>0.){ w*=dot(q0,dq[i])<0.?-1.:1.; r+=dq[i]*w; d+=dq[i+1]*w; } } float l=1./length(r); r*=l; d*=l;
    vec3 p=P+2.*cross(r.xyz,cross(r.xyz,P)+r.w*P)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz)); vN=n0+2.*cross(r.xyz,cross(r.xyz,n0)+r.w*n0); vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const v3 = v => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`, dirOf = (a, b) => b.clone().sub(a).normalize();
const FS = `varying vec3 vN,vP,vR; varying vec2 vU; varying vec4 vX; uniform sampler2D tSkin,tHair,noi; uniform vec3 cSkin,cHair,cShort,cPanel,uBand; uniform float uSuit; ${LIT}
  void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP),c; float ao=vX.x;
  #if PART == 0
    vec3 t=texture2D(tSkin,vec2(vU.x,1.-vU.y)).rgb; vec3 a=cSkin*t*t*1.35; vec3 R=vec3(abs(vR.x),vR.yz); a=mix(a,cHair*.55,smoothstep(.012,.035,R.y-1.60-(R.z+.08)*.95)); /* the scalp is as dark as the hair */ float n=texture2D(noi,vR.xy*3.1+vR.z).a;
    float d=1.; if(uSuit>1.5) d=min(min(R.y-.118,1.508+R.z*.35-R.y),-dot(R-${v3(J.wrL)},${v3(dirOf(J.elL, J.wrL))})-.022); else if(uSuit>.5) d=min(min(R.y-.60,1.508+R.z*.35-R.y),-dot(R-${v3(J.elL)},${v3(dirOf(J.shL, J.elL))})-.10); else d=-1.; if(R.y>1.52) d=-1.;
    float suit=smoothstep(-.0012,.0012,d); float wet=.35+.65*smoothstep(.35,.7,n);
    vec3 s=lit(a,N,V,mix(.60,.44,wet),.030,ao,.14); float nl=dot(N,L); vec3 bleed=max((nl+vec3(.42,.16,.08))/vec3(1.42,1.16,1.08),0.)-max((nl+.12)/1.12,0.); s+=a*sunC*uSv*.15*max(bleed,-.02)*(.5+.5*ao); s+=a*vec3(.9,.22,.10)*sunC*uSv*.035*pow(clamp(1.-dot(N,V),0.,1.),2.)*max(dot(-V,L)*.5+.5,0.);
    if(suit>0.){ float arm=smoothstep(.17,.20,R.x)*step(1.02,R.y), side=(1.-smoothstep(.0,.006,abs(R.z+.012+.02*sin(R.y*9.))-.026))*(1.-arm)*step(.72,R.y); vec3 k=mix(vec3(.016,.017,.019),vec3(.026,.028,.032),n*.6); k=mix(k,uBand*.55,side*.85); float seam=(1.-smoothstep(.0015,.0035,abs(abs(R.z+.012+.02*sin(R.y*9.))-.029)))*(1.-arm)+(1.-smoothstep(.0015,.0035,abs(R.y-1.03)))+(1.-smoothstep(.0015,.0035,abs(R.x-.185)))*step(1.2,R.y)+(1.-smoothstep(.002,.004,abs(d-.012))); k*=1.-.55*min(seam,1.); vec3 w=lit(k,N,V,mix(.62,.42,wet*.6),.045,ao,.05); s=mix(s,w,suit); }
    c=s;
  #elif PART == 1
    if(!gl_FrontFacing){ N=-N; ao*=.45; } float y=vR.y, az=vU.x; vec3 a=cShort; float p=(1.-smoothstep(.0,.004,abs(az-.5)-.085-.03*(vU.y-.3))); a=mix(a,cPanel,p); a=mix(a,uBand,(1.-smoothstep(.001,.0035,abs(abs(az-.5)-.095-.03*(vU.y-.3))))*.9); a=mix(a,cShort*1.5,smoothstep(.93,.95,vU.y)*.4); float w=texture2D(noi,vec2(az*5.,vU.y*3.)).b; a*=.86+.28*w; c=lit(a,N,V,.66,.035,ao,.10)+a*sunC*uSv*.05*pow(clamp(1.-dot(N,V),0.,1.),3.);
  #elif PART == 2
    vec3 h=texture2D(tHair,vU).rgb; float lod=clamp(fwidth(vU.x)*256.,0.,1.); if(h.r<mix(.42,.25,lod)) discard; if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.3); vec3 dx=dFdx(vP),dy=dFdy(vP); float a1=dFdx(vU.y),a2=dFdy(vU.y); vec3 Tn=dx*dFdy(vU.x)*0.+dx*a1+dy*a2; Tn-=N*dot(N,Tn); Tn=normalize(Tn+vec3(0.,-1e-6,0.));
    vec3 a=cHair*(.30+1.35*h.g)*(.62+.75*vX.y); vec3 H=normalize(L+V); float th=dot(Tn,H), s1=pow(max(1.-th*th,0.),70.), s2=pow(max(1.-(th+.12)*(th+.12),0.),18.); c=lit(a,N,V,.95,.012,vX.x*(.55+.45*h.g),.30); c+=sunC*uSv*max(dot(N,L)*.6+.4,0.)*vX.x*(vec3(.030)*s1+a*.35*s2); c+=a*sunC*uSv*.25*pow(max(dot(-V,L),0.),4.);
  #else
    vec2 e=(vU-.5)*2.; float r=length(e-vec2(0.,-.02)); vec3 a=mix(vec3(.62,.58,.55),vec3(.10,.045,.018)*(.7+.8*texture2D(noi,e*.7).a),(1.-smoothstep(.46,.50,r))); a=mix(a,vec3(.004),(1.-smoothstep(.18,.21,r))); a*=mix(.25,1.,(1.-smoothstep(.25,.75,e.y+.1)))*.9; c=lit(a,N,V,.08,.04,.55,.2);
  #endif
    gl_FragColor=vec4(safe(c),1.); }`;
const M4 = T.Matrix4, Q = T.Quaternion, UP = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
/** the turn that carries direction a0 to a, and side b0 towards b */
const A1 = new M4(), A2 = new M4(), align = (a0, b0, a, b) => { const f = (m, p, q) => { const z = p.clone().normalize(), x = q.clone().addScaledVector(z, -q.dot(z)); if (x.lengthSq() < 1e-8) x.set(z.y, z.z, z.x).addScaledVector(z, -(z.y * z.x + z.z * z.y + z.x * z.z)); x.normalize(); return m.makeBasis(x, new T.Vector3().crossVectors(z, x), z); }; f(A1, a0, b0); f(A2, a, b); return new Q().setFromRotationMatrix(A2.multiply(A1.transpose())); };
const mul = (a, b) => a.clone().multiply(b), about = (ax, g) => new Q().setFromAxisAngle(ax.clone().normalize(), g), twist = (q, ax) => { const a = ax.clone().normalize(); let g = 2 * Math.atan2(q.x * a.x + q.y * a.y + q.z * a.z, q.w); return Math.atan2(Math.sin(g), Math.cos(g)); }, len = (a, b) => J[a].distanceTo(J[b]);
const LIM = {}; for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, u = dirOf(J['sh' + s], J['el' + s]), f = dirOf(J['el' + s], J['wr' + s]), g = dirOf(J['wr' + s], J['fa' + s]), t = V(J['to' + s].x - J['an' + s].x, 0, J['to' + s].z - J['an' + s].z).normalize(); LIM[s] = { k, u, f, h: u.clone().cross(f).normalize(), g, p: g.clone().cross(J['ka' + s]).multiplyScalar(k).normalize(), hu: dirOf(J['hi' + s], J['kn' + s]), hf: dirOf(J['kn' + s], J['an' + s]), t }; }
const side = (u, f) => new T.Vector3().crossVectors(u, f).normalize(), qa_ = new Q();
/** close to its limit a joint slows down instead of stopping dead */
const soft = (g, m) => { const a = Math.abs(g), k = m * .7; return a < k ? g : Math.sign(g) * (k + (m - k) * (1 - Math.exp(-(a - k) / (m - k)))); };
/** keeps a turn within what a joint can do: q turns a bone away from its straight pose; fw, bk, sd are how far it bends forwards, back and sideways, tw how far it twists (radians) */
const within = (q, fw, bk, sd, tw) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const l = Math.hypot(q.y, q.w), Y = l < 1e-6 ? new Q() : new Q(0, q.y / l, 0, q.w / l), sw = q.clone().multiply(qa_.copy(Y).invert()); if (sw.w < 0) sw.set(-sw.x, -sw.y, -sw.z, -sw.w); let g = 2 * Math.atan2(Y.y, Y.w); g = Math.atan2(Math.sin(g), Math.cos(g)); const a = 2 * Math.acos(cl(sw.w, -1, 1)), n = Math.hypot(sw.x, sw.z); if (n < 1e-6) return new Q().setFromAxisAngle(UP, soft(g, tw)); const x = sw.x / n, z = sw.z / n, m = 1 / Math.hypot(x / (x > 0 ? fw : bk), z / sd); return new Q().setFromAxisAngle(V(x, 0, z), soft(a, m)).multiply(new Q().setFromAxisAngle(UP, soft(g, tw))); };
const L1 = len('shL', 'elL'), L2 = len('elL', 'wrL'), K1 = len('hiL', 'knL'), K2 = len('knL', 'anL'), ANK = J.anL.y - .004;
export class Surfer {
  constructor(sky, noise) {
    this.m = BONES.map(() => new M4()); this.dq = Array.from({ length: N * 2 }, () => new T.Vector4(0, 0, 0, 1)); this.u = { ...light(sky), dq: { value: this.dq }, tSkin: { value: grey(220, 219, 219) }, tHair: { value: grey(255, 128, 128) }, noi: { value: noise }, cSkin: { value: new T.Color() }, cHair: { value: new T.Color() }, cShort: { value: new T.Color() }, cPanel: { value: new T.Color() }, uBand: { value: new T.Color() }, uSuit: { value: 0 } };
    picture(this.u.tSkin, SKIN); picture(this.u.tHair, HAIR); this.mesh = new T.Group(); this.parts = {}; ['body', 'shorts', 'hair', 'eyes'].forEach((n, i) => { const m = this.parts[n] = new T.Mesh(geo(PARTS[n]), new T.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, defines: { PART: i }, side: i === 1 || i === 2 ? T.DoubleSide : T.FrontSide })); m.frustumCulled = false; this.mesh.add(m); }); this.hi = Object.fromEntries(Object.entries(this.parts).map(([k, m]) => [k, m.geometry])); this.tris = Object.values(PARTS).reduce((s, p) => s + p.t, 0); this.dress('trunks');
  }
  /** the lighter body, loaded only when a phone needs it */
  async detail(low) { this.low = low; if (low && !this.lo) { try { const d = await import('./surfer-lo.js'); this.lo = Object.fromEntries(Object.entries(d.PARTS).map(([k, p]) => [k, geo(p)])); } catch { return; } } const g = this.low ? this.lo : this.hi; for (const k in this.parts) this.parts[k].geometry = g[k]; }
  dress(look, skinC = 0xb0764f, hairC = 0x20140c) { const L = LOOKS[look] || LOOKS.trunks, u = this.u; u.cSkin.value.set(skinC); u.cHair.value.set(hairC); if (L.shorts != null) { u.cShort.value.set(L.shorts); u.cPanel.value.set(L.panel); } u.uBand.value.set(L.band); u.uSuit.value = L.suit; this.parts.shorts.visible = !L.suit; }
  /** hands the skeleton to the graphics chip; call once before drawing */
  sync() { const q = new Q(), p = V(0, 0, 0), s = V(0, 0, 0); this.m.forEach((m, i) => { m.decompose(p, q, s); const a = this.dq[i * 2], b = this.dq[i * 2 + 1]; a.set(q.x, q.y, q.z, q.w); b.set(.5 * (p.x * q.w + p.y * q.z - p.z * q.y), .5 * (p.y * q.w + p.z * q.x - p.x * q.z), .5 * (p.z * q.w + p.x * q.y - p.y * q.x), -.5 * (p.x * q.x + p.y * q.y + p.z * q.z)); }); }
  bone(n, at, q) { const r = J[n].clone().applyQuaternion(q); this.m[ID[n]].makeRotationFromQuaternion(q).setPosition(at.x - r.x, at.y - r.y, at.z - r.z); }
  at(n, j) { return J[j].clone().applyMatrix4(this.m[ID[n]]); }
  /** an arm can't reach far behind the back: brings such a hand forward and gives its direction from the shoulder */
  front(hn, sh, cf) { const d = hn.clone().sub(sh), far = d.length() || 1, b = d.dot(cf), m = -.60 * far; if (b < m) { d.addScaledVector(cf, m - b); hn.copy(sh).add(d); } return d.normalize(); }
  /** two-bone reach: returns the middle joint, bending towards `pole`; c moves in if it is out of reach */
  reach(a, c, l1, l2, pole, ease) { const d = c.clone().sub(a); let l = d.length(); const mx = (l1 + l2) * .998; if (ease) { const k = mx * .90; if (l > k) { const g = k + (mx - k) * (1 - Math.exp(-(l - k) / (mx - k))); c.copy(a).addScaledVector(d, g / l); d.copy(c).sub(a); l = g; } } /* an arm slows down before it is straight */ if (l > mx) { c.copy(a).addScaledVector(d, mx / l); d.copy(c).sub(a); l = mx; } const mn = Math.abs(l1 - l2) + .06; if (l < mn) { c.copy(a).addScaledVector(l < 1e-4 ? pole : d.normalize(), mn); d.copy(c).sub(a); l = mn; } d.normalize(); const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 1, 0); return a.clone().addScaledVector(d, x).addScaledVector(p.normalize(), h); }
  /** hips and chest: the back bends and twists only as far as a back can, shared between its joints */
  trunk(t) { const qp = align(UP, X, t.pup, side(t.pup, t.pface)), rel = within(mul(qp.clone().invert(), align(UP, X, t.chestUp, side(t.chestUp, t.chestFace))), 1.35, .42, .52, .82); return { qp, qs: qp.clone().multiply(new Q().slerp(rel, .5)), qc: qp.clone().multiply(rel) }; }
  /** where the shoulders are for these hips and chest, so an arm can be given as a direction and how far it stretches */
  shoulders(t) { const { qp, qs, qc } = this.trunk(t), c = t.pel.clone().add(J.spine.clone().sub(J.pelvis).applyQuaternion(qp)).add(J.chest.clone().sub(J.spine).applyQuaternion(qs)); return { L: J.shL.clone().sub(J.chest).applyQuaternion(qc).add(c), R: J.shR.clone().sub(J.chest).applyQuaternion(qc).add(c) }; }
  /** sets the whole pose from a few targets, all in scene space */
  pose(t) {
    const { headFace, soleUp } = t, { qp, qs, qc } = this.trunk(t), chestUp = V(0, 1, 0).applyQuaternion(qc), cL = V(1, 0, 0).applyQuaternion(qc), pel = t.pel.clone();
    // the hips give way before a foot leaves the board
    const ank = { L: t.footL.clone().addScaledVector(t.soleL || soleUp, ANK), R: t.footR.clone().addScaledVector(t.soleR || soleUp, ANK) }; if (!t.free) for (let i = 0; i < 4; i++) for (const s of ['L', 'R']) { const h = J['hi' + s].clone().sub(J.pelvis).applyQuaternion(qp).add(pel), d = ank[s].clone().sub(h), l = d.length(), mx = (K1 + K2) * .985; if (l > mx) pel.addScaledVector(d, (l - mx) / l); }
    this.bone('pelvis', pel, qp); this.bone('spine', this.at('pelvis', 'spine'), qs); this.bone('chest', this.at('spine', 'chest'), qc);
    const hu = chestUp.clone().multiplyScalar(.45).add(V(0, .55, 0)).normalize(), qh = mul(qc, within(mul(qc.clone().invert(), align(UP, X, t.headUp || hu, side(t.headUp || hu, headFace))), .85, 1.05, .60, 1.25)); this.bone('neck', this.at('chest', 'neck'), qc.clone().slerp(qh, .45)); const hd = this.at('neck', 'head'); this.bone('head', hd, qh); this.headAt = hd.clone().addScaledVector(hu, .07); const cf = new T.Vector3().crossVectors(cL, chestUp).normalize();
    for (const s of ['L', 'R']) {
      const R = LIM[s], k = R.k, hn = t['hand' + s].clone(), sh0 = this.at('chest', 'sh' + s), d = this.front(hn, sh0, cf), lift = cl(d.dot(chestUp) + .45, 0, 1.3) * .30, pro = cl(d.dot(cf), -.4, 1) * .26; const qk = mul(qc, about(Z, lift * k)).multiply(about(UP, -pro * k)); this.bone('clav' + s, this.at('chest', 'clav' + s), qk);
      const sh = this.at('clav' + s, 'sh' + s), pole = t['elbow' + s] || chestUp.clone().multiplyScalar(-1).addScaledVector(cL, .45 * k).addScaledVector(cf, -.40), el = this.reach(sh, hn, L1, L2, pole, 1), u = dirOf(sh, el), f = dirOf(el, hn); let h = u.clone().cross(f); if (h.lengthSq() < 4e-3) h = u.clone().cross(pole).negate(); h.normalize();
      const qx = align(R.u, R.h, u, h), qw = mul(new Q().setFromUnitVectors(R.u.clone().applyQuaternion(qk), u), qk), tw = twist(mul(qw.clone().invert(), qx), R.u); this.bone('sh' + s, sh, mul(qw, about(R.u, tw * .35))); this.bone('sx' + s, sh, mul(qw, about(R.u, tw * .8))); const qe = align(R.f, R.h, f, h); this.bone('el' + s, el, qe);
      const palm = t['palm' + s], fing = t['fing' + s], fl = t['flat' + s] ?? (palm ? 1 : 0); let qr = mul(qe, about(R.f, (t.pron ?? .5) * k)).multiply(about(R.h, .15)); if (palm && fl > .001) qr = qr.slerp(align(R.g, R.p, fing || f, palm), fl); { const g = R.g.clone().applyQuaternion(qr), a = Math.acos(cl(g.dot(f), -1, 1)), b = soft(a, 1.35); if (a > b + 1e-4) qr = about(g.clone().cross(f), a - b).multiply(qr); } const tq = twist(mul(qe.clone().invert(), qr), R.f); this.bone('ex' + s, el, mul(qe, about(R.f, tq * .5))); this.bone('wr' + s, hn, qr);
      const c = t['curl' + s] ?? t.curl ?? .12, qa = mul(qr, about(J['ka' + s], -c * 1.1 * k)); this.bone('fa' + s, this.at('wr' + s, 'fa' + s), qa); this.bone('fb' + s, this.at('fa' + s, 'fb' + s), mul(qa, about(J['kb' + s], -c * 1.3 * k)));
      const hip = this.at('pelvis', 'hi' + s), an = ank[s], kd = t['knee' + s], kn = this.reach(hip, an, K1, K2, kd), a = dirOf(hip, kn), b = dirOf(kn, an), fw = kn.clone().sub(hip.clone().add(an).multiplyScalar(.5)); if (fw.lengthSq() < 1e-4) fw.copy(kd); const qy = align(R.hu, Z, a, fw), qz = mul(new Q().setFromUnitVectors(R.hu.clone().applyQuaternion(qp), a), qp); this.bone('hi' + s, hip, mul(qz, about(R.hu, twist(mul(qz.clone().invert(), qy), R.hu) * .45))); this.bone('hp' + s, hip, qy);
      const qf = align(R.t, UP, t['toe' + s], t['sole' + s] || soleUp), qn = align(R.hf, Z, b, fw); this.bone('kn' + s, kn, qn); this.bone('an' + s, an, qf); this.bone('to' + s, this.at('an' + s, 'to' + s), qf);
    }
  }
}
