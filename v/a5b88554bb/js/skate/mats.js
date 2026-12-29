// The surfaces of the city, painted by the graphics chip once at the start: brick, sidewalk, asphalt, granite, limestone,
// wood and so on, each as a colour picture (with how rough it is) and a relief picture. One shader draws the whole city with them.
import * as T from 'three';
import { SKYUV } from '../surf/sky.js';
import { canvasTex } from '../core.js';
export const L = { plain: 0, brick: 1, walk: 2, road: 3, granite: 4, ashlar: 5, brown: 6, paver: 7, wood: 8, shutter: 9, soil: 10, signs: 11 };
/** metres covered by one picture: across, up */
export const TILE = [[1.2, 1.2], [1.704, 1.608], [3, 3], [4, 4], [1.5, 1.5], [2.4, 2.4], [2.4, 2.4], [1.68, 1.68], [1, 1], [1, 1], [2, 2], [1, 1]];
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const NOI = `
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } vec2 h2(vec2 p){ return vec2(h1(p),h1(p+37.7)); }
float vn(vec2 p,vec2 per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(mod(i,per)),h1(mod(i+vec2(1,0),per)),f.x),mix(h1(mod(i+vec2(0,1),per)),h1(mod(i+vec2(1,1),per)),f.x),f.y); }
float fb(vec2 p,vec2 per){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p,per); p*=2.; per*=2.; a*=.5; } return s/.97; } float fb(vec2 p,float n){ return fb(p*n,vec2(n)); }
vec3 cell(vec2 p,float per){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y),c=mod(i+g,per); float d=length(g+h2(c)-f); if(d<a){ b=a; a=d; id=h1(c+5.1); } else b=min(b,d); } return vec3(a,b-a,id); }`;
// each surface: colour c (as the eye would name it, squared later), roughness r, height h in millimetres
const SURF = `
void brickAt(vec2 g,float w,float hh,float mort,out float e,out float id,out vec2 q){ float row=floor(g.y/hh); float head=step(5.5,mod(row,6.)); float bw=mix(w,w*.5,head); float x=g.x+mod(row,2.)*w*.5*(1.-head)+head*w*.25; float col=floor(x/bw); q=vec2(x-col*bw,g.y-row*hh); id=h1(vec2(mod(col,1704./bw)+head*31.,row)); vec2 d=min(q,vec2(bw,hh)-q); e=min(d.x,d.y)-mort*.5; }
void surf(vec2 p,out vec3 c,out float r,out float h){ float n=fb(p,6.),m=fb(p+.37,24.),f=fb(p+.11,96.); c=vec3(.9); r=.6; h=0.;
#if K == 0
  c=vec3(.93+.05*n+.03*f); r=.8+.2*f; h=(f-.5)*.35+(m-.5)*.3;
#elif K == 1
  float e,id; vec2 q; vec2 g=p*vec2(1704.,1608.)+(vec2(m,fb(p+.7,24.))-.5)*5.; brickAt(g,213.,67.,10.,e,id,q); float k=smoothstep(-.5,2.6,e+(f-.5)*3.);
  float id2=fract(id*17.3); vec3 b=mix(vec3(.60,.33,.25),vec3(.73,.44,.33),id); b=mix(b,vec3(.40,.22,.20),step(.90,id2)*.75); b=mix(b,vec3(.80,.52,.38),step(id2,.08)*.6); b*=.80+.30*m+.16*f; b=mix(b,b*.72,smoothstep(.62,.8,fb(p+.5,48.))*.6);
  vec3 mo=vec3(.72,.67,.60)*(.78+.3*f+.12*n); c=mix(mo,b,k); r=mix(.97,.82+.1*f,k); h=k*(7.+(id-.5)*2.4)+(f-.5)*2.2*(1.3-k)+(m-.5)*1.2;
#elif K == 2
  vec2 g=p*2.,s=floor(g),q=fract(g); float id=h1(s+3.),e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))*1500.; vec3 ce=cell(p*90.,90.); float gr=fb(p+.2,190.); c=mix(vec3(.70,.685,.655),vec3(.79,.775,.74),id*.7+.3*n)*(.90+.14*m+.12*gr); c*=1.-.10*step(.80,ce.z)*smoothstep(.45,.2,ce.x);
  float st=smoothstep(.55,.78,fb(p+.61,5.)*.7+m*.3); c=mix(c,c*vec3(.74,.72,.70),st*.55); c*=1.-.22*smoothstep(60.,4.,e)*(.5+m); r=.92-.1*st; h=(gr-.5)*.9+(m-.5)*.8+sin(p.y*3000./9.+m*4.)*.10; float j=smoothstep(3.,6.5,e+(f-.5)*2.); c*=mix(.42,1.,j); h-=(1.-j)*7.+smoothstep(16.,6.,e)*1.4;
  vec3 gu=cell(p*13.,13.); float gg=step(.72,gu.z)*(1.-smoothstep(.055,.085,gu.x+(f-.5)*.03)); c=mix(c,c*.52,gg*.75); vec3 cr=cell(p*3.+(vec2(m,fb(p+.9,24.))-.5)*.35,3.); float ck=(1.-smoothstep(.0,.0055,cr.y))*step(.5,fb(p+.83,4.)); c*=1.-.6*ck; h-=ck*2.;
#elif K == 3
  vec3 a=cell(p*230.,230.),b=cell(p*430.,430.); float s=(1.-smoothstep(.25,.5,a.x)),t=1.-smoothstep(.25,.5,b.x); float w=fb(p+.3,3.); c=mix(vec3(.265,.265,.27),mix(vec3(.36,.355,.35),vec3(.56,.54,.52),a.z),s*(.55+.45*n)); c=mix(c,vec3(.46),t*.25); c*=.80+.34*w+.10*(m-.5); r=.93; h=s*2.1+t*.9+(m-.5)*1.5;
  vec3 cr=cell(p*4.+(vec2(m,fb(p+.9,24.))-.5)*.4,4.); float ck=(1.-smoothstep(.0,.006,cr.y))*smoothstep(.48,.56,fb(p+.13,3.)); c*=1.-.55*ck; h-=ck*3.;
#elif K == 4
  vec3 a=cell(p*120.,120.),b=cell(p*260.,260.),d=cell(p*70.+.5,70.); c=mix(vec3(.70,.69,.68),vec3(.80,.78,.76),a.z); c=mix(c,vec3(.72,.64,.60),step(.72,d.z)*.45); c=mix(c,vec3(.27,.27,.29),step(.84,b.z)*(1.-smoothstep(.35,.6,b.x))*.85); c*=.92+.12*n+.06*m; r=.42+.25*n+.12*step(.84,b.z); h=(f-.5)*.25;
#elif K == 5
  vec2 g=p*vec2(2.,4.); float row=floor(g.y); g.x+=mod(row,2.)*.5; vec2 s=vec2(mod(floor(g.x),2.),row),q=fract(g)*vec2(1200.,600.); float id=h1(s+9.); vec2 d=min(q,vec2(1200.,600.)-q); float e=min(d.x,d.y)+(f-.5)*2.; c=mix(vec3(.79,.765,.71),vec3(.86,.84,.79),id)*(.90+.12*n+.08*m+.05*f); c=mix(c,c*vec3(.80,.78,.74),smoothstep(.6,.85,fb(p+.4,9.))*.5); float j=smoothstep(2.5,5.5,e); c*=mix(.62,1.,j); r=.84; h=(f-.5)*.8+(m-.5)*.6-(1.-j)*6.;
#elif K == 6
  float la=fb(p*vec2(3.,40.),vec2(3.,40.)); c=vec3(.90)*(.80+.16*n+.10*m+.10*f+.08*la); r=.9; h=(f-.5)*1.6+(m-.5)*1.2;
#elif K == 7
  vec2 g=p*16.; vec2 i=floor(g),q=fract(g); float k=mod(i.x-i.y,4.); vec2 o=k<.5?vec2(0.):k<1.5?vec2(1.,0.):k<2.5?vec2(0.,1.):vec2(0.); bool hz=k<1.5; vec2 id0=k<.5?i:k<1.5?i-vec2(1.,0.):k<2.5?i-vec2(0.,1.):i; vec2 sz=hz?vec2(210.,105.):vec2(105.,210.); vec2 z=(q+o)*105.; z+=(vec2(m,fb(p+.7,24.))-.5)*4.; vec2 d=min(z,sz-z); float e=min(d.x,d.y); float id=h1(mod(id0,16.)+(hz?0.:50.)); float b=smoothstep(2.,5.5,e+(f-.5)*3.); vec3 cc=mix(vec3(.56,.30,.24),vec3(.70,.41,.31),id)*(.80+.24*m+.16*f); cc=mix(cc,cc*.66,step(.85,fract(id*13.))*.7); c=mix(vec3(.36,.33,.29)*(.7+.5*f),cc,b); r=mix(.98,.86,b); h=b*(5.+(id-.5)*4.)+(f-.5)*1.6;
#elif K == 8
  float g=fb(p*vec2(3.,60.),vec2(3.,60.)),g2=fb(p*vec2(6.,190.)+n*2.,vec2(6.,190.)); c=vec3(.95)*(.62+.34*g+.18*g2); r=.72+.2*g2; h=(g-.5)*1.4+(g2-.5)*.9;
#elif K == 9
  float y=fract(p.y*11.); float w=.5-.5*cos(y*6.2832); c=vec3(.88)*(.72+.22*w)*(.9+.16*n)*(1.-.22*smoothstep(.6,.8,fb(p*vec2(12.,3.),vec2(12.,3.)))); r=.55+.2*m; h=w*11.;
#else
  vec3 a=cell(p*40.,40.); c=mix(vec3(.30,.23,.16),vec3(.42,.34,.24),m)*(.7+.5*f); c=mix(c,vec3(.36,.42,.18)*(.7+.6*a.z),smoothstep(.42,.6,n+(m-.5)*.5)); c=mix(c,mix(vec3(.75,.50,.18),vec3(.62,.30,.14),a.z),step(.80,fract(a.z*7.))*(1.-smoothstep(.22,.3,a.x))); r=1.; h=m*14.+(1.-a.x)*5.;
#endif
}`;
/** paints every surface; signs: a function drawing the shop signs on a 1024 canvas */
export function bakeCity(R, signs) {
  const q = new T.Mesh(new T.PlaneGeometry(2, 2)), s = new T.Scene(), cam = new T.Camera(), n = 12, was = R.getRenderTarget(), ac = R.autoClear; q.frustumCulled = false; s.add(q); R.autoClear = true;
  const arr = z => { const t = new T.WebGLArrayRenderTarget(z, z, n, { depthBuffer: false, generateMipmaps: true }); Object.assign(t.texture, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 8 }); return t; }, col = arr(1024), nor = arr(512);
  const go = (rt, k, m) => { q.material = m; rt.texture.generateMipmaps = k === n - 1; R.setRenderTarget(rt, k); R.render(s, cam); m.dispose(); };
  const mk = (k, body) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, defines: { K: k }, fragmentShader: `varying vec2 v; ${NOI}${SURF} void main(){ ${body} }` });
  for (let k = 0; k < n - 1; k++) { const t = TILE[k]; go(col, k, mk(k, 'vec3 c; float r,h; surf(v,c,r,h); gl_FragColor=vec4(clamp(c,0.,1.),r);')); go(nor, k, mk(k, `vec3 c; float r,h,a,b; const float e=1./512.; surf(v,c,r,h); surf(fract(v+vec2(e,0.)),c,r,a); surf(fract(v+vec2(0.,e)),c,r,b); vec2 g=vec2(h-a,h-b)/vec2(${(t[0] * 1000 / 512).toFixed(3)},${(t[1] * 1000 / 512).toFixed(3)}); gl_FragColor=vec4(clamp(g*.5,-1.,1.)*.5+.5,clamp(h/14.+.5,0.,1.),1.);`)); }
  { const t = canvasTex(1024, 1024, signs, false); go(col, n - 1, new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { t: { value: t } }, fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb,.5); }' })); go(nor, n - 1, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 v; void main(){ gl_FragColor=vec4(.5,.5,.5,1.); }' })); t.dispose(); }
  R.setRenderTarget(was); R.autoClear = ac; q.geometry.dispose(); return { col, nor };
}
/** new shop signs for another city, painted over the old ones */
export function resign(R, tex, signs) { const t = canvasTex(1024, 1024, signs, false), q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { t: { value: t } }, fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,v).rgb,.5); }' })), s = new T.Scene(), was = R.getRenderTarget(); q.frustumCulled = false; s.add(q); tex.col.texture.generateMipmaps = true; R.setRenderTarget(tex.col, 11); R.render(s, new T.Camera()); R.setRenderTarget(was); t.dispose(); q.geometry.dispose(); q.material.dispose(); }
/** the light of the city: sun with shadows (a still map for the buildings, a small one that follows the skater), the sky's own light, light thrown back by the street */
export const LIGHT = `uniform sampler2D env,shS,shD,noi; uniform vec3 L,sunC,uBounce; uniform float uFog,uLen,uPcf; uniform mat4 mS,mD; ${SKYUV}
float tap(sampler2D s,vec2 u,float z,vec2 px){ vec2 q=u/px-.5,f=fract(q); vec2 b=(floor(q)+.5)*px; vec4 d=vec4(textureLod(s,b,0.).r,textureLod(s,b+vec2(px.x,0.),0.).r,textureLod(s,b+vec2(0.,px.y),0.).r,textureLod(s,b+px,0.).r); d=step(vec4(z),d); return mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y); }
float still(vec3 p,float nl){ vec4 q=mS*vec4(p,1.); vec3 u=q.xyz*.5+.5; vec2 px=1./vec2(textureSize(shS,0)); float z=u.z-.0005-.0009*(1.-nl); if(min(u.x,u.y)<0.||max(u.x,max(u.y,u.z))>1.) return 1.; return (tap(shS,u.xy+px*vec2(-.6,-.3),z,px)+tap(shS,u.xy+px*vec2(.6,.3),z,px))*.5; }
float moving(vec3 w){ vec4 q=mD*vec4(w,1.); vec3 u=q.xyz*.5+.5; vec2 e=min(u.xy,1.-u.xy); if(min(e.x,e.y)<.01||u.z>1.) return 1.; vec2 px=1./vec2(textureSize(shD,0)); float z=u.z-.0009; float s=(tap(shD,u.xy+px*vec2(-.8,-.5),z,px)+tap(shD,u.xy+px*vec2(.8,.5),z,px)+tap(shD,u.xy+px*vec2(.5,-.9),z,px)+tap(shD,u.xy+px*vec2(-.5,.9),z,px))*.25; return mix(1.,s,smoothstep(.01,.06,min(e.x,e.y))); }
vec3 skyL(vec3 N){ vec3 I=textureLod(env,vec2(.5,.72),8.).rgb; return textureLod(env,skyUV(normalize(vec3(N.x,.5*(N.y+sqrt(N.y*N.y+.06))+.2,N.z))),6.).rgb*.55+I*.45; }
vec3 shine(vec3 R,float rough,float open){ float dn=1.-smoothstep(-.06-rough*.45,.10+rough*.35,R.y-(1.-open)*.45); vec3 r=R; r.y=.5*(r.y+sqrt(r.y*r.y+.05)); vec3 s=textureLod(env,skyUV(normalize(r)),1.5+rough*7.).rgb; return mix(s,uBounce*dot(sunC,vec3(.33))*.11+uBounce*skyL(vec3(0.,1.,0.))*.5,dn); }
vec3 lit(vec3 a,vec3 N,vec3 V,float rough,float spec,float ao,float sun,float open){ float up=N.y*.5+.5; vec3 bl=uBounce*(dot(sunC,vec3(.33))*.075*(.55+.45*open)+skyL(vec3(0.,1.,0.))*.42); vec3 amb=(skyL(N)*(.30+.70*up)*mix(.40,.92,open)+bl*(1.-.45*up))*ao;
 float nl=max(dot(N,L),0.); vec3 c=a*(amb+sunC*nl*sun*.46); float f=spec+(1.-spec)*pow(clamp(1.-dot(N,V),0.,1.),5.)*(1.-rough*.85); c+=shine(reflect(-V,N),rough,open)*f*ao; vec3 H=normalize(V+L); float al=max(rough*rough,.02),a2=al*al,nh=max(dot(N,H),0.),d=nh*nh*(a2-1.)+1.; c+=sunC*min(a2/(3.14159*d*d)*.25,10.)*nl*f*sun; return c; }
vec3 haze(vec3 c,vec3 V,float D){ float h=1.-exp(-D*uFog*(1.+D*uFog*.6)); vec3 q=normalize(vec3(-V.x,.05+max(-V.y,0.),-V.z)); float s=pow(max(dot(-V,L),0.),6.); return mix(c,textureLod(env,skyUV(q),3.5).rgb*.92+sunC*.05*s,h); }`;
const CITYV = `attribute vec4 tint,mat; attribute vec2 uv2; varying vec3 vP,vN,vQ; varying vec2 vU; varying vec4 vC; flat varying vec4 vM; uniform float uLen;
void main(){ vec3 p=position; vQ=p; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normal; vU=uv; vC=tint; vM=mat*255.;
#ifdef DYN
 vN=mat3(modelMatrix)*normal; vQ=vec3(w.xy,mod(w.z,uLen));
#endif
 gl_Position=projectionMatrix*viewMatrix*w; }`;
const CITYF = `varying vec3 vP,vN,vQ; varying vec2 vU; varying vec4 vC; flat varying vec4 vM; uniform highp sampler2DArray tC,tN; uniform sampler2D tAO; uniform vec4 uAO; uniform float uTime,uNight; ${LIGHT}
float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
// what is seen through a window: a room worked out from the direction of view, so it shifts as you pass
vec3 room(vec2 uv,vec2 size,vec3 v,float id,float shop,out float cur){ vec2 q=uv; float D=shop>.5?3.4:2.6; vec3 inv=1./max(abs(v),vec3(1e-3)); float tx=(v.x>0.?size.x+.6-q.x:q.x+.6)*inv.x, ty=(v.y>0.?size.y+.35-q.y:q.y+.9)*inv.y, tz=D*inv.z; float t=min(tz,min(tx,ty)); vec3 h=vec3(q,0.)+v*t; vec3 wall=mix(vec3(.55,.50,.43),vec3(.42,.46,.50),hs(vec2(id,2.)))*(.6+.4*hs(vec2(id,7.))); vec3 c;
 if(t==tz){ c=wall*.8; vec2 g=h.xy*vec2(1.7,2.2); float s=hs(floor(g)+id); vec2 f=fract(g); if(shop>.5) c=mix(c,mix(vec3(.7,.25,.15),vec3(.15,.35,.5),hs(floor(g*2.)+id*3.))*(.4+s),step(.12,f.x)*step(.16,f.y)*step(.25,s)*.8); else c=mix(c,vec3(.2,.13,.08),step(.6,s)*step(.15,f.x)*step(.2,f.y)*.7); } else if(t==ty) c=v.y>0.?vec3(.75):vec3(.28,.20,.14); else c=wall*(.65+.25*sin(h.z*7.)*step(shop,.5));
 float fall=exp(-t*.55)*(.30+.7*max(0.,1.+h.z*0.)); c*=fall; if(shop>.5){ vec2 g=vec2(h.x*1.3+id,h.y); float s=hs(vec2(floor(g.x),id)); float o=smoothstep(.02,.05,.16+.18*s-abs(fract(g.x)-.5))*step(h.y,.35+1.0*s)*step(h.z,-1.2); c=mix(c,vec3(.10,.085,.07),o*.6); } if(shop>.5&&t==ty&&v.y>0.) c+=vec3(1.,.88,.68)*2.2*step(.72,sin(h.x*3.1+id*6.))*step(.5,sin(h.z*4.));
 cur=0.; float k=hs(vec2(id,11.)); if(shop<.5){ if(k<.42){ float y=size.y*(.35+.6*hs(vec2(id,13.))); cur=smoothstep(y-.008,y+.008,uv.y); c=mix(c,vec3(.74,.71,.64)*(.75+.12*sin(uv.y*160.)*(1.-smoothstep(.004,.016,fwidth(uv.y)))),cur); } else if(k<.78){ float w=size.x*(.18+.16*hs(vec2(id,17.))); float e=min(uv.x,size.x-uv.x)+.03*sin(uv.y*3.+id); cur=1.-smoothstep(w-.01,w+.01,e); c=mix(c,mix(vec3(.75,.72,.66),vec3(.52,.44,.40),hs(vec2(id,19.)))*(.62+.3*sin(uv.x*85.+sin(uv.y*2.)*2.)*(1.-smoothstep(.008,.03,fwidth(uv.y)))),cur); } } return c; }
void main(){ int K=int(vM.x+.5); int F=int(vM.w+.5); vec3 N=normalize(vN),V=cameraPosition-vP; float D=length(V); V/=D; vec4 t=texture(tC,vec3(vU,float(K))); vec3 a=t.rgb*t.rgb*vC.rgb*vC.rgb; float rough=clamp(vM.y/255.*t.a*1.25,.04,1.),met=vM.z/255.,ao=vC.a; ao*=ao;
 // relief: which way across and up the picture runs on this face, from how it changes on screen
 vec3 dx=dFdx(vP),dy=dFdy(vP); vec2 ux=dFdx(vU),uy=dFdy(vU); vec3 Tg=dx*uy.y-dy*ux.y; float tl=length(Tg); if(F<1&&tl>1e-9&&D<60.){ Tg=normalize(Tg-N*dot(N,Tg)); vec3 B=cross(N,Tg)*sign(ux.x*uy.y-ux.y*uy.x)*sign(dot(cross(dx,dy),N)); vec3 n=texture(tN,vec3(vU,float(K))).xyz; vec2 g=(n.xy*2.-1.)*2.*(1.-smoothstep(25.,60.,D)); N=normalize(N+Tg*g.x+B*g.y); }
 // weather: broad patches, streaks down walls, dirt near the ground
 vec4 b1=texture2D(noi,vQ.xz*.043+vQ.y*.031),b2=texture2D(noi,vec2(vQ.x+vQ.z,vQ.y*.12)*.21); 
#ifndef DYN
 if(F<1&&K!=11){ a*=.80+.40*b1.a; float wall=1.-abs(vN.y); a*=1.-wall*.30*smoothstep(.45,.85,b2.a)*(1.-met); a*=mix(1.,.70+.3*smoothstep(0.,.9,vQ.y+b2.a*.5),wall); }
#endif

 float open=1.;
#ifndef DYN
 if(vN.y>.7&&vQ.y<1.6){ vec4 g=texture2D(tAO,(vQ.xz-uAO.xy)*uAO.zw); ao*=mix(1.,g.r,step(abs(g.g*4.-1.-vQ.y),.16)); }
#endif
 open=mix(.55,1.,clamp((vQ.y-.0)/14.,0.,1.));
 float nl=max(dot(normalize(vN),L),0.),sun=nl>0.?still(vQ+normalize(vN)*.03,nl):0.; if(sun>0.) sun*=moving(vP+normalize(vN)*.012); vec3 c;
 if(F==1||F==2){ vec3 n=normalize(vN),Tn=normalize(vec3(n.z,0.,-n.x)); vec3 v=vec3(dot(-V,Tn),-V.y,dot(-V,-n)); float id=floor(vC.r*255.+.5)+floor(vC.g*255.+.5)*.37; float cur; vec2 size=vC.ba*8.,wu=vU; if(size.x>7.9){ id+=floor(wu.x/1.64)*1.7; wu.x=mod(wu.x,1.64); size.x=1.64; } vec3 in_=room(wu,size,v,id,F==2?1.:0.,cur); vec2 wob=(texture2D(noi,vQ.zy*.35+vQ.x*.35).xy-.5)*(F==2?.012:.03); vec3 nn=normalize(n+Tn*wob.x+vec3(0.,wob.y,0.)); vec3 R=reflect(-V,nn); float fr=.045+.955*pow(clamp(1.-dot(nn,V),0.,1.),5.); fr=min(1.,fr*1.7); c=in_*(skyL(n)*.55+sunC*.30*sun*max(dot(n,L),0.)*(cur*.8+.12)+vec3(.42,.33,.21)*(F==2?1.5:.05)*(1.+uNight*5.)*step(.35,hs(vec2(id,23.))+(F==2?1.:0.)));
   // the house across the street, mirrored in the glass
   float el=R.y*13./max(abs(dot(R,n)),.05)+vQ.y; vec3 s=textureLod(env,skyUV(normalize(vec3(R.x,max(R.y,.02),R.z))),1.).rgb; vec3 op=uBounce*(skyL(-n)*.30+sunC*.05); float hh=9.+3.*floor(texture2D(noi,vec2(vQ.z+vQ.x+R.z*9.,.5)*.02).a*4.); s=mix(op,s,smoothstep(hh-.8,hh+.8,el)); c+=s*fr; vec3 H=normalize(V+L); float g=pow(max(dot(nn,H),0.),900.); c+=sunC*g*6.*sun*fr; }
 else if(F==3){ c=a*(vM.y/255.*8.)*(.35+uNight*2.); }
 else if(F==4){ vec3 n=normalize(vN); float al=abs(n.x)>.5?vQ.z:vQ.x; float gt=step(float(K),.5); vec2 g=vec2(al/mix(1.9,1.5,gt),vQ.y/3.7),q=fract(g),w=fwidth(g); vec2 lo=mix(vec2(.24,.28),vec2(.05,.16),gt); vec2 m2=smoothstep(lo-w,lo+w,q)*(1.-smoothstep(1.-lo*vec2(1.,.5)-w,1.-lo*vec2(1.,.5)+w,q)); float mk=mix(m2.x*m2.y,mix(.36,.72,gt),smoothstep(.35,1.,max(w.x,w.y))); vec3 R=reflect(-V,n); R.y=abs(R.y)*.7+.02; vec3 gl=textureLod(env,skyUV(normalize(R)),3.).rgb*mix(.30,.55,gt)*(.7+.5*hs(floor(g)))+sunC*.02; c=mix(lit(a,N,V,.7,.04,1.,sun,1.),gl*mix(vec3(1.),vC.rgb*1.2,gt),mk); }
 else { vec3 sp=mix(vec3(.04),a,met); a*=1.-met; float s0=max(max(sp.r,sp.g),sp.b); c=lit(a,N,V,rough,s0,ao,sun,open); if(met>.01) c+=(sp/max(s0,.01)-1.)*met*.0; }
 c=haze(c,V,D); gl_FragColor=vec4(safe(c),1.); }`;
export const uniforms = (sky, tex, noise) => ({ env: { value: sky.envRT.texture }, L: { value: sky.L }, sunC: { value: sky.sunC }, noi: { value: noise }, uBounce: { value: new T.Color(.34, .27, .22) }, uFog: { value: .0011 }, uLen: { value: 288 }, uPcf: { value: 1 }, shS: { value: null }, shD: { value: null }, mS: { value: new T.Matrix4() }, mD: { value: new T.Matrix4() }, tC: { value: tex.col.texture }, tN: { value: tex.nor.texture }, tAO: { value: null }, uAO: { value: new T.Vector4(0, 0, 1, 1) }, uTime: { value: 0 }, uNight: { value: 0 } });
export const cityMat = (u, defines = {}) => new T.ShaderMaterial({ uniforms: u, defines, vertexShader: CITYV, fragmentShader: CITYF });
export const depthMat = (vs = 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', o = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', side: T.DoubleSide, ...o });
