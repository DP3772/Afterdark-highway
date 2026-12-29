// Shared rendering core: road bending, looping scenery, the shared surface material and geometry tools.
import * as T from 'three';

export const LOOP = 1200; // every map repeats after this many metres

export const U = {
  uBend: { value: new T.Vector4(0, 0, 0, 1) },      // curve x, hill y, scroll (m), +1 normal / -1 mirror pass
  uLamp: { value: new T.Vector4(1, .6, .3, 40) },   // colour, spacing
  uLampP: { value: new T.Vector3(8.2, 9, 1) },      // side offset, height, strength
  uTime: { value: 0 },
  uSun: { value: new T.Vector3(0, .1, -1) },
  uSunC: { value: new T.Color(0, 0, 0) },
  uFog: { value: new T.Color(0, 0, 0) },
  uFogD: { value: .003 },
  uSpeed: { value: 0 },
  // what the rider's mirrors show by day (sky near the horizon, sky above, land beside the road) and whether lit city windows show at night
  uMirH: { value: new T.Color(.75, .42, .42) }, uMirZ: { value: new T.Color(.14, .16, .38) }, uMirL: { value: new T.Color(.22, .15, .09) }, uMirC: { value: 1 },
  // cars behind the rider, for the mirrors: (x, z, half width, half length) and paint
  uMirCar: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uMirCarC: { value: [0, 1, 2, 3].map(() => new T.Color()) },
};

export const BEND = `
uniform vec4 uBend; uniform vec2 uWrap;
vec4 bendW(vec4 w,float oz){
  if(uWrap.x>0.){ float z=oz+uBend.z; w.z+=uWrap.y-mod(uWrap.y-z,uWrap.x)-oz; }
  if(uBend.w<0.) w.y=min(w.y,0.);
  float d=max(0.,-w.z); w.x+=uBend.x*d*d; w.y+=uBend.y*d*d; return w; }`;

const PROJECT = `
vec4 wP=vec4(transformed,1.); float oz=0.;
#ifdef USE_INSTANCING
 wP=instanceMatrix*wP; oz=instanceMatrix[3].z;
#endif
wP=bendW(modelMatrix*wP,oz);
vec4 mvPosition=viewMatrix*wP; gl_Position=projectionMatrix*mvPosition;
#ifdef USE_INSTANCING
 if(uFar>0.&&uWrap.x>0.&&uWrap.y-mod(uWrap.y-oz-uBend.z,uWrap.x)<-uFar) gl_Position=vec4(0.,0.,2.,1.); // small things far ahead are skipped
#endif`;

export const LAMP = `
uniform vec4 uLamp; uniform vec3 uLampP;
float lampAt(vec3 w,float scroll){
  float s=scroll-w.z, D=uLamp.w, t=0., h=uLampP.y-w.y;
  float k=floor(s/D+.5);
  for(int i=-1;i<2;i++){ float ds=s-(k+float(i))*D;
    float a=w.x-uLampP.x, b=w.x+uLampP.x;
    float r1=h*h+ds*ds+a*a, r2=h*h+ds*ds+b*b;
    t+=h*h*h/(r1*sqrt(r1))+h*h*h/(r2*sqrt(r2)); }
  return t*uLampP.z; }`;

/** One material for vehicles, bikes and props. Vertex data carries colour, glow, roughness, metal and "takes paint". */
export function uber(o = {}) {
  const m = new (o.coat ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)({ ...(o.coat ? { clearcoat: 1, clearcoatRoughness: .04 } : {}), side: o.side ?? T.FrontSide, envMapIntensity: o.env ?? 1, transparent: !!o.opacity, opacity: o.opacity ?? 1, depthWrite: !o.opacity });
  m.userData.paint = { value: new T.Color(o.paint ?? 0xffffff) };
  m.userData.glow = { value: new T.Color(o.glow ?? 0xffffff) };
  const wrap = { value: new T.Vector2(o.wrap ? LOOP : 0, o.behind ?? 25) }; m.userData.wrap = wrap; m.userData.far = o.far || 0;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uWrap: wrap, uPaint: m.userData.paint, uGlow: m.userData.glow, uFar: { value: o.far || 0 } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aC; attribute vec4 aM; attribute float aO; uniform float uFar; varying float vO; varying vec3 vL; varying vec3 vC; varying vec4 vM; varying vec3 vWP; uniform vec3 uPaint,uGlow; ${BEND}
        #ifdef USE_INSTANCING
        attribute vec3 iC;
        #endif`)
      .replace('#include <project_vertex>', `${PROJECT}
        vec3 pc=uPaint;
        #ifdef USE_INSTANCING
        pc=iC;
        #endif
        vO=aO; vL=position; vC=abs(aM.w-4.)<.5?aC*pc:aM.w>2.5?aC:(aM.w>1.5?uGlow*aC:(aM.w>.5?aC*pc:aC)); vM=aM; float bd=max(0.,-wP.z); vWP=wP.xyz-vec3(uBend.x*bd*bd,uBend.y*bd*bd,0.);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vC; varying vec4 vM; varying float vO; varying vec3 vL; varying vec3 vWP; uniform vec4 uBend; uniform vec3 uMirH,uMirZ,uMirL,uSun,uSunC; uniform float uMirC; uniform vec4 uMirCar[4]; uniform vec3 uMirCarC[4]; ${LAMP}
        float th(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float tn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(th(i),th(i+vec2(1,0)),f.x),mix(th(i+vec2(0,1)),th(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `diffuseColor.rgb*=vC;
        if(vM.w>2.5&&vM.w<3.5){ // hillsides: rock, dry grass and scrub blended per pixel
          vec2 q=vec2(vWP.x,mod(uBend.z-vWP.z,400.)); float a=tn(q*.09)*.6+tn(q*.31)*.4, b=tn(q*1.3)*.6+tn(q*3.7+vWP.y)*.4, st=tn(vec2(vWP.y*1.6+a*4.,q.y*.12));
          vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; float sl=dot(normalize(vNormal),up);
          vec3 rock=mix(vec3(.19,.115,.075),vec3(.36,.24,.16),st*.6+b*.4), grass=mix(vec3(.2,.17,.06),vec3(.33,.25,.1),b), scrub=mix(vec3(.035,.065,.02),vec3(.09,.12,.035),b);
          vec3 t=mix(grass,scrub,smoothstep(.44,.6,a+b*.16-.05)); t=mix(rock,t,smoothstep(.7,.86,sl+(b-.5)*.16)); t*=.5+.34*tn(q*5.3)+.34*tn(vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6)*13.7)+.24*tn(q*37.); diffuseColor.rgb=mix(t,vC,vM.x); }
        if(vM.w>3.5&&vM.w<4.5){ // painted stucco: sun-fade, water stains, chips showing older plaster
          vec2 q=vec2(vWP.z-uBend.z+vWP.x,vWP.y); float a=tn(q*.55)*.6+tn(q*1.9)*.4, st=tn(vec2(q.x*2.6,q.y*.22))*.65+tn(vec2(q.x*7.,q.y*.5))*.35, g=tn(q*26.), ch=tn(q*3.1+7.)*.6+tn(q*9.)*.4;
          diffuseColor.rgb*=.8+.3*a; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.5,.46),smoothstep(.52,.86,st)*.7); diffuseColor.rgb*=.92+.14*g;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.42,.34)*(.7+.4*g),smoothstep(.79,.805,ch+smoothstep(1.3,.0,vL.y)*.1)); }
        if(vM.w>4.5&&vM.w<5.5){ vec2 q=vec2(vWP.z-uBend.z,vWP.x); float a=th(floor(q*vec2(4.,3.))), b=tn(q*6.); diffuseColor.rgb*=.55+.6*a+.25*b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.08,.055),smoothstep(.62,.9,tn(q*1.7)*.6+b*.4)*.6); }
        if(vM.w>5.5&&vM.w<6.5){ vec2 q=vec2((vWP.z-uBend.z+vWP.x)*9.,vWP.y*1.4); diffuseColor.rgb*=.5+.75*(tn(q*vec2(3.,1.))*.6+tn(q*vec2(9.,2.))*.4); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.y;')
      // haze: looking toward a low sun, the distance glows in the sun's colour (forward scattering), by day only
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
        float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth); vec3 vdir=normalize(vWP-cameraPosition); float sg=pow(max(dot(vdir,normalize(uSun)),0.),5.)*step(uLampP.z,0.);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uSunC*sg*.45,min(1.,fogFactor*(1.+sg*.6)));
        #endif`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.z;')
      .replace('#include <emissivemap_fragment>', `
        diffuseColor.rgb*=mix(.55,1.,vO); vec3 upV=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; float L=lampAt(vWP,uBend.z);
        if(vM.w>6.5){ vec3 Vw=normalize(vWP-cameraPosition), Nw=normalize((vec4(normal,0.)*viewMatrix).xyz), Rw=reflect(Vw,Nw); Rw=normalize(vec3(Rw.x*.55,Rw.y+.29,Rw.z)); bool night=uLampP.z>0.; vec3 mc=night?mix(vec3(.05,.045,.06),vec3(.006,.009,.018),smoothstep(0.,.5,Rw.y)):mix(uMirH,uMirZ,smoothstep(0.,.6,Rw.y));
          float rx=abs(Rw.x)<1e-3?(Rw.x<0.?-1e-3:1e-3):Rw.x, tw=max(0.,(sign(rx)*9.-vWP.x)/rx); vec3 hw=vWP+Rw*tw; float td=Rw.y<0.?-vWP.y/Rw.y:1e5; if(td<tw){ vec3 h=vWP+Rw*td; float s=uBend.z-h.z; float ln=step(abs(abs(h.x)-7.15),.12)+step(abs(h.x-3.5*floor(h.x/3.5+.5)),.1)*step(abs(h.x),5.)*step(mod(s,20.),8.); vec3 rc=(night?uMirH*.04+vec3(.01):mix(uMirL,vec3(.3,.29,.28),.7)*(.8+.35*tn(vec2(h.x,s)*.7)))+uLamp.rgb*lampAt(h,uBend.z)*.09; rc=mix(rc,rc*5.+vec3(.03),min(ln,1.)); mc=mix(mc,rc,exp(-td*.0045)); }
          else { float s=uBend.z-hw.z; vec3 wc=mc; if(night){ wc=hw.y<1.?vec3(.05,.035,.03):vec3(.012); } if(night&&uMirC>.5){ wc=hw.y<1.?vec3(.05,.035,.03):vec3(.012); wc+=step(3.,hw.y)*step(.68,th(floor(vec2(s*.35,hw.y*.32))))*vec3(1.,.75,.45)*.35*step(.3,fract(hw.y*.32)); wc+=vec3(1.,.55,.2)*3.*step(abs(hw.y-9.2),.35)*step(mod(s,40.),1.6); wc+=vec3(1.,.5,.1)*step(abs(hw.y-.72),.09)*step(mod(s,5.),.4); } else if(!night&&hw.y<7.&&vWP.x+Rw.x*tw<0.) wc=uMirL*(.7+.6*tn(vec2(s,hw.y)*.6)); mc=mix(mc,wc,exp(-tw*.0045)); }
          // passed cars, seen from the front: body, dark glass, headlights at night
          float ct=min(td,tw); vec3 cc=mc; vec3 iv=1./vec3(abs(Rw.x)<1e-4?1e-4:Rw.x,abs(Rw.y)<1e-4?1e-4:Rw.y,abs(Rw.z)<1e-4?1e-4:Rw.z);
          for(int i=0;i<4;i++){ vec4 C=uMirCar[i]; if(C.z<=0.) continue; vec3 t0=(vec3(C.x-C.z,0.,C.y-C.w)-vWP)*iv, t1=(vec3(C.x+C.z,1.5,C.y+C.w)-vWP)*iv, a=min(t0,t1), b=max(t0,t1); float tn0=max(max(a.x,a.y),a.z), tf=min(min(b.x,b.y),b.z);
            if(tf>max(tn0,0.)&&tn0<ct){ ct=tn0; vec3 h=vWP+Rw*tn0; float u=abs(h.x-C.x)/C.z; cc=h.y>.95?vec3(.02,.025,.03):uMirCarC[i]*(night?.08:.55); if(h.y>.45&&h.y<.75&&u>.5&&u<.9) cc+=night?vec3(3.,2.8,2.4):vec3(.25); cc=mix(mc,cc,exp(-ct*.006)); } }
          mc=cc;
          diffuseColor.rgb=vec3(0.); float Fr=.05+.95*pow(1.-max(dot(-Vw,Nw),0.),5.); totalEmissiveRadiance+=vM.w>7.5?mc*(.07+.88*Fr)+vec3(.004,.005,.007):mc*.82; } // 8: car glass, mostly dark from the front, mirror-like at a glance
        vec3 hv=normalize(upV+normalize(vViewPosition));
        totalEmissiveRadiance+=vC*abs(vM.x)*step(vM.w,2.5)
          +vO*uLamp.rgb*L*(diffuseColor.rgb*(.18+.82*max(dot(normal,upV),0.))*.55
          +pow(max(dot(normal,hv),0.),mix(90.,6.,vM.y))*mix(.5,.04,vM.y));`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
        material.clearcoat*=step(.5,vM.w)*step(vM.w,1.5);
        #endif`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb=min(max(gl_FragColor.rgb,vec3(0.)),vec3(2e3)); // keep within half-float range: bright highlights must not overflow')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=vO; reflectedLight.indirectSpecular*=mix(vO,1.,.12); reflectedLight.directDiffuse*=mix(.35,1.,vO); reflectedLight.directSpecular*=vO;
        #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect*=mix(vO,1.,.2);
        #endif`);
  };
  if (o.mark) { const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a=.5;'); // marks traffic for the blur pass
    // traffic lamps: negative emission tags brake lamps (5 and .35) and indicators (1.4); iL = (braking 0..1, indicator side -1/0/1) per car
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 iL; varying vec2 vLp;').replace('vO=aO;', 'vLp=iL; vO=aO;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vLp; uniform float uTime;
      float lampE(float e, float x){ if(e>=0.) return e; float a=-e; if(a>1.2&&a<1.6) return vLp.y*x>.01? a*7.*step(.45,fract(uTime*1.55)) : a*.22; return a*(1.+vLp.x*(a>1.?1.6:7.)); }`).replace('totalEmissiveRadiance+=vC*abs(vM.x)*step(vM.w,2.5)', 'totalEmissiveRadiance+=vC*lampE(vM.x,vL.x)*step(vM.w,2.5)'); }; }
  m.customProgramCacheKey = () => 'uber' + (o.coat ? 'c' : '') + (o.mark ? 'm' : '');
  return m;
}

// ---------- geometry ----------
const M4 = new T.Matrix4();
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; }
  /** style: {c:colour, e:glow, r:roughness, m:metal, p:1 paint | 2 glow colour} */
  add(g, s = {}, x) {
    if (x) { g = g.clone(); g.applyMatrix4(x); }
    if (g.index) g = g.toNonIndexed(); const flip = x && x.determinant() < 0;
    const P = g.attributes.position, N = g.attributes.normal, c = new T.Color(s.c ?? 0xffffff);
    for (let k = 0; k < P.count; k++) { const i = flip ? k - k % 3 + [0, 2, 1][k % 3] : k;
      this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i));
      this.c.push(c.r, c.g, c.b); this.m.push(s.e ?? 0, s.r ?? .5, s.m ?? 0, s.p ?? 0);
    }
    return this;
  }
  box(w, h, d, x, y, z, s, rx = 0, ry = 0, rz = 0) {
    return this.add(new T.BoxGeometry(w, h, d), s, M4.clone().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)));
  }
  rod(a, b, r, s, r2 = r, seg = 10) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), l = d.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return this.add(new T.CylinderGeometry(r2, r, l, seg), s, new T.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new T.Vector3(1, 1, 1)));
  }
  tube(pts, r, s, seg = 20, rs = 8) {
    return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, rs), s);
  }
  ball(x, y, z, rx, ry, rz, s, d = 14) {
    return this.add(new T.SphereGeometry(1, d, d), s, new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion(), new T.Vector3(rx, ry, rz)));
  }
  /** wheel-like ring around the x axis */
  ring(x, y, z, R, r, s, sx = 1, seg = 28, rs = 10) {
    return this.add(new T.TorusGeometry(R, r, rs, seg), s, new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(Math.PI / 2)).multiply(new T.Matrix4().makeScale(1, 1, sx)));
  }
  disc(x, y, z, r, w, s, seg = 24) {
    return this.add(new T.CylinderGeometry(r, r, w, seg), s, new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationZ(Math.PI / 2)));
  }
  /** Smooth body through superellipse sections. station: [z, y, halfWidth, halfHeight, power, x=0] */
  loft(st, s, seg = 22, mx) {
    const pos = [], idx = [];
    const all = [[st[0][0], st[0][1], .001, .001, 2, st[0][5]], ...st, [st.at(-1)[0], st.at(-1)[1], .001, .001, 2, st.at(-1)[5]]];
    for (const [z, y, w, h, n = 2, x = 0] of all) for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
      pos.push(x + w * Math.sign(c) * Math.abs(c) ** (2 / n), y + h * Math.sign(q) * Math.abs(q) ** (2 / n), z);
    }
    const W = seg + 1;
    for (let j = 0; j < all.length - 1; j++) for (let i = 0; i < seg; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return this.add(g, s, mx);
  }
  /** lathe around the x axis. pts: [radius, x] */
  lathe(pts, s, at = [0, 0, 0], seg = 40, smooth = 1, mx) {
    let g = new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg); g = g.toNonIndexed(); if (!smooth) g = crease(g, .75); { const q = g.attributes.position.array, m = g.attributes.normal.array; let V = 0; for (let i = 0; i < q.length; i += 9) V += q[i] * (q[i + 4] * q[i + 8] - q[i + 5] * q[i + 7]) - q[i + 1] * (q[i + 3] * q[i + 8] - q[i + 5] * q[i + 6]) + q[i + 2] * (q[i + 3] * q[i + 7] - q[i + 4] * q[i + 6]); let D = 0; for (let i = 0; i < q.length; i += 9) { const e = [q[i + 3] - q[i], q[i + 4] - q[i + 1], q[i + 5] - q[i + 2]], f = [q[i + 6] - q[i], q[i + 7] - q[i + 1], q[i + 8] - q[i + 2]]; D += (e[1] * f[2] - e[2] * f[1]) * m[i] + (e[2] * f[0] - e[0] * f[2]) * m[i + 1] + (e[0] * f[1] - e[1] * f[0]) * m[i + 2]; } if (V < 0) for (let i = 0; i < q.length; i += 9) for (let k = 0; k < 3; k++) for (const Z of [q, m]) { const t = Z[i + 3 + k]; Z[i + 3 + k] = Z[i + 6 + k]; Z[i + 6 + k] = t; } if (V * D < 0 ) for (let i = 0; i < m.length; i++) m[i] = -m[i]; }
    return this.add(g, s, (mx || new T.Matrix4().makeTranslation(...at)).clone().multiply(new T.Matrix4().makeRotationZ(-Math.PI / 2)));
  }
  /** Plate cut from a side-view outline. pts: [z, y]; x is its outer face when side = 1, mirrored when -1, 0 = centred full width */
  plate(pts, x, d, s, o = {}) {
    const mk = (P, C) => { const c = new C(); if (o.curve && P.length > 3) { const q = new T.CatmullRomCurve3(P.map(p => new T.Vector3(p[0], p[1], 0)), true, 'catmullrom', o.tension ?? .5).getPoints(P.length * 5); q.pop(); q.forEach((v, i) => i ? c.lineTo(v.x, v.y) : c.moveTo(v.x, v.y)); } else P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); return c; };
    const sh = mk(pts, T.Shape); for (const h of o.holes || []) { if (h.length === 3 && !Array.isArray(h[0])) { const c = new T.Path(); c.absarc(h[0], h[1], h[2], 0, 7, true); sh.holes.push(c); } else sh.holes.push(mk(h, T.Path)); }
    const b = o.bevel ?? .004; let g = new T.ExtrudeGeometry(sh, { depth: Math.max(.0005, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * .9, bevelOffset: -b * .9, bevelSegments: o.bs ?? 2, curveSegments: o.cs ?? 6, steps: 1 });
    if (g.index) g = g.toNonIndexed(); g = crease(g, .62);
    for (const f of o.side ? [o.side] : x === 0 ? [1] : [1, -1]) { const X = x === 0 ? -d / 2 + b : (x - d + b); this.add(g, s, new T.Matrix4().set(0, 0, f, f * X, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); }
    return this;
  }
  /** Body panel through sections. rows: [z, [x,y,dz?], ...] from the top centre down one side; mirrored. shell = open panels with thickness */
  skin(rows, s, o = {}) {
    const N = rows[0].length - 1, nu = o.nu ?? 6, nv = o.nv ?? 5, cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    const C = rows.map(r => r.slice(1).map(p => [p[0], p[1], r[0] + (p[2] || 0)])), grid = [], lerp = (A, B, D, E, t) => [0, 1, 2].map(k => cr(A[k], B[k], D[k], E[k], t));
    for (let i = 0; i < C.length - 1; i++) for (let j = 0; j < nv + (i === C.length - 2 ? 1 : 0); j++) { const t = j / nv, a = C[Math.max(0, i - 1)], b = C[i], c = C[i + 1], d = C[Math.min(C.length - 1, i + 2)]; grid.push(b.map((_, k) => lerp(a[k], b[k], c[k], d[k], t))); }
    const line = P => { const q = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < nu + (i === N - 2 ? 1 : 0); j++) { const m = v => o.shell ? v : [-v[0], v[1], v[2]]; q.push(lerp(i ? P[i - 1] : m(P[1]), P[i], P[i + 1], i < N - 2 ? P[i + 2] : m(P[N - 2]), j / nu)); } return q; };
    const L = grid.map(line), W = L[0].length;
    if (!o.shell) {
      const ring = L.map(r => [...r, ...r.slice(1, -1).reverse().map(p => [-p[0], p[1], p[2]])]), R = ring[0].length, pos = [], idx = [];
      const cen = r => { const c = [0, 0, 0]; r.forEach(p => { c[1] += p[1] / r.length; c[2] += p[2] / r.length; }); return r.map(() => c); };
      const all = o.open ? ring : [cen(ring[0]), ...ring, cen(ring.at(-1))]; all.forEach(r => r.forEach(p => pos.push(...p)));
      for (let j = 0; j < all.length - 1; j++) for (let i = 0; i < R; i++) { const a = j * R + i, b = j * R + (i + 1) % R, c = a + R, d = b + R; idx.push(a, c, b, b, c, d); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return this.add(g, s, o.mx);
    }
    const pos = [], idx = [], H = L.length; L.forEach(r => r.forEach(p => pos.push(...p))); for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal, th = o.thick ?? .007;
    const ip = pos.map((v, i) => v - n.array[i] * th), ii = []; for (let k = 0; k < idx.length; k += 3) ii.push(idx[k], idx[k + 2], idx[k + 1]); const gi = new T.BufferGeometry(); gi.setAttribute('position', new T.Float32BufferAttribute(ip, 3)); gi.setIndex(ii); gi.computeVertexNormals();
    const ed = [], at = (A, k) => [A[k * 3], A[k * 3 + 1], A[k * 3 + 2]], quad = (a, b) => { const A = at(pos, a), B = at(pos, b), D = at(ip, b), E = at(ip, a); ed.push(...A, ...B, ...D, ...A, ...D, ...E); };
    for (let i = 0; i < W - 1; i++) { quad(i, i + 1); quad((H - 1) * W + i + 1, (H - 1) * W + i); } for (let j = 0; j < H - 1; j++) { quad((j + 1) * W, j * W); quad(j * W + W - 1, (j + 1) * W + W - 1); }
    const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(ed, 3)); ge.computeVertexNormals();
    for (const f of o.side ? [o.side] : [1, -1]) { const M = new T.Matrix4().makeScale(f, 1, 1); this.add(g, s, M).add(gi, o.inner || { c: 0x0a0b0c, r: .75 }, M).add(ge, s, M); }
    return this;
  }
  /** tube with changing thickness. pts: [x, y, z, radius] */
  snake(pts, s, n = 24, rs = 12, wr = 0) {
    const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), f = cv.computeFrenetFrames(n), P = [], I = [], R = t => { const k = t * (pts.length - 1), i = Math.min(pts.length - 2, k | 0), u = k - i; return pts[i][3] + (pts[i + 1][3] - pts[i][3]) * u * u * (3 - 2 * u); };
    const ring = (i, r, off = 0) => { const c = cv.getPoint(i / n); if (off) c.addScaledVector(f.tangents[i], off); for (let j = 0; j < rs; j++) { const a = j / rs * 6.28318, k = r * (1 + (wr ? wr * Math.sin(i * 2.1 + Math.sin(a * 2 + i) * 1.6) : 0)); P.push(c.x + (f.normals[i].x * Math.cos(a) + f.binormals[i].x * Math.sin(a)) * k, c.y + (f.normals[i].y * Math.cos(a) + f.binormals[i].y * Math.sin(a)) * k, c.z + (f.normals[i].z * Math.cos(a) + f.binormals[i].z * Math.sin(a)) * k); } };
    const r0 = R(0), r1 = R(1); ring(0, .0002, -r0); ring(0, r0 * .7, -r0 * .7); for (let i = 0; i <= n; i++) ring(i, R(i / n)); ring(n, r1 * .7, r1 * .7); ring(n, .0002, r1);
    for (let i = 0; i < n + 4; i++) for (let j = 0; j < rs; j++) { const a = i * rs + j, b = i * rs + (j + 1) % rs, c = a + rs, d = b + rs; I.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return this.add(g, s);
  }
  /** rounded block, optionally tilted: w across, h tall, d deep */
  slab(w, h, d, r, s, mx, bv = .004) {
    const q = new T.Shape(), a = w / 2, b = d / 2; q.moveTo(-a + r, -b); q.lineTo(a - r, -b); q.quadraticCurveTo(a, -b, a, -b + r); q.lineTo(a, b - r); q.quadraticCurveTo(a, b, a - r, b); q.lineTo(-a + r, b); q.quadraticCurveTo(-a, b, -a, b - r); q.lineTo(-a, -b + r); q.quadraticCurveTo(-a, -b, -a + r, -b);
    let g = new T.ExtrudeGeometry(q, { depth: Math.max(.0004, h - 2 * bv), bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 2, curveSegments: 5 }); if (g.index) g = g.toNonIndexed(); g = crease(g, .6);
    return this.add(g, s, (mx || new T.Matrix4()).clone().multiply(new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, -h / 2 + bv, 0, -1, 0, 0, 0, 0, 0, 1)));
  }
  /** small bolt heads facing sideways */
  bolts(list, x, r, s, side) { for (const [z, y] of list) for (const f of side ? [side] : [1, -1]) this.add(new T.CylinderGeometry(r, r * 1.08, r * .9, 6), s, new T.Matrix4().makeTranslation(f * x, y, z).multiply(new T.Matrix4().makeRotationZ(-f * Math.PI / 2))); return this; }
  spring(a, b, R, r, turns, s) { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()), l = d.length(), n = turns * 14, P = []; for (let i = 0; i <= n; i++) { const t = i / n, k = t * turns * 6.283; P.push(new T.Vector3(Math.cos(k) * R, t * l, Math.sin(k) * R).applyQuaternion(q).add(A)); } return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(P), n, r, 6), s); }
  done(ao) {
    const g = new T.BufferGeometry(); g.setAttribute('aO', new T.BufferAttribute(ao ? occlude(this.p, this.n, ao) : new Float32Array(this.p.length / 3).fill(1), 1));
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aC', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(this.m, 4));
    return g;
  }
}

/** Smooth normals across soft edges, keep hard ones hard. g is non-indexed */
export function crease(g, cos) {
  const p = g.attributes.position, n = p.count, fn = new Float32Array(n), key = new Map(), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), F = new Float32Array(n);
  for (let i = 0; i < n; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); C.fromBufferAttribute(p, i + 2).sub(A); B.cross(C); const l = B.length() || 1; F[i] = B.x / l; F[i + 1] = B.y / l; F[i + 2] = B.z / l; fn[i] = l; }
  const id = i => Math.round(p.getX(i) * 2e4) * 73856093 ^ Math.round(p.getY(i) * 2e4) * 19349663 ^ Math.round(p.getZ(i) * 2e4) * 83492791;
  for (let i = 0; i < n; i++) { const k = id(i), l = key.get(k); l ? l.push(i - i % 3) : key.set(k, [i - i % 3]); }
  const N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const f = i - i % 3; let x = 0, y = 0, z = 0; for (const j of key.get(id(i))) if (F[j] * F[f] + F[j + 1] * F[f + 1] + F[j + 2] * F[f + 2] > cos) { x += F[j] * fn[j]; y += F[j + 1] * fn[j]; z += F[j + 2] * fn[j]; } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; }
  g.setAttribute('normal', new T.BufferAttribute(N, 3)); return g;
}
/** Contact shadows: fill a voxel grid with the model, then look outward from every vertex */
const DIRS = Array.from({ length: 18 }, (_, i) => { const y = 1 - (i + .5) / 9, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
function occlude(P, N, h) {
  let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < a[k]) a[k] = P[i]; if (P[i] > b[k]) b[k] = P[i]; }
  a = a.map(v => v - h * 2); const S = b.map((v, k) => Math.ceil((v - a[k]) / h) + 3), V = new Uint8Array(S[0] * S[1] * S[2]), at = (x, y, z) => { const i = (x - a[0]) / h | 0, j = (y - a[1]) / h | 0, k = (z - a[2]) / h | 0; return i < 0 || j < 0 || k < 0 || i >= S[0] || j >= S[1] || k >= S[2] ? -1 : (k * S[1] + j) * S[0] + i; };
  for (let i = 0; i < P.length; i += 9) { const e1 = Math.hypot(P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]), e2 = Math.hypot(P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]), n = Math.min(60, Math.ceil(Math.max(e1, e2) / h * 1.3)) || 1; for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / n, t = v / n, w = 1 - s - t, k = at(P[i] * w + P[i + 3] * s + P[i + 6] * t, P[i + 1] * w + P[i + 4] * s + P[i + 7] * t, P[i + 2] * w + P[i + 5] * s + P[i + 8] * t); if (k >= 0) V[k] = 1; } }
  const O = new Float32Array(P.length / 3), ST = [0, 1, 2.2, 3.8, 6, 9];
  for (let i = 0, o = 0; i < P.length; i += 3, o++) { const nx = N[i], ny = N[i + 1], nz = N[i + 2], x = P[i] + nx * h * 1.7, y = P[i + 1] + ny * h * 1.7, z = P[i + 2] + nz * h * 1.7; let occ = 0, W = 0; for (const d of DIRS) { const w = d[0] * nx + d[1] * ny + d[2] * nz; if (w < .12) continue; W += w; for (let k = 0; k < 6; k++) { const q = at(x + d[0] * h * ST[k], y + d[1] * h * ST[k], z + d[2] * h * ST[k]); if (q >= 0 && V[q]) { occ += w * (1 - ST[k] / 13); break; } } } O[o] = Math.max(.06, 1 - occ / (W || 1) * 1.05); }
  return O;
}

/** Instanced scenery. items: {x,y,s (metres along road),ry,sc | sx,sy,sz, c} */
export function scatter(geo, mat, items) {
  const m = new T.InstancedMesh(geo, mat, items.length), col = new Float32Array(items.length * 3), c = new T.Color(), q = new T.Quaternion(), e = new T.Euler();
  items.forEach((o, i) => {
    q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0));
    m.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(o.x || 0, o.y || 0, -o.s), q, new T.Vector3(o.sx ?? o.sc ?? 1, o.sy ?? o.sc ?? 1, o.sz ?? o.sc ?? 1)));
    c.set(o.c ?? 0xffffff); c.toArray(col, i * 3);
  });
  geo.setAttribute('iC', new T.InstancedBufferAttribute(col, 3));
  m.userData.cull = { s: Float32Array.from(items, o => o.s || 0) };
  m.frustumCulled = false; return m;
}

export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Tileable value noise sampler */
export function tileNoise(seed, n) {
  const r = rng(seed), g = Float32Array.from({ length: n * n }, r);
  return (u, v) => { // u,v in 0..1
    const x = u * n, y = v * n, x0 = Math.floor(x), y0 = Math.floor(y); let fx = x - x0, fy = y - y0;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = (y0 % n + n) % n * n, b = ((y0 + 1) % n + n) % n * n, c = (x0 % n + n) % n, d = ((x0 + 1) % n + n) % n;
    return (g[a + c] * (1 - fx) + g[a + d] * fx) * (1 - fy) + (g[b + c] * (1 - fx) + g[b + d] * fx) * fy;
  };
}

/** Asphalt. a: R grain, G cracks and tar, B wear, A puddles. n: surface normal */
export function asphalt(size = 1024) {
  const H = new Float32Array(size * size), A = new Uint8Array(size * size * 4), N = new Uint8Array(size * size * 4), r = rng(7);
  const n1 = tileNoise(1, 6), n2 = tileNoise(2, 14), n3 = tileNoise(3, 40), n4 = tileNoise(4, 256), n5 = tileNoise(5, 4), n6 = tileNoise(6, 9), n7 = tileNoise(8, 90);
  const crack = new Float32Array(size * size);
  // cracks as on a real highway: mostly along the lanes or straight across, jagged up close but straight overall, broken into pieces, with short side branches; two wide sealed seams
  const dot = (x, y, w) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const j = ((Math.floor(y) + dy + size * 4) % size) * size + (Math.floor(x) + dx + size * 4) % size; crack[j] = Math.max(crack[j], Math.min(1, Math.max(0, w - Math.hypot(dx, dy) + .6))); } };
  const line = (x, y, a0, len, w0, jag, gaps, kids) => {
    let a = a0, d = 0; const p1 = r() * 6.28, p2 = r() * 6.28;
    for (let i = 0; i < len; i++) {
      d = d * .985 + (r() - .5) * .035; a = a0 + d + (r() - .5) * jag; x += Math.cos(a); y += Math.sin(a);
      if (gaps && Math.sin(i * .012 + p1) + .45 * Math.sin(i * .047 + p2) < -.75) continue;
      dot(x, y, w0 * (.55 + .45 * Math.abs(Math.sin(i * .009 + p1))) * Math.min(1, (len - i) / 40, (i + 8) / 40));
      if (kids && r() < .004) line(x, y, a0 + (r() < .5 ? 1 : -1) * (.5 + r() * .6), 30 + r() * 110, w0 * .6, jag, 0, 0);
    }
  };
  for (let k = 0; k < 7; k++) line(r() * size, r() * size, Math.PI / 2 + (r() - .5) * .08, 300 + r() * 700, .95, 1.1, 1, 1); // along the lanes
  for (let k = 0; k < 5; k++) line(r() * size, r() * size, (r() - .5) * .1, 150 + r() * 450, .9, 1.1, 1, 1); // across
  for (let k = 0; k < 2; k++) line(r() * size, r() * size, Math.PI / 2, size, 2.1, .25, 0, 0); // sealed seams
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const u = x / size, v = y / size, st = n4(u, v) * .6 + r() * .4, big = n1(u, v) * .5 + n2(u, v) * .3 + n3(u, v) * .2;
    H[i] = st * .55 + n7(u, v) * .25 + big * .8 - crack[i] * .35; // shallow, so a crack reads as a dark line and not a groove with lit edges
    A[i * 4] = 255 * Math.min(1, st * .75 + n7(u, v) * .25); A[i * 4 + 1] = 255 * crack[i];
    A[i * 4 + 2] = 255 * big; A[i * 4 + 3] = 255 * (n5(u, v) * .6 + n6(u, v) * .28 + n3(u, v) * .12);
  }
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const dx = H[y * size + (x + 1) % size] - H[y * size + (x + size - 1) % size], dy = H[(y + 1) % size * size + x] - H[(y + size - 1) % size * size + x];
    N[i * 4] = 127.5 - dx * 110; N[i * 4 + 1] = 127.5 - dy * 110; N[i * 4 + 2] = 255; N[i * 4 + 3] = 255;
  }
  return [A, N].map(d => { const t = new T.DataTexture(d, size, size); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 12; t.needsUpdate = true; return t; });
}

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Skip scenery copies that are out of sight: for each wrapped, instanced scenery mesh with a far limit (small details: 450 m),
 *  keep only the copies within that distance ahead or just behind, so the phone doesn't process their vertices at all.
 *  userData.cull.near / .min split a detailed and a light version of the same copies by distance. */
export function cullWrapped(root, at, behind, ls = 1) { // ls: share of each detailed range kept (lower detail level)
  root.traverse(o => {
    const c = o.userData.cull, mt = o.material; if (!c || !o.isInstancedMesh || o.instanceMatrix.usage === T.DynamicDrawUsage) return;
    const wr = mt.userData?.wrap?.value ?? mt.uniforms?.uWrap?.value; if (!wr || !wr.x) return;
    if (c.long === undefined) { const g = o.geometry; g.boundingBox || g.computeBoundingBox(); c.long = g.boundingBox.max.z - g.boundingBox.min.z > 150; } if (c.long) return; // a piece that itself runs along much of the loop (ground, a long wall) is always kept: its single position says nothing about where it is seen
    let far = mt.userData?.far || mt.uniforms?.uFar?.value || 0; if (!far && o.layers.mask === 4) far = 450; if (!far) return;
    const iC = o.geometry.attributes.iC; if (!c.m) { c.m = o.instanceMatrix.array.slice(); c.c = iC?.array.slice(); c.n = o.count; }
    const L = wr.x, back = Math.max(wr.y, behind) + 20, M = o.instanceMatrix.array, C = iC?.array; let k = 0;
    for (let i = 0; i < c.n; i++) { const d = ((c.s[i] - at) % L + L) % L; const near = c.near ? c.near * ls : 1e9, min = c.min != null ? c.min * ls : -1; if ((d < far + 80 && d < near && d >= min) || (d > L - back && min < 0)) { M.set(c.m.subarray(i * 16, i * 16 + 16), k * 16); if (C) C.set(c.c.subarray(i * 3, i * 3 + 3), k * 3); k++; } }
    o.count = k; o.instanceMatrix.needsUpdate = true; if (iC) iC.needsUpdate = true;
  });
}
