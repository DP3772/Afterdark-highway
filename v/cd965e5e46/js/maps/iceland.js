// Iceland: Ring Road (Route 1), south coast, a clear cold night under the northern lights.
import{T,U,LOOP,BEND,uber,Geo,scatter,rng,canvasTex,FOGV,FOGF,SKYH,wrapU,signs,range}from '../maps.js';
import{cardGeo}from '../town.js';
import{trim,landMat,leafMat,tiles,pnoise,pfbmJS,small,PNOISE}from './kit.js';
import{tileNoise}from '../core.js';

const MOON=[.56,.42,.6],WATER=-.45,AMB=[.18,.235,.27],BOU=[.06,.07,.085],V3=T.Vector3,M4=T.Matrix4;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
/** 1 from s = a to s = b, soft over f metres, wraps */
const zone=(s,a,b,f)=>{const d=Math.abs((((s-(a+b)/2+LOOP*1.5)%LOOP)+LOOP)%LOOP-LOOP/2),h=(b-a)/2;return 1-ss(h-f/2,h+f/2,d);};

/** geometry from plain lists: {name: [values, size]} */
const geom=(A,I)=>{const g=new T.BufferGeometry();for(const k in A)g.setAttribute(k,new T.Float32BufferAttribute(...A[k]));if(I)g.setIndex(I);return g};

// shape of the land
const hash=(i,j,per,k)=>{j=((j%per)+per)%per;let t=Math.imul(i*374761393+j*668265263+k*69069,1274126177);t=Math.imul(t ^ t>>>13,1103515245);return((t ^ t>>>16)>>>0)/4294967296};
/** moss cushions over lava: round domes with creases between them */
function domes(x,y,per,k,px){const X=Math.floor(x),Y=Math.floor(y);let v=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const a=px?(X+i+px)%px:X+i,b=Y+j,dx=X+i+hash(a,b,per,k)-x,d=dx*dx;if(d>.64)continue;const dy=b+hash(a,b,per,k+1)-y,r=.5+.3*hash(a,b,per,k+2),q=1-(d+dy*dy)/(r*r);if(q>0){const w=.5+.5*hash(a,b,per,k+3);v+=q*q*w*w*w*w}}return Math.sqrt(Math.sqrt(v));}
const FALL={s:400,x:-104},ZL=s=>({falls:zone(s,235,545,90),col:zone(s,655,815,26),lag:zone(s,855,1140,46)}),ZR=s=>({sand:Math.max(zone(s,255,535,90),zone(s,800,1010,90)),farm:zone(s,560,765,60)});
const segD=(x,s,a,b)=>{const dx=b[0]-a[0],ds=b[1]-a[1],t=clamp(((x-a[0])*dx+(s-a[1])*ds)/(dx*dx+ds*ds));return Math.hypot(x-a[0]-dx*t,s-a[1]-ds*t);};
const RIVER=[[-92,402],[-70,408],[-46,438],[-26,466],[-8,486],[14,490],[44,484],[90,500],[170,492]];
const river=(x,s)=>{if(s<380||s>520||x<-110||x>180)return 99;let d=1e9;for(let i=0;i<RIVER.length-1;i++)d=Math.min(d,segD(x,s,RIVER[i],RIVER[i+1]));return d+(pnoise(x/5,s/5,240,3)-.5)*3};
/** what covers the ground: moss on lava, yellow grass; the rest is black sand */
const cover=(x,s)=>{if(x<0){const z=ZL(s);return[1-Math.max(z.falls*.9,z.lag),Math.max(z.falls*.9,z.lag*.35)]}const z=ZR(s);return[1-Math.max(z.sand,z.farm),Math.max(z.farm,z.sand*.12)]};
const cache=new Map();
function land(x,s){
 const ax=Math.abs(x),t=ax-8.4;s=((s%LOOP)+LOOP)%LOOP;const big=pfbmJS(x/48,s/40,30,3,1),mid=pfbmJS(x/16,s/15,80,3,5),off=ss(1.4,4.4,t),inn=ss(2.6,8.5,t);
 let y=-.05-.05*Math.min(t,1.4);if(t>.3&&t<2.6){const f=x<0?0:50;const j=(pnoise(f+9,s/5,240,63)-.5)*.7;y+=ss(.35+Math.max(0,j),1+j,t)*(1-ss(1.1+j,2.4+j,t))*(.03+.46*ss(.38,.66,pnoise(f+5.5,s/7.5,160,61))*(.1+1.45*pnoise(f+t*1.6,s/1.5,800,62)));}
 const wetS=x<0?0:ZR(s).sand,flat=mix(-.28,-.62,wetS)+(mid-.5)*.5;let lava=0,g=0,sand=0,extra=0;
 if(x<0){const z=ZL(s);g=z.falls;lava=1-Math.max(z.falls,z.lag);extra=z.col*ss(9.6,13.5,t)*(7.5+(big-.5)*5)*(1-.75*ss(40,120,ax));y=mix(y,flat,off);
 y+=g*inn*(.5+(big-.45)*2.4+ss(30,85,ax)*3);if(z.lag>0){const sh=16+5*(pnoise(1.3,s/12,100,7)-.5)+60*(1-z.lag);y=mix(y,-3+mid,z.lag*ss(sh,sh+7,ax)*(1-ss(330,420,ax)));}}
 else{const z=ZR(s);g=z.farm;sand=z.sand;lava=1-Math.max(z.sand,z.farm);y=mix(y,flat,off);y+=g*inn*(.45+(big-.4)*1.6+1.9*ss(16,40,ax));y+=sand*inn*(.18+(pfbmJS(x/30,s/25,48,3,9)-.5)*1.7);}
 if(lava>.01){const fine=ax<60;y+=lava*inn*((big-.42)*4.4-.35+domes(x/3.9+mid*.8,s/4,300,11)*2+(fine?domes(x/2.1+big,s/2,600,21)*.7:.4));}
 y+=extra;const r=river(x,s);if(r<14&&t>.4)y=mix(-1.5,y,ss(4.5,11,r));if(x<-60&&s>370&&s<436)y=mix(-1.4,y,ss(13,21,Math.hypot(x+88,s-402)));
 return y;
}

/** A ribbon of ground whose every point is unique over the whole loop: positions and normals sit in a texture, one small grid is repeated along the road.
 *  f(column, s) gives [x, y, shift along s, a, b]; cut = column after which there is a gap (the road). */
function sheet(mat,W,n,L,starts,f,cut=-1,ao=1.1){
 const H=LOOP/L*n,st=L/n,D=new Float32Array(W*H*12),at=(i,j)=>(((j%H)+H)%H*W+i)*4;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=f(i,j*st),k=at(i,j);D.set([p[0],p[1],p[2],p[3]],k);D[k+W*H*4+3]=p[4]||0}
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const a=at(i===cut+1?i:Math.max(0,i-1),j),b=at(i===cut?i:Math.min(W-1,i+1),j),c=at(i,j-1),d=at(i,j+1),k=at(i,j)+W*H*4;const ux=D[b]-D[a],uy=D[b+1]-D[a+1],uz=-(D[b+2]-D[a+2]),vx=D[d]-D[c],vy=D[d+1]-D[c+1],vz=-(2*st+D[d+2]-D[c+2]);let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;D[k]=x/l;D[k+1]=y/l;D[k+2]=z/l;
 let m=0,c2=0;for(const e of[-3,-2,-1,1,2,3])for(const q of[0,1]){const i2=q?i:clamp(i+e,i>cut&&cut>=0?cut+1:0,i<=cut?cut:W-1);m+=D[at(i2,q?j+e:j)+1];c2++}D[at(i,j)+W*H*8]=clamp(.62+(D[at(i,j)+1]-m/c2)*ao);}
 const t=new T.DataTexture(D,W,H*3,T.RGBAFormat,T.FloatType);t.needsUpdate=true;mat.uniforms.tP={value:t};mat.uniforms.grid={value:new V3(st,H,0)};
 mat.vertexShader=`uniform highp sampler2D tP;uniform vec3 grid;varying vec3 vN,vP,vW,vT;${FOGV} ${BEND} void main(){float oz=instanceMatrix[3].z;int H=int(grid.y),r=int(position.y+.5-oz/grid.x)%H,c=int(position.x+.5);vec4 a=texelFetch(tP,ivec2(c,r),0),b=texelFetch(tP,ivec2(c,r+H),0);vN=b.xyz;vT=vec3(a.w,b.w,texelFetch(tP,ivec2(c,r+H*2),0).x);
vec4 p=vec4(a.x,a.y,oz-position.y*grid.x-a.z,1.);vP=vec3(p.x,p.y,-p.z);p=bendW(modelMatrix*p,oz);float bd=max(0.,-p.z);vW=p.xyz-vec3(uBend.x*bd*bd,uBend.y*bd*bd,0.);p=viewMatrix*p;fd=-p.z;gl_Position=projectionMatrix*p;}`;far(mat);
 const P=[],I=[];for(let j=0;j<=n;j++)for(let i=0;i<W;i++){P.push(i,j,0);if(j<n&&i<W-1&&i!==cut){const a=j*W+i;I.push(a,a+1,a+W,a+1,a+W+1,a+W);}}
 return scatter(geom({position:[P,3]},I),mat,starts.map(s=>({s})));
}

/** Smooth organic mesh from a distance field (surface nets). f(x,y,z) < 0 inside; tone(x,y,z) gives a colour multiplier. */
function blob(f,lo,hi,h,tone){
 const N=hi.map((v,k)=>Math.ceil((v-lo[k])/h)+1),id=(i,j,k)=>(k*N[1]+j)*N[0]+i,F=new Float32Array(N[0]*N[1]*N[2]),at=new Int32Array(F.length).fill(-1),P=[],Nn=[],C=[],I=[];
 for(let k=0;k<N[2];k++)for(let j=0;j<N[1];j++)for(let i=0;i<N[0];i++)F[id(i,j,k)]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
 const E=[];for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b))E.push([a,a|b]);
 for(let k=0;k<N[2]-1;k++)for(let j=0;j<N[1]-1;j++)for(let i=0;i<N[0]-1;i++){const v=a=>F[id(i+(a&1),j+(a>>1&1),k+(a>>2))];let n=0,x=0,y=0,z=0;for(const[a,b]of E){const p=v(a),q=v(b);if(p<0===q<0)continue;const t=p/(p-q);n++;x+=(a&1)+((b&1)-(a&1))*t;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;z+=(a>>2)+((b>>2)-(a>>2))*t}if(!n)continue;
 x=lo[0]+(i+x/n)*h;y=lo[1]+(j+y/n)*h;z=lo[2]+(k+z/n)*h;at[id(i,j,k)]=P.length/3;P.push(x,y,z);const e=h*.6,a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(a,b,c)||1;Nn.push(a/l,b/l,c/l);C.push(...(tone?tone(x,y,z):[1,1,1]));}
 for(let k=1;k<N[2]-1;k++)for(let j=1;j<N[1]-1;j++)for(let i=1;i<N[0]-1;i++){const o=F[id(i,j,k)]<0;const q=(b,A,B,D,G)=>{if(o===F[b]<0)return;const r=[at[A],at[B],at[D],at[G]];if(o)I.push(r[0],r[1],r[2],r[0],r[2],r[3]);else I.push(r[0],r[2],r[1],r[0],r[3],r[2]);};
 q(id(i+1,j,k),id(i,j-1,k-1),id(i,j,k-1),id(i,j,k),id(i,j-1,k));q(id(i,j+1,k),id(i-1,j,k-1),id(i-1,j,k),id(i,j,k),id(i,j,k-1));q(id(i,j,k+1),id(i-1,j-1,k),id(i,j-1,k),id(i,j,k),id(i-1,j,k));}
 return geom({position:[P,3],normal:[Nn,3],aT:[C,3]},I);
}
const bump=(x,y,z)=>Math.sin(x*1.7+1.3*Math.sin(z*1.1))*Math.sin(y*1.9+z)*Math.sin(z*1.6+y*.7),rough=(x,y,z)=>bump(x,y,z)+.5*bump(x*2.3+4,y*2.3,z*2.3+1)+.25*bump(x*5.1,y*5.1+3,z*5.1);

// baked surface pictures
function pictures(){
 const S=512,A=new Uint8Array(S*S*4),B=new Uint8Array(S*S*4),H=new Float32Array(S*S),n=[3,6,12,24,48,200].map((k,i)=>tileNoise(31+i,k)),m=[4,8,16,32,64,128].map((k,i)=>tileNoise(51+i,k)),f=(N,u,v)=>{let s=0,a=.5;for(const q of N){s+=a*q(u,v);a*=.54}return s};
 const cell=(u,v,c,k)=>domes(u*c,v*c,c,k,c);
 for(let j=0,i=0;j<S;j++)for(let q=0;q<S;q++,i++){const u=q/S,v=j/S,w=n[2](u,v)*.05,g=n[5](u,v);H[i]=cell(u+w,v-w,8,1)*.66+cell(u-w,v+w,21,9)*.27+g*.08;A[i*4+3]=255*clamp(g*.6+m[5](u,v)*.4);
 B[i*4]=255*clamp((f(n,u,v)-.5)*1.7+.5);B[i*4+1]=255*clamp((f(m,u,v)-.5)*1.7+.5);B[i*4+3]=255*m[5](u,v);}
 for(let j=0,i=0;j<S;j++)for(let q=0;q<S;q++,i++){const dx=H[j*S+(q+1)%S]-H[j*S+(q+S-1)%S],dy=H[(j+1)%S*S+q]-H[(j+S-1)%S*S+q];A[i*4]=clamp(127.5-dx*420,0,255);A[i*4+1]=clamp(127.5-dy*420,0,255);A[i*4+2]=255*clamp(H[i]);}
 return[A,B].map(d=>{const t=new T.DataTexture(d,S,S);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t});
}

const AUR=`uniform vec3 uSun;vec3 turn(vec3 p){vec2 a=normalize(uSun.xz),b=vec2(${(MOON[0]/Math.hypot(MOON[0],MOON[2])).toFixed(5)},${(MOON[2]/Math.hypot(MOON[0],MOON[2])).toFixed(5)});float c=dot(a,b),s=a.x*b.y-a.y*b.x;return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}`;// follows the sky when the road turns

/** Far land rises from behind the horizon and out of dark haze: no dots, no pop-in. b = distance ahead, y0 = height above the road's own rise. */
const HZ='float y0=p.y-uBend.y*bd*bd; vH=1.-(1.-smoothstep(430.,1030.,bd))*(1.-.6*smoothstep(150.,700.,bd)*exp(-abs(y0)/16.)); if(uBend.w<0.||y0>0.) p.y-=y0*smoothstep(600.,1050.,bd);',BD='float bd=max(0.,-p.z);';
const far=m=>{m.vertexShader='varying float vH; '+m.vertexShader.replace(BD,BD+HZ);m.fragmentShader='varying float vH; '+m.fragmentShader.replace('farFade(fd);','').replace('vec4(fogit(o,1.),1.)','vec4(mix(fogit(o,1.),uFog,vH),1.)');return m};
const farU=m=>{const f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f(s,r);s.vertexShader=s.vertexShader.replace('wP=bendW(modelMatrix*wP,oz);','wP=bendW(modelMatrix*wP,oz); { float b=max(0.,-wP.z), y0=wP.y-uBend.y*b*b; if(uBend.w<0.||y0>0.) wP.y-=y0*smoothstep(600.,1050.,b); }');};m.customProgramCacheKey=()=>'icefar';return m};

function iceland(){
 const R=rng(21),g=new T.Group(),add=(...a)=>g.add(...a),mat=(o={})=>uber({wrap:1,...o}),[tM,tN]=pictures(),tex={tM:{value:tM},tN:{value:tN}},PRE=`
#define ss smoothstep
#define tn(q)texture2D(tN,q)
uniform sampler2D tM,tN;const vec3 SNOW=vec3(.5,.54,.6);vec3 mossy(float h,vec4 n,float w){vec3 m=mix(vec3(.06,.063,.048),vec3(.205,.2,.15),clamp(h*.6+n.x*.7-.2,0.,1.));m=mix(m,vec3(.17,.135,.088),ss(.44,.66,n.y)*.75);return m*(.6+.62*w);}`;
 const lm=o=>{const m=landMat({amb:AMB,bounce:BOU,head:1,pre:PRE,uniforms:{...tex},...o});if(o.toned)m.vertexShader=m.vertexShader.replace('attribute vec3 iC;','attribute vec3 iC,aT;').replace('vT=iC;','vT=iC*aT;');return m};
 // moonlight for buildings, vehicles and the bike (the game switches its own sun off at night)
 const moon=new T.DirectionalLight(new T.Color(.62,.74,.95),1.5);moon.layers.enableAll();moon.position.set(...MOON).multiplyScalar(60);add(moon);

 // ground
 const GROUND=`if(uBend.w<0.&&p.y<-.03)discard;vec2 q=p.xz;float near=exp(-max(d,0.)*.012);vec4 a=texture2D(tM,q*.125),b=texture2D(tM,q.yx/24.+vec2(0.,.37)),n=tn(q/60.),f=tn(q.yx/7.5);vec3 k=clamp(vT,0.,1.);float moss=k.x,gr=k.y,ax=abs(p.x);
float hgt=min(1.,a.z*(.45+.75*b.z)+.12*b.z),up=N.y;vec2 bp=(a.xy-.5)*(.6+1.1*near)+(b.xy-.5)*1.9;vec4 e=tn(q/2.1);N=normalize(N+vec3(bp.x,0.,-bp.y)*(.25+.5*moss)+vec3(e.a-.5,0.,f.w-.5)*.55*near);
vec3 rock=vec3(.05,.054,.06)*(.5+1.1*f.w)*(.6+.8*n.x),sand=vec3(.066,.072,.082)*(.62+.5*f.x+.35*n.y)*(.8+.4*f.w);
vec3 mos=mossy(hgt,n,f.w);mos*=.13+1.05*ss(.06,.62,hgt);
vec3 dry=mix(vec3(.098,.088,.06),vec3(.37,.325,.235),f.x*.7+n.y*.4-.05)*(.42+1.05*f.w)*(.7+.5*tn(q*vec2(.8,.27)).a);
float bare=ss(.5,.62,e.g*.55+f.y*.3+n.x*.25-(up-.8)*.35),mm=moss*ss(.16,.44,hgt+(n.y-.5)*.6+(up-.72)*.9)*(1.-.85*bare);rock*=.55+.9*e.g;vec3 c=mix(mix(sand,rock,moss),mos,mm);c=mix(c,dry,gr*ss(.28,.5,n.x+f.y*.35-.1));
float sh=ss(11.6,9.9,ax+f.x*1.6);c=mix(c,mix(vec3(.05,.052,.056),vec3(.125,.122,.118),f.y*.7+e.g*.5-.1)*(.35+1.3*mix(f.w,e.a,.5)),sh);
float sn=n.y*.62+n.x*.2+f.x*.3+(1.-hgt)*.2*moss-.12*gr-.3*moss+(.6-k.z)*.5*moss;sn+=(f.w-.5)*.16+(e.g-.5)*.2;sn=ss(.55,.78,sn+(up-.9)*.8)*ss(.45,.85,up);float dr=ss(.5,.66,f.x*.45+tn(vec2(q.y/40.,.7)).x*.4+e.g*.18)*ss(12.6,9.6,ax+n.y*2.);float rg=ss(-.05,.09,p.y)*ss(11.4,10.1,ax),dt=ss(12.,9.3,ax)*(.45+.55*ss(.35,.6,f.y)),sp=e.a;sn=max(sn,max(dr*ss(.3,.52,e.g*.5+n.x*.3+f.y*.25)*.9,rg*ss(.2,.42,e.g*.6+f.w*.5)));
float fr=ss(.42,.66,n.x*.5+e.g*.5)*(.25+.75*ss(.3,.7,hgt));c=mix(c,vec3(.3,.325,.35),fr*ss(.3,.75,f.w)*.42*(1.-sn)*ss(.5,.9,up));c=mix(c,mix(SNOW*(.8+.3*f.w),vec3(.235,.24,.25)*(.55+.95*f.w)*(1.-.6*ss(.56,.7,sp)),dt),sn*.92);c*=1.-.55*ss(-.2,-.44,p.y)*(1.-sn);spec=.3*(1.-moss)*(1.-gr)*(1.-sn);
c*=mix(.32,1.12,k.z);return c;`;
 const pair=xs=>[...xs.map(x=>-x).reverse(),...xs],nx=pair([8.4,8.9,9.3,9.75,10.3,11.1,12.1,13.3,14.6,16,17.5,19.2,21,23]),fx=pair([22.4,24.5,27.5,31,35.5,41,48,57,68,82,100,122,150,190,245,340,500]);
 small(g,sheet(lm({surf:GROUND}),nx.length,100,100,tiles(100).map(t=>t.s),(i,s)=>[nx[i],land(nx[i],s),0,...cover(nx[i],s)],nx.length/2-1));
 add(sheet(lm({surf:GROUND}),fx.length,32,100,tiles(100).map(t=>t.s),(i,s)=>[fx[i],land(fx[i],s)-(Math.abs(fx[i])<23?.6:0),0,...cover(fx[i],s)],fx.length/2-1));

 // old sea cliffs inland, with the waterfall
 const cx=s=>{const f=zone(s,300,500,150),w=pfbmJS(3.1,s/60,20,4,3)-.5;return mix(235,78,f)+w*mix(130,26,f)+zone(s,850,1150,130)*60},chH=s=>(mix(74,60,zone(s,320,480,160))+(pfbmJS(7.7,s/75,16,3,8)-.5)*mix(46,10,zone(s,320,480,160))),CW=30;
 const cliff=(i,s)=>{const v=1-i/(CW-1),rec=Math.exp(-(((s-FALL.s)/17)**2)),nr=1-ss(12,40,Math.abs(s-FALL.s)),gu=(1-Math.min(1,Math.abs(pnoise(2.2,s/24,50,41)+.35*pnoise(9.1,s/8,150,42)-.66)*5.5))**1.5*(1-nr),bt=pfbmJS(5.5,s/60,20,3,43)-.5;
 const ic=zone(s,868,1132,60),sr=pnoise(4,s/6,200,47),H=mix(chH(s)*(1-.2*gu),21+9*pnoise(6,s/20,60,48)+5*sr,ic)+(pnoise(3,s/15,80,44)-.5)*7*(1-nr),ta=(.2+.3*gu+.24*pnoise(8,s/30,40,45))*(1-rec*.8);let o,y;
 if(v<.26){const t=v/.26;o=t*24*(1-rec*.6);y=-2.5+(H*ta+2.5)*t**1.15}else if(v<.84){const t=(v-.26)/.58,q=t*4+pnoise(1,s/34,35,4)*3+t*bt*2,f=q-Math.floor(q);o=24*(1-rec*.6)+t*9+5.5*(ss(.62,1,f)-f)*(1-rec*.6);y=mix(H*ta*(1-.9*ic),H,t);}else{const t=(v-.84)/.16;o=33+t*t*120;y=H+7*Math.sin(t*2.6)*(1+3*ic)+ic*5*(pnoise(t*9,s/7.5,160,49)-.5)-rec*2.5*(1-t);}
 const k=ss(.16,.4,v)*(1-ss(.86,1,v)),nz=pfbmJS(y/15,s/12,100,4,6)-.5;o+=k*(nz*8+gu*13*(1-rec)+bt*24*(1-nr)+ic*sr*14)+rec*13*ss(.05,.3,v)*(1-ss(.84,1,v));return[-(cx(s)+o),y+(v<.3?nz*3:0),nz*4*k,v,ic>.02?-ic:Math.max(rec,gu*.8)]};
 add(sheet(lm({surf:`vec3 k=clamp(vT,vec3(0.,-1.,0.),vec3(1.));vec4 n=tn(vec2(p.z/50.,p.y/42.)),f=tn(vec2(p.z/12.,p.y/30.)),a=texture2D(tM,vec2(p.z/8.,(p.y-p.x)/8.)),w=tn(vec2(p.z/120.,p.y/9.+n.x*.35));N=normalize(N+vec3((a.y-.5)*.4,(a.x-.5)*.5+(w.x-.5)*.4,(f.x-.5)*1.1));
vec3 rk=mix(vec3(.045,.05,.056),vec3(.18,.18,.18),f.x*.6+n.y*.5-.12)*(.5+.85*f.w);rk*=.74+.36*ss(.4,.56,w.x);vec4 fr=tn(vec2(p.z/5.+n.x*.3,p.y/45.));rk*=.62+.6*ss(.3,.62,fr.g);rk*=1.-.55*ss(.6,.72,fr.r)*(1.-ss(.5,.8,N.y));rk=mix(rk,rk*vec3(1.35,1.08,.8),ss(.5,.7,n.x)*.6);
vec3 ms=mossy(a.z*.6+.2,n,f.w)*(.62+.35*ss(.1,.6,a.z));
float lay=ss(.3,.5,N.y+(n.x-.5)*.9+(f.y-.5)*.35+.18*k.y);float ic=ss(.3,.7,-k.y);float sc=ss(.3,.2,k.x+(n.y-.5)*.12);vec3 c=mix(rk,ms,max(lay,sc*.85*ss(.62,.42,f.y*.6+n.x*.4)+sc*.1));float sn=ss(.6,.7,N.y*.55+n.y*.45+f.x*.16-.14+(k.x-.5)*.25)*step(.2,k.x);c=mix(c,SNOW,sn*.9);c=mix(c,vec3(.34,.44,.5),ss(.63,.72,tn(vec2(p.z/9.,p.y/70.)).r)*ss(.45,.65,n.y)*step(.26,k.x)*.5);if(ic>0.){vec3 gl=mix(vec3(.07,.25,.38),vec3(.36,.56,.66),clamp(f.x*.9+n.y*.7-.35,0.,1.));gl=mix(gl,vec3(.58,.68,.74)*(.8+.3*f.w),ss(.45,.75,N.y+(n.x-.5)*.5));gl=mix(gl,vec3(.07,.085,.095),ss(.62,.7,n.y+(f.y-.5)*.3)*.75);c=mix(c,gl,ic);}c*=mix(.42,1.12,k.z);c*=1.-.45*max(k.y,0.)*step(k.x,.86);spec=.15+abs(k.y)*.5;return c;`}),CW,34,100,tiles(100).map(t=>t.s),cliff,-1,.16));
 // still water: lagoon, river and the pools on the black sand, mirroring the sky
 let rd;const find=sc=>rd||sc.traverse(o=>{const u=o.material?.uniforms;if(u?.mir&&u.cars)rd=u}),wm=new T.ShaderMaterial({uniforms:{...wrapU(130),tN:tex.tN,mir:{value:null},res:{value:new T.Vector2(1,1)}},vertexShader:`varying vec3 w,o;${FOGV} ${BEND} void main(){vec4 p=instanceMatrix*vec4(position,1.);o=vec3(p.x,0.,-p.z);p=bendW(p,instanceMatrix[3].z);w=p.xyz;p=viewMatrix*p;fd=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`
#define ss smoothstep
varying vec3 w,o;${FOGF} uniform sampler2D tN,mir;uniform vec2 res;uniform float uTime;void main(){vec2 q=o.xz;vec4 a=texture2D(tN,q/14.+uTime*.012),b=texture2D(tN,q.yx/5.-uTime*.017),c=texture2D(tN,q/100.);vec3 V=normalize(cameraPosition-w);float k=1./(1.+max(fd,0.)*.05),calm=ss(.4,.65,c.r);
vec2 r=(vec2(a.x,b.y)-.5)*vec2(.03,.075)*(k+.05)*(.25+calm);vec3 R=min(textureLod(mir,clamp(gl_FragCoord.xy/res+r,.002,.998),.6+1.6*calm).rgb,vec3(6.));float F=.07+.93*pow(1.-max(V.y,0.),3.);vec3 col=vec3(.006,.02,.026)+R*F*.95;float ice=ss(.56,.62,c.g*.7+a.y*.3)*ss(12.,16.,abs(o.x));col=mix(col,vec3(.12,.19,.21)*(.8+.4*b.w)+R*.25,ice*.55);gl_FragColor=vec4(mix(fogit(col,1.),uFog,1.-(1.-ss(430.,1030.,fd))*(1.-.5*ss(150.,700.,fd))),1.);}`});
 const wg=new T.PlaneGeometry(980,100,12,8);wg.rotateX(-Math.PI/2);wg.translate(0,WATER,-50);const wat=scatter(wg,wm,tiles(100));wat.renderOrder=3;small(g,wat);
 wat.onBeforeRender=(r,sc)=>{find(sc);wm.uniforms.mir.value=rd.mir.value;wm.uniforms.res.value=rd.res.value;moon.position.copy(U.uSun.value).multiplyScalar(60);};

 // waterfall, spray and steam
{const nx=14,ny=26,P=[],Q=[],I=[],lip=cliff(6,FALL.s),top=lip[1]-.4;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const t=j/ny,u=i/nx*2-1,y=mix(top,WATER,t),wd=11.5+1.6*t;let x=lip[0]+1.6+5.2*Math.sqrt(t);if(j)for(let c=6;c<CW-1;c++){const a=cliff(c,FALL.s+u*wd),b=cliff(c+1,FALL.s+u*wd);if(y<=a[1]&&y>=b[1])x=Math.max(x,mix(a[0],b[0],(a[1]-y)/(a[1]-b[1]||1))+2);}P.push(x-u*u*1.6+.5*Math.sin(u*7+t*3),y,-u*wd);Q.push(i/nx,t);if(i<nx&&j<ny){const a=j*(nx+1)+i;I.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}}
 const q=geom({position:[P,3],uv:[Q,2]},I);
 add(scatter(q,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{...wrapU(45),tN:tex.tN},vertexShader:`varying vec2 v;${FOGV} ${BEND} void main(){v=uv;vec4 p=bendW(modelMatrix*instanceMatrix*vec4(position,1.),instanceMatrix[3].z);float bd=max(0.,-p.z),y0=p.y-uBend.y*bd*bd;if(uBend.w<0.||y0>0.)p.y-=y0*smoothstep(600.,1050.,bd);p=viewMatrix*p;fd=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`
#define ss smoothstep
varying vec2 v;${FOGF} uniform sampler2D tN;uniform float uTime;void main(){float t=uTime,y=pow(v.y,.7);float a=texture2D(tN,vec2(v.x*1.3,y*1.1-t*.3)).r,b=texture2D(tN,vec2(v.x*3.1+.4,y*1.5-t*.43)).g,c=texture2D(tN,vec2(v.x*7.,y*1.2-t*.5)).a,s=a*.5+b*.45+c*.25-.1;float ed=ss(0.,.13,v.x+(b-.5)*.16)*ss(1.,.87,v.x+(a-.5)*.16);float al=ed*clamp(.55+s*.9-.1*v.y,0.,1.)*ss(0.,.02,v.y);
vec3 k=mix(vec3(.12,.24,.26),vec3(.62,.86,.84),ss(.25,.78,s));gl_FragColor=vec4(fogit(k,1.),al*(1.-ss(520.,900.,fd)));}`}),[{s:FALL.s}]));}
 // puffs: c = [size, kind, seed]; kind 0 spray at the fall, 1 rising steam
 const pu=[];for(let i=0;i<9;i++)pu.push({x:FALL.x+13+(i*5%9)*1.8,y:.3+(i%3)*1.7,s:FALL.s-14+i*3.4,c:new T.Color(7+(i*7%9)*.55,0,i*.37)});for(const[x,s]of[[210,470],[262,520],[180,610]])for(let i=0;i<5;i++)pu.push({x,y:1,s,c:new T.Color(12,1,i/5+s)});
 const pg=new T.PlaneGeometry(2,2),pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...wrapU(40),tN:tex.tN},vertexShader:`
#define ss smoothstep
attribute vec3 iC;varying vec2 v;varying vec3 k;uniform float uTime;${FOGV} ${BEND} void main(){v=position.xy;vec4 p=instanceMatrix*vec4(0.,0.,0.,1.);float r=iC.x,f=1.;if(iC.y>.5){float a=fract(uTime*.045+iC.z);p.y+=a*48.;p.x-=a*a*46.;r*=.35+a*1.9;f=ss(0.,.3,a)*pow(1.-a,1.2)*1.35;}else f=.9;k=vec3(f,iC.z,iC.y);p=viewMatrix*bendW(modelMatrix*p,instanceMatrix[3].z);p.xy+=position.xy*r*(iC.y>.5?vec2(1.5,.95):vec2(1.35,.8));fd=-p.z;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`
#define ss smoothstep
varying vec2 v;varying vec3 k;${FOGF} uniform sampler2D tN;uniform float uTime;void main(){float r=length(v);if(r>1.)discard;float n=texture2D(tN,v*.16+vec2(k.y,k.y*1.7-uTime*.016)).r*.7+texture2D(tN,v*.37+vec2(k.y*2.3,-uTime*.03)).g*.45;float a=ss(1.,.1,r+(.55-n)*mix(.9,1.5,k.z))*ss(.3,.8,n)*k.x*mix(.34,.27,k.z)*ss(1.,.8,r)*(1.-ss(450.,800.,fd));gl_FragColor=vec4(fogit(mix(vec3(.15,.23,.25),vec3(.27,.36,.37),v.y*.5+.5),1.),a);}`});
{const m=scatter(pg,pm,pu.map(o=>({...o,c:0})));pu.forEach((o,i)=>m.geometry.attributes.iC.setXYZ(i,o.c.r,o.c.g,o.c.b));m.renderOrder=5;small(g,m);}

 // icebergs
 const ICE=`vec4 n=tn(vec2(p.x+p.z,p.y*1.4)/30.),f=tn(vec2(p.x-p.z,p.y)/9.);N=normalize(N+vec3((f.x-.5)*.7,(n.y-.5)*.6,(f.y-.5)*.7));float up=max(N.y,0.),sn=ss(.35,.75,up+(n.x-.5)*.6);vec3 c=mix(vec3(.12,.42,.6),vec3(.34,.62,.74),n.x*.6+f.y*.5);c=mix(c,vec3(.62,.72,.77)*(.85+.25*f.w),max(sn,.15));float ash=ss(.42,.5,abs(fract(p.y*.16+p.x*.05+n.y*.9)-.5)+(f.x-.5)*.16)*step(.45,vT.x);c=mix(c,vec3(.06,.075,.085),ash*.8*(1.-sn*.6));c*=.6+.4*ss(-.5,1.6,p.y);c+=vec3(.0,.06,.09)*(1.-sn)*(.5+n.x);spec=.7;return c;`;
 const bergs=[0,1].map(k=>{const r=rng(60+k),PL=range(11,i=>{const a=i*2.4+r(),e=i<8?(r()-.35)*.9:.9+r()*.5;return[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e),.55+r()*.5]});return blob((x,y,z)=>{let d=-9;const w=rough(x*1.6+k*5,y*1.6,z*1.6)*.11;for(const q of PL){const e=q[0]*x*.62+q[1]*y*[1.45,1][k]+q[2]*z*.8-q[3]*.8;const h=clamp(.5+.5*(d-e)/.09);d=mix(e,d,h)+.09*h*(1-h);}return d+w*.7+.06*Math.exp(-(((y-.05)/.05)**2));},[-2.2,-.12,-1.8],[2.2,1.25,1.8],[.115,.17][k]);});
 const bl=[[],[]];for(let i=0;i<34;i++){const far=i>13,x=far?70+R()*210:25+(i%7)*7+R()*5,s=872+(i*61.8+R()*14)%252,z=(far?5:2.2)+R()**2*(far?9:4.5);bl[+far].push({x:-x,y:WATER-.05,s,ry:R()*6.28,sx:z*(.8+R()*.5),sy:z*(.75+R()*.7),sz:z*(.8+R()*.5),c:new T.Color(R(),1,1).getHex()});}
 bergs.forEach((b,i)=>add(scatter(b,far(lm({surf:ICE,toned:1,behind:45,amb:[.2,.36,.36],bounce:[.08,.16,.18]})),bl[i])));
 small(g,scatter(blob((x,y,z)=>Math.max(Math.abs(x)*.8+y*.5,Math.abs(z)+y*.3,Math.abs(y)*1.5)-.75+rough(x*2,y*2,z*2)*.22,[-1.4,-.8,-1.3],[1.4,1.1,1.3],.33),lm({surf:ICE,toned:1,behind:25}),range(130,()=>{const x=10.4+R()**1.3*9,s=862+R()*270,z=.07+R()**3*.7;return{x:-x,y:Math.max(WATER,land(-x,s))+z*.2,s,ry:R()*6,sx:z,sy:z*(.8+R()),sz:z,c:0}})));

 // basalt columns
 const cols=()=>{const r=rng(80),P=[],Nn=[],C=[],rad=.5,dz=rad*1.5,dx=rad*Math.sqrt(3),tri=(a,b,c,n,t)=>{for(const v of[a,b,c]){P.push(...v);Nn.push(...n);C.push(...t);}};
 const col=(ox,oz,h,tilt,y0=-1.2,lie)=>{const t=[.75+r()*.5,r(),r()],A=range(6,i=>{const a=i*1.0472+.5236+(r()-.5)*.2,q=rad*(.93+r()*.06);return[Math.cos(a)*q,Math.sin(a)*q]}),S=h>5?2:1,tx=(r()-.5)*.22,tz=(r()-.5)*.22,pt=(i,y,f=1)=>{const e=A[i%6],x=e[0]*f,z=e[1]*f,Y=y+(y>=h-.2?x*tx+z*tz:0);return lie?[ox+Math.cos(lie)*Y+Math.sin(lie)*z,.3+x*.8,oz+Math.sin(lie)*Y-Math.cos(lie)*z]:[ox+x-(Y>0?Y*Y*.014:0)*tilt,Y,oz+z]};
 const ns=range(6,i=>{const a=pt(i,0),b=pt(i+1,0),c=pt(i,1),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]],l=Math.hypot(...n);return n.map(q=>q/l);}),up=lie?[Math.cos(lie),0,Math.sin(lie)]:[0,1,0];
 for(let i=0;i<6;i++){const n=ns[i],b=n.map((q,m)=>(q+up[m])*.707),e=[pt(i,h-.08),pt(i+1,h-.08),pt(i,h,.88),pt(i+1,h,.88)];tri(e[2],pt(0,h,0),e[3],up,t);if(!lie&&n[0]<-.35)continue;for(let j=0;j<S;j++){const a=mix(y0,h-.08,j/S),c=mix(y0,h-.08,(j+1)/S),p=[pt(i,a),pt(i,c),pt(i+1,a),pt(i+1,c)];tri(p[0],p[1],p[2],n,t);tri(p[2],p[1],p[3],n,t);}tri(e[0],e[2],e[1],b,t);tri(e[1],e[2],e[3],b,t);}};
 for(let i=0;i<5;i++)for(let j=0;j<30;j++){const z=-(j+.5)*dz,u=j/30*6.283,w=Math.sin(u+1)*.5+Math.sin(u*3+2)*.3+Math.sin(u*5)*.2,q=r(),h=i?[0,7.7,9.2,10,10.6][i]+[0,1.6,1.3,1,.8][i]*w+(q-.5)*[0,1.5,1.7,1.3,1][i]-(i<3&&q<.1+.1*w?2.5+3*r():0):.5+q*2.6*(.6+.5*w);const bt=j>7&&j<15||j>20&&j<25?dx*1.5:0;if(i||q<.42)col(bt-i*dx-(j%2)*dx/2,z,Math.max(.35,h),1);}for(let i=0;i<9;i++)col(1.5+r()*1.5,-r()*21,.8+r()*1.4,0,0,r()*6.3);
 return geom({position:[P,3],normal:[Nn,3],aT:[C,3]});};
 add(scatter(cols(),far(lm({toned:1,behind:52,surf:`vec4 f=tn(vec2(p.x+p.z,p.y*.5)/3.),n=tn(vec2(p.x*.7+p.z,p.y)/16.);float side=1.-max(N.y,0.),yy=p.y*(.17+.13*vT.z)+vT.y*7.+(f.x-.5)*.05,cr=ss(.016,.004,abs(fract(yy)-.5))*step(.35,vT.y);vec4 v=tn(vec2(p.z/1.9+p.x*.31,p.y/38.+vT.y));vec3 c=mix(vec3(.045,.048,.053),vec3(.15,.153,.157),v.x*.75+n.y*.35-.05)*vT.x*(.7+.5*f.w);c*=.5+1.*ss(.3,.62,tn(vec2(p.z/50.,.3)).r*.6+n.x*.4);c*=1.-.45*cr*side;c*=1.-.4*ss(.55,.75,v.y)*side;c=mix(c,vec3(.2,.17,.12),ss(.56,.72,n.x)*side*.35);c*=.5+.5*ss(-.6,1.8,p.y);float ms=ss(.52,.72,n.x+N.y*.35-.05)*(.25+.75*N.y);c=mix(c,vec3(.15,.15,.09)*(.5+.9*f.w),ms);c=mix(c,SNOW,ss(.55,.85,N.y)*ss(.42,.6,n.y+vT.z*.2)*.9);N=normalize(N+vec3((f.x-.5)*.35,(f.y-.5)*.3,(f.w-.5)*.25));spec=.35;return c;`})),range(7,i=>({x:-13.4-[1.3,.2,.5,0,.6,.1,1.5][i],y:-.2,s:657+i*22.5,sy:[.7,.93,1.07,1,1.08,.92,.68][i],sx:1,sz:1}))));

 // roadside
 const YEL={c:0xf2b400,r:.5},STL={c:0xb4bcbe,r:.5,m:.2},CON={c:0x6f7675,r:.9};
 let G=new Geo();G.slab(.12,.95,.05,.02,YEL,new M4().makeTranslation(0,.42,0)).slab(.122,.1,.052,.02,{c:0xd99a00,r:.5},new M4().makeTranslation(0,.9,0)).slab(.066,.17,.012,.006,{c:0xf4fbff,e:2.6},new M4().makeTranslation(0,.74,.027)).ball(0,-.06,0,.2,.1,.2,{c:0x9fb0b8,r:.8},8);
 small(g,scatter(G.done(.03),mat(),range(48,i=>({x:i%2?9.05:-9.05,y:-.08,s:(i>>1)*50+12,ry:(i*37%7-3)*.03,rz:(i*53%5-2)*.012})).filter(o=>!(o.x<0&&o.s>850&&o.s<1140)&&!(o.s>465&&o.s<510))));
{const e=[],I=[];for(let j=0;j<9;j++)for(const x of[-8.94,8.94])e.push(x,.012,-j*12.5);for(let j=0;j<8;j++){const a=j*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}const q=geom({position:[e,3],normal:[e.map((v,i)=>i%3===1?1:0),3]},I);
 const m=lm({fade:[2e3,3e3],uniforms:{...tex,cars:{value:[]}},pre:PRE+'uniform vec4 cars[12]; float gA;',surf:`vec2 q=p.xz;float ax=abs(q.x),aw=max(fwidth(q.x),.012),sw=max(fwidth(q.y),.001);vec4 n=tn(vec2(q.y/75.,q.x/26.)),f=tn(vec2(q.y/15.+n.x*.12,q.x/5.)),g=tn(q.yx/2.5);
float lx=mod(q.x+7.,3.5)-1.75,tr=exp(-pow((abs(lx)-.8)/.36,2.)),pud=ss(.53,.68,n.x*.62+f.x*.42-.05*tr+.012*(ax-4.));
float al=max(sw,.05),ph=mod(q.y,20.),dash=mix(ss(0.,al,ph)*ss(8.+al,8.,ph),.4,ss(3.,9.,al)),mark=ax>5.2?ss(.1+aw,.09,abs(ax-7.15)):ss(.08+aw,.075,abs(mod(q.x+1.75,3.5)-1.75))*dash;
float dry=mix(.7,.88,tr)+(f.y-.5)*.5;vec3 c=mix(vec3(.034,.037,.042),vec3(.092,.094,.098),tr*.5+f.y*.55-.1)*(.45+1.1*mix(g.w,.5,ss(.05,.4,sw)));c*=1.-.45*ss(.56,.7,g.y*.4+n.y*.6);
gA=clamp(dry,0.,.94)*(1.-pud*.93)*(1.-.85*mark);
// blown snow: a soft crust on the shoulder that sends thin fingers over the lanes
vec4 b=tn(vec2(q.y/9.+q.x*.05,q.x/31.+.3)),h=tn(vec2(q.y/40.,.7));float ed=ss(7.4,8.9,ax+(b.x-.5)*2.4+(h.x-.5)*3.2),fi=ss(.56,.86,b.x*.8+h.y*.35)*ss(1.,8.,ax)*.5,pt=ss(.44,.6,b.x*.3+h.x*.25+g.y*.3+f.y*.2+.1*ss(8.2,8.9,ax)),gt=g.w,fr=clamp(ed*pt*(.55+.6*g.y)+fi*(.3+.6*g.y),0.,1.)*.86;gA*=1.-.75*ss(6.9,7.9,ax)*ss(.5,.3,b.x*.5+h.x*.5);c=mix(c,mix(vec3(.17,.176,.188),vec3(.37,.395,.43),ss(.35,.8,g.y*.6+f.x*.4))*(.7+.6*g.w)*(1.-.55*ss(.55,.7,gt)*ss(6.5,8.,ax)),fr/max(fr+gA*(1.-fr),.001));gA=fr+gA*(1.-fr);
float sh=1.;for(int i=0;i<12;i++){vec2 k=abs(vec2(vW.x-cars[i].x,vW.z-cars[i].y))-cars[i].zw;sh*=mix(.12,1.,ss(-.15,.75,length(max(k,0.))+min(max(k.x,k.y),0.)));}spec=0.;return c*sh;`});
 m.fragmentShader=m.fragmentShader.replace('fogit(o,1.),1.)','fogit(o,1.),gA)');m.transparent=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-4;const o=scatter(q,m,tiles(100));o.renderOrder=1;o.onBeforeRender=(r,sc)=>{find(sc);m.uniforms.cars.value=rd.cars.value};small(g,o);}
 // guard rail at the lagoon, railing on the bridge
 const sweep=(H,prof,len,st,mx,seg=1)=>{const P=[],I=[];for(let j=0;j<=seg;j++)prof.forEach(([x,y])=>P.push(x,y,-j/seg*len));const n=prof.length;for(let j=0;j<seg;j++)for(let i=0;i<n-1;i++){const a=j*n+i;I.push(a,a+1,a+n,a+1,a+n+1,a+n);}const q=geom({position:[P,3]},I);q.computeVertexNormals();return H.add(q,st,mx);};
 const wb=range(19,i=>{const y=.44+i/18*.31,a=(y-.44)/.31*Math.PI*4;return[-.03+.042*Math.cos(a),y]});
 G=new Geo();sweep(G,wb,8,STL,0,2);sweep(G,[...wb].reverse().map(q=>[q[0]-.006,q[1]]),8,STL);for(const z of[-2,-6])G.box(.05,1.3,.1,-.14,.05,z,{c:0x7c8488,r:.5,m:.6}).box(.1,.2,.09,-.09,.6,z,STL).slab(.05,.06,.03,.01,{c:0xffd23a,e:1.2},new M4().makeTranslation(.03,.82,z));
 add(scatter(G.done(.08),mat({behind:38}),range(36,i=>({x:-8.78,y:-.02,s:852+i*8}))));
 G=new Geo();G.box(.5,.42,10,0,-.02,-5,CON).box(.42,.1,10,0,.24,-5,CON);for(const y of[.62,.95])G.rod([0,y,0],[0,y,-10],.035,STL,.035,8);G.rod([0,1.22,0],[0,1.22,-10],.05,STL,.05,10);for(let i=0;i<5;i++)G.box(.07,1,.09,0,.72,-1-i*2,STL).box(.18,.03,.2,0,.3,-1-i*2,STL);G.box(.4,1.6,10,.1,-.9,-5,{c:0x4a5152,r:.95});
 add(scatter(G.done(.1),mat({behind:40}),range(8,i=>({x:i%2?8.92:-8.92,s:467+(i>>1)*10}))));

 // signs: yellow with black outside the capital, white and red for sights, blue with yellow for farms
 const SF='"Transport","Helvetica Neue",Arial,sans-serif',board=(bg,fg,rows,h1,o={})=>(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.strokeStyle=fg;x.lineWidth=9;x.beginPath();x.roundRect(11,11,w-22,h-22,20);x.stroke();x.fillStyle=fg;x.textBaseline='middle';const st=(h-30-h1)/rows.length;rows.forEach((r,i)=>{const y=15+h1+st*(i+.5),px=o.px||Math.min(st*.74,66);x.font=`600 ${px}px ${SF}`;x.textAlign=r[1]?'left':'center';x.fillText(r[0],r[1]?38:w/2+(o.loop?42:0),y+3,w-(r[1]?170:o.loop?150:60));if(r[1]){x.textAlign='right';x.fillText(r[1],w-38,y+3);}});
 if(h1){x.fillStyle='#fff';x.strokeStyle='#111';x.lineWidth=5;x.beginPath();x.roundRect(w/2-36,24,72,h1-14,9);x.fill();x.stroke();x.fillStyle='#111';x.font=`700 ${h1*.6}px ${SF}`;x.textAlign='center';x.fillText('1',w/2,24+(h1-14)/2+3);}
 if(o.loop){x.strokeStyle=fg;x.lineWidth=7;const a=66,b=h/2;x.beginPath();for(const i of[-1,1]){x.moveTo(a-24,b+i*13);x.lineTo(a+24,b+i*13);x.moveTo(a+i*13,b-24);x.lineTo(a+i*13,b+24);for(const j of[-1,1]){x.moveTo(a+i*24,b+j*13);x.arc(a+i*24,b+j*24,11,-j*1.5708,i>0?Math.PI:0,i*j<0);}}x.stroke();}};
 const YB='#f7c600',BK='#15130d',L=[board(YB,BK,[['Vík','12'],['Kirkjubæjarklaustur','84'],['Höfn','285']],62),board(YB,BK,[['Jökulsárlón','9'],['Höfn','88']],62),board('#f4f6f6','#c4161c',[['Jökulsárlón']],0,{loop:1,px:62}),board('#1a4a9c','#ffd200',[['Stóra-Hof']],0,{px:84}),board(YB,BK,[['Höfn','80']],0,{px:92}),board('#f4f6f6','#c4161c',[['Skógafoss']],0,{loop:1,px:66})];
 const SG=[[0,11.4,130,4,2,2.75],[5,10.7,318,2.6,1.3,2.3],[3,10.6,548,2.2,1.1,2],[1,11.4,790,4,2,2.75],[2,10.8,842,2.6,1.3,2.3],[4,11,1080,2.6,1.3,2.3]].map(([k,x,s,sx,sy,y])=>({k,x,s,sx,sy,y}));
 small(g,signs(L,512,256,SG,.62));G=new Geo();for(const x of[-.36,.36])G.rod([x,-1.4,-.06],[x,1,-.06],.04,STL,.04,8);G.box(1,1,.02,0,.5,-.02,{c:0x5c6365,r:.5,m:.5});G.box(1.02,.018,.05,0,1,-.015,STL).box(1.02,.018,.05,0,0,-.015,STL);small(g,scatter(G.done(),mat(),SG.map(o=>({x:o.x,y:o.y-o.sy/2,s:o.s+.02,sx:o.sx,sy:o.sy,sz:1}))));

 // church and turf farm
 const put=(A,B,m)=>{const n=new T.Matrix3().getNormalMatrix(m),v=new V3();for(let i=0;i<B.p.length;i+=3){v.set(B.p[i],B.p[i+1],B.p[i+2]).applyMatrix4(m);A.p.push(v.x,v.y,v.z);v.set(B.n[i],B.n[i+1],B.n[i+2]).applyMatrix3(n).normalize();A.n.push(v.x,v.y,v.z);}A.c.push(...B.c);A.m.push(...B.m);return A},at=(x,y,z,ry=0)=>new M4().makeRotationY(ry).setPosition(x,y,z);
 const WHT={c:0xd3dad9,r:.7},WH2={c:0xf0f4f3,r:.6},RED={c:0x9c2418,r:.5},WARM={c:0xffb35c,e:1.5},STN={c:0x474c4e,r:.95},TAR={c:0x3a2a20,r:.8,p:6};
 const win=(w,h,lit=1,pt=0)=>{const H=new Geo(),a=w/2,o=pt?[[-a,0],[a,0],[a,h*.72],[0,h],[-a,h*.72]]:[[-a,0],[a,0],[a,h],[-a,h]],k=w*.11;H.plate(o,.004,.03,lit?WARM:{c:0x10181c,r:.1,m:.5},{side:1,bevel:0});H.plate(o.map(q=>[q[0]*1.22,q[1]<.01?-k*1.4:q[1]+k*1.3]),.06,.07,WH2,{side:1,bevel:.012,bs:1,holes:[o.map(q=>[q[0]*.9,q[1]<.01?k*.4:q[1]-k*.5])]});for(const y of pt?[.36,.7]:[.5])H.box(.03,.035,w,.015,h*y,0,WH2);H.box(.03,h*.94,.035,.015,h*.47,0,WH2);return H};// faces +x
 const roof=(H,w,y0,rise,z0,len,st,ov=.25)=>{for(const f of[1,-1]){const a=Math.atan2(rise,w/2),l=Math.hypot(rise,w/2)+ov,n=Math.round(len/.2),pr=range(n*4+1,i=>[i/(n*4)*len,.028*Math.sin(i*1.5708)]);if(f<0)pr.reverse();const m=new M4().makeBasis(new V3(0,0,1),new V3(f*Math.sin(a),Math.cos(a),0),new V3(-f*Math.cos(a),Math.sin(a),0)).setPosition(0,y0+rise+.05,z0);sweep(H,pr,l,st,m,3);}H.rod([0,y0+rise+.08,z0],[0,y0+rise+.08,z0+len],.09,st,.09,8);};
 G=new Geo();{const w=6,h=3.2,rise=3.5,l=9.6,gab=[[-w/2,0],[w/2,0],[w/2,h],[0,h+rise],[-w/2,h]];
 G.box(w+.16,.7,l+.16,0,-.2,0,STN);for(const f of[1,-1]){const S=new Geo(),H=[-3,0,3].map(z=>[[z-.5,1.05],[z+.5,1.05],[z+.5,2.2],[z,2.7],[z-.5,2.2]]);S.plate([[-l/2,0],[l/2,0],[l/2,h],[-l/2,h]],0.1,.16,WHT,{side:1,bevel:0,holes:H});for(const z of[-3,0,3])put(S,win(1,1.65,1,1),at(0,1.05,z));put(G,S,at(f*(w/2-.06),.1,0,f>0?0:Math.PI));const q=new Geo();q.plate(gab,0,.16,WHT,{side:1,bevel:0});put(G,q,at(0,.1,f*(l/2-.02),-f*Math.PI/2));for(const z of[l/2,-l/2])G.box(.14,h,.14,f*w/2,h/2+.1,z,WH2);}
 for(let i=0;i<25;i++)for(const f of[1,-1]){const z=-l/2+.2+i*.383;if(Math.min(...[-3,0,3].map(q=>Math.abs(z-q)))>.62)G.box(.04,h,.05,f*(w/2+.05),h/2+.1,z,WHT);if(i<16){const x=-w/2+.2+i*.373,y=h+rise*(1-Math.abs(x)/(w/2));G.box(.05,y,.04,x,y/2+.1,f*(l/2+.08),WHT);}}
 roof(G,w+.2,h+.02,rise,-l/2-.22,l+.44,RED,.3);for(const e of[l/2+.24,-l/2-.24])for(const f of[1,-1])G.rod([f*(w/2+.32),h-.22,e],[0,h+rise+.16,e],.075,WH2,.075,4);
 const tz=l/2+.85,tw=2.1;G.box(tw+.2,.5,tw+.1,0,-.1,tz,STN).box(tw,7.5,tw,0,3.8,tz,WHT).box(tw+.3,.16,tw+.3,0,7.6,tz,WH2).box(tw+.14,.1,tw+.14,0,5.2,tz,WH2);for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]])G.box(.13,7.5,.13,a*tw/2,3.8,tz+b*tw/2,WH2);
 const sp=new T.ConeGeometry(1.72,2.9,4,6);sp.rotateY(Math.PI/4);G.add(sp,RED,at(0,9.1,tz));G.rod([0,10.4,tz],[0,11.6,tz],.045,WH2).rod([-.32,11.2,tz],[.32,11.2,tz],.045,WH2);for(const r of[0,1,-1])put(G,win(.62,1.15,r===0,1),at(Math.sin(r*1.5708)*(tw/2+.02),5.75,tz+Math.cos(r*1.5708)*(tw/2+.02),r*1.5708-1.5708));
 put(G,win(.6,1,1,1),at(0,3.5,tz+tw/2+.02,-1.5708));G.box(1.15,2.3,.08,0,1.25,tz+tw/2+.02,{c:0x5e1d14,r:.6,p:6});for(const f of[1,-1])G.box(.12,2.42,.12,f*.64,1.28,tz+tw/2+.04,WH2);G.box(1.5,.14,.16,0,2.52,tz+tw/2+.05,WH2).box(1.9,.2,1,0,0,tz+tw/2+.5,STN).ball(.95,2.1,tz+tw/2+.16,.09,.13,.09,{c:0xffc98a,e:7},8);}
 const HY=(x,s)=>land(x,s)-.15,CH={x:39,s:690,ry:-.5};add(scatter(G.done(.25),farU(mat({behind:32})),[{x:CH.x,y:HY(CH.x,CH.s)+.35,s:CH.s,ry:CH.ry}]));
 // burstabær: timber gables between thick turf walls, all under grass
 const GX=[-5.2,0,5.2],GH=[3.9,4.5,3.9];G=new Geo();GX.forEach((x,i)=>{const w=3.5,h=GH[i],e=1.95,F=new Geo(),H=i===1?[[-1,.95],[1,.95]]:[[-.85,.95],[.85,.95]];F.plate([[-w/2,0],[w/2,0],[w/2,e],[0,h],[-w/2,e]],.08,.16,i===1?WHT:TAR,{side:1,bevel:0});const tr=i===1?RED:WH2;for(const f of[1,-1]){F.rod([.1,e-.32,f*(w/2+.22)],[.1,h+.16,0],.1,tr,.1,4);F.box(.1,e,.14,.1,e/2,f*(w/2-.06),tr);}if(i!==1)for(const f of[1,-1])put(F,win(.62,.82),at(.1,.92,f*.92));else{for(const f of[1,-1])put(F,win(.6,.8),at(.1,.95,f*1.12));}put(F,win(.55,.7,i!==0),at(.1,2.35,0));F.box(.07,1.85,.86,.11,.95,0,{c:i===1?0x7d2217:0x274f45,r:.6,p:6});for(const f of[1,-1])F.box(.09,1.95,.1,.13,.97,f*.48,tr);F.box(.09,.12,1.1,.13,1.94,0,tr).box(.6,.16,1.3,.4,0,0,STN);put(G,F,at(x,0,.1,-Math.PI/2));});G.rod([2.4,1.9,-5],[2.4,4.7,-5],.16,{c:0x2a2c2d,r:.7},.14,10);
 const farms=[{x:30,s:632,ry:-.55},{x:-47,s:590,ry:.75}].map(o=>({...o,y:HY(o.x,o.s)+.25}));add(scatter(G.done(.15),mat({behind:30}),farms));
 const turf=blob((x,y,z)=>{let d=9;GX.forEach((q,i)=>{const k=Math.abs(x-q),e=Math.max((k*.8+y*.6)-GH[i]*.6-.13,z-.02,-7.4-z+.25*y);d=Math.min(d,e);});const wl=Math.max(Math.abs(x)-7.9+y*.22,y-2.15+.12*z*.2,z+.12+y*.06,-7.8-z+.3*y);const h=clamp(.5+.5*(wl-d)/.5);d=mix(wl,d,h)-.5*h*(1-h);let o=d+rough(x*1.9,y*1.9,z*1.9)*.1;GX.forEach((q,i)=>{const w=Math.max(Math.abs(x-q)-1.72,y-GH[i]+Math.abs(x-q)*1.45-.05,-.35-z);o=Math.max(o,-w);});return o},[-8.6,-.7,-8.6],[8.6,5.2,.5],.37);
 add(scatter(turf,far(lm({toned:1,behind:32,surf:`vec4 f=tn(vec2(p.x+p.z,p.x-p.z)/6.),n=tn(vec2(p.x+p.z,p.y*3.)/11.),a=texture2D(tM,vec2(p.x-p.z,p.x+p.z)/4.);float up=ss(.12,.42,N.y);vec3 gr=mix(vec3(.13,.12,.05),vec3(.36,.31,.16),f.x*.7+a.z*.35)*(.55+.8*f.w);gr=mix(gr,vec3(.12,.16,.06),ss(.45,.7,n.y)*.6);float br=fract(p.y*3.4+(f.x-.5)*.5);vec3 tw=mix(vec3(.1,.075,.05),vec3(.2,.16,.1),f.y)*(.55+.6*ss(0.,.35,br))*(.7+.5*f.w);vec3 c=mix(tw,gr,up);c=mix(c,SNOW,ss(.56,.68,f.y*.5+n.x*.35+N.y*.18)*up*.9);N=normalize(N+vec3((a.x-.5)*.9,0.,(a.y-.5)*.9));return c;`})),farms));

 // Icelandic horses behind a wire fence
 const sm=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h);};
 /** distance to a chain of tapered limbs, each [from, to, radius, radius, softness]; the side of the body is mirrored */
 const limbs=L=>{const C=L.map(([a,b,r,q,k])=>{const d=b.map((v,i)=>v-a[i]);return[...a,...d,1/(d[0]**2+d[1]**2+d[2]**2),r,q-r,k]});return(x,y,z)=>{let o=9;for(const c of C){const X=x-c[0],Y=y-c[1],Z=z-c[2],t=clamp((X*c[3]+Y*c[4]+Z*c[5])*c[6]),e=X-c[3]*t,f=Y-c[4]*t,g=Z-c[5]*t;o=sm(o,Math.sqrt(e*e+f*f+g*g)-c[7]-c[8]*t,c[9]);}return o}};
 const horse=gz=>{const[ny,nz,hy,hz]=gz?[.62,.98,.16,1.2]:[1.5,.86,1.3,1.2],M=gz?[[1.33,.42],[1.02,.82],[.7,1.02]]:[[1.36,.4],[1.55,.6],[1.68,.82]],[a,b,c]=M.map((q,i)=>[.03*i,...q]),dn=(q,k)=>[q[0]+.06,q[1]-k,q[2]+.02];
 const body=limbs([[[0,.98,.36],[0,.95,-.1],.29,.335,.1],[[0,.95,-.1],[0,1.03,-.52],.325,.275,.12],[[0,1.08,.5],[0,ny,nz],.235,.15,.14],[[0,ny,nz],[0,hy,hz],.135,.07,.06],[[0,ny,nz+.05],[0,mix(ny,hy,.45),mix(nz,hz,.45)],.13,.11,.05],[[.055,ny+.09,nz-.03],[.075,ny+(gz?.13:.25),nz-(gz?.1:.02)],.04,.014,.03],[[.13,.8,.44],[.14,.42,.46],.115,.062,.1],[[.14,.42,.46],[.14,.1,.45],.056,.046,.03],[[.13,.92,-.52],[.15,.56,-.5],.19,.1,.12],[[.15,.56,-.5],[.15,.44,-.63],.085,.058,.06],[[.15,.44,-.63],[.15,.1,-.58],.053,.046,.03],[[.14,.1,.45],[.14,.02,.5],.062,.075,.04],[[.14,.1,-.58],[.14,.02,-.53],.062,.075,.04]]);
 const hair=limbs([[a,b,.07,.085,.05],[b,c,.085,.075,.03],[dn(a,.16),dn(b,.2),.06,.075,.09],[dn(b,.2),dn(c,.2),.075,.06,.09],[c,[0,mix(ny,hy,.5)+.1,mix(nz,hz,.5)+.06],.07,.035,.06],[[0,1.12,-.76],[0,.85,-.92],.06,.11,.05],[[0,.85,-.92],[0,.24,-.9],.115,.05,.08]]),mane=(x,y,z)=>hair(x,y,z)+.018*Math.sin(y*31+z*23),bd=(x,y,z)=>body(Math.abs(x),y,z);
 return blob((x,y,z)=>sm(bd(x,y,z),mane(x,y,z),.015),[-.42,-.08,-1.1],[.42,1.95,1.38],.06,(x,y,z)=>y<.055?[.25,.25,.25]:mane(x,y,z)<bd(x,y,z)+.008?[0,1,0]:[.8+.2*ss(.4,.8,y),0,0]);};
 const HC=[0x5c3a24,0x2b1f19,0xa9a49a,0x6b4a2e,0x8a7657,0x46301f],hs=range(6,i=>({g:i%3===1?1:0,x:17.5+[0,3.4,1.2,6.4,9,4.6][i],s:722+[0,2.6,7.4,5,12,13.5][i],ry:[2.2,.9,-2.4,1.5,-.7,2.9][i],c:HC[i],sc:.94+.03*(i%4)}));
 for(const k of[0,1]){const l=hs.filter(o=>o.g===k),h=horse(k),m=lm({toned:1,behind:25,fade:[260,340],surf:`vec4 f=tn(vec2(p.x+p.z,p.y)*1.4);float mane=step(.5,fract(vT.y));vec3 c=vT*(.75+.5*f.x)*(.85+.3*f.w);N=normalize(N+vec3(f.x-.5,0.,f.y-.5)*.25);spec=.03;return c;`});m.vertexShader=m.vertexShader.replace('vT=iC*aT;','vT=aT.y>.5?mix(iC*.35,vec3(.42,.36,.27),step(.13,iC.r)*step(iC.b,.05)):iC*aT.x;');small(g,scatter(h,m,l.map(o=>({...o,y:land(o.x,o.s)+.02}))));}
 G=new Geo();for(let i=0;i<4;i++){G.rod([0,-.5,-i*3],[.02*(i%2),1.22,-i*3+.02],.055,{c:0x6a5f50,r:.95,p:6},.045,7);for(let k=0;k<5;k++)G.rod([.05,.22+k*.23,-i*3],[.05,.22+k*.23,-i*3-3],.008,{c:0x8d969a,r:.4,m:.7},.008,3);}
 small(g,scatter(G.done(.08),mat({behind:38}),range(17,i=>({x:14.6,y:land(14.6,572+i*12),s:566+i*12}))));

 // rocks and winter grass
 const free=(x,s)=>!(river(x,s)<7||(x<0&&s>846&&s<1150&&x<-11.5)||(x<0&&s>655&&s<822&&x<-11.6)||(x>0&&farms[0].x-13<x&&s>610&&s<712)),place=(n,lo,hi,f,ok=()=>1)=>range(n,()=>{let x,s,k=0;do{x=(lo+R()**1.7*(hi-lo))*(R()<.5?-1:1);s=R()*LOOP}while((!free(x,s)||!ok(x,s))&&++k<40);const o=f();return{x,y:land(x,s)-(o.dy||0),s,ry:R()*6.28,...o}});
 const RK=`vec3 aN=abs(N);vec2 uv=aN.y>max(aN.x,aN.z)*.8?p.xz:aN.x>aN.z?p.zy:p.xy;vec4 f=tn(uv/2.3),n=tn(vec2(p.x+p.z,p.y)/10.),a=texture2D(tM,uv/3.1);vec3 c=mix(vec3(.05,.055,.06),vec3(.16,.165,.17),f.x*.6+f.w*.45);float ms=ss(.05,.55,N.y+(n.x-.5)*.9)*vT.x*(1.-.8*ss(.5,.64,f.y));c=mix(c,mossy(a.z,n,f.w)*(.3+.7*ss(-.1,.7,N.y)),ms);c=mix(c,SNOW,ss(.7,1.02,N.y*.8+n.y*.35+(f.w-.5)*.2)*.75);N=normalize(N+vec3(a.x-.5,f.w*.5-.25,a.y-.5)*.8);spec=.1*(1.-ms);return c;`;
 small(g,scatter(blob((x,y,z)=>Math.hypot(x,y*1.4,z*1.15)-.8+rough(x*1.7,y*1.7,z*1.7)*.3,[-1.3,-.55,-1.3],[1.3,1.1,1.3],.25),lm({surf:RK,toned:1,behind:25}),place(130,10.4,60,()=>{const z=.16+R()**3*1.4;return{sx:z,sy:z*(.8+R()*.5),sz:z,c:R()<.5?0xffffff:0x20ffff}})));
 const CU=range(9,i=>{const a=i*2.4,d=i?.55+.16*i:0,q=.52+.3*R();return[Math.cos(a)*d,.15*R()-.1,Math.sin(a)*d,q,.8+.3*R()]});
 small(g,scatter(blob((x,y,z)=>{let d=9;for(const c of CU)d=sm(d,(Math.hypot(x-c[0],(y-c[1])/c[4],z-c[2])-c[3])*.8,.035);return d+rough(x*3,y*3,z*3)*.035},[-2.7,-.5,-2.7],[2.7,1,2.7],.37),lm({surf:RK,toned:1,behind:25}),place(150,10.6,27,()=>{const z=.65+R()*.75;return{sx:z,sy:z*(.7+R()*.4),sz:z,c:0xffffff,dy:.3*z}},(x,s)=>cover(x,s)[0]>.7)));
 const atlas=canvasTex(1024,256,x=>{const r=rng(4);x.lineCap='round';for(let c=0;c<4;c++){const o=c*256+128,n=[150,170,150,46][c],top=[210,172,150,225][c];for(let i=0;i<n;i++){const f=i/n,a=o-34+(r()-.5)*[96,150,160,60][c],l=top*(.3+r()*.7),k=l*(.35+.5*r())*[.75,1.1,1.2,.5][c],b=clamp(a+k,o-122,o+122),H=33+r()*9,S=6+r()*11,L=(c===2?42:54)+f*20+r()*16;for(let j=0;j<4;j++){const u=j/4,w=(j+1.1)/4,P=z=>[a+(b-a)*z*z,256-l*(1-(1-z)**1.7)];x.strokeStyle=`hsl(${H} ${S}% ${L*(.5+.17*j)}%)`;x.lineWidth=[2.8,2.5,2.1,1.5][j];x.beginPath();x.moveTo(...P(u));x.lineTo(...P((u+w)/2));x.lineTo(...P(Math.min(1,w)));x.stroke();}}
 for(let i=0;i<[12,8,0,9][c];i++){const q=(r()-.5)*1.3,h=(16+r()*34)*(1-q*q*.8),v=150+r()*45;x.fillStyle=`rgb(${v*.93|0} ${v*.97|0} ${v|0})`;x.beginPath();x.ellipse(o+q*96,258,12+r()*16,h,0,0,7);x.fill();}}});
 const lmf=leafMat(atlas,{head:1,amb:[.25,.3,.32],through:.5,sway:.05}),low=q=>{q.boundingBox=new T.Box3(new V3(-.22,0,-.22),new V3(.22,.8,.22));return q},tuft=(cl,n,sz,w)=>{const r=rng(cl+8),C=[];for(let i=0;i<n;i++){const a=(r()-.5)*1.5,s=sz*(.75+r()*.5);C.push([(r()-.5)*w,s*.43,(r()-.5)*w*.8,s,a,-.1-r()*.3,0,1,0,i%3===2?cl?2:3:cl,.7+r()*.35]);}return low(cardGeo(C));};lmf.vertexShader=lmf.vertexShader.replace('float bd=max','p.y-=.9*smoothstep(150.,240.,-p.z); float bd=max');// far tufts sink away
 const clump=(x,s)=>ss(.44,.6,pnoise(x/4.5,s/5,240,71)*.7+pnoise(x/1.7,s/2,600,72)*.3),gy=(x,s)=>{const c=cover(x,s);return land(x,s)>WATER+.12&&R()<(.12+c[1]*.88+c[0]*.05)*(clump(x,s)+.02);},gs=(a,b)=>{const z=a+R()*b;return{sx:z*(1.2+R()*.5),sy:z*(.6+R()*.35),sz:z,ry:(R()-.5)*.9+.25,c:[0xffffff,0xd8dce2,0xe6d9c4][R()*3|0],dy:.04}};
 small(g,scatter(tuft(0,6,.85,.5),lmf,[...place(620,10.2,34,()=>gs(.45,.6),gy),...range(420,()=>{const f=R()<.5?-1:1,x=f*(9.9+R()*1.6),s=R()*LOOP;return{x,s,...gs(.35,.4),y:land(x,s)-.04}}).filter(o=>free(o.x,o.s)&&clump(o.x,o.s)>.5&&o.y>WATER+.1&&Math.abs(land(o.x+.5,o.s)-land(o.x-.5,o.s))<.4)]),scatter(tuft(1,9,.55,.8),lmf,place(700,9.9,30,()=>gs(.6,.8),gy)));
 aurora(add,tN);return g;
}

// the moving northern lights
/** Curtains in kilometres: x right, z ahead; lower edge about 100 km up, rays to 180-320 km. Drawn at infinite distance, so they follow the rider and mirror in the wet road. */
function aurora(add,tN){
 const RIB=[// [path, brightness, top]
[[[60,1560],[-110,1240],[190,1000],[400,830],[190,700],[-130,670],[-320,580],[-240,470],[10,440],[190,440],[265,320],[170,215],[215,90],[110,-60],[190,-330]],1,300],
[[[-1500,900],[-1050,690],[-740,590],[-590,430],[-390,390],[-350,250],[-210,190],[-280,50],[-170,-90],[-300,-400]],.85,290],
[[[1600,900],[1060,800],[780,690],[800,500],[620,390],[680,220],[540,40],[620,-340]],.75,260]];
 const P=[],A=[],K=[],I=[],TR=new Float32Array(261*6*4);RIB.forEach(([pts,k,top],r)=>{const cv=new T.CatmullRomCurve3(pts.map(p=>new V3(p[0],0,p[1])),false,'centripetal'),M=260,L=cv.getLength();for(let i=0;i<=M;i++){const u=i/M,p=cv.getPointAt(u),q=cv.getTangentAt(u),q0=cv.getTangentAt(Math.max(0,u-1/M)),q1=cv.getTangentAt(Math.min(1,u+1/M)),kp=((q1.z-q0.z)*q.x-(q1.x-q0.x)*q.z)/(2*L/M),fade=ss(0,.08,u)*ss(1,.9,u);TR.set([p.x,p.z,q.z,-q.x],(r*522+i)*4);TR.set([u*L+r*700,kp],(r*522+261+i)*4);for(const v of[-.14,1]){P.push(p.x,v,p.z);A.push(q.z,-q.x,u*L+r*700,k*fade);K.push(kp);if(i&&v>0){const a=P.length/3-4;I.push(a,a+2,a+1,a+1,a+2,a+3);}}}});
 const g=geom({position:[P,3],at:[A,4],kp:[K,1]},I),tR=new T.DataTexture(TR,261,6,T.RGBAFormat,T.FloatType);tR.needsUpdate=true;
 const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...U,tN:{value:tN},tR:{value:tR}},
 vertexShader:`
#define ss smoothstep
attribute vec4 at;attribute float kp;uniform float uTime;varying float u,v,k,e,gf,fo;${AUR} const vec4 AF=vec4(1./171.,1./74.,1./39.,1./19.),AA=vec4(78.,44.,17.,6.);vec4 AP(float q){float t=uTime;return q*AF+vec4(t*.021,1.7-t*.033,4.+t*.05,t*.08);}
uniform highp sampler2D tR; const int NR=261; // the curtain's path, so each point can look along it for the nearest fold
vec3 GF(int r,int i){vec4 a=texelFetch(tR,ivec2(i,r*2),0),b=texelFetch(tR,ivec2(i,r*2+1),0),q=AP(b.x);vec2 N=a.zw;float o=dot(AA,sin(q)),od=dot(AA*AF,cos(q));vec2 P=a.xy+N*o;return vec3(P,dot(normalize(N*(1.+b.y*o)+vec2(N.y,-N.x)*od),normalize(P)));}
void main(){u=at.z;v=position.y;float t=uTime;
vec4 ph=AP(u);float o=dot(AA,sin(ph)),od=dot(AA*AF,cos(ph));vec2 w=position.xz+at.xy*o;float h=96.+224.*v;w.y-=(h-96.)*.12;float D=length(w);vec3 p=vec3(w.x,h-D*D/12742.,-w.y);
gf=dot(normalize(at.xy*(1.+kp*o)+vec2(at.y,-at.x)*od),normalize(w));fo=1.;{int id=gl_VertexID/2,r=id/NR,i0=id%NR;vec3 g0=GF(r,i0);vec2 d0=normalize(g0.xy);for(int s=-1;s<2;s+=2){vec3 a=g0;for(int i=1;i<16;i++){int j=i0+s*i;if(j<0||j>=NR)break;vec3 b=GF(r,j);if(a.z*b.z<=0.){vec2 f=normalize(mix(a.xy,b.xy,a.z/(a.z-b.z+(a.z==b.z?1.:0.))));fo=min(fo,abs(d0.x*f.y-d0.y*f.x));break;}a=b;}}}k=at.w;e=p.y/length(p);p=mat3(viewMatrix)*(mat3(modelMatrix)*turn(p));gl_Position=projectionMatrix*vec4(p,1.);gl_Position.z=gl_Position.w*.99999;}`,
 fragmentShader:`
#define ss smoothstep
varying float u,v,k,e,gf,fo;uniform sampler2D tN;uniform float uTime;void main(){float t=uTime;
float big=texture2D(tN,vec2(u/1500.+t*.0013,.21+t*.0007)).r,r1=texture2D(tN,vec2(u/430.-t*.0035,.63+t*.0011)).g,r2=texture2D(tN,vec2(u/210.+t*.004,.11-t*.002)).r;
float body=ss(.42,.7,big),ray=clamp((r1-.4)*2.1+(r2-.5)*2.5,0.,1.4);float len=.05+.23*ray*(.35+.8*body)+.04*body,y=v-.05*(r1-.3)-.05*(r2-.3);
float low=y<0.?exp(-y*y*1700.)*(.72+.28*exp(y*60.)):1.,I=low*exp(-max(y,0.)/len)*(1.-ss(.6,1.,v));I=(I*(.34+1.1*ray)+low*exp(-max(y,0.)*5.5)*.1)*(.1+1.3*body*body+.3*body)*k*ss(.075,.15,e);{float g=abs(gf);I*=min(1.5,.85/max(.3,g))*ss(.03,.75,g);}
vec3 c=mix(vec3(.2,1.,.36),vec3(.13,.74,.44),ss(.04,.26,y));c=mix(c,vec3(.34,.3,.72),ss(.14,.55,y)*.62);c=mix(c,vec3(.72,.86,.62),ss(.012,-.03,y)*ss(.5,1.1,ray)*.45);
{float E=ss(0.,.3,fo*(.6+.8*r2))*ss(0.,.55,k);I*=E*mix(ss(.45,1.2,ray)*.9,1.,E);}
float pk=ss(.4,.58,texture2D(tN,vec2(u/900.-t*.002,.83)).g)*ss(.03,-.022,y);c=mix(c,vec3(1.,.3,.52),pk*.85);I*=1.+.5*pk;I*=1.12;gl_FragColor=vec4(c*I/(1.+I*.42),1.);}`});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=-9;add(o);
}

/** Height of the far land in km at p = (right, ahead). GL: outlet glacier [mask, across -1..1, along, ice cap]. */
const MOUNT=`
#define ss smoothstep
float rdg(vec2 p,int n){float a=.54,s=0.,w=1.;for(int i=0;i<6;i++){if(i>=n)break;float q=1.-abs(vn(p)*2.-1.);q*=q;s+=a*q*w;w=clamp(q*1.5+.12,0.,1.);p=mat2(1.62,1.18,-1.18,1.62)*p+vec2(7.3,3.1);a*=.47;}return s;}
vec4 GL(vec2 p){float u=clamp((p.y-6.6)/7.4,0.,1.),ax=mix(1.,4.3,u*u*.6+u*.4)+.3*sin(u*4.4),w=mix(.72,.4,ss(0.,.4,u))+.5*ss(.6,1.,u),a=(p.x-ax)/w;float cap=ss(1.15,.45,length((p-vec2(6.,17.5))/vec2(5.4,5.))+.16*(vn(p*.5)-.5));return vec4(ss(1.12,.86,abs(a)+.2*(vn(p*2.2)-.5))*ss(6.25,6.75,p.y+.45*a*a),a,u*7.4,cap);}
float MH(vec2 p,int n,float land){float r=length(p),en=ss(5.2,8.6,r+1.6*(vn(p*.31)-.5));float big=vn(p*.17+vec2(3.7,1.2));float pk=exp(-dot((p-vec2(-1.7,11.))/vec2(3.4,3.2),(p-vec2(-1.7,11.))/vec2(3.4,3.2)))+.55*exp(-dot((p-vec2(7.6,10.))/vec2(2.2,2.6),(p-vec2(7.6,10.))/vec2(2.2,2.6)));float h=en*(.04+(.22+.7*ss(.3,.8,big)+1.15*pk)*rdg(p*.43+vec2(2.3,5.1),n)*(1.+.03*max(0.,r-9.)));
vec4 G=GL(p);h=mix(h,1.12+.4*ss(.2,1.,G.w)+.05*rdg(p*.5,min(n,3)),G.w*.92);float ic=.035+.86*pow(clamp((p.y-6.4)/8.6,0.,1.),1.15)+.05*(1.-G.y*G.y);h=mix(h,ic,ss(2.1,.85,abs(G.y))*ss(6.1,7.,p.y+.4)*(1.-ss(.5,1.,G.w)));return h*land;}
`;

export default{start:800,bend:1,hill:.7,
 sky:SKYH.replace('void main()',MOUNT+'void main()')+`
vec3 D=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));
c=mix(vec3(.03,.05,.068),vec3(.009,.018,.04),ss(0.,.22,el));c=mix(c,vec3(.004,.009,.028),ss(.25,1.2,el));
// Milky Way behind the lights
vec3 pole=normalize(vec3(.62,.38,-.52));float mw=dot(D,pole);vec3 e1=normalize(cross(pole,vec3(0.,1.,0.))),e2=cross(pole,e1);vec2 mp=vec2(dot(D,e1),dot(D,e2));float dust=fbm(mp*5.+mw*9.+3.),rift=fbm(mp*3.3+vec2(9.,mw*14.));
float band=exp(-mw*mw*34.);c+=vec3(.05,.058,.08)*band*ss(.25,.75,dust)*(1.-.75*ss(.48,.62,rift)*exp(-mw*mw*160.))*ss(.05,.3,el);
// stars: three sizes in rings of equal height, so none are stretched
for(int k=0;k<3;k++){float K=float(k),z=.012+.018*K,r=floor(el/z),n=max(1.,floor(6.28318*cos((r+.5)*z)/z)),a=(az+3.14159)/6.28318*n,id=floor(a);vec2 h=vec2(h2(vec2(id,r+K*71.)),h2(vec2(id+31.,r+K*13.))),q=vec2((fract(a)-.2-.6*h.x)*z,el-(r+.2+.6*h.y)*z);float b=h2(vec2(id*1.7+5.,r+K*9.));float on=step(.72-.2*band,b),mag=pow(fract(b*37.),7.)*(.35+K*.8)+.05;float s=.0008+.0002*K;vec2 px=vec2(cos(el),1.);
c+=mix(vec3(1.,.82,.62),vec3(.7,.84,1.),h.x)*on*mag*1.5*exp(-dot(q*px,q*px)/(s*s))*ss(.03,.13,el);}
// still, soft glow of the lights that fills the sky and tints the bike: thin shells of the arcs, added up
if(el>.02){float g1=0.,g2=0.,vi=0.;for(int i=0;i<12;i++){float f=float(i)/11.,H=98.+f*150.;vec2 q=D.xz/max(D.y,.02)*H;q.y=min(q.y,1500.);float w1=vn(vec2(q.x*.0044+4.,1.7))*420.-210.,w2=vn(vec2(q.x*.004,8.))*300.;float ry=.55+.9*vn(vec2(q.x*.03,f*1.2));float d1=(q.y-330.-w1)/(60.+f*40.),d2=(q.y+60.-w2)/(110.+f*60.);float a1=exp(-d1*d1)*ry,a2=exp(-d2*d2)*(.5+.6*vn(vec2(q.x*.012,f+3.)));g1+=(a1+a2*.35)*exp(-f*2.4);vi+=(a1+a2*.3)*f*exp(-f*1.5);}
c+=vec3(.05,.3,.13)*g1*.02+vec3(.12,.08,.22)*vi*.022;}
c+=vec3(.003,.012,.009)*exp(-pow((el-.12)/.14,2.))*(.6+.4*cos(az+.3));
// far mountains: a real height field in kilometres, looked at from the road: alpine peaks, an ice cap and its outlet glacier
{float land=ss(.86,.42,az)*ss(-3.1,-2.5,az);if(el<.15&&land>0.){vec2 dr=vec2(sin(az),cos(az));float te=tan(el),t=4.6,t0=t,hit=0.;for(int i=0;i<84;i++){if(MH(dr*t,3,land)>.015+t*te){hit=1.;break;}t0=t;t*=1.0205;}
if(hit>.5){for(int i=0;i<6;i++){float m=(t0+t)*.5;if(MH(dr*m,4,land)>.015+m*te)t=m;else t0=m;}
vec2 p=dr*t;float e=.02+t*.0016,h0=MH(p,6,land),hx=MH(p+vec2(e,0.),6,land)-MH(p-vec2(e,0.),6,land),hz=MH(p+vec2(0.,e),6,land)-MH(p-vec2(0.,e),6,land);vec3 n=normalize(vec3(-hx,2.*e,-hz)),L=normalize(vec3(.62,.36,-.5));vec4 G=GL(p);
float nz=fbm(p*3.1+h0*9.),fz=vn(p*vec2(31.,23.)+h0*70.),sh=1.;for(int i=1;i<6;i++){float q=float(i)*.16;sh=min(sh,ss(-.05,.03,h0+q*.62-MH(p+normalize(L.xz)*q,3,land)));}
float sn=ss(.62,.8,n.y+(nz-.5)*.3+(fz-.5)*.1)*ss(.03,.22,h0+(nz-.5)*.3);vec3 rk=vec3(.05,.055,.062)*(.55+.9*fz)*(.75+.5*ss(.3,.7,vn(vec2(h0*46.+nz*2.,p.x*.7))));
vec3 al=mix(rk,vec3(.62,.67,.73),sn*.94);float cr=vn(vec2(G.y*4.+nz*3.,G.z*9.+G.y*G.y*4.+nz*5.)),ice=G.x*ss(1.,.55,G.w);al=mix(al,mix(vec3(.27,.36,.43),vec3(.6,.66,.71),cr)*(1.-.5*ss(.09,.0,abs(abs(G.y)-.38)*(1.+fz)))*(.8+.35*fz),ice);al=mix(al,vec3(.72,.76,.8),G.w*.9*ss(.7,.85,n.y));
vec3 m=al*(vec3(.095,.125,.165)*(.45+.55*n.y)+vec3(.42,.5,.62)*.66*max(dot(n,L),0.)*(.25+.75*sh));
c=mix(vec3(.034,.054,.073),m,exp(-t*t*.0021)*ss(-.02,.16,h0+.03)*.88+.06);}}}
// the sea on the right, with sea stacks
{float sea=ss(.75,.95,az)*ss(2.9,2.6,az);float hz=.0035;if(el<hz)c=mix(c,vec3(.05,.1,.11)*(.8+.5*vn(vec2(az*90.,el*4000.))),sea);float st=max(max(.034*exp(-pow((az-1.02)/.006,4.)),.026*exp(-pow((az-1.05)/.005,4.))),.045*exp(-pow((az-1.09)/.008,4.)))*(.8+.4*vn(vec2(az*300.,1.)));if(el<st)c=vec3(.018,.029,.038);}
c=mix(c,vec3(.03,.05,.068),exp(-el*48.)*.88);
gl_FragColor=vec4(c,1.);}`,
 build:()=>trim(iceland()),
 wet:.5,rain:0,night:1,fog:[.03,.05,.068],fogD:.0009,lamp:[1,.7,.4,40],lampP:[9,9,0],amb:[.17,.225,.25],base:[.082,.085,.09],line2:[.8,.84,.82],sunC:[.42,.5,.62],sun:MOON,hemi:[0x9db4c2,0x30363c,1.5],env:1.2,expo:1.52,sat:1.02,tint:[1,1,1],lift:[.14,.32,.46],bloom:.14,low:[.026,.044,.06],beam:1,envLights:[],mirror:{h:[.05,.12,.115],z:[.02,.07,.068],land:[.055,.065,.075],city:0},
 traffic:['suv','pickup','van','sedan','truck','suv','bus'],paint:[0xe8ebec,0x2a2f36,0x8c959c,0x7d1a1c,0x1d3f63,0x3c4a3c,0xb9a27a]
};
