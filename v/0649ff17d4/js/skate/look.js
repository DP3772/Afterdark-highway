// Light, sky and one simple material for the whole skating game: plain colours, soft light, real shadows, haze with distance.
import * as T from 'three';
import { drawLook } from '../surf/look.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), C = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255].map(x => x ** 2.2);
/** the day: hour, then sun, sky light, ground light, high sky, low sky, haze, sun strength, night */
const DAY = [
  [0, 0x8ea4d8, 0x3c4b7c, 0x262b46, 0x0b1230, 0x2a3358, 0x27304f, .30, 1], [5, 0x8ea4d8, 0x41507f, 0x282d48, 0x101a3c, 0x3f4570, 0x3a4164, .28, 1],
  [6.4, 0xffb58a, 0x76799c, 0x4a4148, 0x4c6594, 0xf2b9a0, 0xc79c9c, 1.0, .45], [8, 0xffdcb4, 0x92a6c2, 0x6c6258, 0x5f93c6, 0xf3dcc6, 0xd6cdc6, 1.95, 0], [12.5, 0xfff2dd, 0xa3bbd4, 0x7f7667, 0x5b9bd4, 0xd6e6ee, 0xcfdce2, 2.15, 0],
  [16.5, 0xffe1b0, 0x9cadc4, 0x7d6e5c, 0x5e97cb, 0xf0dfc4, 0xdfd2c0, 2.4, 0], [18.2, 0xffb873, 0x8b8fae, 0x6e564c, 0x5a7fb4, 0xf8c795, 0xe3b492, 2.0, .12], [19.3, 0xff8d68, 0x6c6a94, 0x4a3b48, 0x3d4f88, 0xf0957c, 0xa9788a, .95, .6], [20.4, 0x9da3dc, 0x4a5386, 0x30314e, 0x172350, 0x5c5688, 0x444a74, .34, .95], [24, 0x8ea4d8, 0x3c4b7c, 0x262b46, 0x0b1230, 0x2a3358, 0x27304f, .30, 1]];
export const U = { sunD: { value: new T.Vector3(-.5, .7, .5) }, sunC: { value: new T.Color() }, skyC: { value: new T.Color() }, gndC: { value: new T.Color() }, topC: { value: new T.Color() }, lowC: { value: new T.Color() }, hazC: { value: new T.Color() }, night: { value: 0 }, time: { value: 0 }, sm: { value: null }, sM: { value: new T.Matrix4() }, spx: { value: 1 / 1536 }, shK: { value: 1 }, lamp: { value: new T.Vector4(24, 8, -1.75, 4.6) }, lampC: { value: new T.Color(1, .72, .42) }, wide: { value: 1 }, sgn: { value: null }, hero: { value: new T.Vector3() } };
export function setHour(h) {
  h = ((h % 24) + 24) % 24; let i = 0; while (DAY[i + 1][0] < h) i++; const a = DAY[i], b = DAY[i + 1], u = (h - a[0]) / (b[0] - a[0]), k = u * u * (3 - 2 * u), m = n => { const p = C(a[n]), q = C(b[n]); return p.map((x, j) => x + (q[j] - x) * k); }, s = a[7] + (b[7] - a[7]) * k;
  U.sunC.value.setRGB(...m(1).map(x => x * s)); U.skyC.value.setRGB(...m(2)); U.gndC.value.setRGB(...m(3)); U.topC.value.setRGB(...m(4)); U.lowC.value.setRGB(...m(5)); U.hazC.value.setRGB(...m(6)); U.night.value = a[8] + (b[8] - a[8]) * k;
  // the sun crosses from behind the skater to in front of him; at night the moon stands high behind the camera
  const day = h > 5.9 && h < 19.9, t = cl((h - 6) / 13.8, 0, 1), e = Math.sin(Math.PI * t), v = U.sunD.value; if (day) v.set(-Math.cos(Math.PI * t) * .85, .16 + .80 * e, .30 + .30 * e); else v.set(-.35, .8, .5); v.normalize();
}
export const NOISE = `float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }`;
export const LIGHT = `uniform vec3 sunD,sunC,skyC,gndC,topC,lowC,hazC,lampC; uniform float night,time,spx,shK; uniform sampler2D sm; uniform mat4 sM; uniform vec4 lamp; uniform vec3 hero;
 float shade(vec3 p,vec3 n){ if(shK<.5) return 1.; vec4 q=sM*vec4(p+n*.03,1.); vec3 s=q.xyz*.5+.5; if(any(lessThan(s.xy,vec2(.003)))||any(greaterThan(s.xy,vec2(.997)))||s.z>1.) return 1.; float b=0.; for(int i=0;i<9;i++){ vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*spx*1.25; b+=step(s.z-.0009,texture2D(sm,s.xy+o).r); } vec2 e=smoothstep(vec2(0.),vec2(.06),min(s.xy,1.-s.xy)); return mix(1.,b/9.,e.x*e.y); }
 vec3 lampL(vec3 p,vec3 n){ if(night<.05) return vec3(0.); float x=p.x-lamp.y; vec3 L=vec3(lamp.y+floor(x/lamp.x+.5)*lamp.x,lamp.w,lamp.z)-p; float d=dot(L,L); vec3 l=lampC*(.35+.65*max(dot(n,L)/sqrt(d),0.))*9./(6.+d*1.1)*smoothstep(170.,20.,d); vec3 H=hero+vec3(-1.2,2.6,3.4)-p; float e=dot(H,H); l+=vec3(1.,.90,.78)*(.25+.75*max(dot(n,H)/sqrt(e),0.))*7./(7.+e*.9)*smoothstep(90.,10.,e)*.95; return l*night; }
 vec3 haze(vec3 c,vec3 p){ float d=max(0.,-p.z-9.),k=1.-exp(-d*.0088); vec3 h=mix(hazC,lowC,.35); return mix(c,h,k*(.90-.25*night)); }`;
const VS = `attribute vec4 col,mt; varying vec3 vP,vN,vL; varying vec4 vC; flat varying vec4 vM; uniform float swayK;
 void main(){ vec3 p=position; vL=position; vN=mat3(modelMatrix)*normal; vC=col; vM=floor(mt*255.+.5); vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
// what a surface is made of: 0 plain, 1 paving, 2 brick, 3 asphalt, 4 window, 5 leaves, 6 sign, 7 lamp glass, 8 boards or shutters, 9 water, 10 metal, 11 grass, 12 car paint, 13 stone blocks
const FS = `varying vec3 vP,vN,vL; varying vec4 vC; flat varying vec4 vM; uniform sampler2D sgn; ${NOISE} ${LIGHT}
 float ln(float x,float w,float f){ float d=abs(fract(x+.5)-.5); return 1.-smoothstep(w,w+f,d); }
 void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); vec3 a=vC.rgb*vC.rgb*(.6+.4*vC.rgb); float ao=vC.a,sp=.0,gl=8.; vec3 em=vec3(0.); int m=int(vM.x); float rnd=vM.y/255.; vec2 q=abs(vN.y)>.7?vL.xz:abs(vN.x)>.7?vL.zy:vL.xy; vec2 fw=fwidth(q); float ff=max(fw.x,fw.y); float n=n2(q*1.7+rnd*9.); 
  if(m==1){ vec2 g=q*1.1; float l=max(ln(g.x,.006,fw.x*1.2),ln(g.y,.006,fw.y*1.2))*smoothstep(.25,.02,ff); vec2 id=floor(g+.5); a*=.93+.10*h2(id)+.07*(n-.5); a*=1.-.30*l; }
  else if(m==2){ vec2 g=q*vec2(4.4,13.); g.x+=.5*floor(mod(g.y+.5,2.)); float f=smoothstep(.055,.014,ff); float l=max(ln(g.x,.03,fw.x*5.),ln(g.y,.07,fw.y*14.)); a*=1.+f*(.22*(h2(floor(g+.5))-.5)); a=mix(a,a*1.35+.02,l*f*.45); a*=.92+.16*n; }
  else if(m==3){ a*=.88+.16*n+.10*(n2(q*26.)-.5)*smoothstep(.03,.005,ff); sp=.10; gl=14.; }
  else if(m==4){ float lit=step(rnd,.42)*step(.2,night); vec3 R=reflect(-V,N); float up=clamp(R.y*1.6+.25+(n2(vL.xy*.33+rnd*30.)-.5)*.5,0.,1.); vec3 sky=mix(lowC,topC,up); float fr=.30+.6*pow(1.-max(dot(N,V),0.),3.); a=vec3(.012,.016,.022)+a*.03; em=sky*fr*(1.-.35*night); vec2 u=vC.xy; vec3 warm=mix(vec3(1.,.62,.28),vec3(1.,.82,.55),fract(rnd*7.3)); float low=smoothstep(.0,.9,vC.y); em+=warm*warm*lit*night*(.30+.30*n)*(1.-.45*low); float cur=step(.75,fract(rnd*13.7))*smoothstep(.45,.5,vC.y); a=mix(a,vec3(.42,.40,.36),cur*.8); }
  else if(m==5){ float ed=dot(N,V); if(ed<.42&&n2(vP.xy*11.+rnd)<.62-ed*1.2) discard; float g=n2(q*7.+rnd*20.); a*=.72+.55*g; a=mix(a,a*vec3(1.25,1.15,.6),.4*n); }
  else if(m==6){ vec4 s=texture2D(sgn,vec2(vC.x,vC.y)); a=s.rgb*s.rgb; ao=1.; em=a*night*.85*vC.z; }
  else if(m==7){ em=mix(vec3(.05),lampC*3.2,night); }
  else if(m==8){ float g=q.y*9.; a*=1.-.35*ln(g,.05,fw.y*9.)*smoothstep(.09,.03,ff); a*=.95+.1*n; }
  else if(m==9){ vec3 R=reflect(-V,normalize(N+vec3(n2(q*2.+time*.5)-.5,0.,n2(q*2.3-time*.4)-.5)*.18)); a*=.25; em=mix(lowC,topC,clamp(R.y,0.,1.))*.6; }
  else if(m==10){ sp=.55; gl=38.; a*=.92+.1*n; }
  else if(m==11){ a*=.70+.6*n2(q*vec2(9.,14.)); }
  else if(m==12){ vec3 R=reflect(-V,N); sp=.8; gl=90.; em=mix(lowC*.55,topC,clamp(R.y*1.5+.1,0.,1.))*(.05+.40*pow(1.-max(dot(N,V),0.),4.))*step(-.2,R.y); }
  else if(m==13){ vec2 g=q*vec2(1.05,2.1); g.x+=.5*floor(mod(g.y+.5,2.)); float l=max(ln(g.x,.008,fw.x*1.4),ln(g.y,.016,fw.y*2.4))*smoothstep(.3,.04,ff); a*=.94+.09*h2(floor(g+.5))+.08*(n-.5); a*=1.-.22*l; sp=.05; }
  else if(m==14){ vec2 g=q/vec2(1.6,3.1)+rnd*7.; vec2 id=floor(g),f=fract(g); float far_=smoothstep(.5,.12,ff); float w=step(.22,f.x)*step(f.x,.80)*step(.25,f.y)*step(f.y,.80); float k=h2(id+rnd); a=mix(a,a*.45+lowC*.10,w*far_*.8); em=mix(vec3(1.,.66,.34),vec3(1.,.86,.62),k)*w*step(.60,k)*night*.55*max(far_,.35); }
  else a*=.96+.08*n;
  float s=shade(m==5?vP+sunD*.45:vP,N),nl=dot(N,sunD); vec3 c=a*(sunC*max(nl,0.)*s*.80+mix(gndC*.62,skyC,.5+.5*N.y)*ao*1.02+lampL(vP,N)*ao); if(m==5) c+=a*sunC*max(-nl,0.)*.30; vec3 Hh=normalize(V+sunD); c+=sunC*s*sp*pow(max(dot(N,Hh),0.),gl)*step(0.,nl); c+=em; c=haze(c,vP); gl_FragColor=vec4(clamp(c,0.,20.),1.); }`;
export function mats() { const u = { ...U, swayK: { value: 0 } }; return new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS }); }
const depth = new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide });
/** the sky, drawn behind everything */
export function sky() {
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...U, iv: { value: new T.Matrix4() }, cx: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 v; uniform float cx; ${NOISE} ${LIGHT} uniform mat4 iv; void main(){ vec4 a=iv*vec4(v,1.,1.); vec3 d=normalize(a.xyz/a.w-cameraPosition); float h=clamp(d.y*3.1+.04,0.,1.); vec3 c=mix(lowC,topC,pow(h,.62)); vec2 p=vec2(d.x*3.2+cx*.0016,d.y*13.); float f=n2(p*1.3)*.55+n2(p*3.1+4.)*.28+n2(p*6.7)*.17; float k=smoothstep(.50,.78,f)*smoothstep(.0,.10,d.y)*smoothstep(.55,.15,d.y); c=mix(c,mix(lowC*1.15,vec3(1.)*dot(lowC,vec3(.5)),.35)+sunC*.10,k*.55*(1.-.7*night)); float g=max(dot(normalize(vec3(d.x,d.y,-abs(d.z))),normalize(vec3(sunD.x,sunD.y*.55,-.8))),0.); c+=sunC*(pow(g,60.)*.12+pow(g,8.)*.05)*(1.-night); vec2 st=d.xy*190.+cx*.02; float s=h2(floor(st)); c+=vec3(.8,.85,1.)*step(.991,s)*smoothstep(.35,.0,length(fract(st)-.5))*night*smoothstep(.02,.2,d.y)*.8; gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.renderOrder = -10; m.onBeforeRender = (r, s, cam) => { m.material.uniforms.iv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); m.material.uniforms.cx.value = cam.position.x; }; return m;
}
export class Shadow {
  constructor(n = 1536) { this.n = n; this.rt = new T.WebGLRenderTarget(n, n, { depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType) }); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 80); U.sm.value = this.rt.depthTexture; U.spx.value = 1 / n; }
  draw(R, scene, hide, x, y, w = 15, people = []) {
    const c = this.cam, d = U.sunD.value; c.left = -w; c.right = w; c.top = 8.5; c.bottom = -8.5; c.position.set(x, y, -3).addScaledVector(d, 40); c.up.set(0, 1, 0); c.lookAt(x, y, -3); c.updateMatrixWorld(); // steps of a whole dot, so edges do not swim
    c.updateProjectionMatrix(); U.sM.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse); const st = 2 / this.n; const p0 = new T.Vector4(0, 0, 0, 1).applyMatrix4(U.sM.value); const dx = Math.round(p0.x / st) * st - p0.x, dy = Math.round(p0.y / st) * st - p0.y; c.projectionMatrix.elements[12] += dx; c.projectionMatrix.elements[13] += dy; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); U.sM.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse);
    hide = [...hide, ...people.map(p => p.mesh)]; hide.forEach(m => { m.wasV = m.visible; m.visible = false; }); scene.overrideMaterial = depth; const t = U.sm.value; U.sm.value = null; R.setRenderTarget(this.rt); R.clear(); R.render(scene, c); scene.overrideMaterial = null; /* people bend, so they bring a shadow shape of their own */ const ac = R.autoClear; R.autoClear = false; for (const p of people) if (p.h) R.render(p.cast, c); R.autoClear = ac; U.sm.value = t; hide.forEach(m => { m.visible = m.wasV; });
  }
}
export const picture = (P, scene, cam, o = {}) => drawLook(P, scene, cam, { sky: { expo: 1.02 }, sat: .90, bloom: .05 + .10 * U.night.value, time: U.time.value, ...o });
