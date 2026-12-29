// Road surface, sky, and the places you ride through.
import * as T from 'three';
import { U, LOOP, BEND, LAMP, uber, Geo, scatter, rng, asphalt, canvasTex } from './core.js';
export const HALF = 8.4, LANES = [-5.25, -1.75, 1.75, 5.25];
const NOISE = `float h1(float n){return fract(sin(n)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}`;
const FOGV = 'varying float fd;', FOGF = `varying float fd; uniform vec3 uFog; uniform float uFogD;
vec3 fogit(vec3 c,float k){ float f=fd*uFogD; return mix(uFog*k,c,exp(-f*f)); }`;

// ---------- road ----------
export function makeRoad() {
  const [A, N] = asphalt(1024), rows = 150, pos = [], idx = [];
  for (let i = 0; i <= rows; i++) { const z = 24 - 1500 * (i / rows) ** 2.1; pos.push(-HALF - .5, 0, z, HALF + .5, 0, z); if (i < rows) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const mat = new T.ShaderMaterial({
    uniforms: { ...U, uWrap: { value: new T.Vector2(0, 0) }, tA: { value: A }, tN: { value: N }, mir: { value: null }, paint: { value: new T.Vector2(1, 1) }, res: { value: new T.Vector2(1, 1) }, wet: { value: 1 }, rain: { value: 1 }, amb: { value: new T.Color() }, px: { value: 0 }, line: { value: new T.Color() }, base: { value: new T.Color() }, cars: { value: Array.from({ length: 12 }, () => new T.Vector4(0, 0, 99, 1)) }, carH: { value: new Array(12).fill(0) }, poles: { value: new T.Vector4(0, 1, 0, 0) }, shN: { value: 12 }, polesS: { value: new T.Vector2(0, 0) }, beam: { value: 1 }, tyre2: { value: 1 } },
    vertexShader: `varying vec3 w; ${FOGV} ${BEND} void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; p=viewMatrix*bendW(p,0.); fd=-p.z; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec3 w; ${FOGF} uniform vec4 uBend; uniform sampler2D tA,tN,mir; uniform vec2 res; uniform float wet,rain,px,uTime,beam; uniform vec2 paint; uniform vec3 amb,line,base,uSun,uSunC; uniform vec4 cars[12]; uniform float carH[12]; uniform vec4 poles; uniform vec2 polesS; uniform float shN; uniform float tyre2;
    ${LAMP} ${NOISE}
    vec2 drop(vec2 p,float t){ vec2 i=floor(p),f=fract(p)-.5; float r=h2(i),tt=fract(t*1.4+r*7.); vec2 o=(vec2(h2(i+3.1+floor(t*1.4+r*7.)),h2(i+8.7+floor(t*1.4+r*7.)))-.5)*.5; f-=o; float d=length(f); float a=smoothstep(.06,0.,abs(d-tt*.42))*(1.-tt); return f/max(d,.001)*a; }
    void main(){
      float s=uBend.z-w.z, dist=length(vec2(w.x-px,w.z));
      vec2 p=vec2(w.x,s); vec4 a=texture2D(tA,p/6.), b=texture2D(tA,p.yx/vec2(40.,40.)+.31), m=texture2D(tA,vec2(p.x/24.,p.y/60.)); vec3 n=texture2D(tN,p/6.).rgb*2.-1.;
      float near=exp(-dist*.035);
      vec3 col=base*(.55+.75*a.r)*(.6+.8*b.b); col*=1.-.55*smoothstep(.15,.9,a.g);                        // aggregate, wear, cracks
      float lx=mod(w.x+7.,3.5)-1.75; float tyre=exp(-pow((abs(lx)-.78)/.3,2.)); col*=1.-.28*tyre*(.6+.8*m.b); // polished wheel tracks
      float sw=max(fwidth(s),1e-3); float patchy=step(.78,h2(floor(vec2(w.x/3.5+2.,s/24.)))); col*=1.-.3*patchy*(1.-.6*smoothstep(1.,6.,sw)); // softer far away, so cell edges don't flicker      // resurfaced sections
      float skid=smoothstep(.62,.75,m.r*.5+m.b*.6)*tyre; col*=1.-.45*skid;
      float jt=(1.-smoothstep(.06-sw*.5,.06+sw*.5,abs(mod(s,60.)-30.)))*(1.-smoothstep(.8,3.,sw)); col*=1.-.7*jt;                   // expansion joints
      float wearP=.5+.5*smoothstep(.2,.55,a.r*.55+b.b*.55-a.g*.6), aw=max(fwidth(w.x),.012);
      float lane=0.; for(int i=-1;i<2;i++) lane=max(lane,smoothstep(.075+aw,.075,abs(w.x-float(i)*3.5)));
      float al=max(fwidth(s),.05); float dash=smoothstep(0.,al,mod(s,20.))*smoothstep(8.+al,8.,mod(s,20.)); dash=mix(dash,.4,smoothstep(3.,9.,al));
      float edge=smoothstep(.09+aw,.09,abs(abs(w.x)-7.15)); float mark=max(lane*dash*paint.y,edge*paint.x)*wearP; // paint: how strong each map's edge line and dashes are
      col=mix(col,line*(.8+.3*a.r),mark);
      float pud=smoothstep(.5,.66,m.a*.75+b.a*.4+tyre*.05-abs(w.x)*.002)*(1.-mark*.5); float film=wet*(.55+.45*pud);
      float rough=mix(.62,.05,clamp(film*.45+pud*wet*.6,0.,1.));
      vec2 nn=n.xy*mix(1.,.12,pud*wet)*(.25+near)*(1.-.7*smoothstep(.4,4.,sw)); if(rain>0.&&dist<26.) nn+=(drop(p*3.1,uTime)+drop(p*4.7+9.,uTime+.4))*rain*(.35+pud)*smoothstep(26.,6.,dist);
      vec3 No=normalize(vec3(nn.x*.5,1.,nn.y*.5)), V=normalize(cameraPosition-w);
      col*=mix(1.,.5,wet);
      // shadows cast by the sun: each nearby car (and the rider) darkens the road along the sun's direction, as far as its height makes it (nearest point of the swept footprint, found in box-scaled space); only the sun's light is taken away
      float L=lampAt(w,uBend.z); float ss=1.; vec2 sO=-uSun.xz/max(uSun.y,.12); sO*=min(1.,6./max(length(sO),.001));
      if(dot(uSunC,vec3(.3,.59,.11))>.03) for(int i=0;i<12;i++){ if(float(i)>=shN) break; vec2 o=sO*carH[i]; float ol=length(o); o*=min(1.,9./max(ol,.001)); ol=min(ol,9.); vec2 r=vec2(w.x-cars[i].x,w.z-cars[i].y); float rr=ol+cars[i].w+3.; if(carH[i]<=0.||dot(r,r)>rr*rr) continue; vec2 e=i==0?vec2(.24,.45):cars[i].zw*.9; vec2 on=o/e; float t=clamp(dot(r/e,on)/max(dot(on,on),.001),0.,1.); vec2 q=abs(r-o*t)-e; float dm=length(max(q,0.))+min(max(q.x,q.y),0.); ss*=smoothstep(-.12,.3+.05*ol,dm); }
      vec3 li=amb+uLamp.rgb*L*(.7+nn.x*.5+nn.y*.5)+uSunC*max(dot(No,uSun),0.)*ss;
      // a row of tall poles (both sides at x = +-poles.x, every poles.y metres from polesS.x to polesS.y, poles.z tall): their thin shadows cross the road
      if(poles.z>0.&&shN>11.&&dot(uSunC,vec3(.3,.59,.11))>.03){ vec2 o=sO*poles.z; float ol=length(o), s=mod(uBend.z-w.z,1200.); for(int k=0;k<2;k++){ float bx=k==0?poles.x:-poles.x, t=(w.x-bx)/(abs(o.x)>.01?o.x:.01); float sp=s+t*o.y; if(t>0.&&t<1.&&sp>polesS.x-1.&&sp<polesS.y+1.){ float d=abs(mod(sp-polesS.x+poles.y*.5,poles.y)-poles.y*.5)*abs(o.x)/ol; ss*=smoothstep(.08,.2+.009*t*ol,d); } } }
      li=amb+uLamp.rgb*L*(.7+nn.x*.5+nn.y*.5)+uSunC*max(dot(No,uSun),0.)*ss; li*=1.-.3*(1.-ss)*clamp(dot(uSunC,vec3(.3,.59,.11))*1.5,0.,1.);
      float hz=-w.z-1.2, hx=w.x-px; float cone=exp(-pow(hx/max(1.1+hz*.17,.3),2.))*smoothstep(0.,5.,hz)*14./(14.+hz*hz*.028); li+=vec3(1.,.95,.86)*cone*1.7*beam*(.75-nn.y*.9);
      float sh=1.; if(tyre2>.5){ float tx=(w.x-px)*(w.x-px)*90.; sh*=1.-.85*exp(-tx)*(exp(-pow((w.z+.74)/.17,2.))+exp(-pow((w.z-.70)/.18,2.))); } for(int i=0;i<12;i++){ vec2 q=abs(vec2(w.x-cars[i].x,w.z-cars[i].y))-cars[i].zw; float d=length(max(q,0.)); sh*=mix(.12,1.,smoothstep(-.15,.75,d+min(max(q.x,q.y),0.))); }
      vec3 c=col*li*sh;
      vec2 uv=gl_FragCoord.xy/res; float F=.03+.97*pow(1.-max(dot(No,V),0.),5.);
      // wet mirror: bent by the surface, stretched downwards by roughness
      vec2 off=nn*vec2(.05,.09)*(.3+1.2/(1.+dist*.12)); float str=rough*(.16+.22*near); vec3 R=vec3(0.); float tw=0.;
      float j=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*(1.-.8*smoothstep(1.,8.,sw));
      for(int i=0;i<6;i++){ float k=(float(i)+j)/5.-.42; float wg=1.-abs(k)*1.3; R+=min(textureLod(mir,clamp(uv+off+vec2(0.,k*str),.001,.999),max(rough*4.2-.6,0.)).rgb,vec3(10.))*wg; tw+=wg; }
      R/=tw; float rk=wet*mix(.22+.5*pud,1.,clamp(F*1.25,0.,1.))*(1.-rough*.35);
      c+=R*rk; 
      vec3 H=normalize(V+uSun); c+=uSunC*pow(max(dot(No,H),0.),mix(160.,14.,rough))*(.05+F)*1.5*sh*ss;
      gl_FragColor=vec4(min(max(fogit(c,1.),vec3(0.)),vec3(2e3)),1.); }`,
  });
  const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; return mesh;
}

// ---------- sky ----------
const SKYV = 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const SKYH = `varying vec2 v; ${NOISE} void main(){ float az=(v.x-.5)*6.28318, el=v.y*v.y*1.5708; vec3 c;`; // az 0 = straight ahead
export function bakeSky(r, src) {
  const rt = new T.WebGLRenderTarget(4096, 768, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping, magFilter: T.LinearFilter, minFilter: T.LinearFilter });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: SKYV, fragmentShader: src, depthTest: false })); q.frustumCulled = false;
  const s = new T.Scene(); s.add(q); r.setRenderTarget(rt); r.render(s, new T.Camera()); r.setRenderTarget(null); q.material.dispose(); return rt;
}
export function makeDome(tex, low) {
  const m = new T.ShaderMaterial({ side: T.DoubleSide, depthWrite: false, uniforms: { t: { value: tex }, low: { value: new T.Color(...low) } },
    vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform sampler2D t; uniform vec3 low; void main(){ vec3 n=normalize(d); float el=asin(clamp(n.y,-1.,1.)); vec2 uv=vec2(atan(n.x,-n.z)/6.28318+.5,sqrt(max(el,0.)/1.5708));
      vec3 c=textureLod(t,vec2(uv.x,clamp(uv.y,.002,.998)),0.).rgb; gl_FragColor=vec4(mix(c,low,smoothstep(0.,-.12,el)),1.); }` });
  const o = new T.Mesh(new T.SphereGeometry(1300, 48, 24), m); o.renderOrder = -10; o.frustumCulled = false; return o;
}

// ---------- shared pieces ----------
const wrapU = b => ({ ...U, uWrap: { value: new T.Vector2(LOOP, b) } });
const INST = `vec4 p=instanceMatrix*vec4(position,1.); p=bendW(modelMatrix*p,instanceMatrix[3].z); p=viewMatrix*p; fd=-p.z; gl_Position=projectionMatrix*p;`;

function towers(list, tone) { // buildings with lit windows, all computed per pixel
  const g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0);
  const m = new T.ShaderMaterial({ uniforms: { ...wrapU(40), tone: { value: tone } }, vertexShader: `attribute vec3 iC; varying vec3 lp,nn,sz,vw; flat varying float id; ${FOGV} ${BEND} void main(){ sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); lp=(position)*sz; nn=normal; id=iC.x*97.+iC.y*31.; ${INST.replace('p=viewMatrix*p;', 'float bd=max(0.,-p.z); vw=p.xyz-vec3(uBend.x*bd*bd,uBend.y*bd*bd,0.); p=viewMatrix*p;')} }`,
    fragmentShader: `varying vec3 lp,nn,sz,vw; flat varying float id; ${FOGF} ${NOISE} uniform float tone; void main(){
      float r=h1(floor(id*50.)), r2=h1(floor(id*50.)+4.); float u=abs(nn.x)>.5?lp.z+sz.z*.5:lp.x+sz.x*.5; float W=abs(nn.x)>.5?sz.z:sz.x; vec3 wall=mix(vec3(.020,.022,.028),vec3(.034,.027,.027),r);
      vec3 c=wall; if(nn.y<.5){ vec2 cell=r<.35?vec2(1.5,3.5):(r<.7?vec2(3.,3.3):vec2(5.2,3.6)); vec2 g=vec2(u,lp.y)/cell, i=floor(g), f=fract(g); float sd=dot(nn,vec3(3.,5.,7.));
        float fl=h2(vec2(i.y,id+sd)); float on=r<.35?step(.55,fl)*step(.18,h2(i+id+sd)):step(.66+.16*r2,h2(i+id+sd)); vec3 wc=mix(vec3(1.,.66,.34),vec3(.7,.88,1.),step(.45,h2(i*1.7+id)*.35+r2*.65));
        vec2 q=smoothstep(vec2(.1,.24),vec2(.15,.3),f)*(1.-smoothstep(vec2(.86,.84),vec2(.91,.9),f)); float aa=smoothstep(.9,.25,max(fwidth(g.x),fwidth(g.y))); float win=mix(.42,q.x*q.y,aa);
        c=mix(c,vec3(.012,.016,.024),win); 
        vec3 rd=normalize(vw-cameraPosition); vec3 ru=abs(nn.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.); vec3 q3=vec3(dot(rd,ru),rd.y,max(.05,-dot(rd,nn))); vec2 fp=f*cell; float dep=3.2+2.*h2(i+id*1.3);
        vec2 tw=(vec2(q3.x>0.?cell.x:0.,q3.y>0.?cell.y:0.)-fp)/(q3.xy+sign(q3.xy)*1e-4); float tb=dep/q3.z, tm=min(min(tw.x,tw.y),tb); vec3 hp=vec3(fp,0.)+q3*tm; float room; float hs=h2(i*2.3+id);
        if(tm==tb){ vec2 k=hp.xy/cell; room=.42+.2*hs; room*=mix(1.,.3,step(k.y,.3+.35*h2(floor(vec2(k.x*4.,0.))+i))*step(.35,h2(floor(vec2(k.x*4.,3.))+i*3.))); room+=.35*step(abs(k.x-.3-.4*hs),.13)*step(abs(k.y-.62),.12); }
        else if(tm==tw.y) room=q3.y>0.?.75+2.2*step(abs(fract(hp.x*.55)-.5),.17)*step(abs(fract(hp.z*.45)-.5),.3):.16; else room=.3+.12*hs;
        room*=1.15-hp.z/dep*.55; float bl=step(.55,h2(i*5.1+id))*step(1.-h2(i*7.7+id)*.8,f.y); room=mix(room,.5+.12*step(.5,fract(f.y*22.)),bl); float pp=step(.88,h2(i*9.1+id))*step(length((fp-vec2(cell.x*(.3+.4*hs),1.35))*vec2(1.,1.)),.17)+step(.88,h2(i*9.1+id))*step(abs(fp.x-cell.x*(.3+.4*hs)),.25)*step(fp.y,1.2); room*=1.-.9*min(1.,pp);
        float near2=smoothstep(.55,.16,max(fwidth(g.x),fwidth(g.y))); float inner=.16+.6*pow(h2(i*2.3+id),2.)+.2*f.y; inner*=.55+.45*smoothstep(.3,.45,abs(fract(f.x*2.+h2(i+7.))-.5)); inner*=mix(.55,1.,step(h2(i*3.7+id)*.8,f.y)); inner=mix(inner,room*.62,near2); c+=wc*mix(.3,on,aa)*win*inner*(.55+.5*r2)*tone; c*=.75+.25*smoothstep(0.,.05,abs(f.y-.02));
        float cr=smoothstep(sz.y-1.1,sz.y-.9,lp.y)*smoothstep(sz.y-.3,sz.y-.45,lp.y)*step(.72,r2); c+=mix(vec3(.05,.75,1.),vec3(1.,.12,.38),step(.86,r2))*cr*3.;
      } gl_FragColor=vec4(fogit(c,1.),1.); }` });
  return scatter(g, m, list);
}
function signs(draws, w, h, list, glow, both) { // atlas of drawn signs; item.k picks one
  const n = draws.length, cols = Math.min(n, 8), rws = Math.ceil(n / cols);
  const tex = canvasTex(cols * w, rws * h, x => draws.forEach((d, i) => { x.save(); x.translate(i % cols * w, Math.floor(i / cols) * h); x.beginPath(); x.rect(0, 0, w, h); x.clip(); d(x, w, h); x.restore(); }));
  const g = new T.PlaneGeometry(1, 1), k = new Float32Array(list.map(o => o.k)); g.setAttribute('ik', new T.InstancedBufferAttribute(k, 1));
  const m = new T.ShaderMaterial({ side: both ? T.DoubleSide : T.FrontSide, uniforms: { ...wrapU(25), t: { value: tex }, glow: { value: glow } },
    vertexShader: `attribute float ik; varying vec2 v; varying vec3 vw; ${FOGV} ${BEND} void main(){ v=(uv*.98+.01+vec2(mod(ik,${cols}.),${rws - 1}.-floor(ik/${cols}.)))/vec2(${cols}.,${rws}.); vw=(instanceMatrix*vec4(position,1.)).xyz; ${INST} }`,
    fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float glow; ${FOGF} void main(){ vec4 c=texture2D(t,v); if(c.a<.4) discard; vec3 k=c.rgb*c.rgb; gl_FragColor=vec4(fogit(mix(c.rgb,k*1.4,.4)*glow,1.),1.); }` });
  return scatter(g, m, list);
}
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const JP = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Noto Sans JP",sans-serif';
function roadSign(big, small, km, arrow) { return (x, w, h) => {
  x.fillStyle = '#07623f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2f6f2'; x.lineWidth = 7; x.beginPath(); x.roundRect(12, 12, w - 24, h - 24, 18); x.stroke();
  x.fillStyle = '#fbfffb'; x.textAlign = 'left'; x.font = `700 ${h * .33}px ${JP}`; x.fillText(big, 40, h * .5, w * .62); x.font = `600 ${h * .17}px "Helvetica Neue",Arial,sans-serif`; x.fillText(small, 42, h * .78, w * .6);
  x.textAlign = 'right'; x.font = `700 ${h * .3}px "Helvetica Neue",Arial,sans-serif`; x.fillText(km, w - 40, h * .5); x.font = `700 ${h * .26}px Arial`; x.fillText(arrow, w - 46, h * .82); }; }

export function makeRain() {
  const n = 900, g = new T.BufferGeometry(), p = [], e = [], r = rng(2); for (let i = 0; i < n; i++) { const x = r(), y = r(), z = r(); p.push(x, y, z, x, y, z); e.push(0, 1); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('e', new T.Float32BufferAttribute(e, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, run: { value: 0 }, px: { value: 0 } }, vertexShader: `attribute float e; uniform float uTime,uSpeed,run,px; varying float a; void main(){ vec3 b=vec3(22.,11.,34.); vec3 q=position*b; q.y=mod(q.y-uTime*10.,b.y); q.z=mod(q.z+run,b.z)-30.; q.x+=px-11.; vec3 vel=vec3(.6,-10.,uSpeed); q-=vel*e*.018; a=(1.-e*.8)*smoothstep(-30.,-14.,q.z); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`, fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(vec3(.62,.72,.9)*a*.24,1.); }' });
  const o = new T.LineSegments(g, m); o.frustumCulled = false; return o;
}

// ---------- map list ----------
// Each map is its own file in js/maps/, listed in js/maps/list.js and loaded only when it is picked.
import { LIST } from './maps/list.js';
export { LIST };
/** Loaded maps by id: the list entry (name, place, line, level, price, card) merged with the file's default export. */
export const MAPS = {};
const REG = {};
/** A map file may call this instead of exporting its settings as default. */
export function addMap(id, def) { REG[id] = def; }
/** Old name for the list, kept for map files written against it: LOADERS[id] = its list entry. */
export const LOADERS = new Proxy({}, { get: (_, id) => LIST.find(m => m.id === id), has: (_, id) => LIST.some(m => m.id === id), ownKeys: () => LIST.map(m => m.id), getOwnPropertyDescriptor: (_, id) => LIST.some(m => m.id === id) ? { enumerable: true, configurable: true } : undefined });
export async function loadMap(id) {
  if (MAPS[id]) return MAPS[id]; const e = LIST.find(m => m.id === id); if (!e) throw new Error('No map ' + id);
  const mod = await e.load(), def = mod.default || REG[id]; if (!def) throw new Error('Map file gave no settings: ' + id); return MAPS[id] = { ...def, ...e, build: def.build, sky: def.sky };
}
// shared pieces for map files
export { T, U, LOOP, BEND, LAMP, uber, Geo, scatter, rng, asphalt, canvasTex, NOISE, FOGV, FOGF, SKYV, SKYH, wrapU, INST, towers, signs, range, JP, roadSign };
