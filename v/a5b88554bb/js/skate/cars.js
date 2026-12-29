// Cars on the street: the highway game's own models under the city's light. Some are parked, some drive by and can be held onto.
import * as T from 'three';
import { TYPES, wheel as wheelGeo, sheets, cabins } from './autos.js';
import { LIGHT } from './mats.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), MAX = 14;
const VS = `attribute vec3 aC,iC,aT; attribute vec4 aM; attribute vec2 iL; varying vec3 vP,vN,vC,vL,vV,vT,vG; varying vec4 vM; varying vec2 vI; uniform float uLoop;
void main(){ vec4 w=instanceMatrix*vec4(position,1.); w=modelMatrix*w; vP=w.xyz; mat3 I=mat3(instanceMatrix); vN=I*normal; vG=aM.w>2.5?vec3(floor(fract(dot(iC,vec3(17.1,31.7,53.3)))*8.),0.,0.):normal; vL=position; vC=aM.w>.5&&aM.w<2.?aC*iC:aC; vM=aM; vI=iL; vT=aT; vV=transpose(I)*(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `varying vec3 vP,vN,vC,vL,vV,vT,vG; varying vec4 vM; varying vec2 vI; uniform float uTime,uLoop,uNight; uniform highp sampler2DArray tCar,tC; uniform vec4 uCab[${cabins().length}]; ${LIGHT}
/* what a polished surface mirrors: sky above, the row of houses along the street, the road below */
vec3 mirror(vec3 R,float r){ vec3 c=shine(R,r,.92); float h=.50*abs(R.x)+.05,b=smoothstep(h+.05+r*.4,h-.05-r*.4,R.y)*smoothstep(-.02-r*.3,.03+r*.3,R.y); float a=R.z/max(abs(R.x),.05); float w=.75+.25*step(.35,fract(a*2.3+vP.z*.08))*step(.4,fract(R.y/max(abs(R.x),.05)*5.)); return mix(c,uBounce*(dot(sunC,vec3(.33))*.16*(R.x*L.x<0.?1.:.35)+skyL(vec3(sign(R.x),0.,0.))*.6)*w,b); }
void main(){ vec3 N=normalize(vN),V=cameraPosition-vP; float D=length(V); V/=D; float nl=max(dot(N,L),0.); vec3 q=vec3(vP.xy,mod(vP.z,uLoop)); float sun=nl>0.?still(q+N*.05,nl)*moving(vP+N*.02):0.; float ao=mix(.30,1.,smoothstep(-.05,.75,vP.y+max(N.y,0.)*.8)); vec3 c; vec3 R=reflect(-V,N),H=normalize(V+L); float F=pow(1.-max(dot(N,V),0.),5.); bool paint=vM.w>.5&&vM.w<2.; vec4 A=vec4(0.),B=vec4(0.);
 if(vT.z>-.5){ float l=floor(vT.z+.5)*2.; A=texture(tCar,vec3(vT.xy,l)); B=texture(tCar,vec3(vT.xy,l+1.)); }
 if(paint){ vec3 a=vC; c=lit(a*.92,N,V,.38,.04,ao,sun,.85); c+=a*sunC*pow(max(dot(N,H),0.),26.)*.35*sun; c+=mirror(R,.03)*(.045+.955*F)*ao; c+=sunC*pow(max(dot(N,H),0.),1600.)*5.*sun; }
 else c=lit(vC*(1.-vM.z),N,V,vM.y,.04,ao*(vM.w<.5&&vP.y<.8&&vM.z<.5&&vM.y>.85?.5:1.),sun,.8);
 if(!paint&&vM.z>0.) c=mix(c,(mirror(R,vM.y)*.95+sunC*pow(max(dot(N,H),0.),mix(300.,40.,vM.y))*1.2*sun)*mix(vC,vec3(1.),F)*ao,vM.z);
 if(vM.w>2.5){ vec3 a=texture(tC,vec3((mod(vG.x,8.)+.03+vT.x*.94)*.125,1.-(896.+64.*(1.-vT.y*.96-.02))/1024.,11.)).rgb; a*=a; c=lit(a*.9,N,V,.45,.04,ao,sun,.8); }
 // black trim and rubber, chrome
 if(A.g>.004){ vec3 k=lit(vec3(.017),N,V,.42,.04,ao,sun,.8)+mirror(R,.35)*(.02+.4*F)*ao; c=mix(c,k,A.g); }
 if(A.b>.004) c=mix(c,(mirror(R,.12)*.85+sunC*pow(max(dot(N,H),0.),200.)*sun)*vec3(.86,.87,.88)*ao,A.b);
 if(A.r>.004){ // glass: the seats inside, and the street through the far window
  vec4 K=uCab[int(vT.z+.5)]; vec3 d=normalize(-vV),o=vL; float w=.70; vec3 lo=vec3(-w,K.z-.75,K.x),hi=vec3(w,K.w,K.y),t2=max((lo-o)/d,(hi-o)/d); float t=min(t2.x,min(t2.y,t2.z)); vec3 e=o+d*max(t,0.); float see=0.; if(e.y>K.z+.05&&e.y<K.w-.10){ if(t==t2.x) see=smoothstep(K.x+.35,K.x+.6,e.z)*smoothstep(K.y-.25,K.y-.5,e.z)*step(.06,abs(e.z-K.x-1.40)); else if(t==t2.z) see=smoothstep(.62,.55,abs(e.x)); }
  vec3 in_=vec3(.020,.021,.023)*(1.+2.*max(0.,-d.y)); for(int i=0;i<2;i++){ float z=K.x+(i==0?1.32:2.22),s=(z+.12*0.-o.z)/d.z; if(s>0.&&s<t&&z<K.y-.15){ vec3 h=o+d*s; float y=h.y-K.z; vec2 g=vec2(abs(h.x)-.37,y); float a=max(1.-smoothstep(.235,.245,abs(g.x)),0.)*step(y,.10)+max(0.,1.-smoothstep(.115,.125,length(vec2(g.x*.9,max(abs(y-.21)-.05,0.)))))+step(abs(abs(g.x)-.05),.008)*step(y,.2); if(a>.5){ see=0.; in_=vec3(.052,.050,.047)*(.6+.6*smoothstep(-.3,.25,y)); break; } } }
  vec3 dw=-V; vec3 g=in_*(skyL(vec3(0.,1.,0.))*.8+sunC*.05)+see*mirror(vec3(dw.x,dw.y,dw.z),.12)*vec3(.40,.44,.43); g+=mirror(R,.0)*(.055+.945*F)*1.0; g+=sunC*pow(max(dot(N,H),0.),2600.)*9.*sun; c=mix(c,g,A.r); }
 if(B.r>.004) c*=1.-.90*B.r;
 if(B.g>.004){ bool am=B.b>.5*B.g; vec2 p=vG.z*vG.z>.4?vL.xy:vL.zy; float rib=.5+.5*cos(p.x*420.),rib2=.5+.5*cos(p.y*300.); vec3 k; if(am) k=vec3(.42,.13,.01)*(.35+.65*rib*rib2)+vec3(1.,.36,.02)*vI.y*step(.0,vI.y*vL.x)*(vI.y*vL.x>.01?6.*step(.45,fract(uTime*1.55)):0.);
  else if(vL.z>0.){ float bar=smoothstep(.35,.9,.5+.5*cos(p.y*90.)); k=vec3(.20,.006,.006)*(.35+.4*rib*rib2+.35*bar); k=k*(skyL(N)*.9+sunC*nl*sun*.35)+vec3(1.,.03,.015)*(vI.x*(1.6+3.*bar)+uNight*.8*bar); }
  else { vec2 g=(fract(p*vec2(6.8,6.8)+vec2(.1,.35))-.5)/6.8; float d=length(g),ring=smoothstep(.060,.055,d)*smoothstep(.042,.047,d),len=smoothstep(.043,.040,d); vec3 ch=mirror(normalize(R+vec3(0.,.35*cos(p.y*70.),.3*cos(p.x*50.))),.22); k=mix(ch*.42,ch*.95,ring); k=mix(k,vec3(.05)+ch*.25+vec3(.5)*smoothstep(.022,.0,length(g-vec2(.010,.012)))*sunC*.05,len); k+=vec3(1.,.96,.88)*(.12+uNight*2.5)*(len*.6+smoothstep(.010,.004,abs(g.y+.066))); }
  if(am) k*=skyL(N)+sunC*nl*sun*.4+vI.y; k+=mirror(R,.02)*(.05+.95*F)+sunC*pow(max(dot(N,H),0.),1500.)*4.*sun; c=mix(c,k,B.g); }
 if(vM.x<0.) c+=vC*-vM.x*(.25+uNight*4.);
 gl_FragColor=vec4(safe(haze(c,V,D)),1.); }`;
export class Cars {
  constructor(u, scene, len) {
    this.scene = scene; this.u = { ...u, uLoop: { value: len }, tCar: { value: Cars.sheets ||= sheets() }, uCab: { value: cabins() } }; this.mat = new T.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS }); this.dep = new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide }); this.pools = {}; this.g = new T.Group(); scene.add(this.g); this.list = []; this.len = len;
    this.wh = this.mesh(wheelGeo(1), 60); const bg = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.blob = new T.InstancedMesh(bg, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 v; varying float k; void main(){ v=uv*2.-1.; k=smoothstep(.5,1.,length(instanceMatrix[0].xyz)); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; varying float k; void main(){ vec2 e=mix(vec2(.12,.66),vec2(.62,.80),k),q=max(abs(v)-e,0.)/(1.-e); float a=1.-smoothstep(0.,1.,length(q)); gl_FragColor=vec4(0.,0.,0.,a*mix(.5,.8,k)); }' }), 64); this.blob.frustumCulled = false; this.blob.count = 0; this.blob.renderOrder = 2; this.g.add(this.blob);
  }
  mesh(g, n) { g = g.clone(); g.setAttribute('iC', new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('iL', new T.InstancedBufferAttribute(new Float32Array(n * 2), 2)); const m = new T.InstancedMesh(g, this.mat, n); m.frustumCulled = false; m.count = 0; this.g.add(m); return m; }
  pool(k, hi) { return this.pools[k + hi] ||= this.mesh(hi ? TYPES[k].g() : TYPES[k].lo(), MAX); }
  dispose() { this.scene.remove(this.g); this.g.traverse(o => o.geometry?.dispose()); }
  /** cars: [{x, y?, z, yaw, k, c, roll, brk, sig}], from: camera place */
  draw(cars, cx, cz, me) {
    for (const k in this.pools) this.pools[k].count = 0; this.wh.count = this.blob.count = 0; const M = new T.Matrix4(), W = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), col = this.col ||= new T.Color(), s = new T.Vector3(1, 1, 1), p = new T.Vector3(), R = new T.Matrix4();
    for (const c of cars) { const d = Math.hypot(c.x - cx, c.z - cz); if (d > 330) continue; const hi = d < 17 ? 1 : 0, m = this.pool(c.k, hi), t = TYPES[c.k]; if (m.count >= MAX) continue; const i = m.count++; M.compose(p.set(c.x, 0, c.z), q.setFromAxisAngle(up, c.yaw), s); m.setMatrixAt(i, M); col.set(c.c).toArray(m.geometry.attributes.iC.array, i * 3); m.geometry.attributes.iL.array.set([c.brk || 0, c.sig || 0], i * 2);
      if (hi) for (const [x, y, z, r] of t.wheels) { if (this.wh.count >= 60) break; const a = (c.roll || 0) / r; W.makeRotationX(x < 0 ? a : -a); if (x < 0) W.premultiply(R.makeRotationY(Math.PI)); W.scale(new T.Vector3(1, r, r)); W.setPosition(x, y, z); W.premultiply(M); this.wh.setMatrixAt(this.wh.count++, W); }
      if (this.blob.count < 40) { W.compose(p.set(c.x, .016, c.z), q, new T.Vector3(t.hw * 2.5, 1, t.hl * 2.35)); this.blob.setMatrixAt(this.blob.count++, W); } }
    if (me && me.mode === 'grind') { const g = me.gr, o = g.out; if (g.ledge && o) { W.compose(p.set(me.x - o[0] * .13, me.y + .008, me.z - o[1] * .13), q.setFromAxisAngle(up, -me.a), new T.Vector3(.27, 1, 1.0)); this.blob.setMatrixAt(this.blob.count++, W); } } else if (me && me.mode !== 'down') { const d = Math.max(0, me.y - me.support(me.x, me.z, me.y + .05).h), k = 1 / (1 + d * 3); W.compose(p.set(me.x, me.y - d + .012, me.z), q.setFromAxisAngle(up, -(me.a + me.rot + me.by)), new T.Vector3(.36 * k, 1, 1.0 * k)); this.blob.setMatrixAt(this.blob.count++, W); }
    for (const m of [...Object.values(this.pools), this.wh]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = m.geometry.attributes.iC.needsUpdate = m.geometry.attributes.iL.needsUpdate = true; } this.blob.instanceMatrix.needsUpdate = true;
  }
}
/** traffic: two lanes, one each way. d = -1 drives ahead (-z), 1 comes towards you */
export class Traffic {
  constructor(look, parked, len) { this.look = look; this.len = len; this.parked = parked.map(c => ({ ...c, yaw: c.d > 0 ? Math.PI : 0, t: TYPES[c.k] })); this.on = []; this.id = 0; }
  make(z, d) { const L = this.look, k = L.traffic[Math.random() * L.traffic.length | 0], t = TYPES[k]; if (this.on.some(c => c.d === d && Math.abs(c.z - z) < 13)) return; const c = { k, t, d, x: L.lanes[d < 0 ? 1 : 0], z, yaw: d < 0 ? 0 : Math.PI, v0: 9 + Math.random() * 3.5, roll: 0, brk: 0, sig: 0, c: k === 'taxi' ? L.taxi ?? 0xf0f0ea : L.paint[Math.random() * L.paint.length | 0], id: this.id++, going: 1, stop: 0 }; c.v = c.v0; this.on.push(c); return c; }
  /** me: the skater {x, z, y, speed, held}, held = the car being held */
  update(dt, me, dens = 1) {
    const want = Math.round(9 * dens), z = me.z; if (this.on.length < want && Math.random() < dt * 3) { const d = Math.random() < .55 ? -1 : 1; this.make(z + (Math.random() < .5 || d > 0 ? -1 : 1) * (105 + Math.random() * 60), d); }
    for (let i = this.on.length - 1; i >= 0; i--) { const c = this.on[i], held = me.held === c; let lim = held ? Math.min(19, 13 + me.holdT * .8) : c.v0, gap = 99; for (const o of this.on) if (o !== c && o.d === c.d) { const g = (o.z - c.z) * c.d - o.t.hl - c.t.hl; if (g > 0 && g < gap) { gap = g; } if (g > 0 && g < 9) lim = Math.min(lim, Math.max(0, o.v + (g - 4) * .8)); }
      if (!held && !me.down) { const g = (me.z - c.z) * c.d - c.t.hl, dx = Math.abs(me.x - c.x); if (dx < 1.35 && g > -1 && g < 16 && me.vz * c.d < c.v) lim = Math.min(lim, Math.max(0, me.vz * c.d + (g - 3) * 1.1)); } // it slows for somebody on the road ahead
      const a = cl((lim - c.v) * 1.6, -7.5, held ? 3.4 : 2.2); c.v = Math.max(0, c.v + a * dt); c.brk += ((a < -.9 ? 1 : 0) - c.brk) * Math.min(1, dt * 9); c.z += c.v * c.d * dt; c.roll = (c.roll + c.v * dt) % 6283; if (Math.abs(c.z - z) > 190 && !held) this.on.splice(i, 1); }
  }
  /** everything to draw or bump into near z */
  near(z, r = 200) { const L = this.len, out = this.on.slice(), b = Math.floor((z - r) / L), e = Math.floor((z + r) / L); for (let n = b; n <= e; n++) for (const c of this.parked) { const q = c.z + n * L; if (Math.abs(q - z) < r) out.push({ ...c, z: q, parked: 1 }); } return out; }
}
