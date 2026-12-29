// The water: draws the solved wave (wave.js) out to the horizon and the beach, with foam that belongs to the water itself.
// Every point of the surface knows which bit of still water it came from, so foam patterns and trails are kept in "still water"
// coordinates and are drawn up the face, stretched and thrown with the lip exactly as the water moves.
import * as T from 'three';
import { M, DT, NX, NSTEP, PERIOD } from './wave.js';
import { SKYUV } from './sky.js';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const ZF = 7, ZB = 13, FW = 88, FN = 512; // the table reaches this many wave heights in front and behind; foam window in metres and pixels
const HASH = 'float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y); } vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.31)); }';
/** Tiling textures, drawn once on the graphics chip: ripples and cloud noise, and foam lace. */
export function bakeTextures(R) {
  const q = new T.Mesh(new T.PlaneGeometry(2, 2)), s = new T.Scene(), c = new T.Camera(); q.frustumCulled = false; s.add(q);
  const run = (n, fs) => { const rt = new T.WebGLRenderTarget(n, n, { depthBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 }); q.material = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 v; ${HASH}
    float vn(vec2 p,float per){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+vec2(1,1),per)),f.x),f.y); }
    float fbm(vec2 p,float per){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*vn(p,per); p=p*2.+vec2(3.,7.); per*=2.; a*=.5; } return s/.984; }
    float billow(vec2 p,float per){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*abs(vn(p,per)*2.-1.); p=p*2.+vec2(5.,1.); per*=2.; a*=.5; } return s; }
    // distance to the nearest edge between cells: 0 on the web's strands
    vec2 web(vec2 p,float per){ vec2 i=floor(p),f=fract(p),mr; float md=9.; vec2 mg; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),r=g+h2(mod(i+g,per))-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } } md=9.; for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){ vec2 g=mg+vec2(x,y),r=g+h2(mod(i+g,per))-f; if(dot(mr-r,mr-r)>1e-5) md=min(md,dot(.5*(mr+r),normalize(r-mr))); } return vec2(md,length(mr)); }
    ${fs}` }); R.setRenderTarget(rt); R.render(s, c); q.material.dispose(); R.setRenderTarget(null); return rt.texture; };
  const noise = run(512, `void main(){ vec2 g=vec2(0.); vec2 w=(vec2(fbm(v*4.,4.),fbm(v*4.+9.,4.))-.5)*.10; for(int i=0;i<30;i++){ float n=float(i), k=3.+n*1.15, a=(h1(vec2(n,3.))-.5)*2.7+1.5708; vec2 K=floor(vec2(cos(a),sin(a))*k+.5); float ph=dot(K,v+w*.6)*6.2831853+h1(vec2(n,9.))*6.283, A=1.15/pow(length(K),.62); g+=K/length(K)*A*cos(ph)*exp(sin(ph)-1.); }
    gl_FragColor=vec4(.5+g*.105,billow(v*8.,8.),clamp((fbm(v*5.,5.)-.5)*1.75+.5,0.,1.)); }`);
  const foam = run(1024, `void main(){ vec2 w=vec2(fbm(v*6.,6.),fbm(v*6.+4.,6.))-.5, w2=vec2(fbm(v*22.,22.),fbm(v*22.+7.,22.))-.5; float n=fbm(v*9.+2.,9.);
    vec2 a=web((v+w*.16+w2*.03)*7.,7.), b=web((v+w*.12+w2*.04+.31)*18.,18.), c=web((v+w*.06+w2*.035+.77)*43.,43.); float n2=fbm(v*31.+5.,31.);
    // strands thin out and break first, the corners where three bubbles meet last longest
    #define ST(q,k) (exp(-q.x/k)*.62+smoothstep(.38,.86,q.y)*.62)
    float la=ST(a,.070)*(.55+.75*n2), lb=ST(b,.10)*(.45+.8*n2), lc=ST(c,.15);
    float big=max(la*smoothstep(.30,.55,n+.1*n2),lb*(.62+.55*smoothstep(.35,.65,1.-n)));
    gl_FragColor=vec4(clamp(max(big*.92,lc*.42),0.,1.), clamp(max(lb*.9,lc*.8*(.45+n)),0.,1.), clamp(lc*.45+billow(v*30.,30.)*.8,0.,1.), clamp((n-.5)*2.+.5,0.,1.)); }`);
  q.geometry.dispose(); return { noise, foam };
}

// ---------- the wave on the graphics chip: the same sums as wave.js ----------
const SURF = `
precision highp sampler2D;
uniform sampler2D tA,tB,tN; uniform vec4 uW,uP,uF; uniform vec3 uS; uniform vec2 uX; uniform vec3 uPv;
// uW: points, rows, first time, 1/step. uP: break point from the rider, peel speed, section and height variety. uF: height, time scale, landing time, swell spacing. uS: rows laid out in front, behind, total. uX: rider's place along and across still water
vec4 vary(float x){ x/=${NSTEP}.; float i=floor(x),f=x-i; f=f*f*(3.-2.*f); int a=int(mod(i,${NX}.)),b=int(mod(i+1.,${NX}.)); return mix(texelFetch(tN,ivec2(a,0),0),texelFetch(tN,ivec2(b,0),0),f); }
float sm(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
struct Pt{ vec3 p; vec3 n; vec3 tu; float tau; float h; float z0; float th; vec2 sky; float ext; };
// swell lines waiting further out, and the last wave's whitewater further in
vec2 swell(float x,float s,float h){ float y=0.,d=0.; for(int i=1;i<4;i++){ float n=float(i),c=-n*uF.w-vary(x+n*311.).z*9.,w=3.1*uF.x*(1.+.15*n),A=uF.x*(.66-.09*n)*(1.+.25*vary(x*.6+n*97.).w),q=(s-c)/w,e=A*exp(-q*q); y+=e; d+=e*-2.*q/w; } return vec2(y,d); }
Pt surf(float ix,float r){ Pt o; float xw=ix+uX.x; vec4 n0=vary(xw),n1=vary(xw+.8); o.tau=((uP.x-ix)/uP.y+n0.x*uP.z)/uF.y; float dt=(-1./uP.y+(n1.x-n0.x)/.8*uP.z)/uF.y;
  o.h=uF.x*(1.+n0.y*uP.w)*(1.-.42*sm((-3.-o.tau)/12.))*(1.-.5*sm((o.tau-uF.z-3.)/14.)); float k=clamp((o.tau-uW.z)*uW.w,0.,uW.y-1.001),k0=floor(k),g=k-k0; float live=step(.001,k)*step(k,uW.y-1.01); int u=int(clamp(r,0.,uW.x-1.)),K=int(uW.y)-1,j=int(k0);
  vec4 a=texelFetch(tA,ivec2(u,max(j-1,0)),0),b=texelFetch(tA,ivec2(u,j),0),c=texelFetch(tA,ivec2(u,min(j+1,K)),0),d=texelFetch(tA,ivec2(u,min(j+2,K)),0);
  vec4 q=b+.5*g*(c-a+g*(2.*a-5.*b+4.*c-d+g*(3.*(b-c)+d-a))), dq=.5*(c-a+g*(2.*(2.*a-5.*b+4.*c-d)+g*3.*(3.*(b-c)+d-a)))*uW.w*dt*live;
  vec4 l=mix(texelFetch(tB,ivec2(u,j),0),texelFetch(tB,ivec2(u,min(j+1,K)),0),g); o.sky=l.xy; o.th=q.w*o.h; o.z0=q.z*o.h; o.ext=0.;
  vec3 tx=vec3(1.,(dq.y+q.y*(n1.y-n0.y)/.8*uP.w)*o.h,-dq.x*o.h), tu=normalize(vec3(0.,l.w,-l.z)+vec3(0.,0.,1e-6)); o.p=vec3(ix,q.y*o.h,q.x*o.h);
  float e=r<0.?-r:r-uW.x+1.; if(e>0.){ bool f=r<0.; float m=f?uS.x:uS.y, w=e/m, s; if(f) s=e*2.2+pow(w,3.5)*700.; else s=e*3.4+pow(max(0.,w-.55)/.45,3.)*4200.; o.ext=s; float s0=o.p.z, y0=o.p.y; o.p.z=f?s0+s:s0-s; o.z0+=f?s:-s; o.p.y=y0*exp(-s*.08); vec2 sw=f?vec2(.30*uF.x*exp(-pow((o.p.z-uF.w)/(3.+uF.x*2.),2.))*step(.5,uPv.y),0.):swell(xw,o.p.z,o.h)*sm(s/14.); o.p.y+=sw.x; tu=normalize(vec3(0.,-sw.y,1.)); o.sky=vec2(0.,3.1416); o.th=2.*o.h; tx=vec3(1.,0.,0.); }
  o.p.z=-o.p.z; vec3 n=cross(tu,normalize(tx)); o.n=normalize(n+vec3(0.,1e-5,0.)); o.tu=tu; return o; }`;

export class Water {
  constructor(R, sky, tex, wave) {
    this.R = R; this.sky = sky; this.wave = wave; this.front = 34; this.back = 66;
    const u = this.u = { tA: { value: wave.A }, tB: { value: wave.B }, tN: { value: wave.N }, uW: { value: new T.Vector4(M, wave.K, wave.t0, 1 / DT) }, uP: { value: new T.Vector4() }, uF: { value: new T.Vector4() }, uS: { value: new T.Vector3(this.front, this.back, 0) }, uX: { value: new T.Vector2() },
      uTime: { value: 0 }, noi: { value: tex.noise }, foamT: { value: tex.foam }, fmap: { value: null }, uFo: { value: new T.Vector4() }, env: { value: sky.envRT.texture }, L: { value: sky.L }, sunC: { value: sky.sunC }, uScat: { value: new T.Color(.016, .205, .215) }, uDeep: { value: new T.Color(.003, .030, .045) }, uExt: { value: new T.Color(.62, .115, .135) }, uSand: { value: new T.Color(.42, .36, .24) }, uSh: { value: new T.Vector4(0, 1, 160, 40) }, uLace: { value: .49 }, uWind: { value: .5 }, uFog: { value: .00045 }, uDet: { value: 2 }, uBub: { value: 1 }, uPv: { value: new T.Vector3(1e4, 0, 0) }, uMk: { value: new T.Vector3() }, uBp: { value: new T.Vector3(0, -99, 0) }, uBf: { value: new T.Vector3(1, 0, 0) }, uBr: { value: new T.Vector3(0, 0, 1) }, uBl: { value: new T.Vector3(1.8, .5, 0) }, uHd: { value: new T.Vector3(0, -99, 0) } };
    // columns: close together near the rider, further apart towards both horizons; rows: every point of the table, then the sea and the beach side
    const X = []; for (let x = 0, d = .22; x < 3200; x += d) { X.push(x); if (x > 13) d *= x > 60 ? 1.16 : 1.045; } const xs = [...X.slice(1).reverse().map(x => -x), ...X], rows = []; for (let r = -this.front; r < 0; r++) rows.push(r); for (let r = 0; r < M; r++) rows.push(r); for (let r = 1; r <= this.back; r++) rows.push(M - 1 + r);
    const nx = xs.length, nr = rows.length, p = new Float32Array(nx * nr * 3), id = []; for (let j = 0; j < nr; j++) for (let i = 0; i < nx; i++) p.set([xs[i], rows[j], 0], (j * nx + i) * 3); for (let j = 0; j < nr - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; id.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); this.nets = [2, 1, 0].map(k => { if (!k) return new T.BufferAttribute(new Uint32Array(id), 1); const sx = k > 0 ? 2 : 1, sy = k > 1 ? 2 : 1, q = [], pick = (n, st) => { const r = []; for (let i = 0; i < n; i += st) r.push(i); if (r[r.length - 1] !== n - 1) r.push(n - 1); return r; }, I = pick(nx, sx), J = pick(nr, sy); for (let j = 0; j < J.length - 1; j++) for (let i = 0; i < I.length - 1; i++) { const a = J[j] * nx + I[i], b = J[j] * nx + I[i + 1], c = J[j + 1] * nx + I[i], d = J[j + 1] * nx + I[i + 1]; q.push(a, c, b, b, c, d); } return new T.BufferAttribute(new Uint32Array(q), 1); }); g.setIndex(this.nets[2]); this.geo = g; this.tris = id.length / 3;
    this.mat = new T.ShaderMaterial({ uniforms: u, vertexShader: `${SURF}
      centroid varying vec3 vP,vN,vU; centroid varying vec4 vM,vL; centroid varying float vE; uniform sampler2D noi; uniform float uTime; uniform vec3 uBp,uBl;
      void main(){ Pt o=surf(position.x,position.y); vec2 m=vec2(position.x+uX.x,o.z0+uX.y); float ww=smoothstep(uF.z+.6,uF.z+1.1,o.tau)*(1.-smoothstep(uF.z+6.,uF.z+16.,o.tau))*step(-3.,position.y);
        // whitewater boils: lumps that ride on the broken part, taller at its front
        if(ww>.01){ float f=smoothstep(.06,.55,o.p.y/(o.h*.45)); vec2 q=vec2(m.x,-o.p.z-o.p.y+uTime*1.7)*.17/uF.x; float b=textureLod(noi,q,4.4).b+textureLod(noi,q*2.1+vec2(uTime*.03,.3),4.4).b*.45; float k=(b-.50)*o.h*.40*smoothstep(uF.z+.7,uF.z+1.9,o.tau)*f*exp(-max(o.tau-uF.z-2.,0.)*.12)*(1.-smoothstep(.7,2.1,o.p.z/o.h))*smoothstep(uBl.x*.5,uBl.x*2.2,length(o.p-uBp)); o.p+=normalize(o.n+vec3(0.,.55,-.30))*k; }
        float c=(textureLod(noi,m/64.+uTime*vec2(.004,.011),2.).a-.5)*.5+(textureLod(noi,m/23.-uTime*vec2(.01,.02),2.).a-.5)*.2; { float bd=length(o.p-uBp); o.p.y+=c*uWind_*(o.ext>0.?1.:.35)*smoothstep(uBl.x*.5,uBl.x*1.6,bd); o.p-=o.n*.055*exp(-bd*bd/(uBl.x*uBl.x*.10)); }
        vP=o.p; vN=o.n; vU=o.tu; vM=vec4(m,o.tau,position.y); vL=vec4(o.sky,o.th,o.h); vE=o.ext; gl_Position=projectionMatrix*viewMatrix*vec4(o.p,1.); }`.replace('uWind_', '.8').replace('uniform float uTime;', 'uniform float uTime;'),
      fragmentShader: `precision highp float; precision highp int; centroid varying vec3 vP,vN,vU; centroid varying vec4 vM,vL; centroid varying float vE; uniform sampler2D noi,foamT,fmap,env; uniform vec3 L,sunC,uScat,uDeep,uExt,uSand; uniform vec4 uF,uFo,uSh; uniform vec3 uMk,uBp,uBf,uBr,uBl,uHd,uPv; uniform float uTime,uLace,uWind,uFog,uDet; uniform vec2 uX; ${SKYUV}
      // how much of direction d is open sky, seen from this point of the wave (the lip and the face block the rest)
      float open(vec3 d,vec2 w,float s){ float a=atan(max(d.y,.004),-d.z); s+=.8*smoothstep(.6,.98,abs(d.x)); return smoothstep(w.x-s,w.x+s*.6,a+step(w.x,.02)*s*2.)*(1.-smoothstep(w.y-s*.6,w.y+s,a-step(3.12,w.y)*s*2.)); }
      void main(){ vec3 V=cameraPosition-vP; float D=max(length(V),.02); V/=D; vec3 N=normalize(vN),U=normalize(vU),X=cross(N,U); X=normalize(X+vec3(1e-4,0.,0.)); X*=X.x<0.?-1.:1.; vec2 m=vM.xy; float tau=vM.z,h=vL.w;
        // ripples ride on the water and slowly run with the wind; far away they melt into roughness
        vec2 mr=m+vec2(0.,vP.y*.9); vec2 g0=texture2D(noi,mr/32.+uTime*vec2(.003,-.006)).xy-.5,g1=texture2D(noi,mr.yx/8.+uTime*vec2(-.021,.012)).yx-.5,g2=texture2D(noi,mr/2.+uTime*vec2(.03,-.05)).xy-.5; float nf=1./(1.+D*.035);
        float st=smoothstep(.15,.7,1.-N.y); vec2 rib=(texture2D(noi,vec2(m.x/2.3,m.y/26.)).xy-.5)+(texture2D(noi,vec2(m.x/.9+.3,m.y/15.)).xy-.5)*.6*nf; // water drawn up the face stretches into fine ribs
        vec2 sl=(g0*1.2+g1*1.35+g2*1.0*nf)*uWind*(1.-.35*st)+vec2(rib.x*.50*st,0.); vec3 n=normalize(N-X*sl.x-U*sl.y); float nv=dot(n,V); if(nv<.03){ n=normalize(n+V*(.03-nv)); nv=.03; }
        vec3 I=textureLod(env,vec2(.5,.72),8.).rgb; float ao=clamp(mix((cos(vL.x)-cos(vL.y))*.5,1.,.1),0.,1.), sv=open(L,vL.xy,.05)*smoothstep(-.02,.03,L.y); vec3 bq=vP-uBp; float bz=dot(bq,uBf)/(uBl.x*.52),bx=dot(bq,uBr)/(uBl.y*.62), be=length(vec2(bz,bx)); if(be<3.){ ao*=mix(.42,1.,smoothstep(.55,1.45,be)); sv*=mix(.25,1.,smoothstep(.6,1.15,be)); }
        { vec3 ba=uHd-uBp, d0=uBp-vP; float bb=dot(ba,ba),bl_=dot(ba,L),db=dot(d0,ba),dl=dot(d0,L),dn=max(bb-bl_*bl_,1e-4); float sc=clamp((bl_*dl-db)/dn,0.,1.); float tl=dot(d0+ba*sc,L); if(tl>0.) sv*=smoothstep(.10,.26+tl*.03,length(d0+ba*sc-L*tl)); }
        ao=max(ao,.62*smoothstep(uF.z+.3,uF.z+1.3,tau)*(1.-smoothstep(.0,.10,vP.y/h))*step(vM.w,uMk.z)); vec3 E=I*ao+dot(I,vec3(.33))*vec3(.05,.44,.42)*(1.-ao)*.55;
        // light inside the water: scattered back from below, and shining through where the wave is thin
        float thk=max(vL.z,0.); vec3 tr=exp(-uExt*thk*1.15); float mu=max(dot(-V,normalize(L-N*.15)),0.); float thin=1.-smoothstep(0.,2.6,thk); float mo=texture2D(noi,m/vec2(9.,30.)+.7).a*.6+texture2D(noi,m/vec2(3.1,12.)).a*.4; vec3 uSc=uScat*(.62+.76*mo); vec3 body=uDeep*(I*2.6+sunC*max(L.y,0.)*.5);
        float rp=dot(n-N,vec3(0.,.8,.0))+dot(n-N,L)*.8; body+=uSc*(E*(.36+rp*.5)+sunC*sv*max(dot(n,L)*.6+.4,0.)*max(L.y+.1,0.)*.11); body+=uSc*tr*(I*.62+sunC*(.03+.85*pow(mu,4.)+.14*mu))*(.12+.88*thin)*(1.+rp*1.5);
        // nearer the beach the bottom shows through
        float dsh=uSh.z-(vP.x*uSh.x-vP.z*uSh.y); float sh=exp(-max(dsh,0.)/uSh.w)*(1.-smoothstep(.1,.9,vP.y/uF.x)); float reef=texture2D(noi,m/128.).a*.6+texture2D(noi,m/32.+.4).a*.4; vec3 bot=uSand*mix(.35,1.,smoothstep(.35,.62,reef)); body=mix(body,(bot*.42+uSc*.65)*(E*.75+sunC*max(L.y,0.)*sv*.27),sh*.85);
        float F=.02+.98*pow(clamp(1.-nv,0.,1.),5.); F*=mix(1.,.72,smoothstep(20.,300.,D)); vec3 r=reflect(-V,n); r.y=abs(r.y)+.012; r=normalize(r); float lod=mix(1.4,3.6,smoothstep(5.,240.,D)); vec3 S=textureLod(env,skyUV(r),lod).rgb; float oR=open(r,vL.xy,.09); vec3 refl=S*oR+(uDeep*I*3.5+uScat*E*.4)*(1.-oR);
        vec3 c=mix(body,refl,F);
        // sun and moon glitter
        vec3 H=normalize(V+L); vec3 nx=dFdx(n),ny=dFdy(n); float ro=mix(.075,.20,smoothstep(4.,200.,D)),a2=min(ro*ro+min((dot(nx,nx)+dot(ny,ny))*.5,.12),.5); a2*=a2; float nh=max(dot(n,H),0.),dd=nh*nh*(a2-1.)+1.; c+=sunC*min(a2/(3.14159*dd*dd)*.25/max(nv,.12)*max(dot(n,L),0.),9.)*(.02+.98*pow(clamp(1.-dot(V,H),0.,1.),5.))*sv;
        // ---- foam ----
        vec2 fu=(vec2(vP.x,m.y-uX.y)+uFo.xy)/uFo.z; vec2 fd=vec2(0.); if(fu.x>0.&&fu.x<1.&&fu.y>0.&&fu.y<1.){ vec2 q=min(fu,1.-fu); fd=texture2D(fmap,fu).rg*smoothstep(0.,.05,min(q.x,q.y)); }
        float bl=texture2D(noi,m/64.+.13).a,b2=texture2D(noi,m/16.+.5).a; vec2 mw=m+(vec2(b2,texture2D(noi,m.yx/11.+.2).a)-.5)*1.9; vec4 f1=mix(texture2D(foamT,mw/vec2(8.,11.)),texture2D(foamT,(mw*mat2(.79,.61,-.61,.79))/vec2(14.,17.)+.4),smoothstep(.42,.58,bl)),f2=texture2D(foamT,mw.yx/4.+.21);
        float land=uF.z, ww=smoothstep(land-.05,land+.9,tau)*step(-6.,vM.w)*step(vE,.01)*mix(smoothstep(uMk.x-20.,uMk.x-8.,vM.w),smoothstep(.012,.06,vP.y/h)*step(uMk.x-34.,vM.w),smoothstep(land+.7,land+1.4,tau))*exp(-max(tau-land-7.,0.)*.12)*(1.-.75*smoothstep(uMk.z+6.,uMk.z+34.,vM.w));
        float b3=texture2D(noi,m/vec2(128.,64.)+.77).a; float a=min(uLace*(.30+.95*smoothstep(.26,.74,bl*.40+b2*.28+b3*.32)),.58); a=max(a,fd.r); a=max(a,ww*1.35); if(uBl.z>0.) a=max(a,uBl.z*(1.-smoothstep(.95,1.55,be))*(1.-smoothstep(-.2,.75,bz))*(.75+.5*b2));
        // the last wave's whitewater further in, and foam along the beach
        float sb=-vP.z-uF.w-vary_(m.x)*3., old=exp(-max(-sb,0.)/(9.+uF.x*3.))*(1.-smoothstep(-1.,3.,sb))*(1.-smoothstep(-5.,3.,vP.x-uPv.x)); a=max(a,old*1.1*step(.5,vE)*step(0.,-vP.z)); a=max(a,(1.-smoothstep(1.,9.,dsh+(b2-.5)*9.))*.9);
        float br=texture2D(noi,m/2.9+.3).b, lace=max(f1.r*(.72+.62*br),f2.g*(.25+.75*smoothstep(.3,.75,a))), px=clamp(fwidth(lace)*.9,.02,.5); float t=1.-a; float cov=smoothstep(t-px-.06,t+px+.20,lace+(f2.b-.42)*.20+smoothstep(.7,1.1,a)*.75)*smoothstep(.02,.12,a); cov=mix(cov,smoothstep(.1,1.05,a)*.8,smoothstep(.25,.5,px)*step(a,.95));
        float bump=f2.b*.5+f1.b*.5; vec3 nfm=normalize(N+X*(f1.g-.4)*.45-U*(f2.r-.4)*.45+vec3(0.)); vec2 wq=vec2(m.x,-vP.z-vP.y+uTime*1.7)*.17/uF.x; float cv=1.; if(ww>.01){ vec2 e=vec2(.004,0.),w1=wq*1.9+vec2(.2,uTime*.02),w2=wq*5.3-vec2(uTime*.03,.4); float w0=texture2D(noi,w1).b*.8+texture2D(noi,w2).b*.4, wx=texture2D(noi,w1+e*2.).b*.8+texture2D(noi,w2+e*3.).b*.4-w0, wy=texture2D(noi,w1+e.yx*2.).b*.8+texture2D(noi,w2+e.yx*3.).b*.4-w0; float mi=texture2D(foamT,vec2(m.x,-vP.z-vP.y+uTime*1.7)/1.7).b*.6+texture2D(foamT,vec2(m.x,-vP.z-vP.y+uTime*1.2)/.7).g*.5;
          nfm=normalize(nfm*.8+vec3(0.,.35,0.)-(X*wx+U*wy)*2.4*ww); cv=mix(1.,(.74+.30*smoothstep(.12,.70,w0))*(.86+.24*mi),ww); }
        float cav=cv; vec3 fc=(sunC*sv*(max(dot(nfm,L),0.)*.80+.12)*.27+E*mix(.92,.80,ww)*(.7+.3*nfm.y))*(.80+.28*bump)*mix(vec3(.80,.90,.96),vec3(1.),smoothstep(.70,1.,cav))*cav; fc+=sunC*tr*pow(mu,3.)*.10;
        float rb=0.; // the surfer's dark reflection
        { vec3 ba=uHd-uBp,d0=uBp-vP; float bb=dot(ba,ba),bl_=dot(ba,r),db=dot(d0,ba),dl=dot(d0,r),dn=max(bb-bl_*bl_,1e-4),sc=clamp((bl_*dl-db)/dn,0.,1.),tl=dot(d0+ba*sc,r); if(tl>0.) rb=(1.-smoothstep(.10,.30,length(d0+ba*sc-r*tl))); } c*=1.-.45*rb*F*3.*step(F,.33);
        // bubbles under the surface lighten the water around fresh foam
        float air=clamp(fd.g*.8+a*.25*step(.5,a)+ww*.5,0.,1.); c=mix(c,uScat*1.5*(E*.75+sunC*sv*.16)+E*vec3(.02,.05,.06),air*.55*(1.-F));
        c=mix(c,fc,clamp(cov*mix(.46+.62*br,1.,smoothstep(.5,.95,a)),0.,1.));
        float hz=1.-exp(-D*uFog); c=mix(c,textureLod(env,skyUV(normalize(vec3(-V.x,.015,-V.z))),3.).rgb,hz*hz*.9+hz*.1);
        gl_FragColor=vec4(safe(c),1.); }`.replace('void main(){ vec3 V=', 'float vary_(float x){ return texture2D(noi,vec2(x/256.,.37)).a*2.-1.; }\n      void main(){ vec3 V=') });
    this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false;
    // ---------- foam memory: a window of still water around the rider; each frame it fades a little and new foam is added where water breaks ----------
    const rt = () => new T.WebGLRenderTarget(FN, FN, { type: T.HalfFloatType, format: T.RGFormat, depthBuffer: false }); this.fa = rt(); this.fb = rt(); this.first = 1; this.ox = this.oz = 0;
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.Camera();
    this.fade = new T.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, sh: { value: new T.Vector2() }, k: { value: new T.Vector2(1, 1) } }, fragmentShader: `uniform sampler2D t; uniform vec2 sh,k; void main(){ ivec2 p=ivec2(gl_FragCoord.xy)+ivec2(sh); vec2 c=(p.x<0||p.y<0||p.x>=${FN}||p.y>=${FN})?vec2(0.):texelFetch(t,p,0).rg; bvec2 ok=lessThan(floatBitsToUint(c)&uvec2(0x7f800000u),uvec2(0x7f800000u)); c=vec2(ok.x?c.x:0.,ok.y?c.y:0.); gl_FragColor=vec4(clamp(c*k-vec2(.00002),0.,1.2),0.,1.); }` });
    const add = { transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor };
    this.src = new T.ShaderMaterial({ ...add, uniforms: { ...u, dt: { value: .016 } }, vertexShader: `${SURF}
      varying float vS; varying vec2 vm; uniform vec4 uFo; uniform vec3 uMk; void main(){ Pt o=surf(position.x,position.y); float r=position.y; float land=smoothstep(uF.z-.12,uF.z+.25,o.tau), lip=smoothstep(uMk.y-9.,uMk.y,r)*(1.-smoothstep(uMk.z+2.,uMk.z+16.,r)); float edge=smoothstep(.15,uF.z,o.tau)*(1.-smoothstep(0.,7.,abs(r-uMk.y)))*.62; float body=land*smoothstep(uMk.x-14.,uMk.x,r)*(1.-smoothstep(uMk.z+10.,uMk.z+34.,r));
        vS=max(edge,max(lip*land,body*.9))*exp(-max(o.tau-uF.z-2.,0.)*.09); vm=vec2(position.x+uX.x,o.z0+uX.y); if(position.y<-4.||position.y>uW.x-1.) vS=0.; vec2 q=(vec2(position.x,o.z0)+uFo.xy)/uFo.z*2.-1.; gl_Position=vec4(q,0.,1.); }`,
      fragmentShader: `varying float vS; varying vec2 vm; uniform sampler2D noi; void main(){ float n=texture2D(noi,vm/8.).b*.7+texture2D(noi,vm/2.7).b*.5; float s=clamp(vS*(.72+n*.75),0.,1.); gl_FragColor=vec4(s,s*.95,0.,1.); }` });
    const near = new T.BufferGeometry(); { const kx = xs.map((x, i) => i).filter(i => Math.abs(xs[i]) < 60 && (i % 2 === 0)), kr = rows.map((r, i) => i).filter(i => rows[i] >= -4 && rows[i] < M && rows[i] % 2 === 0), q = [], t = []; for (const j of kr) for (const i of kx) q.push(xs[i], rows[j], 0); for (let j = 0; j < kr.length - 1; j++) for (let i = 0; i < kx.length - 1; i++) { const a = j * kx.length + i, b = a + 1, c = a + kx.length, d = c + 1; t.push(a, c, b, b, c, d); } near.setAttribute('position', new T.Float32BufferAttribute(q, 3)); near.setIndex(t); const g = this.srcG = new T.BufferGeometry(), l = []; g.setAttribute('position', near.attributes.position); for (let j = 0; j < kr.length; j++) for (let i = 0; i < kx.length - 1; i++) l.push(j * kx.length + i, j * kx.length + i + 1); g.setIndex(l); } // the lines keep thin slivers of stretched water from falling between the picture's dots
    this.srcMesh = new T.Mesh(near, this.src); this.srcMesh.frustumCulled = false; this.ss = new T.Scene(); this.ss.add(this.srcMesh); { const l = new T.LineSegments(this.srcG, this.src); l.frustumCulled = false; this.ss.add(l); }
    // trails: short strokes left by the board, given in still-water coordinates
    this.strokes = []; const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(new Float32Array(48 * 18), 3).setUsage(T.DynamicDrawUsage)); sg.setAttribute('uv2', new T.BufferAttribute(new Float32Array(48 * 18), 3).setUsage(T.DynamicDrawUsage)); this.stroke = new T.Mesh(sg, new T.ShaderMaterial({ ...add, uniforms: { noi: { value: tex.noise } }, vertexShader: 'attribute vec3 uv2; varying vec3 q; varying vec2 p; void main(){ q=uv2; p=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec3 q; varying vec2 p; uniform sampler2D noi; void main(){ float e=1.-abs(q.x); float n=texture2D(noi,p*7.).b; gl_FragColor=vec4(q.y*smoothstep(0.,.5,e)*(.75+n*.6),q.z*smoothstep(0.,.7,e),0.,1.); }' })); this.stroke.frustumCulled = false; this.ts = new T.Scene(); this.ts.add(this.stroke);
  }
  detail(d) { this.geo.setIndex(this.nets[d]); }
  setWave(w) { this.wave = w; const u = this.u; u.tA.value = w.A; u.tB.value = w.B; u.uW.value.set(M, w.K, w.t0, 1 / DT); this.first = 1; }
  /** a stroke of foam between two points of still water (x along, z across, metres), with width, foam and bubbles */
  mark(x0, z0, x1, z1, w, foam, air) { if (this.strokes.length < 48) this.strokes.push([x0, z0, x1, z1, w, foam, air]); }
  /** xs: the rider's place along the crest; time in seconds */
  update(xs, time, dt) {
    const w = this.wave, u = this.u, W = FW, px = W / FN; u.uP.value.set(w.x - xs, w.peel, w.sect, w.lump); u.uF.value.set(w.H, w.ts, w.td, this.gap || 85); u.uX.value.set(((xs % PERIOD) + PERIOD) % PERIOD, ((w.adv % PERIOD) + PERIOD) % PERIOD); u.uTime.value = time % 4096; u.uMk.value.set(w.inner, w.tip, w.crest);
    const ox = Math.floor((xs - W * .62) / px), oz = Math.floor((w.adv - W * .60) / px), R = this.R, ac = R.autoClear; R.autoClear = false; u.uFo.value.set(xs - ox * px, w.adv - oz * px, W, 0);
    const pass = steps => { const f = this.fade.uniforms; f.t.value = this.fa.texture; f.sh.value.set(this.first ? 99999 : ox - this.ox, this.first ? 0 : oz - this.oz); f.k.value.set(Math.exp(-steps * .085), Math.exp(-steps * .22)); this.quad.material = this.fade; R.setRenderTarget(this.fb); R.render(this.qs, this.qc); this.ox = ox; this.oz = oz; this.first = 0; R.render(this.ss, this.qc);
      if (this.strokes.length) { const g = this.stroke.geometry, P = g.attributes.position.array, Q = g.attributes.uv2.array; let i = 0; for (const [x0, z0, x1, z1, wd, fo, ai] of this.strokes) { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * wd, nz = dx / l * wd, ex = dx / l * wd * .3, ez = dz / l * wd * .3, c = (x, z) => [((x - ox * px) / W) * 2 - 1, ((z - oz * px) / W) * 2 - 1, 0], A = c(x0 - nx - ex, z0 - nz - ez), B = c(x0 + nx - ex, z0 + nz - ez), C = c(x1 - nx + ex, z1 - nz + ez), D = c(x1 + nx + ex, z1 + nz + ez); [[A, -1], [B, 1], [C, -1], [C, -1], [B, 1], [D, 1]].forEach(([p, s]) => { P.set(p, i); Q.set([s, fo, ai], i); i += 3; }); } g.setDrawRange(0, i / 3); g.attributes.position.needsUpdate = g.attributes.uv2.needsUpdate = true; R.render(this.ts, this.qc); this.strokes.length = 0; }
      [this.fa, this.fb] = [this.fb, this.fa]; };
    pass(dt); u.fmap.value = this.fa.texture; R.setRenderTarget(null); R.autoClear = ac;
  }
}
