// Snow: how it takes the light, the ground in strips that get finer near you, the ramps with their cut edges, and the marks skis leave.
import * as T from 'three';
import { SKYUV } from '../surf/sky.js';
import { ground, ramp, slope, mid, wide, rolled, noise, near, SHAPES, LEN } from './run.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
/** everything that is lit in this game shares these */
export const uniforms = (sky, noi) => ({ env: { value: sky.envRT.texture }, L: { value: sky.L }, sunC: { value: sky.sunC }, noi: { value: noi }, uTime: { value: 0 }, uFog: { value: .00007 }, uFogC: { value: new T.Color(.55, .85, 1.45) }, uDet: { value: 2 }, sA: { value: null }, sB: { value: null }, mA: { value: new T.Matrix4() }, mB: { value: new T.Matrix4() }, uShade: { value: 1 }, uHero: { value: new T.Vector3() } });
export const LIB = `
#define SK .50
  precision highp float; precision highp sampler2D; uniform sampler2D env,noi,sA,sB; uniform mat4 mA,mB; uniform vec3 L,sunC,uFogC,uHero; uniform float uTime,uFog,uDet,uShade; ${SKYUV}
  float h1(vec2 p){ p=fract(p*vec2(.1031,.1137)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y); }
  float tap(sampler2D t,vec3 s,float r,float n){ float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,o=0.; vec2 d=vec2(cos(a),sin(a))*r; for(float i=0.;i<n;i++){ o+=step(s.z,texture2D(t,s.xy+d).r); d=vec2(-d.y*1.12-d.x*.2,d.x*1.12-d.y*.2); } return o/n; }
  /* shadows: a sharp map around the skier, a wide one for the trees */
  float shade(vec3 p,vec3 n,float bias){ if(uShade<.5) return 1.; vec3 a=(mA*vec4(p+n*.05,1.)).xyz*.5+.5; vec2 e=abs(a.xy-.5); float k=max(e.x,e.y),o=1.; vec3 b=(mB*vec4(p+n*.25,1.)).xyz*.5+.5; vec2 f=abs(b.xy-.5); float m=max(f.x,f.y); if(m<.495) o=mix(tap(sB,vec3(b.xy,b.z-.0006),.0011,6.),1.,smoothstep(.42,.49,m)); if(k<.495) o=min(o,mix(tap(sA,vec3(a.xy,a.z-bias),.0007,8.),1.,smoothstep(.42,.49,k))); return o; }
  vec3 airy(vec3 c,vec3 P){ vec3 d=P-cameraPosition; float D=length(d); d/=D; float k=uFog*D; vec3 t=exp(-k*uFogC); vec3 s=textureLod(env,skyUV(normalize(vec3(d.x,max(d.y,0.)+.035,d.z))),3.5).rgb; return c*t+s*(1.-t)*.92; }
  vec3 skyIn(vec3 N){ vec3 I=textureLod(env,vec2(.5,.72),8.).rgb; return (textureLod(env,skyUV(normalize(vec3(N.x,.5*N.y+.45,N.z))),6.).rgb*.6+I*.4)*(.55+.5*(N.y*.5+.5))*.78; }
  /* white ground throws light back up at everything that stands on it */
  vec3 bounce(vec3 N){ vec3 I=textureLod(env,vec2(.5,.72),8.).rgb; return (I*.55+sunC*max(L.y,0.)*.22)*(.5-.5*N.y)*.85; }
  /* glints: tiny mirrors lying every way; each spot of snow keeps its own, so they flash as you move */
  float glint(vec2 p,vec3 V,float D){ float lv=max(0.,floor(log2(max(D,1.)*.62))),c=96./exp2(lv); vec2 q=p*c,i=floor(q),f=fract(q)-.5; float a=h1(i+lv*7.),b=h1(i*1.7+3.1+lv),g=h1(i*.63+11.); vec3 m=normalize(vec3((a-.5)*1.5,1.,(b-.5)*1.5)); float s=dot(normalize(V+L),m); return smoothstep(.9965,.9995,s)*smoothstep(.5,.1,length(f-(vec2(g,a)-.5)*.3))*step(.35,g)*smoothstep(85.,25.,D); }
  /* snow: white, a little see-through (shadows glow blue, edges soften), shiny towards the sun */
  vec3 snowLit(vec3 P,vec3 N,vec3 G,vec3 V,float D,float sh,float ao,float wet){ float nl=dot(N,L),gd=dot(G,L); float d=max((nl+.10)/1.10,0.)*smoothstep(-.12,.08,gd); vec3 a=vec3(.90,.925,.95); vec3 c=a*(skyIn(N)*ao*.92+bounce(N)*.8); vec3 bleed=vec3(.02,.045,.075)*smoothstep(-.35,.1,nl)*(1.-d); c+=a*sunC*SK*(d*sh+bleed*(.4+.6*sh)); vec3 H=normalize(V+L); float fr=pow(1.-max(dot(V,N),0.),4.); float f=pow(max(dot(N,H),0.),mix(18.,90.,wet))*mix(.10,.55,wet)+pow(max(dot(-V,L),0.),6.)*.10; c+=sunC*f*sh*step(0.,gd+.05)*(.35+fr); c+=sunC*glint(P.xz,V,D)*sh*1.8*smoothstep(0.,.2,nl); return c; }`;
export const VSW = `varying vec3 P,N; varying vec4 M; attribute vec4 mt; void main(){ vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; N=mat3(modelMatrix)*normal; M=mt; gl_Position=projectionMatrix*viewMatrix*w; }`;
/** small shapes in the snow: rolled ribs on the prepared slope, wind ripples and dimples elsewhere, and old tracks */
export const SKIN = `
  float groove(float x,float w){ float a=abs(x); return -exp(-a*a/(w*w))+.55*exp(-pow((a-w*1.9)/(w*.8),2.)); }
  vec3 skin(vec3 P,vec3 N,float roll,float D,float fx,out float dark){ vec2 p=P.xz; vec4 a=texture2D(noi,p*.021),b=texture2D(noi,p*.083+.3),c=texture2D(noi,p*.39+.7); float nr=smoothstep(60.,8.,D); vec4 e0=texture2D(noi,p*.0047+.11); vec2 g=(e0.rg-.5)*.20+(a.rg-.5)*.26+(b.rg-.5)*.34+(c.rg-.5)*.40*nr; dark=(a.a-.5)*.05+(b.a-.5)*.05; 
    vec2 r=vec2(0.); float fw=max(fwidth(p.x),.001); float rib=sin(p.x*34.)*.26*smoothstep(.09,.025,fw); float ps=abs(fract(p.x/5.2+.5)-.5)*5.2; rib+=(-smoothstep(.16,.0,ps)*sign(fract(p.x/5.2+.5)-.5))*.35*smoothstep(.5,.08,fw); r.x=rib*(.72+.5*b.b)*(1.-smoothstep(.62,.8,b.a)*.8); r+=(b.rg-.5)*.07+(c.rg-.5)*.13*nr; g=mix(g,r,roll);
    /* tracks of those who came before */
    float t=0.; for(float i=0.;i<4.;i++){ float q=(i+.5)*1.7; float x=fx-(sin(P.z*(.021+.007*i)+q*3.)*(4.+2.*i)+sin(P.z*(.13+.03*i)+q)*1.5+(i-1.5)*5.); float k=smoothstep(.45,.58,texture2D(noi,vec2(P.z*.0021,q*.37)).a)*smoothstep(.10,.03,fw); if(abs(x)<.6&&k>0.){ float e=.01,w=.055; float h0=groove(abs(x)-.17,w),h2=groove(abs(x+e)-.17,w); g.x+=(h0-h2)/e*.028*k; dark+=max(-h0,0.)*.10*k; } }
    return normalize(N+vec3(g.x,0.,g.y)); }`;
const FS = `varying vec3 P,N; varying vec4 M; ${LIB}${SKIN}
  void main(){ vec3 V=cameraPosition-P; float D=length(V); V/=D; vec3 G=normalize(N); float dk; vec3 n=skin(P,G,M.x,D,M.w,dk); float sh=shade(P,G,.0011); vec3 c=snowLit(P,n,G,V,D,sh,M.y*(1.-dk),0.);
    /* rock shows where it is too steep for snow to lie */
    float st=1.-smoothstep(.50,.66,G.y+(texture2D(noi,P.xz*.19+P.y*.13).a-.5)*.22); if(st>.01){ vec4 a=texture2D(noi,vec2(P.x*.23,P.y*.31)),b=texture2D(noi,vec2(P.x*.9+P.z*.4,P.y*1.3)); vec3 k=mix(vec3(.10,.095,.09),vec3(.30,.285,.265),a.a*.7+b.a*.4)*(.6+.6*b.b); vec3 m=normalize(G+vec3(b.r-.5,a.g-.5,b.g-.5)*.9); c=mix(c,k*(skyIn(m)*M.y+bounce(m)+sunC*SK*max(dot(m,L),0.)*sh),st); }
    gl_FragColor=vec4(safe(airy(c,P)),1.); }`;
// ---------- the ground ----------
export const CH = 32, HALF = 150;
const DS = (() => { const r = [0]; let d = 0; while (d < HALF) { d += d < 15 ? .5 : d < 26 ? .75 : d < 45 ? 1.6 : d < 80 ? 4 : 10; r.push(d); } while ((r.length - 1) % 4) r.push(r.at(-1) + 10); return [...r.slice(1).reverse().map(x => -x), ...r]; })();
const LOD = [[.5, 1], [1, 1], [2, 2], [4, 4], [8, 4]];
function strip(i, l) {
  const [ds, k] = LOD[l], cols = DS.filter((_, j) => j % k === 0), w = cols.length, n = CH / ds, H = [], g = new T.BufferGeometry(), N = (n + 1) * w, tot = N + w * 2, p = new Float32Array(tot * 3), q = new Float32Array(tot * 3), m = new Float32Array(tot * 4), s0 = i * CH;
  for (let r = -1; r <= n + 1; r++) { const s = s0 + r * ds, row = new Float32Array(w), x0 = mid(s); for (let c = 0; c < w; c++) row[c] = ground(x0 + cols[c], s, 0); H.push(row); }
  for (let r = 0; r <= n; r++) { const s = s0 + r * ds, x0 = mid(s), bx = (mid(s + .5) - mid(s - .5)), ro = rolled(s), wd = wide(s), A = H[r], B = H[r + 1], C = H[r + 2]; for (let c = 0; c < w; c++) { const o = r * w + c, a = Math.max(0, c - 1), b = Math.min(w - 1, c + 1), dx = (B[b] - B[a]) / (cols[b] - cols[a]), dy = (C[c] - A[c]) / (2 * ds) - dx * bx, ln = 1 / Math.hypot(dx, 1, dy), d = Math.abs(cols[c]); p[o * 3] = x0 + cols[c]; p[o * 3 + 1] = B[c]; p[o * 3 + 2] = -s; q[o * 3] = -dx * ln; q[o * 3 + 1] = ln; q[o * 3 + 2] = dy * ln; const lap = ((B[a] + B[b]) * .5 - B[c]) * .9 + ((A[c] + C[c]) * .5 - B[c]) * .9 / Math.max(1, ds); m[o * 4] = ro * (1 - sm((d - wd + 1.5) / 3)); m[o * 4 + 1] = cl(1 - lap * .55, .55, 1); m[o * 4 + 2] = 0; m[o * 4 + 3] = cols[c]; } }
  // a hem hangs down at both ends, so strips of different fineness never show a gap
  for (const [r, o0] of [[0, N], [n, N + w]]) for (let c = 0; c < w; c++) { const a = r * w + c, o = o0 + c; for (let j = 0; j < 3; j++) { p[o * 3 + j] = p[a * 3 + j]; q[o * 3 + j] = q[a * 3 + j]; } p[o * 3 + 1] -= 1.4; for (let j = 0; j < 4; j++) m[o * 4 + j] = m[a * 4 + j]; }
  const ix = new Uint32Array(((w - 1) * n + (w - 1) * 2) * 6); let t = 0; const quad = (a, b, c, d) => { ix[t++] = a; ix[t++] = b; ix[t++] = c; ix[t++] = b; ix[t++] = d; ix[t++] = c; }; for (let r = 0; r < n; r++) for (let c = 0; c < w - 1; c++) { const a = r * w + c; quad(a, a + 1, a + w, a + w + 1); } for (let c = 0; c < w - 1; c++) { quad(N + c, N + c + 1, c, c + 1); const a = n * w + c; quad(a, a + 1, N + w + c, N + w + c + 1); }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('mt', new T.BufferAttribute(m, 4)); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
}
/** the sides of a ramp are cut straight; its lip and edges are marked with blue dye, as on real jumps */
const RFS = `varying vec3 P,N; varying vec4 M; ${LIB}
  void main(){ vec3 V=cameraPosition-P; float D=length(V); V/=D; vec3 G=normalize(N); vec4 a=texture2D(noi,P.xz*.19),b=texture2D(noi,vec2(P.x+P.z*.3,P.y+P.z*.5)*.53); float top=step(M.z,.5); float fw=max(fwidth(P.x),.001); vec3 n=normalize(G+(top>.5?vec3(sin(P.x*34.)*.20*smoothstep(.09,.025,fw)+(a.r-.5)*.1,0.,(a.g-.5)*.1):vec3(0.,(b.r-.5)*.55,(b.g-.5)*.55)));
    float sh=shade(P,G,.0011); vec3 c=snowLit(P,n,G,V,D,sh,M.w,top*.25); float e=max(fwidth(M.x),.004),f=max(fwidth(M.y),.004); float grain=.55+.9*texture2D(noi,P.xz*1.3).a; float ln=(smoothstep(.05+e,.05,abs(M.x-.09))+smoothstep(.045+f,.045,abs(M.y-.14))*.9+smoothstep(.035+e,.035,abs(M.x-1.7))*.8)*top; /* M.x metres to the lip, M.y metres to the side */ c=mix(c,c*vec3(.06,.26,.80),clamp(ln*grain,0.,1.)*.88); gl_FragColor=vec4(safe(airy(c,P)),1.); }`;
function rampGeo() {
  const p = [], q = [], m = [], ix = []; for (const f of SHAPES) { if (f.k !== 'kick') continue; const nu = Math.ceil(f.L / .4), nv = 6, w = f.W * .5, y = (v, u) => slope(f.x + v, f.s - f.L + u) + ramp(f, u) + .012, pt = (v, u, drop = 0) => [f.x + v, y(v, u) - drop, -(f.s - f.L + u)], tri = (A, B, C, N_, M_) => { const o = p.length / 3; [A, B, C].forEach((a, i) => { p.push(...a); q.push(...N_[i]); m.push(...M_[i]); }); ix.push(o, o + 1, o + 2); };
    const nrm = (v, u) => { const e = .1, a = (y(v + e, u) - y(v - e, u)) / (2 * e), b = (y(v, Math.min(u + e, f.L)) - y(v, u - e)) / (Math.min(u + e, f.L) - u + e), l = 1 / Math.hypot(a, 1, b); return [-a * l, l, b * l]; }, mm = (v, u) => [f.L - u, w - Math.abs(v), 0, 1];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u0 = f.L * i / nu, u1 = f.L * (i + 1) / nu, v0 = -w + f.W * j / nv, v1 = -w + f.W * (j + 1) / nv, Q = [[v0, u0], [v1, u0], [v0, u1], [v1, u1]], A = Q.map(([v, u]) => pt(v, u)), N_ = Q.map(([v, u]) => nrm(v, u)), M_ = Q.map(([v, u]) => mm(v, u)); tri(A[0], A[1], A[2], [N_[0], N_[1], N_[2]], [M_[0], M_[1], M_[2]]); tri(A[1], A[3], A[2], [N_[1], N_[3], N_[2]], [M_[1], M_[3], M_[2]]); }
    for (const sd of [-1, 1]) for (let i = 0; i < nu; i++) { const u0 = f.L * i / nu, u1 = f.L * (i + 1) / nu, n = [sd * .97, .22, 0], lo = u => ramp(f, u) * .6 + .5, out = u => .10 * ramp(f, u), A = pt(sd * w, u0), B = pt(sd * w, u1), C = pt(sd * (w + out(u0)), u0, lo(u0)), E = pt(sd * (w + out(u1)), u1, lo(u1)), M0 = [9, 9, 1, .95], M1 = [9, 9, 1, .55]; if (sd > 0) { tri(A, C, B, [n, n, n], [M0, M1, M0]); tri(C, E, B, [n, n, n], [M1, M1, M0]); } else { tri(A, B, C, [n, n, n], [M0, M0, M1]); tri(C, B, E, [n, n, n], [M1, M0, M1]); } }
    for (let j = 0; j < nv; j++) { const v0 = -w + f.W * j / nv, v1 = -w + f.W * (j + 1) / nv, n = [0, .1, -.995], A = pt(v0, f.L), B = pt(v1, f.L), C = pt(v0, f.L, f.H), E = pt(v1, f.L, f.H); C[2] += .3; E[2] += .3; C[2] -= .3; E[2] -= .3; const M0 = [9, 9, 1, .9], M1 = [9, 9, 1, .5]; tri(A, B, C, [n, n, n], [M0, M0, M1]); tri(B, E, C, [n, n, n], [M0, M1, M1]); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('mt', new T.Float32BufferAttribute(m, 4)); g.setIndex(ix); return g;
}
export const DEPTH = new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide });
export class Snow {
  constructor(u) { this.u = u; this.g = new T.Group(); this.mat = new T.ShaderMaterial({ uniforms: u, vertexShader: VSW, fragmentShader: FS }); this.have = new Map(); this.low = 0; this.ramps = new T.Mesh(rampGeo(), new T.ShaderMaterial({ uniforms: u, vertexShader: VSW, fragmentShader: RFS })); this.ramps.frustumCulled = false; this.ramps.userData.depth = DEPTH; this.g.add(this.ramps); this.max = Math.ceil((LEN + 90) / CH); this.tracks = new Tracks(u); this.g.add(this.tracks.mesh); }
  /** keeps the strips around s ready. all = build everything now; otherwise one new strip a frame */
  place(s, all) {
    const c = s / CH, want = []; for (let i = -3; i < this.max; i++) { const d = i + .5 - c; if (d < -1.6) { const h = this.have.get(i); if (h) { h.mesh.visible = false; } continue; } const a = d < 1.3 ? 0 : d < 3.4 ? 1 : d < 7.5 ? 2 : d < 16 ? 3 : 4; want.push([i, Math.min(4, a + (a < 2 ? this.low : 0)), d]); }
    let made = 0; for (const [i, l, d] of want) { let h = this.have.get(i); if (!h) { h = { lod: -1, mesh: new T.Mesh(undefined, this.mat), old: {} }; h.mesh.frustumCulled = true; this.g.add(h.mesh); this.have.set(i, h); } h.mesh.visible = true; if (h.lod === l) continue; if (!h.old[l]) { if (!all && made >= 1 && h.lod >= 0) continue; h.old[l] = strip(i, l); h.old[l].computeBoundingSphere(); made++; } h.mesh.geometry = h.old[l]; h.lod = l; if (l <= 1) h.mesh.userData.depth = DEPTH; else delete h.mesh.userData.depth; void d; }
    // finest strips far behind are let go
    for (const [i, h] of this.have) if (Math.abs(i - c) > 9) for (const k of ['0', '1']) if (h.old[k] && h.lod !== +k) { h.old[k].dispose(); delete h.old[k]; }
  }
  get tris() { let n = 0; for (const h of this.have.values()) if (h.mesh.visible && h.mesh.geometry.index) n += h.mesh.geometry.index.count / 3; return n; }
}
// ---------- the marks of your own skis ----------
const TN = 260;
/** two ribbons that lie on the snow and are shaded as grooves with a raised edge */
export class Tracks {
  constructor(u) {
    this.n = 0; this.sets = [0, 1].map(() => ({ last: null, i: 0, on: 0 })); const N = TN * 2 * 4, g = this.g = new T.BufferGeometry(); this.p = new Float32Array(N * 3); this.q = new Float32Array(N * 3); this.m = new Float32Array(N * 4); g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(this.q, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('mt', new T.BufferAttribute(this.m, 4).setUsage(T.DynamicDrawUsage)); const ix = []; for (let k = 0; k < TN * 2; k++) { const o = k * 4; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } g.setIndex(ix);
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader: VSW, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: T.DoubleSide, transparent: true, depthWrite: false, fragmentShader: `varying vec3 P,N; varying vec4 M; ${LIB}
      void main(){ vec3 V=cameraPosition-P; float D=length(V); V/=D; vec3 G=normalize(N); float x=M.x,a=abs(x); float n=texture2D(noi,P.xz*1.1).a-.5; float w=.42+n*.10; float in_=1.-smoothstep(w-.10,w+.02,a); float sl=sign(x)*(smoothstep(w-.16,w,a)*(1.-smoothstep(w,w+.12,a))*1.5-smoothstep(w+.05,w+.25,a)*(1.-smoothstep(w+.25,.98,a))*.7); vec3 S=normalize(cross(vec3(M.y,0.,M.z),vec3(0.,1.,0.))); vec3 m=normalize(G-S*sl*.9+vec3(n*.3,0.,n*.2)); float sh=shade(P,G,.0016); vec3 c=snowLit(P,m,G,V,D,sh,1.-.30*in_,.25*in_); float al=(1.-smoothstep(.80,1.,a+n*.2))*M.w; gl_FragColor=vec4(safe(airy(c,P)),al); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  clear() { this.m.fill(0); this.g.attributes.mt.needsUpdate = true; for (const s of this.sets) s.last = null; }
  /** ski k (0, 1) passes over x, s; w = how wide it presses, 0 = in the air */
  put(k, x, s, w) {
    const S = this.sets[k]; if (!w) { S.last = null; return; } const L = S.last, y = ground(x, s, 1) + .006; if (!L) { S.last = { x, s, y, w, e: null, f: 0 }; return; } const dx = x - L.x, ds = s - L.s, l = Math.hypot(dx, ds); if (l < .22) return; const tx = dx / l, tz = -ds / l, nx = -tz, nz = tx, o = (k * TN + S.i++ % TN) * 4, ed = (X, Z, h) => { const px = X, ps = -Z; return [px, ground(px, ps, 1) + .012 + h * 0, Z]; };
    const A = L.e || [ed(L.x - nx * L.w, -L.s - nz * L.w, 0), ed(L.x + nx * L.w, -L.s + nz * L.w, 0)], B = [ed(x - nx * w, -s - nz * w, 0), ed(x + nx * w, -s + nz * w, 0)]; const e = .2, gx = (ground(x + e, s) - ground(x - e, s)) / (2 * e), gs = (ground(x, s + e) - ground(x, s - e)) / (2 * e), q = 1 / Math.hypot(gx, 1, gs); [A[0], A[1], B[0], B[1]].forEach((v, j) => { this.p.set(v, (o + j) * 3); this.q.set([-gx * q, q, gs * q], (o + j) * 3); this.m.set([j % 2 ? 1 : -1, tx, tz, j < 2 ? L.f : 1], (o + j) * 4); }); S.last = { x, s, y, w, e: B, f: 1 }; this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = this.g.attributes.mt.needsUpdate = true;
  }
}
void near; void noise;
