// Sky for the surf game: the sun and moon follow their real paths for the beach's latitude, sunlight is scattered through
// the air to colour the sky, and the finished sky is kept as a small picture that lights the water, the board and the shore.
import * as T from 'three';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', PI = Math.PI;
/** sky picture layout: across = compass, up = height above the horizon (more room near the horizon) */
/** keeps a broken or endless number out of the picture; checks the bits, since phone chips may skip an ordinary test */
export const SAFE = `vec3 safe(vec3 c){ uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u); return any(equal(b,uvec3(0x7f800000u)))?vec3(.05):clamp(c,0.,60.); }`;
export const SKYUV = `${SAFE} 
vec2 skyUV(vec3 d){ return vec2(atan(d.x,-d.z)*.1591549+.5, .04+.96*sqrt(clamp(d.y,0.,1.))); }
vec3 skyDir(vec2 u){ float a=(u.x-.5)*6.2831853, y=max(0.,(u.y-.04)/.96); y*=y; float r=sqrt(max(0.,1.-y*y)); return vec3(sin(a)*r,y,-cos(a)*r); }`;
const AIR = `
const vec3 bR=vec3(.0058,.0135,.0331); const float bM=.0042; const vec3 bO=vec3(.00065,.00188,.000085);
vec2 sph(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; if(h<0.) return vec2(1e9,-1e9); h=sqrt(h); return vec2(-b-h,-b+h); }
vec3 dens(float h){ h=max(h,0.); return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.)); }
vec3 air(vec3 d,vec3 L,float haze){ vec3 o=vec3(0.,6360.2,0.); float te=sph(o,d,6420.).y; vec2 g=sph(o,d,6360.); if(g.x>0.) te=min(te,g.x); float N=14., dt=te/N; vec3 od=vec3(0.),R=vec3(0.),Mi=vec3(0.),A=vec3(0.);
  float mu=dot(d,L), pR=.0597*(1.+mu*mu), gg=.76, pM=.1194*((1.-gg*gg)*(1.+mu*mu))/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*mu,1.5));
  for(float i=0.;i<14.;i++){ float a=i/N,b=(i+1.)/N; a*=a; b*=b; float ds=(b-a)*te; vec3 p=o+d*(a+b)*.5*te; float h=length(p)-6360.; vec3 q=dens(h)*ds; od+=q*.5;
    float tl=sph(p,L,6420.).y; vec2 e=sph(p,L,6360.); float up=1.; if(e.x>0.&&e.y>0.) up=exp(-min(e.y-e.x,2000.)*.02); vec3 ol=vec3(0.); for(float j=0.;j<5.;j++){ float w=(j+.5)/5.; w*=w; float w0=j/5.,w1=(j+1.)/5.; ol+=dens(length(p+L*tl*w)-6360.)*tl*(w1*w1-w0*w0); }
    vec3 T1=exp(-(bR*(od.x+ol.x)+bM*haze*1.1*(od.y+ol.y)+bO*(od.z+ol.z)))*up; R+=q.x*T1; Mi+=q.y*T1; A+=(q.x*bR+q.y*bM*haze)*exp(-(bR*od.x+bM*haze*od.y))*exp(-(bR*min(ol.x,125.)*.35+bO*min(ol.z,260.)))*mix(1.,exp(-max(ol.x-90.,0.)*.0012),.8); od+=q*.5; }
  return ((R*bR*pR+Mi*bM*haze*pM)*(1.+1.1*(1.-smoothstep(-.06,.22,L.y)))+A*.016*smoothstep(-.32,.12,L.y))*mix(vec3(1.),vec3(.52,.72,1.45),1.-smoothstep(-.15,-.045,L.y)); }`;
const CLOUD = `
uniform sampler2D noi; uniform vec4 cl; uniform float ct;
// thin high streaks and a lower broken layer; cl = high cover, low cover, wind x, wind z
vec4 clouds(vec3 d,vec3 L,vec3 sunC,vec3 amb,float hq){ if(d.y<.012) return vec4(0.); float f=smoothstep(mix(.05,.012,hq),mix(.24,.11,hq),d.y); vec2 w=cl.zw*ct;
  vec2 p=d.xz/(d.y+.16); vec2 q=p*.055+w*.0011; vec4 a=texture2D(noi,q*vec2(1.,2.4)), b=texture2D(noi,q*3.1+a.xy*.05); float hi=smoothstep(1.-cl.x,1.25-cl.x*.5,a.a*.62+b.a*.48)*.55;
  vec2 u=d.xz/(d.y+.09)*.085+w*.003; float n=texture2D(noi,u).a, m=texture2D(noi,u*3.3+.3).a, k=texture2D(noi,u*9.1).a; float den=n*.62+m*.27+k*.16*hq+.05*(1.-hq); float lo=smoothstep(1.-cl.y,1.12-cl.y*.7,den);
  vec2 ld=normalize(L.xz+1e-4)*.02; float n2=texture2D(noi,u+ld).a*.62+texture2D(noi,(u+ld)*3.3+.3).a*.27+.08; float sh=clamp(1.-(n2-(1.-cl.y))*2.6,0.12,1.);
  float mu=max(dot(d,L),0.), fw=.22+.5*pow(mu,5.)+1.6*pow(mu,48.);
  vec3 cH=sunC*fw*.55+amb*.55, cL=sunC*(sh*.30+fw*(1.-lo*.75)*.5)+amb*(.75+.25*sh); float al=lo*.93+hi*(1.-lo); return vec4((cL*lo*.93+cH*hi*(1.-lo)),al)*f; }`;
const STARS = `
float sh3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
vec3 stars(vec3 d,float t){ vec3 q=d*170.; vec3 i=floor(q),f=fract(q)-.5; float h=sh3(i); float s=smoothstep(.9965,1.,h)*(1.-smoothstep(.0,.32,length(f+(h*40.-floor(h*40.)-.5)*.4))); vec3 c=mix(vec3(.7,.8,1.),vec3(1.,.85,.7),fract(h*977.)); float b=(1.-smoothstep(.0,.25,abs(dot(d,normalize(vec3(.5,.45,.74))))))*(.25+1.1*texture2D(noi,d.xy*.9+d.z*.37).a*texture2D(noi,d.zy*2.3+d.x*.6).a*2.); return c*s*(1.4+sin(t*3.+h*900.)*.4)+vec3(.05,.06,.09)*b*.35; }`;

/** northern lights: hanging curtains that slowly fold and ripple, green below and violet above */
const AUR = n => `
vec4 nq(vec2 u,float s){ vec2 q=u*s-.5,f=fract(q); f=f*f*f*(f*(f*6.-15.)+10.); return textureLod(noi,(floor(q)+f+.5)/s,log2(512./s)); }
vec3 aurora(vec3 d,float t){ vec3 c=vec3(0.); if(d.y<.02) return c; float jt=.5; for(float i=0.;i<${n}.;i++){ float u=(i+jt)/${n}., h=.8+u*u*.55+u*.55; vec2 p=d.xz*h/(d.y+.10); vec2 q=p*.052+vec2(.25+t*.0011,.40+t*.0004); float w=nq(q*.9,64.).a-.5, w2=nq(q*2.6+.4,128.).a-.5; vec2 e=vec2(q.x*.62+w*.26+w2*.05+.31,q.y*.42+w*.34+w2*.06); float r=nq(e,64.).a; float l=pow(clamp(1.-abs(r-.52)*11.,0.,1.),1.8); float ray=.25+1.3*nq(vec2(p.x*.55+p.y*.30+w*2.,t*.004),256.).b; float on=smoothstep(.36,.62,nq(q*.35+vec2(t*.0006,.2),64.).a); c+=l*ray*(.25+on)*mix(vec3(.10,1.,.42),vec3(.55,.15,.75),smoothstep(.15,.85,u))*exp(-u*1.9); } return c/${n}.*1.5*smoothstep(.02,.16,d.y); }`;
const LIGHT = [[-12, .0016, .0028, .0058, 60], [-7, .0062, .0085, .0165, 21], [-4, .034, .025, .036, 8], [-2, .125, .088, .096, 3.0], [1, .37, .29, .26, 1.2], [4, .56, .50, .46, .86], [8, .65, .65, .62, .72], [15, .68, .78, .81, .66], [30, .63, .84, 1, .6], [90, .53, .78, 1.04, .6]];
export class Sky {
  constructor(R, noise) {
    this.R = R; const half = { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping };
    this.airRT = new T.WebGLRenderTarget(192, 96, { ...half }); this.envRT = new T.WebGLRenderTarget(512, 256, { ...half, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    this.sun = new T.Vector3(0, 1, 0); this.moon = new T.Vector3(0, -1, 0); this.L = new T.Vector3(0, 1, 0); this.sunC = new T.Color(); this.amb = new T.Color(); this.expo = 1; this.night = 0; this.haze = 1; this.last = new T.Vector3(9, 9, 9); this.age = 9;
    const q = this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(q); this.qc = new T.Camera();
    this.u = { air: { value: this.airRT.texture }, noi: { value: noise }, cl: { value: new T.Vector4(.45, .4, 1, .3) }, ct: { value: 0 }, sun: { value: this.sun }, moon: { value: this.moon }, L: { value: this.L }, sunC: { value: this.sunC }, amb: { value: this.amb }, night: { value: 0 }, time: { value: 0 }, haze: { value: 1 }, mir: { value: 1 }, aur: { value: 0 }, aurT: { value: null } };
    const m = fs => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: this.u, depthTest: false, depthWrite: false });
    this.airM = m(`varying vec2 v; uniform vec3 sun,moon; uniform float haze,night; ${SKYUV}${AIR} void main(){ vec3 d=skyDir(v); vec3 c=air(d,sun,haze)*22.; c+=air(d,moon,haze)*vec3(.6,.75,1.)*.055*smoothstep(-.08,.2,moon.y)*night; gl_FragColor=vec4(safe(c),1.); }`);
    const body = hq => `uniform sampler2D air; uniform vec3 sun,moon,L,sunC,amb; uniform float night,time; ${SKYUV}${CLOUD}${hq ? STARS : ''}uniform sampler2D aurT; uniform float aur;
      vec3 skyAt(vec3 d){ vec3 c=texture2D(air,skyUV(d)).rgb; ${hq ? 'if(night>.01) c+=stars(d,time)*night*.05*smoothstep(0.,.25,d.y);' : ''} if(aur*night>.01) c+=texture2D(aurT,vec2(atan(d.x,-d.z)*.1591549+.5,sqrt(max(d.y,0.)))).rgb*aur*night*.055; vec4 k=clouds(d,L,sunC,amb,${hq ? '1.' : '0.'});
        ${hq ? `float ms=dot(d,sun); vec3 disc=sunC*(smoothstep(.99994,.99997,ms)*160.*step(night,.5)); float mm=dot(d,moon); if(mm>.9996){ vec3 u=normalize(cross(moon,vec3(0.,1.,.01))); vec2 mp=vec2(dot(d,u),dot(d,cross(u,moon)))/.0098; float r=length(mp); disc+=vec3(.9,.95,1.)*.55*(1.-smoothstep(.93,1.,r))*(.62+.38*smoothstep(.25,.7,texture2D(noi,mp*.17+.4).a))*night; } c+=disc*(1.-k.a);` : ''}
        return c*(1.-k.a)+k.rgb; }`;
    // the northern lights are worked out in a small picture of their own, every fourth frame, and laid over the sky
    this.aurRT = new T.WebGLRenderTarget(1280, 160, { ...half, wrapS: T.RepeatWrapping }); this.u.aurT.value = this.aurRT.texture; this.aurM = m(`varying vec2 v; uniform float time; uniform sampler2D noi;${AUR(44)} void main(){ float a=(v.x-.5)*6.2831853,y=v.y*v.y,r=sqrt(max(0.,1.-y*y)); gl_FragColor=vec4(min(aurora(vec3(sin(a)*r,y,-cos(a)*r),time),vec3(8.)),1.); }`);
    this.envM = m(`varying vec2 v; ${body(0)} void main(){ gl_FragColor=vec4(min(safe(skyAt(skyDir(v))),vec3(30.)),1.); }`);
    this.domeM = new T.ShaderMaterial({ vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix*modelMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: `varying vec3 d; ${body(1)} void main(){ vec3 q=normalize(d); vec3 c=skyAt(vec3(q.x,max(q.y,0.),q.z)); gl_FragColor=vec4(safe(c),1.); }`, uniforms: this.u, side: T.BackSide, depthWrite: false });
    this.dome = new T.Mesh(new T.SphereGeometry(1, 40, 24), this.domeM); this.dome.frustumCulled = false; this.dome.renderOrder = 5; // after the water: most of the sky is hidden and costs nothing
  }
  /** hour 0..24 local solar time, latitude in degrees, `south` = heading of -z in degrees clockwise from north, `mir` -1 when the beach is shown mirrored */
  set(hour, lat, day, head, mir = 1) {
    const f = lat * PI / 180, dec = -.4093 * Math.cos(2 * PI * (day + 10) / 365), ha = (hour - 12) * PI / 12, vec = (h, dc, out) => { const y = Math.sin(f) * Math.sin(dc) + Math.cos(f) * Math.cos(dc) * Math.cos(h), e = -Math.cos(dc) * Math.sin(h), n = Math.sin(dc) * Math.cos(f) - Math.cos(dc) * Math.sin(f) * Math.cos(h), a = head * PI / 180; return out.set((e * Math.cos(a) - n * Math.sin(a)) * mir, y, -(n * Math.cos(a) + e * Math.sin(a))).normalize(); };
    vec(ha, dec, this.sun); vec(ha + PI + .5, -dec * .8, this.moon); const e = this.sun.y, day_ = Math.max(0, e), N = this.night = cl01((-.04 - e) / .13);
    const trans = (y, c) => { const m = 1 / (Math.max(y, 0) + .15 * (Math.max(y, 0) * 57.3 + 3.885) ** -1.253), h = this.haze; return c.setRGB(Math.exp(-m * (.046 + .035 * h)), Math.exp(-m * (.108 + .036 * h + .015)), Math.exp(-m * (.265 + .038 * h))); };
    if (N < .5) { this.L.copy(this.sun); trans(e, this.sunC).multiplyScalar(5.2 * cl01((e + .012) / .03)); } else { this.L.copy(this.moon); trans(this.moon.y, this.sunC).multiplyScalar(.012 * cl01((N - .5) * 2) * cl01(this.moon.y / .12)); this.sunC.g *= 1.12; this.sunC.b *= 1.35; }
    // average colour of the sky and the brightness the eye settles on, by height of the sun (measured from the sky above)
    const d = Math.asin(e) * 180 / PI; let k = 1; while (k < LIGHT.length - 1 && LIGHT[k][0] < d) k++; const A = LIGHT[k - 1], B = LIGHT[k], t = cl01((d - A[0]) / (B[0] - A[0])), lg = (a, b) => Math.exp(mix(Math.log(a), Math.log(b), t));
    this.amb.setRGB(lg(A[1], B[1]), lg(A[2], B[2]), lg(A[3], B[3])); this.expo = lg(A[4], B[4]); this.u.night.value = N; return day_;
  }
  /** redraws the sky picture when the light or the clouds have moved enough */
  bake(time, dt, force) {
    this.u.time.value = time % 1000; this.age += dt; if (this.u.aur.value * this.night > .01 && ((this.k = (this.k || 0) + 1) % 4 === 1 || force)) { const R = this.R, ac = R.autoClear; R.autoClear = true; this.quad.material = this.aurM; R.setRenderTarget(this.aurRT); R.render(this.qs, this.qc); R.setRenderTarget(null); R.autoClear = ac; } const mv = this.last.distanceTo(this.sun); if (!force && mv < .004 && this.age < 1.6) return; const moved = force || mv > .0008; this.age = 0; const R = this.R, ac = R.autoClear; R.autoClear = true;
    this.u.haze.value = this.haze; if (moved) { this.last.copy(this.sun); this.quad.material = this.airM; R.setRenderTarget(this.airRT); R.render(this.qs, this.qc); }
    this.quad.material = this.envM; R.setRenderTarget(this.envRT); R.render(this.qs, this.qc); R.setRenderTarget(null); R.autoClear = ac;
  }
}
const cl01 = x => Math.min(1, Math.max(0, x)), mix = (a, b, t) => a + (b - a) * t;
