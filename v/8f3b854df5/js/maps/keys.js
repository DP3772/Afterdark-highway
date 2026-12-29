// Florida Keys: long low bridges over turquoise water, late morning.
import{T,U,LOOP,BEND,rng,canvasTex,FOGV,FOGF,SKYH,Geo,uber,scatter,signs,range}from '../maps.js';
import{TYPES}from '../vehicles.js';
import{trim,PNOISE,landMat,leafMat,pnoise}from'./kit.js';
import{cardGeo}from '../town.js';
const{sin,cos,abs,max,min,PI,sqrt,sign,hypot,atan,atan2,exp,log,round}=Math;
const bg=(A,I)=>{const g=new T.BufferGeometry();for(const k in A)g.setAttribute(k,new T.Float32BufferAttribute(A[k],{aM:4,uv:2,aO:1,aoz:1,sh:1}[k]||3));if(I)g.setIndex(I);return g;};
const dtex=(D,w,h)=>{const t=new T.DataTexture(D,w,h);t.wrapS=w===h?T.RepeatWrapping:T.ClampToEdgeWrapping;t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;};
const it=(n,f)=>{for(let i=0;i<n;i++)f(i);};
const SUN=[.32,.766,-.557],AMB=[.56,.7,.9],BOU=[.42,.46,.42],M4=T.Matrix4;
const sm=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x);},mix=(a,b,t)=>a+(b-a)*t;
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k/4;};
// The road stays level, so the sea moves: 6.6 m under the bridge, 1.7 m under the key.
const wl=s=>{s=((s%LOOP)+LOOP)%LOOP;return-6.6+4.9*(sm(170,325,s)-sm(775,930,s));};
const WL='float wl(float s){ s=mod(s,1200.); return -6.6+4.9*(smoothstep(170.,325.,s)-smoothstep(775.,930.,s)); }';
const SKC=`vec3 skyc(float el){return vec3(.03,.16,.6)+vec3(.4,.52,.4)*exp(-el*3.9)+vec3(.26,.2,.1)*exp(-el*15.);}`;
// On a falling road the far sea is lifted, so it still meets the horizon.
const SEA=BEND.replace('vec4 bendW',`float sea(float d){float k=max(-uBend.y,1e-7),h=cameraPosition.y+6.6,d0=sqrt(h/k);if(d<=d0||uBend.w<0.)return 0.;return max(0.,h+mix(-2.*sqrt(h*k),-h/1650.,smoothstep(d0,1500.,d))*d+k*d*d);}
vec4 bendW`).replace('w.y+=uBend.y*d*d;','w.y+=uBend.y*d*d+sea(d);');
// ---------- land and sea floor
const pts=(P,s)=>{let i=0;while(i<P.length-2&&s>P[i+1][0])i++;return mix(P[i][1],P[i+1][1],sm(P[i][0],P[i+1][0],s));};
const RS=[[285,14],[335,19],[395,27],[440,20],[500,18],[548,22],[580,37],[628,37],[655,22],[700,18],[745,17],[790,14]];
const LS=[[285,15],[330,22],[365,44],[500,46],[545,36],[572,25],[640,25],[668,34],[725,25],[790,15]];
const edge=(x,s)=>smin(pts(x<0?LS:RS,s)-abs(x)+(pnoise(s*.11+(x<0?40:0),3.3,1e6,3)-.5)*5+(pnoise(s*.45,7.7,1e6,4)-.5)*1.5,min(s-291,787-s),3);
const stony=s=>1-sm(322,350,s)+sm(732,758,s);
const ground=(x,s)=>{
 const u=max(0,abs(x)-8.6),e=edge(x,s),k=stony(s);
 const yard=-.015-.5*sm(1.3,6,u)+(pnoise(x*.13,s*.13,1e6)-.5)*.42*sm(2,8,u)+(pnoise(x*.6,s*.6,1e6,2)-.5)*.12*sm(1.4,3,u);
 return smin(yard,wl(s)+e*(e>0?mix(.15,.62,k):mix(.12,.5,k)),.3);
};
const depthAt=(x,s)=>{ 
 const a=abs(x),X=sign(x)*220*log(1+a/220)+900,per=8,n=pnoise(X/62,s/150,per,11)*.6+pnoise(X/28,s/60,20,12)*.3+pnoise(X/17,s/25,48,13)*.1;
 const c1=exp(-(((s-1020-46*sin(a/85+(x<0?2:0)))/62)**2)),w0=s>600?s-LOOP:s,c2=exp(-(((w0-92-34*sin(a/70+1))/40)**2));
 let d=.6+7.9*sm(.36,.66,n)+6*c1+4*c2;const bar=pnoise(X/40+5,s/75,16,21)*.55+pnoise(X/14,s/25,48,22)*.45;d=mix(d,.3,sm(.55,.63,bar)*(1-.85*c1)*.96);
 return d+(x>0?4.5:2.2)*sm(420,900,a);
};
function seaMap(){  // R depth, G seagrass, B foam, A shade
 const W=384,H=768,D=new Uint8Array(W*H*4);
 for(let j=0,o=0;j<H;j++){const s=(j+.5)/H*LOOP,on=s>278&&s<800,base=wl(s);
  for(let i=0;i<W;i++,o+=4){const u=(i+.5)/W*2-1,x=u/(1-abs(u))*60,a=abs(x);let d=depthAt(x,s),e=-99,f=0;
   if(on&&a<110){e=edge(x,s);const g=base-ground(x,s);d=e>-1?max(0,g):min(d,max(0,mix(g,d,sm(8,60,-e))));f=sm(-3.2,.2,e);}
   const X=sign(x)*220*log(1+a/220)+900,g=pnoise(X/21,s/24,50,31)*.5+pnoise(X/9,s/10,120,32)*.32+pnoise(X/4,s/5,240,33)*.18;
   const w0=s>600?s-LOOP:s,br=w0>-420&&w0<300?1:0,sh=br*(1-sm(8.5,10,abs(x+3.4)));
   const cl=sm(.6,.74,pnoise(X/130+3,s/200,6,41)*.7+pnoise(X/40,s/50,24,42)*.3);
   D[o]=255*sqrt(min(1,d/14));D[o+1]=255*sm(.46,.54,g)*sm(.5,1.0,d)*(1-sm(4.8,7.5,d));D[o+2]=255*f;D[o+3]=255*(1-.75*sh)*(1-.42*cl);}}
 return dtex(D,W,H);
}
function ripples(){
 const n=256,R=rng(3),H=new Float32Array(n*n),gx=new Float32Array(n*n),gy=new Float32Array(n*n),D=new Uint8Array(n*n*4),k2=PI*2/n;
 for(let w=0;w<44;w++){const k=2+R()**1.6*22,a=-.9+(R()+R()-1)*1.5,kx=round(cos(a)*k),ky=round(sin(a)*k);if(!kx&&!ky)continue;const A=1/hypot(kx,ky)**1.15,ph=R()*6.28,C=[],S=[];it(n,i=>{C[i]=cos(i*k2+ph)*A;S[i]=sin(i*k2+ph)*A;});for(let j=0,i=0;j<n;j++)for(let x=0;x<n;x++,i++){const q=kx*x+ky*j&255;H[i]+=S[q];gx[i]+=C[q]*kx;gy[i]+=C[q]*ky;}}
 let mg=0,mh=0;it(H.length,i=>{mg=max(mg,abs(gx[i]),abs(gy[i]));mh=max(mh,abs(H[i]));});
 it(H.length,i=>{D[i*4]=127.5+127*gx[i]/mg;D[i*4+1]=127.5+127*gy[i]/mg;D[i*4+2]=127.5+127*H[i]/mh;D[i*4+3]=255;});
 return dtex(D,n,n);
}
function water(){
 const P=[],I=[],nx=64,nz=90;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const a=i/nx*2-1;P.push(sign(a)*abs(a)**2.6*4200,0,40-1730*(j/nz)**1.8);if(i<nx&&j<nz){const q=j*(nx+1)+i;I.push(q,q+1,q+nx+1,q+1,q+nx+2,q+nx+1);}}
 const g=bg({position:P},I),m=new T.ShaderMaterial({uniforms:{...U,uWrap:{value:new T.Vector2()},tM:{value:seaMap()},tN:{value:ripples()}},
  vertexShader:`varying vec3 w; ${FOGV} ${WL} ${SEA}void main(){vec4 p=modelMatrix*vec4(position,1.);p.y=wl(uBend.z-p.z);w=p.xyz;p=viewMatrix*bendW(p,0.);fd=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`\n#define ss smoothstep\nvarying vec3 w; ${FOGF} ${SKC}uniform sampler2D tM,tN;uniform float uTime;uniform vec3 uSun,uSunC;uniform vec4 uBend;
void main(){float s=uBend.z-w.z,t=uTime;vec2 q=vec2(w.x,s);vec3 E=cameraPosition-w;float dist=length(E);vec3 V=E/dist;
vec3 a=texture2D(tN,q/24.+vec2(.013333,.02)*t).xyz*2.-1.,b=texture2D(tN,q.yx/7.5+vec2(-.04,.05)*t).xyz*2.-1.,e=texture2D(tN,q/100.+vec2(.005,-.006667)*t).xyz*2.-1.;
vec2 n=a.xy*.3+b.yx*.26+e.xy*.16;
vec2 mu=vec2(.5+.5*w.x/(abs(w.x)+60.),s/1200.);mu+=n*vec2(.0016,.0006);vec4 M=texture2D(tM,mu);float d=M.r*M.r*14.;
float near=exp(-dist*.012),cs=1.-abs(a.z+b.z*.8);cs=pow(clamp(cs,0.,1.),5.);
vec3 bed=mix(vec3(.8,.74,.56),vec3(.045,.085,.04),M.g*(.72+.28*b.z));bed*=1.+(cs*1.3-.3)*near*exp(-d*.3);
vec3 c=bed*exp(-d*vec3(1.05,.135,.13))+vec3(.0,.115,.235)*(1.-exp(-d*.3)); 
c=mix(c,c*vec3(.5,.66,.84),ss(3.2,8.6,d)); // channels read as real blue
vec3 li=vec3(.52,.62,.74)+uSunC*.66*M.a;c*=li*.62;
vec3 N=normalize(vec3(-n.x,1.,n.y));float nv=max(dot(N,V),0.),F=.02+.98*pow(1.-nv,3.4)/3.1;vec3 R=reflect(-V,N);vec3 sky=skyc(abs(R.y)+.05);
c=mix(c,sky*.92,min(F,.36)*(.72+.28*M.a));
vec3 Hh=normalize(V+uSun);float sl=length(Hh.xz)/max(Hh.y,.05),pr=exp(-sl*sl*1.7);
vec3 g=texture2D(tN,q/2.5+vec2(.05,.083333)*t).xyz*2.-1.;vec2 n2=(a.xy+b.yx+g.xy)*.62;vec3 N2=normalize(vec3(-n2.x,1.,n2.y));float gl=pow(max(dot(N2,Hh),0.),160.)*3.5;
float far=ss(60.,420.,dist);float tw=a.z+b.z*.7+g.z*.75;gl=mix(gl,ss(.8,1.1,tw)*4.5*exp(-dist*.0016)+ss(.35,1.1,tw)*.3,far);c+=uSunC*gl*pr*M.a;
float lap=.5+.5*sin(t*.9+s*.21+e.z*5.),sd=d+.1*a.z+.07*b.z;float foam=M.b*(ss(.17+.12*lap,.03,sd)*.75+ss(.1,.0,abs(sd-.32-.14*lap))*.4)*ss(-.7,.5,b.z+a.z*.6);c=mix(c,(vec3(.6,.7,.8)+uSunC*.7)*.62,clamp(foam,0.,.92));
gl_FragColor=vec4(fogit(c,1.),1.);}`});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=-2;return o;
}
// Reflections of the islets: one card each, drawn on the finished water before anything else, so whatever stands in front covers it.
function reflections(){
 const g=bg({position:[-1,0,0,1,0,0,1,-1,0,-1,-1,0]},[0,2,1,0,3,2]),m=new T.ShaderMaterial({side:T.DoubleSide,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{...U,uWrap:{value:new T.Vector2(LOOP,95)}},
  vertexShader:`attribute vec3 iC;varying vec3 q;${FOGV} ${SEA}void main(){vec4 c=modelMatrix*vec4(instanceMatrix[3].xyz,1.);c.y+=.1;c=bendW(c,instanceMatrix[3].z);vec2 e=normalize(c.xz-cameraPosition.xz+vec2(1e-3)),r=vec2(e.y,-e.x);float w=length(vec2(12.*dot(r,instanceMatrix[0].xz),28.5*dot(r,instanceMatrix[2].xz)));q=vec3(position.xy,instanceMatrix[3].x+w*.02*position.x);c.xz-=e*8.;c=viewMatrix*c;c.x+=position.x*w;c.y+=position.y*(10.5*length(instanceMatrix[1].xyz)*iC.x);fd=-c.z;gl_Position=projectionMatrix*c;}`,
  fragmentShader:`\n#define ss smoothstep\nvarying vec3 q;${FOGF} uniform float uTime;${PNOISE}void main(){float y=-q.y,h=pow(max(0.,1.-q.x*q.x),.4)*(.62+.38*pn(vec2(q.z*18.,3.),289.)),r=pn(vec2(q.z*9.,y*34.-uTime*.7),289.);float a=ss(h,h*.25,y+(r-.5)*.5)*.62*(1.-.5*y);gl_FragColor=vec4(fogit(mix(vec3(.012,.07,.075),vec3(.05,.17,.17),y),1.),a);}`});
 return[g,m];
}
// ---------- one material for everything built; aM.w picks the surface
const VS=`attribute vec3 iC,aC;attribute vec4 aM;attribute float aO;varying vec3 vN,vP,vW,vT;varying vec4 vQ;uniform float uTime,move,flap; ${FOGV} ${SEA}
#ifdef BATCH
attribute float aoz;
#endif
void main(){mat3 m=mat3(instanceMatrix);vec3 s2=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));vN=m*(normal/s2);vT=aC*mix(vec3(1.),iC,aM.z);vQ=vec4(aO,aM.x,aM.y,aM.w);
vec3 q=position;float oz=instanceMatrix[3].z;
#ifdef BATCH
oz=aoz;
#endif
if(flap>0.)q.y+=(abs(q.x)-.2)*step(.12,abs(q.x))*.55*sin(uTime*5.+oz)*smoothstep(-.2,.9,sin(uTime*.7+oz*.07));
vec4 p=instanceMatrix*vec4(q,1.);vP=vec3(p.x,p.y,-p.z);if(move!=0.){p.z-=uTime*move;oz-=uTime*move;p.y+=.05*sin(uTime*2.+oz);}
p=bendW(modelMatrix*p,oz);float bd=max(0.,-p.z);vW=p.xyz-vec3(uBend.x*bd*bd,uBend.y*bd*bd,0.);p=viewMatrix*p;fd=-p.z;gl_Position=projectionMatrix*p;}`;
// 0 plain, 1 old concrete, 2 clapboard, 3 metal roof, 4 wood, 5 rust, 6 louvres, 7 glass, 8 limestone, 9 gloss, 10 barrier, 11 bark, 13 foam
const PRE=`\n#define ss smoothstep\nvarying vec4 vQ; ${WL} ${SKC}`,SURF=`float k=vQ.w,sp=0.;vec3 c=vT;float u=p.x+p.z,lw=p.y-wl(p.z);vec3 V=normalize(vW-cameraPosition),fw=fwidth(p);
float a=pn(vec2(p.y*.7+p.x*.05,u*.6),720.),b=pn(vec2(p.y*3.1,u*3.),3600.),g=pn(vec2(p.y*13.+p.x*3.,u*11.),13200.);g=mix(g,.5,ss(20.,90.,d));
if(k<.5)c*=.86+.2*a+.1*g;
else if(k<1.5){float st=pn(vec2(p.y*.22,u*1.7),2040.)*.6+pn(vec2(p.y*.5,u*5.),6000.)*.4;c*=.7+.36*a+.16*b+.14*g;c=mix(c,c*vec3(.42,.39,.34),ss(.48,.72,st)*.72);c=mix(c,vec3(.24,.12,.055)*(.6+b),ss(.7,.82,st*.5+b*.5)*.55);c*=1.-.35*ss(.06,.0,abs(fract(p.y*.55+.2)-.5)-.47);}
else if(k<2.5){float y=p.y/.135,f=fract(y),aa=ss(.55,.12,fw.y/.135);c*=(.9+.14*a+.06*g);c*=mix(.93,mix(.52,1.,ss(.0,.2,f))*(1.05-.09*f),aa);c*=1.-.12*ss(.55,.8,b);}
else if(k<3.5){float q=(abs(N.x)>abs(N.z)?p.z:p.x)/.4,f=abs(fract(q)-.5),aa=ss(.6,.15,max(fw.x,fw.z)/.4);c*=mix(.97,.8+.32*ss(.09,.0,abs(f-.42)-.02)+.1*ss(.3,.0,f),aa);c*=.84+.24*a+.12*b;c=mix(c,vec3(.33,.16,.08),ss(.62,.86,b*.55+a*.5)*.38);sp=.35;c+=skyc(.5)*.05;}
else if(k<4.5){float gr=pn(vec2((p.y+p.x*.37)*2.,(p.z+p.x*3.)*7.),8400.);c*=.62+.5*gr+.25*g;}
else if(k<5.5){c=mix(vec3(.075,.034,.022),vec3(.23,.1,.045),b*.6+g*.5)*(.7+.6*g);c=mix(c,vT,ss(.5,.62,a*.6+g*.4)*.4);}
else if(k<6.5){float y=p.y/.07,aa=ss(.6,.15,fw.y/.07);c*=mix(.78,.5+.62*ss(.05,.7,fract(y)),aa);}
else if(k<7.5){vec3 R=reflect(V,N);float F=.09+.6*pow(1.-abs(dot(V,N)),4.);vec3 sk=R.y<0.?vec3(.3,.34,.3):skyc(R.y);c=mix(vec3(.02,.03,.035)*(1.+3.*step(.5,a)),sk*.6,F);}
else if(k<8.5){c*=.55+.4*a+.35*b+.3*g;c*=1.-.45*ss(.62,.8,pn(vec2(p.y*7.,u*6.),7200.));}
else if(k<9.5){float F=.04+.7*pow(1.-abs(dot(V,N)),5.);c=mix(c*(.95+.07*b),skyc(abs(reflect(V,N).y))*.5,F);sp=1.;}
else if(k<10.5){
float in_=step(abs(p.x),9.);c*=.8+.22*a+.12*b+.13*g;float st=pn(vec2(p.y*.4,u*1.9),2280.)*.55+pn(vec2(p.y*.8,u*7.),8400.)*.45;
c=mix(c,c*vec3(.5,.47,.43),ss(.45,.72,st)*(.45+.4*ss(.62,.1,p.y)));c=mix(c,vec3(.3,.17,.09),ss(.72,.85,st)*.35);
float z5=abs(fract(p.z/5.+.5)-.5)*5.;c*=1.-.72*(1.-ss(.012-fw.z*.3,.03+fw.z*.5,z5))*(1.-ss(.15,.6,fw.z));float z8=abs(fract(p.z/10.+.25)-.5)*10.;if(p.y<.085&&z8<.24&&abs(p.x)<8.7)c*=.14;
c*=mix(1.,.5,ss(.1,.0,p.y)*in_*.8);c*=1.-.45*ss(.58,.75,pn(vec2(p.y*9.,p.z*.33),396.))*ss(.45,.2,p.y)*step(.09,p.y)*in_;}
else if(k<11.5){float y=p.y*7.+b*.5;c*=.62+.45*fract(y)*ss(1.2,.3,fw.y*7.)+.25*g;c*=.8+.4*a;}
else{if(ign(gl_FragCoord.xy)>vQ.y*(.35+b*.9))discard;}
if(k<5.6&&k>.5||k>7.5&&k<8.6||k>9.6&&k<11.6){float alg=ss(1.15,.25,lw+(b-.5)*.5);c=mix(c,mix(vec3(.1,.095,.05),vec3(.2,.19,.12),g)*(lw>.12?1.:.55),alg*.86);}
if(k<12.5)c*=mix(.3,1.,vQ.x);spec=sp;return c*.7;`;
const bmat=(b,o={})=>{const m=landMat({behind:b||40,side:T.DoubleSide,amb:AMB,bounce:BOU,pre:PRE,surf:SURF,uniforms:{move:{value:o.move||0},flap:{value:o.flap||0}}});m.vertexShader=VS;if(o.batch)m.defines={BATCH:1};return m;};
const st=(c,p=0,m=0,e=1)=>({c,p,m,e,r:0}),at=(x,y,z)=>new M4().makeTranslation(x,y,z);
const prism=(G,sec,z0,z1,s,steps=1)=>G.add(new T.ExtrudeGeometry(new T.Shape(sec.map(p=>new T.Vector2(...p))),{depth:z1-z0,bevelEnabled:false,steps}).translate(0,0,z0),s);
const sheet=(G,rows,s)=>{const P=[],I=[],W=rows[0].length;rows.forEach(r=>r.forEach(p=>P.push(...p)));for(let j=0;j<rows.length-1;j++)it(W-1,i=>{const a=j*W+i;I.push(a,a+1,a+W,a+1,a+W+1,a+W);});const g=bg({position:P},I);g.computeVertexNormals();return G.add(g,s);};
// unique things share one mesh; each keeps the origin it wraps by
class Batch{constructor(){this.a={position:[],normal:[],aC:[],aM:[],aO:[],aoz:[]};}
 put(g,x,y,s,ry=0){const a=this.a;g.applyMatrix4(at(x,y,-s).multiply(new M4().makeRotationY(ry)));for(const k in a)if(g.attributes[k])for(const v of g.attributes[k].array)a[k].push(v);it(g.attributes.aO.count,()=>a.aoz.push(-s));return this;}
 mesh(){return scatter(bg(this.a),bmat(50,{batch:1}),[{s:0}]);}}
// ---------- bridges
const CON=st(0xcfc8b8,10),OLD=st(0xb9ae9a,1),RUST=st(0x6b3a22,5),STEEL=st(0x6f7470,5);
function span(){  // 40 m of the new bridge
 const G=new Geo(),half=[[8.55,-.03],[8.6,-.03],[8.6,.075],[8.727,.255],[8.77,.6],[8.79,.625],[8.95,.625],[8.97,.6],[9.0,-.02],[9.14,-.03],[9.14,-.27],[8.2,-.36],[4.6,-.62],[3.3,-2.5]];
 prism(G,[...half,...half.map(([x,y])=>[-x,y]).reverse()],-40,0,CON,4);
 for(const x of[-1,1])it(4,i=>G.box(.05,.09,.012,x*8.86,.675,-5-i*10,st(x<0?0xf0f2f0:0xf2b21c,9)).box(.07,.02,.05,x*8.86,.632,-5-i*10,st(0x777a7c)));
 prism(G,[[-3.4,-2.5],[3.4,-2.5],[3.4,-3.3],[2.5,-4.2],[2.2,-12],[.7,-12],[.4,-4.6],[-.4,-4.6],[-.7,-12],[-2.2,-12],[-2.5,-4.2],[-3.4,-3.3]],-1,1,OLD);return G.done();
}
const railing=(G,x,z0,z1)=>{for(let z=z0+1;z<z1;z+=2)G.box(.11,1.12,.09,x,1.16,z,RUST);for(const y of[1.08,1.56]){G.box(.055,.05,z1-z0,x+.02,y+.05,(z0+z1)/2,RUST).box(.018,.1,z1-z0,x+.02,y,(z0+z1)/2,RUST);}};
function archBay(){ 
 const G=new Geo(),a=[],r=[];for(let i=0;i<=16;i++){const t=i/16*PI;a.push([cos(t)*6.2,-6.9+sin(t)*6]);r.push([cos(t)*6.75,-6.9+sin(t)*6.5]);}
 G.plate([[-8,-10],[-8,.1],[8,.1],[8,-10],[6.2,-10],...a,[-6.2,-10]],0,4.4,OLD,{bevel:0});G.plate([...r,...a.slice().reverse()],0,4.62,st(0xc4baa6,1),{bevel:0});
 prism(G,[[-3.4,.62],[3.4,.62],[3.4,.3],[3.1,.1],[-3.1,.1],[-3.4,.3]],-8,8,st(0xc9c1b0,1));for(const x of[-1,1]){G.box(.3,.22,16,x*3.2,.7,0,st(0xb7ad99,1));railing(G,x*3.25,-8,8);it(6,i=>prism(G,[[x*2.2,.1],[x*3.2,.1],[x*2.2,-.8]],-6.9+i*2.67,-6.6+i*2.67,OLD));}
 for(const z of[-8,8]){G.box(5.4,5.6,1.9,0,-8,z*.985,OLD);G.box(4.9,.5,1.7,0,-5,z*.985,OLD);}return G.done(.35);
}
function pier(){const G=new Geo(),q=(w,d,y)=>[[-w,y,-d],[w,y,-d],[w,y,d],[-w,y,d],[-w,y,-d]];for(const[a,b]of[[[2.5,.95,-2.1],[3.3,1.55,-7]],[[3.75,2,-5.75],[3.95,2.2,-11]]]){const A=q(...a),B=q(...b);it(4,i=>sheet(G,[[A[i],A[i+1]],[B[i],B[i+1]]],OLD));sheet(G,[[A[0],A[1]],[A[3],A[2]]],OLD);}G.box(.7,.3,.8,1.5,-1.95,0,RUST).box(.7,.3,.8,-1.5,-1.95,0,RUST);return G.done(.35);}
function girders(){
 const G=new Geo();for(const x of[-1.5,1.5]){G.box(.05,1.75,23.6,x,-.93,0,STEEL).box(.42,.06,23.6,x,-.05,0,STEEL).box(.42,.06,23.6,x,-1.8,0,STEEL);for(let i=0;i<=15;i++)G.box(.34,1.7,.05,x,-.93,-11.7+i*1.56,STEEL);}
 for(const z of[-11.6,-4,4,11.6])for(const f of[1,-1])G.rod([-1.5,-.93-f*.7,z],[1.5,-.93+f*.7,z],.05,STEEL,.05,5);
 prism(G,[[-3.4,.5],[-3.4,.62],[3.4,.62],[3.4,.5],[3.0,.1],[-3.0,.1]],-12,12,st(0xc9c1b0,1));for(const x of[-1,1]){it(8,i=>G.rod([x*1.55,-1.5,-10.5+i*3],[x*3.15,.2,-10.5+i*3],.06,RUST,.06,5));G.box(.07,.5,24,x*3.38,.38,0,RUST);railing(G,x*3.25,-12,12);}return G.done(.35);
}
const oldX=s=>{const b=((s-780+LOOP)%LOOP)/720;return b>1.0001?-46:-(47+36*sin(PI*min(1,max(0,b)))**.8);};
function pole(){
 const G=new Geo(),S=st(0xa9aaa4,1);G.rod([0,-4,0],[0,25,0],.42,S,.2,10).slab(3.3,1.1,3.3,.5,OLD,at(0,1.5,0),.08);for(const x of[-1,1])for(const z of[-1,1])G.rod([x*1.35,-5,z*1.35],[x,1.2,z],.33,OLD,.33,8);
 const W=[[1.55,19.2],[-1.55,21.2],[1.55,23.2],[0,25.1]];W.forEach(([x,y],k)=>{if(x){G.rod([0,y-.15,0],[x,y,0],.07,st(0x8b8d8a),.05,6);it(6,i=>G.disc(x*(.42+i*.1),y-.06+i*.012,0,.13,.05,st(0x6a4a3a,9),8));}
  const P=[];for(let i=0;i<=10;i++){const t=i/10;P.push([x,y-2.1*(1-(t*2-1)**2),-t*75]);}G.tube(P,k===3?.02:.032,st(0x2c2e30),14,3);});return G.done();
}
function atlas(){  // palm frond, sea grape, mangrove, grass; below: bougainvillea, -, mangrove island
 const R=rng(4),H=(h,a,s,b,l,c)=>`hsl(${h+R()*a} ${s+R()*b}% ${l+R()*c}%)`;return canvasTex(2048,1024,x=>{
  const pen=(c,w,a,b,...r)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(a,b);r[2]?x.quadraticCurveTo(...r):x.lineTo(...r);x.stroke();},oval=(c,a,b,r,q)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,r,q,R()*3,0,7);x.fill();};
  const leaf=(a,b,l,w,t,c,vein)=>{x.save();x.translate(a,b);x.rotate(t);x.fillStyle=c;x.beginPath();x.moveTo(0,l);x.bezierCurveTo(w,l*.5,w,-l*.6,0,-l);x.bezierCurveTo(-w,-l*.6,-w,l*.5,0,l);x.fill();if(vein)pen(vein,1.6,0,l,0,-l*.9);x.restore();},disc=(ox,oy,k=1)=>{const a=R()*6.28,d=sqrt(R())*212*k;return[ox+256+cos(a)*d,oy+256+sin(a)*d];};
  it(96,i=>{const t=i/96,y=506-t*488,w=236*sin(PI*min(1,t*.82+.14))**.65;for(const f of[1,-1]){const sl=40+t*44;pen(H(70,24,30,18,11,20),5-t*2.6,256,y,256+f*w*.5,y-sl*.75,256+f*w*(.78+R()*.22),y-sl+(R()<.08?34:0));if(R()<.3){x.strokeStyle=H(68,0,44,0,40,14);x.lineWidth=1.4;x.stroke();}}});pen('#b5a552',7,256,512,256,14);
  for(const o of[512,1024])it(16,k=>pen('#5a4734',5,o+256,450,o+256+(R()-.5)*180,300,...disc(o,0)));
  it(210,i=>{const[a,b]=disc(512,0),r=19+R()*13,t=R()*6.28,c=cos(t)*r*.8,s=sin(t)*r*.8;oval(H(78,26,26,16,10+i*.09,7),a,b,r,r*(.72+R()*.28));pen('#6f7c46',1.5,a-c,b-s,a+c,b+s);});
  it(250,i=>{const[a,b]=disc(1024,0,.98+R()*.12),n=5+R()*4|0,t0=R()*6;it(n,k=>{const t=t0+k*6.28/n;leaf(a+sin(t)*12,b-cos(t)*12,14,6,t,H(74,28,26,16,8+i*.076,8),i>125&&'#6e7542');});});
  it(150,i=>{const a=1792+(R()-.5)*130,l=110+R()**1.4*370,k=(R()+R()-1)*l*.75;pen(H(60,34,20,18,16+i*.1,18),2+R()*3,a,512,a+k*.25,512-l*.75,a+k,512-l);if(R()<.08)pen('#a89a75',6,a+k*.62,512-l*.86,a+k,512-l*1.02);});
  it(150,i=>leaf(...disc(0,512),18,9,R()*6.3,H(84,24,38,0,15,16)));it(300,i=>{const[a,b]=disc(0,512,.97),l=30+R()*22;it(3,k=>leaf(a+sin(k*2.1)*8,b+cos(k*2.1)*8,13,8,-k*2.1+i,H(326,12,54,0,l+k*5,0)));});
  it(60,i=>{const a=1054+R()*452;pen('#2e2419',3+R()*5,a,1024,a,930,a+(R()-.5)*60,850);});
  it(900,i=>{const a=1044+R()*472,e=(a-1280)/246,top=552+150*e*e+34*sin(a*.05)+22*sin(a*.13),b=top+(1-i/1125*R())*(958-top)*(R()*.9+.1),r=9+R()*13;oval(H(78,28,24,14,25-(b-top)*.04,9),a,min(b,958),r,r*.62);});
 });
}
const cards=(C,row=0)=>{const g=cardGeo(C),u=g.attributes.uv;it(u.count,i=>u.setY(i,(u.getY(i)*.98+.01+(row?0:1))/2));return g;};
const dome=(cell,row,n,rx,ry,rz,y0,size,seed)=>{const R=rng(seed),C=[];it(n,i=>{const y=R()*1.3-.3,a=R()*6.28,q=sqrt(max(0,1-y*y)),d=.55+R()*.45,nx=cos(a)*q,nz=sin(a)*q;C.push([nx*rx*d,y0+ry*(.3+y*d*.7),nz*rz*d,size*(.7+R()*.6),a+1.57+(R()-.5)*1.5,(R()-.5)*1.1,nx*.8,y*.7+.5,nz*.8,cell,(.34+.66*d)*(.62+.38*(y*.5+.5))]);});return cards(C,row);};
function palm(seed,h,lean){
 const R=rng(seed),G=new Geo(),B=st(0x9d8c74,11),T0=[lean,h,lean*.12];G.snake([[0,-.7,0,.34],[.02,.15,0,.25],[lean*.22,h*.3,0,.165],[lean*.62,h*.68,0,.14],[...T0,.13]],B,26,8,.05);
 it(9,i=>G.ball(T0[0]+cos(i*2.4)*.26,h-.28-(i%3)*.1,T0[2]+sin(i*2.4)*.26,.13,.16,.13,st(i%3?0x7f8f35:0xa8762e,9),7));it(10,i=>G.rod([T0[0],h-.5,T0[2]],[T0[0]+cos(i)*.34,h+.35,T0[2]+sin(i)*.34],.05,st(0x8a6f49,4),.02,4));
 const P=[],N=[],Uv=[],S=[],I=[],tips=[],n=32;it(n,k=>{const q=k/(n-1),a=k*2.399+R()*.3,L=(4.3+R()*.8)*(1-.18*(1-q));let e=mix(1.3,-.55,q**.85)+(R()-.5)*.25,x=T0[0],y=h+.1,z=T0[2];const dr=mix(.9,1.5,R())/9,tw=(R()-.5)*.7,b0=P.length/3;for(let i=0;i<=9;i++){const t=i/9,w=.66*(1-.4*t),nx=-sin(a),nz=cos(a);for(const f of[-1,0,1]){P.push(x+nx*w*f*.9,y-abs(f)*w*(.28+t*.5)+f*tw*w*.4,z+nz*w*f*.9);N.push(cos(a)*.35+nx*f*.55,.8,sin(a)*.35+nz*f*.55);Uv.push((.01+(f*.5+.5)*.98)/4,(t*.98+1.01)/2);S.push((.45+.55*min(1,t*1.8))*(.72+.28*(1-q)));}if(i)for(const f of[0,1]){const j=b0+i*3+f;I.push(j-3,j,j-2,j-2,j,j+1);}const c=cos(e),d=L/9;x+=cos(a)*c*d-.012*i;z+=sin(a)*c*d;y+=sin(e)*d;e-=dr*(.6+t*1.6);}tips.push([x-T0[0],y,z-T0[2]]);});
 return{trunk:G.done(),crown:bg({position:P,normal:N,uv:Uv,sh:S},I),tips,top:T0};
}
function propRoots(){const G=new Geo(),R=rng(12),B=st(0x7b6654,11);it(15,i=>{const a=i*2.4,r=1.1+R()*1.7,h=1+R()*1.5,c=cos(a),s=sin(a),o=.3+R()*.5;G.tube([[c*o,h+.5,s*o],[c*r*.55,h*.92,s*r*.55],[c*r*.9,h*.25,s*r*.9],[c*r,-1.4,s*r]],.045+R()*.025,B,6,4);});it(5,i=>{const a=i*1.3;G.tube([[cos(a)*.5,.9,sin(a)*.5],[cos(a)*.8,2.2,sin(a)*.8],[cos(a)*1.3,3.6,sin(a)*1.3]],.085,B,4,5);});return G.done();}
function islet(){const R=rng(21),C=[];it(26,i=>{const a=i/26*6.283,s=6.2+R()*2.4,w=1+.16*sin(a*3+1);C.push([cos(a)*11*w,s*.47-.35,sin(a)*27*w,s,-a+1.57+(R()-.5)*.5,0,cos(a)*.8,.5,sin(a)*.8,2,.8+R()*.2]);});it(20,i=>{const a=R()*6.28,d=sqrt(R())*.8,s=7+R()*3;C.push([cos(a)*11*d,s*.47+.2+R()*1.3,sin(a)*27*d,s,R()*3.1,0,0,1,0,2,.9+R()*.1]);});return cards(C,1);}
// ---------- houses, boats, birds
const TRIM=st(0xf3f0e6,2),WHITE=st(0xf0eee6),GLASS=st(0,7),DECK=st(0x9d978a,4);
function cottage(o){  // front faces +x
 const G=new Geo(),{w,dp,f:front,roof,shut,side}=o,fl=.8,h=2.95,RF=st(roof,3),SI=st(side,2),SH=st(shut,6),pit=.58;
 const box=d=>(n,hh,l,on,y,al,s,tl=0)=>d?G.box(l,hh,n,al,y,d*(w/2+on),s,d*-tl):G.box(n,hh,l,on,y,al,s,0,0,tl);
 const win=(b,y,l,W,H,sh)=>{b(.03,H,W,.025,y,l,GLASS);for(const k of[-1,1])b(.07,H+.1,.1,.04,y,l+k*(W/2+.04),WHITE);b(.05,H,.035,.035,y,l,WHITE);for(const k of[-.5,0,.5])b(k?.08:.06,k?.12:.06,W+(k?.24:0),.045,y+k*(H+.06),l,WHITE);if(sh===1)for(const k of[-1,1])b(.05,H,W*.46,.05,y,l+k*(W*.73+.12),SH);if(sh===2)b(.05,H*.98,W+.12,.36,y+.1,l,SH,.62);};
 for(let x=-.4;x>-dp;x-=(dp-.8)/3)for(const z of[-w/2+.25,0,w/2-.25])G.box(.42,fl+.7,.42,x,fl/2-.35,z,st(0xaaa59a,1));
 const top=fl+h,rise=(front?w:dp)/2*pit;if(front)G.plate([[-w/2,fl],[w/2,fl],[w/2,top],[0,top+rise],[-w/2,top]],1e-4,dp,SI,{side:1,bevel:0});else prism(G,[[0,fl],[0,top],[-dp/2,top+rise],[-dp,top],[-dp,fl]],-w/2,w/2,SI);
 const a=atan(pit),half=(front?w:dp)/2+.45,sl=half/cos(a);for(const k of[-1,1]){const y=top+rise-half/2*pit+.05;if(front){G.box(dp+1,.06,sl,-dp/2+.1,y,k*half/2,RF,k*a);G.box(.06,.2,sl,.56,y-.07,k*half/2,WHITE,k*a);}else{G.box(sl,.06,w+.9,-dp/2+k*half/2,y,0,RF,0,0,-k*a);for(const z of[-1,1])G.box(sl,.2,.06,-dp/2+k*half/2,y-.07,z*(w/2+.42),WHITE,0,0,-k*a);}}
 if(front){G.rod([-dp-.4,top+rise+.08,0],[.6,top+rise+.08,0],.09,RF,.09,6);G.box(.06,.9,.7,.03,top+rise*.42,0,st(shut,6)).box(.05,1.06,.1,.05,top+rise*.42,.4,WHITE).box(.05,1.06,.1,.05,top+rise*.42,-.4,WHITE);}else G.rod([-dp/2,top+rise+.08,-w/2-.45],[-dp/2,top+rise+.08,w/2+.45],.09,RF,.09,6);
 for(const z of[-1,1])G.box(.13,h,.13,.02,fl+h/2,z*(w/2-.04),WHITE);G.box(.05,.22,w,.03,fl+.02,0,WHITE);
// porch
 const D=2.35,bays=o.bays||4;G.box(D,.1,w,D/2,fl-.05,0,DECK).box(.04,fl-.1,w,D-.04,(fl-.1)/2,0,st(0xe6e2d6,6));G.box(D+.5,.05,w+.7,D/2+.12,top-.12,0,RF,0,0,-.19).box(.06,.16,w+.7,D+.36,top-.42,0,WHITE).box(.12,.2,w,D-.1,top-.5,0,WHITE);
 for(let i=0;i<=bays;i++){const z=-w/2+.08+i*(w-.16)/bays;G.box(.13,h-.5,.13,D-.1,fl+h/2-.25,z,WHITE);for(const k of[-1,1])if(abs(z+k*.3)<w/2)G.box(.05,.42,.05,D-.1,top-.74,z+k*.17,WHITE,k*.8);
  if(i<bays&&i!==(o.door??1)){const g=(w-.16)/bays;for(const y of[.12,.86])G.box(.06,.05,g,D-.1,fl+y,z+g/2,WHITE);for(let j=1;j<g/.15;j++)G.box(.03,.72,.035,D-.1,fl+.49,z+j*.15,WHITE);}}
 const dz=-w/2+.08+((o.door??1)+.5)*(w-.16)/bays;it(3,i=>G.box(.32,.1,1.3,D+.16+i*.3,fl-.22-i*.22,dz,DECK));const b=box(0);b(.05,2.15,.95,.03,fl+1.08,dz,st(shut));b(.03,.8,.55,.07,fl+1.5,dz,GLASS);for(const k of[-1,1])b(.07,2.3,.12,.04,fl+1.12,dz+k*.53,WHITE);b(.07,.14,1.3,.04,fl+2.26,dz,WHITE);
 for(let i=0;i<bays;i++)if(i!==(o.door??1))win(b,fl+1.5,-w/2+.08+(i+.5)*(w-.16)/bays,.95,1.5,o.wide?0:1);for(const d of[-1,1])it(3,i=>win(box(d),fl+1.55,-1.5-i*(dp-2.6)/2.2,.9,1.35,2));
 return G;
}
const fence=(G,L)=>{for(let z=-L/2;z<=L/2;z+=.16)G.plate([[z-.045,.08],[z+.045,.08],[z+.045,.86],[z,.95],[z-.045,.86]],.012,.024,WHITE,{side:1,bevel:0});for(const y of[.28,.7])G.box(.04,.07,L,-.03,y,0,WHITE);return G;};
function dock(L,w=1.7){const G=new Geo();G.box(L,.09,w,L/2,0,0,DECK).box(L,.2,.1,L/2,-.14,w/2-.1,DECK).box(L,.2,.1,L/2,-.14,.1-w/2,DECK);for(let x=1;x<L;x+=3.4)for(const k of[-1,1])G.rod([x,-3.4,k*(w/2+.12)],[x,.85,k*(w/2+.12)],.14,st(0x857a68,4),.13,8).add(new T.ConeGeometry(.17,.14,8).translate(x,.92,k*(w/2+.12)),st(0xe9e9e4));return G.done();}
function hull(G,L,B,H,s,s2,dk){const R0=[],D=[],C=[];for(let i=0;i<=14;i++){const t=i/14,z=-L/2+L*t,b=B/2*(1-(1-min(1,t/.6))**2.3)*(1-.1*max(0,t-.6))+.02,y=H*(1+.42*(1-t)**2),k=-.32+(y+.25)*(1-t)**7,rk=-.5*(1-t)**3;const q=f=>[[f*b,y,z+rk],[f*b*.97,mix(y,k,.16),z+rk*.8],[f*b*.96,mix(y,k,.18),z+rk*.8],[f*b*.8,mix(y,k,.66),z+rk*.2],[0,k,z]];const a=q(-1);R0.push([...a,...q(1).slice(0,4).reverse()]);D.push([[-b*.84,y-.34,z],[b*.84,y-.34,z]]);C.push([[-b,y,z+rk],[-b*.82,y+.02,z+rk],[-b*.82,y-.36,z]],[[b,y,z+rk],[b*.82,y+.02,z+rk],[b*.82,y-.36,z]]);}
 sheet(G,R0,s);const e=R0.at(-1);sheet(G,[e,e.map(p=>[p[0],e[0][1],p[2]])],s);sheet(G,D,dk);sheet(G,C.filter((_,i)=>i%2<1),s2);sheet(G,C.filter((_,i)=>i%2),s2);}
function skiff(wake){const G=new Geo(),W=st(0xf4f3ee,9),HL=st(0xffffff,9,1),K=st(0x17191b,9);hull(G,6.8,2.35,.72,HL,W,st(0xe4e0d4));G.slab(.95,.85,.8,.14,W,at(0,.85,.2),.03).box(.8,.42,.03,0,1.42,-.12,GLASS,-.35).slab(1,.5,.55,.1,W,at(0,.68,1.35),.03).box(.95,.1,.5,0,.96,1.35,st(0x3d6f86,9));for(const x of[-.55,.55])for(const z of[-.35,1])G.rod([x,.5,z],[x*.92,2.35,z-.05],.025,st(0xd5d9da,9),.025,5);G.slab(1.7,.07,2.1,.25,st(0xffffff,9,1),at(0,2.38,.3),.02);G.slab(.42,.62,.62,.12,K,at(0,1.12,3.35),.04).box(.2,1.1,.3,0,.4,3.45,K);for(const x of[-.4,.4])G.rod([x,2.4,1.1],[x*1.3,3.5,1.9],.012,K,.008,4);
 if(!wake)return G.done();G.ball(.1,1.75,.95,.2,.34,.15,st(0xd85a3a),8).ball(.1,2.16,.95,.11,.13,.12,st(0xb88763),8);for(const f of[-1,1]){const r=[];for(let i=0;i<=10;i++){const t=i/10;r.push([[f*(.7+t*5.2),.08,-1+t*26],[f*(1.3+t*7.4),.06,-1+t*26]]);}sheet(G,r,st(0xffffff,13,0,.62));}sheet(G,range(9,i=>[[-.7-i*.1,.07,3.4+i*3],[.7+i*.1,.07,3.4+i*3]]),st(0xf4fbff,13,0,.8));return G.done();}
function sailboat(){const G=new Geo(),W=st(0xf6f5f0,9),AL=st(0xc9ced0,9),S=st(0xf7f4ea);hull(G,10.5,3.2,1.15,st(0xffffff,9,1),W,st(0xd9cfb8));G.loft([[-2.6,1.35,.5,.28,3],[-1.2,1.45,.95,.42,3.5],[1.4,1.42,1.05,.42,3.5]],W,14).box(.02,.16,2.2,1.02,1.52,0,GLASS).box(.02,.16,2.2,-1.02,1.52,0,GLASS);G.rod([0,1,-.9],[0,14.4,-.6],.09,AL,.06,7).rod([0,2.6,-.85],[.9,2.5,3.9],.06,AL,.05,6);
 const main=range(11,i=>{const t=i/10,y=2.8+t*11.2,c=4.6*(1-t)**.8;return range(7,j=>{const u=j/6;return[.19*u*c+sin(u*PI)*.55*(1-t*.7),y,-.8+t*.15+u*c];});}),jib=range(11,i=>{const t=i/10,c=4.2*(1-t);return range(7,j=>{const u=j/6;return[sin(u*PI)*.5*(1-t*.6)+u*.5*(1-t),1.9+t*10.6,-5.4+t*4.7+u*c];});});sheet(G,main,S);sheet(G,jib,S);for(const x of[-1.4,1.4])G.rod([x,1.4,-.4],[0,13.9,-.6],.012,AL,.012,3);G.rod([0,1.4,5],[0,14.3,-.6],.012,AL,.012,3);return G.done();}
function pelican(){const G=new Geo(),B=st(0x6d6256),D=st(0x3a342e),H=st(0xe9dfc4);G.loft([[-.42,.02,.05,.06,2],[-.2,0,.13,.13,2],[.15,-.02,.14,.13,2],[.5,0,.05,.04,2],[.68,0,.08,.015,2]],B,10);G.snake([[0,.02,-.36,.075],[0,.12,-.44,.06],[0,.15,-.56,.065],[0,.13,-.66,.05]],H,8,7).rod([0,.11,-.66],[0,.0,-1.08],.035,st(0xb9a277),.012,6);for(const f of[-1,1])sheet(G,range(9,i=>{const t=i/8,x=f*(.1+t*1.02),y=.05+.16*sin(t*2.4)-t*t*.12,sw=-.16*sin(min(1,t*1.7)*1.57)+.34*max(0,t-.5),c=.4*(1-t**3*.75);return[[x,y,-.12+sw],[x,y+.02,-.12+sw+c*.5],[x,y-.01,-.12+sw+c]];}),D);return G.done();}
function limestone(){const G=new Geo(),g=new T.IcosahedronGeometry(1,2),p=g.attributes.position;it(p.count,i=>{let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const k=1/max(abs(x*.9+y*.25),abs(y+z*.22),abs(z*.95-x*.3),.72)*.8*(1+.1*sin(x*5+z*3)*sin(y*6+1));p.setXYZ(i,x*k*1.1,y*k*.72,z*k);});g.computeVertexNormals();return G.add(g,st(0xd6cdb9,8,1)).done();}
function landTex(palms,blobs,houses){ 
 return canvasTex(512,2048,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);const px=(a,s,y=0)=>[(a-.418*y+64)*4,h-(s-.727*y-280)/540*h];x.strokeStyle=x.fillStyle='#000';x.lineCap='round';
  for(const o of houses)for(let y=0;y<=o.h;y+=.5){const[a,b]=px(o.x,o.s,y),k=y>o.h-2.2?(o.h-y)/2.2:1;x.fillRect(a-o.w*2,b-o.d*1.9*k,o.w*4,o.d*3.8*k);}
  for(const p of palms){const c=cos(p.ry),n=sin(p.ry),q=p.sc,r=(a,b)=>[p.x+(a*c+b*n)*q,p.s-(-a*n+b*c)*q];const[tx,ts]=r(p.P.top[0],p.P.top[2]),H=p.P.top[1]*q;x.lineWidth=1.5;x.beginPath();x.moveTo(...px(p.x,p.s));x.quadraticCurveTo(...px(mix(p.x,tx,.4),mix(p.s,ts,.4),H*.6),...px(tx,ts,H));x.stroke();for(const t of p.P.tips){const[a,b]=r(p.P.top[0]+t[0],p.P.top[2]+t[2]);x.lineWidth=2.6;x.beginPath();x.moveTo(...px(tx,ts,H));x.quadraticCurveTo(...px((tx+a)/2,(ts+b)/2,H+.4),...px(a,b,t[1]*q));x.stroke();}}
  for(const o of blobs){const[a,b]=px(o.x,o.s,o.h*.45);x.beginPath();x.ellipse(a,b,o.r*4,o.r*4.4,0,0,7);x.fill();}},false);}
const LANDGL='uniform sampler2D tS; float shade(vec2 p){ float t=1.-texture2D(tS,vec2((p.x+64.)/128.,(p.y-280.)/540.)).r; return t*step(281.,p.y)*step(p.y,819.); }';
// wear picture for the road, 17.8 m x 120 m twice: left half bridge deck, right half asphalt. R darker, G dirt and rust, B pale
function wearTex(){const R=rng(23);const t=canvasTex(2048,1024,x=>{x.fillStyle='#000';x.fillRect(0,0,2048,1024);x.globalCompositeOperation='lighter';x.lineCap='round';
 const K=1024/17.8,V=1024/120,ln=(c,a,w,m,s0,L,dx=0)=>{x.strokeStyle=`rgba(${c},${a})`;x.lineWidth=w;for(const o of[0,-1024]){const y=s0*V+o;if(y+L*V<0)continue;x.beginPath();x.moveTo((m+8.9)*K,y);x.quadraticCurveTo((m+8.9+dx*.2)*K,y+L*V*.5,(m+8.9+dx)*K,y+L*V);x.stroke();}},gs=()=>R()+R()+R()-1.5,D='255,0,0',G='0,255,0',B='0,0,255';
 for(const h of[0,1]){x.save();x.beginPath();x.rect(h*1024,0,1024,1024);x.clip();x.translate(h*1024,0);
  it(900,i=>ln(R()<.55?D:B,.05+R()*.13,.8+R()*1.4,-8.7+R()*17.4,R()*120,8+R()*70));
  for(const c of[-5.25,-1.75,1.75,5.25]){const k=abs(c)>3?.85:1.1;
   it(100,i=>ln(D,(.03+R()*.04)*k,3+R()*17,c+gs()*.4,R()*120,5+R()*38,gs()*.12));it(26,i=>ln(D,.16,2+R()*5,c+gs()*.3,R()*120,.3+R()*2.5));
   for(const f of[-1,1])it(60,i=>ln(D,(.03+R()*.035)*(h?1.2:.9),6+R()*13,c+f*.86+gs()*.22,R()*120,8+R()*40,gs()*.1));
   if(!h)it(26,i=>ln(B,.05+R()*.06,5+R()*9,c+(R()<.5?-1:1)*1.45+gs()*.18,R()*120,8+R()*30));}
  it(110,i=>ln(R()<.6?G:B,.05+R()*.1,3+R()*12,(R()<.5?-1:1)*(8.1+gs()*.45),R()*120,3+R()*26));
  it(h?5:7,i=>{const c=[-5.25,-1.75,1.75,5.25][i*3%4],s0=R()*110,L=8+R()*24,d=gs()*.7;for(const f of[-1,1]){ln(D,.3,9,c+f*.8+.2,s0,L,d);ln(D,.2,4,c+f*.8+.16,s0+L*.2,L*.7,d*.7);}});
  const pat=(m,s0,w,L,c,a,seam)=>{x.fillStyle=`rgba(${c},${a})`;x.fillRect((m+8.9)*K,s0*V,w*K,L*V);x.strokeStyle=`rgba(${D},${seam})`;x.lineWidth=2.5;x.strokeRect((m+8.9)*K,s0*V,w*K,L*V);};
  if(h){for(const[m,s0,w,L]of[[1.9,8,1.5,26],[-6.9,30,3.3,34],[-3.1,72,1.4,9],[3.6,58,3.4,17],[-1.6,96,3.2,14],[4.1,100,1.3,6]])pat(m,s0,w,L,D,.3,.5);for(const m of[-3.42,.06,3.44])it(9,i=>ln(D,.4,2.5,m+gs()*.08,i*13.3,6+R()*8,gs()*.2));
   it(26,i=>{const a=-7+R()*12,s0=R()*118,w=1.5+R()*5;x.strokeStyle=`rgba(${D},.42)`;x.lineWidth=2;x.beginPath();x.moveTo((a+8.9)*K,s0*V);for(let j=1;j<6;j++)x.lineTo((a+8.9+w*j/5)*K,(s0+gs()*.7)*V);x.stroke();});}
  else{for(const[m,s0,w,L]of[[-5.2,38.7,2.2,2.6],[1.0,79,1.7,1.9],[3.7,13,3.2,9],[-1.5,57,2.9,7.5],[-6.9,92,3.2,11]])pat(m,s0,w,L,R()<.5?D:B,.24,.5);
   it(46,i=>{const a=-8.5+R()*13,s0=R()*118,w=1.5+R()*5.5;for(const[c,q,l]of[[B,.16,5],[D,.3,1.5]]){x.strokeStyle=`rgba(${c},${q})`;x.lineWidth=l;x.beginPath();x.moveTo((a+8.9)*K,s0*V);x.quadraticCurveTo((a+8.9+w*.5)*K,(s0+.35)*V,(a+8.9+w)*K,(s0+(i%3-1)*.25)*V);x.stroke();}});}
  x.restore();}},false);t.wrapT=T.RepeatWrapping;return t;}
function build(){
 const R=rng(17),g=new T.Group(),add=(...m)=>m.forEach(o=>g.add(o)),small=(...m)=>m.forEach(o=>{o.layers.set(2);g.add(o);}),J=(a,k=1)=>a+(R()-.5)*2*k,B=new Batch(),Y=ground;
 small(water());
// plants
 const pv=[palm(1,8.6,1.5),palm(5,10.4,2.9)],palms=[],on=(x,s,m=2.5)=>edge(x,s)>m;
 const addPalm=(x,s)=>{const k=R()*2|0;if(![[-13,552],[12,520],[15,574]].some(q=>abs(x-q[0])<4&&abs(s+5-q[1])<8))palms.push({x,s,sc:.8+R()*.4,ry:x>0?J(0,.9):J(2.6,1.2),P:pv[k],k,y:Y(x,s)-.05});};
 for(const[x,a,b,n]of[[11.6,330,560,9],[12.4,648,752,8],[-11.9,326,560,12],[-12.2,652,750,6]])it(n,i=>addPalm(J(x,.9),J(a+(b-a)*(i+.5)/n,6)));for(let i=0;i<60&&palms.length<74;i++){const f=R()<.5?1:-1,x=f*(14+R()*30),s=318+R()*440;if(on(x,s)&&!(f>0&&s>572&&s<636&&x<33)&&!(f<0&&s>355&&s<506&&x>-36&&x<-14))addPalm(x,s);}
 const scat=(n,a,b,ok,f)=>{const L=[];for(let i=0;i<n*8&&L.length<n;i++){const x=(R()<.5?1:-1)*(a+R()**1.4*(b-a)),s=296+R()*488;if(ok(x,s))L.push({x,s,y:Y(x,s)-.05,ry:R()*6.28,...f(x,s)});}return L;};
 const lots=[[372,0xe9a08c],[398,0x9fd0bd],[425,0xf0d98c],[452,0x9cc4dc],[479,0xf2ece0]],yard=(x,s)=>x<0&&s>358&&s<494&&x>-37,park=(x,s)=>x>0&&s>570&&s<636&&x<35;
 const clear=(x,s)=>!yard(x,s)&&!park(x,s)&&!(x<0&&s>556&&s<650&&x>-23);
 const shrub=[...scat(120,13.5,46,(x,s)=>on(x,s,3)&&clear(x,s),()=>({sc:.55+R()**2*1.3,sy:.5+R()*.9,c:[0xffffff,0xe6f0c8,0xb9cba0][R()*3|0]})),...range(34,i=>({x:J(-15.4,.5),s:361+i*3.9,y:-.5,ry:R()*6,sc:.45+R()*.35}))];
 const flower=[...lots.flatMap(([s],i)=>[{x:-17.3,s:s-4.6,y:-.45,ry:i,sc:.62,c:[0xffffff,0xffd8b0,0xffffff][i%3]},{x:-17.6,s:s+5,y:-.45,ry:i*2,sc:.4+(i%2)*.3}]),...scat(9,13.5,40,(x,s)=>on(x,s,5)&&clear(x,s),()=>({sc:.5+R()*.4}))];
 const mang=[];for(const[f,a,b,n]of[[1,326,432,34],[1,660,762,16],[-1,322,360,14],[-1,500,556,20],[-1,652,765,40]])it(n,i=>{const s=J(a+(b-a)*(i+.5)/n,2.5);let x=9;while(edge(f*x,s)>J(-.6,1.6))x+=.5;if(x>13)mang.push({x:f*x,s,y:max(Y(f*x,s),wl(s)-.5)+.1,ry:R()*6.28,sc:.75+R()*.55,sy:.7+R()*.75});});
 mang.forEach(o=>{o.sx=o.sz=o.sc;});const fred={x:oldX(906),s:906,y:-1.2,sx:.8,sy:1.25,sz:.8};
// unique things
 lots.forEach(([s,c],i)=>B.put(cottage({w:8.2+(i%2),dp:9.5,f:i%2===0,roof:[0xc3c9c8,0xb9c0bf,0xa3503f,0xd4d8d5,0x7f9a96][i],shut:[0x2f6f73,0x2b5d86,0x3e7d62,0xf0efe8,0x35727f][i],side:c,door:i%3}).done(.16),-20.6-(i%3),-.5,s,J(0,.06)));
 for(const s of[385,466])B.put(fence(new Geo(),24).done(),-14.6,-.45,s);
 B.put(cottage({w:14,dp:9,f:0,roof:0xb7bdbb,shut:0xc9502e,side:0x6fb7b4,bays:6,door:2,wide:1}).done(.18),25.5,-.35,602,PI).put(cottage({w:5.4,dp:5,f:1,roof:0xd4d8d5,shut:0x2c4f78,side:0xf4efe2,bays:3}).done(.16),-18.4,-.5,562);
 {const G=new Geo();it(26,i=>{const z=-6.6+i*.52,y=2.35+.5*sin(i*2.3);G.ball(-.1,y,z,.13,.2,.13,st([0xf2efe6,0xe0572f,0xf1c232,0x2f7fa6,0x3f9a6a][i%5],9),7).rod([-.1,y-.34,z],[-.1,y+.8,z],.018,st(0xe8e4d8),.018,4);}); 
  G.slab(.95,1.5,1.9,.08,st(0xf3f4f2,9),at(-3.1,1.2,-8.2),.03).box(.02,.5,1.6,-3.59,1.45,-8.2,st(0x1f6fa8,9));B.put(G.done(.12),25.4,-.4,602);}
 B.put(dock(38),-60,wl(600)+.95,588).put(dock(34),-57,wl(600)+.95,626).put(dock(16,1.4),35,wl(600)+.9,610);for(const x of[-34,-42,-50])for(const[s,f]of[[588,1],[626,-1]])B.put(dock(5.5,.9),x,wl(600)+.95,s+f*.9,PI/2*f);
 const post=(x,s,h,w)=>{const G=new Geo();for(const k of[-1,1])G.box(.09,h+.8,.06,k*w/2,h/2-.4,-.08,STEEL);B.put(G.done(),x,Y(x,s),s);};const SG=[],sg=(k,x,y,s,sx,sy,ry=0)=>SG.push({k,x,y,s,sx,sy,ry});
 post(12.2,520,3.6,2.6);sg(0,12.2,2.7,520,4.4,2.2);post(10.4,356,1.5,.1);sg(1,10.4,1.35,356,.5,.75);post(10.4,758,1.5,.1);sg(2,10.4,1.35,758,.5,.75);post(11.2,772,1.9,1.6);sg(3,11.2,1.7,772,2.6,.85);post(11,672,2.6,.5);sg(4,11,2.1,672,.95,1.2);post(-11,338,2.6,.5);sg(4,-11,2.1,338,.95,1.2);
 sg(5,22.6,4.35,602,7.6,1.25,-PI/2);sg(6,15.2,3.1,574,3.2,2.1,-.25);sg(7,-13.4,3,552,3.6,2.2,.2);{for(const[x,s,w,h]of[[15.2,574,3.4,4.3],[-13.4,552,3.8,4.3]]){const Q=new Geo();for(const k of[-1,1])Q.rod([k*w/2,-.8,-.12],[k*w/2,h,-.12],.11,st(0x7d6d58,4),.1,8).ball(k*w/2,h,-.12,.13,.09,.13,WHITE,8);Q.box(w,.1,.1,0,h-.1,-.12,DECK);B.put(Q.done(),x,-.4,s,x>0?-.25:.22);}}
 for(const[x,s,k]of[[66,1046,8],[96,990,9],[150,1040,8],[74,112,9],[128,70,8],[-112,1000,9]]){const G=new Geo();G.rod([0,-5,0],[0,4.6,0],.2,st(0x6d6252,4),.17,9).box(.5,.05,.5,0,4.62,0,DECK).rod([0,4.6,0],[0,5.3,0],.07,st(0x333638),.07,6);B.put(G.done(),x,wl(s),s);sg(k,x,wl(s)+3.7,s-.24,1.5,1.5);}
 for(const[s,f]of[[301,1],[301,-1],[757,1],[757,-1]]){const G=new Geo(),A=st(0xb4b9ba,9);it(3,i=>{for(const[y,x]of[[.68,0],[.6,.055],[.52,0],[.44,.055],[.36,0]])G.box(.012,.1,8,-f*x,y,-4-i*8,A);it(4,j=>G.box(.12,1.3,.16,f*.13,.1,-1-j*2-i*8,st(0x7a6c58,4)));});B.put(G.done(),f*8.85,0,s);}
 {const G=new Geo(),I=st(0x8c4a3a,5),L=st(0xd9d4c8),r=y=>mix(8.5,2.2,y/33),p=(i,y)=>[cos(i*PI/4)*r(y),y,sin(i*PI/4)*r(y)];it(8,i=>{G.rod(p(i,-5),p(i,33),.2,I,.14,5);for(const y of[2,10,18,26])G.rod(p(i,y),p(i+1,y),.09,I,.09,4).rod(p(i,y),p(i+1,y+8),.05,I,.05,4).rod(p(i+1,y),p(i,y+8),.05,I,.05,4);});  // reef light, 43 m
  G.rod([0,9,0],[0,34,0],1.1,I,1,10).rod([0,9.4,0],[0,10,0],7,L,7,8).rod([0,10,0],[0,13.6,0],4.4,L,4.4,8).rod([0,13.6,0],[0,15.4,0],5,I,1.2,8).rod([0,33,0],[0,33.6,0],3.2,I,3.2,12).rod([0,33.6,0],[0,36.4,0],2.1,L,2.1,12).rod([0,36.4,0],[0,39.4,0],1.7,GLASS,1.7,10).rod([0,39.4,0],[0,41.4,0],2.1,st(0x23282b),.2,12).rod([0,41.4,0],[0,43,0],.06,I,.06,4);B.put(G.done(),275,wl(1110),1110);}
 {const G=new Geo();it(17,i=>{const z=i<8?28-i*2.4:8-i*2.4;G.rod([0,-.6,z],[0,.62,z],.11,st(0x8d7f6a,4),.1,7).ball(0,.62,z,.11,.06,.11,WHITE,7);});B.put(G.done(),10.7,-.2,603);}
 add(B.mesh());if(TYPES.pickup)add(scatter(TYPES.pickup.g(),uber({wrap:1,env:1.1}),[[17.6,589,1.3,0xc7d3d6],[18.2,613,-1.75,0xa8432f],[-15.4,571,.25,0x5f8f9a]].map(([x,s,ry,c])=>({x,s,ry,c,y:Y(x,s)+.02}))));
// land, shadows, road overlay
 const bl=(L,h,r)=>L.map(o=>({...o,h:h*(o.sy||o.sc),r:r*o.sc})),hs=[...lots.map(([s],i)=>({x:-24-(i%3),s,w:12,d:9,h:5.6})),{x:28.6,s:602,w:11.5,d:14.6,h:5.4},{x:-20,s:562,w:7.4,d:5.8,h:4.8}],tS=landTex(palms,[...bl(shrub,1.5,.95),...bl(flower,2,1.2),...bl(mang,5,2.3)],hs),uS={tS:{value:tS}};
 {const XS=[8.5,8.88,9.5,10.3,11.3,12.6,14.2,16,18,20,22.5,25,28,31.5,35.5,40,45,51,60],P=[],N=[],I=[],Z=[],W=XS.length;for(const f of[-1,1])it(43,k=>{const b0=P.length/3;for(let j=0;j<=4;j++)for(const x0 of XS){const x=f*x0,s=284+k*12+j*3,h=ground(x,s),e=.3,hx=(ground(x+e,s)-ground(x-e,s))/.6,hz=(ground(x,s+e)-ground(x,s-e))/.6,l=hypot(hx,1,hz);P.push(x,x0<8.6?h-.12:h,-s);N.push(-hx/l,1/l,hz/l);Z.push(-284-k*12);}for(let j=0;j<4;j++)it(W-1,i=>{const a=b0+j*W+i;f>0?I.push(a,a+1,a+W,a+1,a+W+1,a+W):I.push(a,a+W,a+1,a+1,a+W,a+W+1);});});
  const q=bg({position:P,normal:N,aoz:Z},I);
  const m=landMat({behind:45,side:T.DoubleSide,amb:AMB,bounce:BOU,uniforms:uS,pre:'\n#define ss smoothstep\n'+WL+LANDGL,surf:`float u=abs(p.x)-8.6,lw=p.y-wl(p.z),a=pn(p.xz*vec2(.16,.16),192.),b=pn(p.xz*vec2(.7,.7),840.),e=pn(p.xz*3.1,3720.),g=mix(pn(p.xz*17.,20400.),.5,ss(12.,60.,d));
vec3 sand=mix(vec3(.66,.57,.41),vec3(.86,.79,.63),b*.5+e*.5)*(.86+.26*g),shell=mix(vec3(.4,.37,.32),vec3(.72,.68,.59),e*.45+g*.6);
float gr=ss(.4,.56,a*.55+b*.3+e*.22+.05*ss(2.,5.,u))*ss(.42,.95,lw)*ss(.9,2.2,u+b);if(p.x>0.&&p.z>572.&&p.z<634.)gr*=ss(26.,30.,p.x)+ss(2.,.0,min(abs(p.z-572.),abs(p.z-634.)));
vec3 grass=mix(vec3(.08,.13,.026),vec3(.31,.31,.11),e*.65+a*.35)*(.4+1.15*g);vec3 c=mix(sand,shell,ss(2.6,.5,u+b*1.3-.5));c=mix(c,grass,gr*(.72+.28*g));
float wr=ss(.16,.0,abs(lw-.36-.2*(a-.5)))*ss(.45,.7,e*.6+b*.5);c=mix(c,vec3(.17,.09,.035)*(.7+g),wr*.8);c*=mix(.52,1.,ss(.02,.2,lw+.08*(b-.5)));c*=mix(vec3(1.),vec3(.34,.41,.53),shade(p.xz)*.9);return c*.7;`});
  m.vertexShader=m.vertexShader.replace('attribute vec3 iC;','attribute vec3 iC; attribute float aoz;').replace('modelMatrix*p,instanceMatrix[3].z','modelMatrix*p,aoz');small(scatter(q,m,[{s:0}]));}
 {const P=[],I=[];for(let i=0;i<91;i++){const z=24-760*(i/90)**2;P.push(-8.9,0,z,8.9,0,z);if(i<90){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}}const q=bg({position:P},I);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.SrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{...U,uWrap:{value:new T.Vector2()},...uS,tD:{value:wearTex()}},vertexShader:`varying vec3 w; ${FOGV} ${BEND}void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;p=viewMatrix*bendW(p,0.);fd=-p.z;gl_Position=projectionMatrix*p;gl_Position.z-=.0012*gl_Position.w*smoothstep(0.,60.,fd)+.0002;}`,
   // o: colour laid over the road and how much of it hides; dk: how much light is left of the whole (darkening keeps the cars' shadows)
   fragmentShader:`\n#define ss smoothstep\nvarying vec3 w; ${FOGF}uniform vec4 uBend;uniform vec3 uSunC;uniform sampler2D tD; ${PNOISE} ${LANDGL}void main(){float S=uBend.z-w.z,s=mod(S,1200.),x=abs(w.x),fw=fwidth(S),br=step(780.,s)+step(s,300.),a=pn(vec2(w.x*.5,s*.09),108.),b=pn(vec2(w.x*2.3,s*2.),2400.);vec4 o=vec4(0.);float sh=shade(vec2(w.x,s)),dk=1.;
vec2 q=vec2((clamp(w.x,-8.8,8.8)+8.9)/35.6,S/120.);vec4 t=textureGrad(tD,q+vec2(br>.5?0.:.5,0.),dFdx(q),dFdy(q));
float ln=max(step(abs(x-7.15),.13),step(abs(w.x-3.5*floor(w.x/3.5+.5)),.11)*step(x,4.)),nl=1.-ln*.75;
if(br>.5){float id=floor((s+900.)/40.),sl=floor(w.x/3.5+4.),t1=ph(vec2(id,3.),289.),t2=ph(vec2(id*2.+step(.5,fract((s+900.)/40.)),sl+7.),289.);
o=vec4(vec3(.5,.455,.385)*(.7+.42*t1+.2*t2+.2*b)*(.85+.3*a),.52*nl);dk=1.-(.02+.18*(1.-t1)*(.5+a)+.1*(1.-t2))*nl;
o=mix(o,vec4(.62,.6,.55,.6),t.b*nl*.8);o=mix(o,vec4(.17,.115,.07,.6),t.g*nl);dk*=1.-.42*(1.-exp(-1.6*t.r))*nl;
float dz=abs(fract(s/10.+.25)-.5)*10.,st=exp(-dz*dz*(1.2+5.*ss(8.6,7.2,x)))*ss(7.0,8.5,x+b*.5);o=mix(o,vec4(.15,.085,.045,.75),st*.8);o=mix(o,vec4(.75,.74,.7,.6),ss(.62,.8,a*.5+b*.5)*ss(7.3,8.,x)*.6);
float j=abs(mod(s-300.+20.,40.)-20.),k=1.-ss(.0,.5,fw*.5-.2),hd=(1.-ss(.42,.46+fw,j))*k,dj=(1.-ss(.05,.07+fw*.7,j))*k,pt=step(.62,ph(vec2(floor((s+920.)/40.),sl+31.),289.))*(1.-ss(1.1+b*.3,1.25+b*.3+fw,j))*step(.12,abs(w.x-3.5*floor(w.x/3.5+.5)));
o=mix(o,vec4(.045,.045,.05,.86),pt*.85);o=mix(o,vec4(.6,.56,.49,.75),hd);dk=mix(dk,1.,hd*.6);o=mix(o,vec4(.02,.02,.022,.94),dj);float sd=ss(8.22,8.4,w.x);o=mix(o,vec4(.05,.055,.07,.62),sd);}
else{float dn=pn(vec2(w.x>0.?3.:9.,s*.0225),27.),dr=ss(7.45,8.7,x+(b-.5)*.8+(pn(vec2(w.x*1.6,s*.16),192.)-.5)*1.5+ss(.45,.95,dn)*1.9);
o=vec4(vec3(.19,.195,.205)*(.7+.6*pn(vec2(w.x*9.,s*9.),10800.)),.5*nl);dk=1.-(.02+.12*a)*nl;dk*=1.-.36*(1.-exp(-1.5*t.r))*nl;o=mix(o,vec4(.42,.4,.36,.5),t.b*nl*.5);o=mix(o,vec4(.7,.62,.47,.92),dr*.92);dk=mix(dk,1.,dr*.8);o=mix(o,vec4(mix(vec3(.02,.03,.05),o.rgb*.4,dr),max(.62,o.a)),sh*.95);}
vec3 c=o.rgb*(vec3(.62,.74,.92)+uSunC*.77)*.6;float T=fd*uFogD;T=exp(-T*T);dk=mix(1.,dk,T);gl_FragColor=vec4(fogit(c,1.)*o.a*dk,(1.-o.a)*dk);}`});const o=new T.Mesh(q,m);o.frustumCulled=false;o.renderOrder=2;small(o);}
// bridges, poles, plants
 add(scatter(span(),bmat(72),range(18,i=>({s:(780+i*40)%LOOP}))));
 const seg=(s,d)=>atan2(oldX(s)-oldX(s+d),d),put=(n,s0,d)=>range(n,i=>{const s=s0+i*d;return{x:oldX(s),y:.05,s:s%LOOP,ry:seg(s-4,8)};});
 small(scatter(archBay(),bmat(45),put(24,800,16)),scatter(girders(),bmat(50),put(12,1204,24).filter((_,i)=>i!==4&&i!==5)),scatter(pier(),bmat(40),put(13,1192,24)),scatter(pole(),bmat(108),range(16,i=>({x:47,y:wl(i*75+20)+.2,s:i*75+20}))));
 const tex=atlas(),leaf=(o={})=>leafMat(tex,{behind:35,amb:[.42,.5,.58],through:.6,...o});
 pv.forEach((P,k)=>{const L=palms.filter(p=>p.k===k);add(scatter(P.trunk,bmat(40),L),scatter(P.crown,leaf({sway:.012}),L));});
 small(scatter(propRoots(),bmat(40),[...mang,{...fred,sx:.3,sz:.3,sy:1,y:.4}]),scatter(dome(2,0,74,2.5,1.9,2.5,2.7,1.75,31),leaf(),[...mang,fred]),scatter(dome(1,0,46,1.05,.85,1.05,.3,.92,5),leaf(),shrub),scatter(dome(0,1,52,1.2,1.25,1.2,.5,.95,7),leaf(),flower));
 {const C=[];it(9,i=>{const h=.28+R()**2*.62,a=R()*6.28,r=R()*.5;C.push([cos(a)*r,h*.44,sin(a)*r,h,R()*3.14,J(0,.3),0,1,0,3,.7+R()*.3]);});small(scatter(cards(C),leaf({sway:.08}),[...scat(1300,9.8,40,(x,s)=>on(x,s,2.2)&&!park(x,s)&&pnoise(x*.3,s*.3,1e6,9)>.38,()=>({sc:.6+R()*.9,sy:.5+R()*.9,c:[0xe8f0d0,0xf4e2b0,0xc4d8a4][R()*3|0]}))]));}
 const isl=[[150,905,.8],[232,1090,1.1],[330,960,1.5],[420,60,1.6],[185,190,.9],[290,330,1.3],[520,700,2],[240,640,.9],[-150,850,.8],[-236,985,1.3],[-330,120,1.7],[-190,250,.9],[-420,560,2],[-300,720,1.4],[-560,1000,2.2],[610,330,2.2],[84,1150,.55]],im=leaf({behind:95,sway:.004}),IS=isl.map(([x,s,k],i)=>({x,s,y:wl(s)-.1,ry:(i*1.7)%1-.5,sx:k,sy:.72+(i*.37%1)*.4,sz:k*(1+(i%2)*.6),c:[0xe9f0dc,0xf4eecb,0xd6e6d2][i%3]}));im.vertexShader=im.vertexShader.replace(BEND,SEA);
im.fragmentShader=im.fragmentShader.replace('gl_FragColor=vec4(fogit(c.rgb*vT*l*s,1.),1.);','float hh=fract(v.y*2.);vec3 o=c.rgb*vT*l*s*mix(.3,1.35,smoothstep(.0,.85,hh));o=mix(o,vec3(.42,.68,.82),(1.-exp(-fd*.0016))*(.62-.22*hh));gl_FragColor=vec4(fogit(o,1.),1.);');small(scatter(islet(),im,IS));{const o=scatter(...reflections(),IS.map(o=>({...o,c:0xffffff})));o.renderOrder=-1;small(o);}
// stones, boats, birds, signs
 const rk=[];for(let i=0;i<2600&&rk.length<330;i++){const f=R()<.5?1:-1,s=R()<.5?289+R()*58:736+R()*53,x=f*(9+R()*14),e=edge(x,s);if(e>-1.2&&e<4.2&&stony(s)>R()*.8&&Y(x,s)<-.25)rk.push({x,s,y:Y(x,s)+.05,ry:R()*6,rx:J(0,.5),sx:.35+R()**2*.75,sy:.35+R()*.5,sz:.35+R()**2*.75,c:[0xffffff,0xe9e2d2,0xcfc8ba][R()*3|0]});}small(scatter(limestone(),bmat(),rk));
 const COL=[0xf5f4ef,0x4fa7b5,0xe8b04a,0x2c5a86,0xd9694f,0x9ed0c0],bt=(x,s,ry,i)=>({x,s,ry,y:wl(s),c:COL[i%6]});
 small(scatter(skiff(0),bmat(45),[bt(-36.6,593,1.5,1),bt(-44.6,592.6,1.62,3),bt(-37,620.5,-1.5,4),bt(-45.4,621,-1.6,0),bt(-53,593,1.6,2),bt(40,607.5,1.57,5),bt(-30,607,.2,2),bt(88,906,.7,0),bt(118,1085,-.9,3),bt(80,150,2.4,4),bt(-118,930,1.9,1),bt(68,470,1.1,0)]),scatter(skiff(1),bmat(70,{move:9}),[bt(112,240,0,3),bt(166,830,0,4),bt(-128,520,0,0)]),scatter(sailboat(),bmat(45),[bt(190,1010,.5,0),bt(-178,130,-.35,3),bt(300,420,.8,1),bt(150,285,-.6,4)]));
 small(scatter(pelican(),bmat(40,{move:13,flap:1}),range(11,i=>i<6?{x:34+i*1.3,y:3+i*.3,s:940+i*2.3,sc:1.2}:{x:-50-i*1.5,y:6-i*.3,s:286+i*2.4,sc:1.2})));
 const as=(a,f)=>(x,w,h)=>{x.save();x.scale(w/(h*a),1);f(x,h*a,h);x.restore();},green=f=>(x,w,h)=>{x.fillStyle='#0b6b45';x.fillRect(0,0,w,h);x.strokeStyle='#f4f8f4';x.lineWidth=h*.025;x.beginPath();x.roundRect(h*.05,h*.05,w-h*.1,h*.9,h*.09);x.stroke();x.fillStyle='#fbfffb';f(x,w,h);},tx=(x,t,X,Yy,z,al='center',W)=>{x.textAlign=al;x.textBaseline='middle';x.font=`700 ${z}px "Helvetica Neue",Arial,sans-serif`;x.fillText(t,X,Yy,W);},mm=n=>as(.667,green((x,w,h)=>{tx(x,'MM',w/2,h*.28,h*.24);tx(x,n,w/2,h*.62,h*.42);}));
 const board=(bg,fg,L,a)=>as(a,(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.strokeStyle=fg;x.lineWidth=h*.03;x.strokeRect(h*.05,h*.05,w-h*.1,h*.9);x.fillStyle=fg;L.forEach(([t,y,z])=>tx(x,t,w/2,h*y,h*z,'center',w*.88));x.globalAlpha=.1;it(120,i=>{x.fillStyle=i%2?'#000':'#fff';x.fillRect((i*97)%w,(i*53)%h,9,2);});x.globalAlpha=1;});
 small(signs([as(2,green((x,w,h)=>[['Islamorada',4],['Marathon',36],['Key West',86]].forEach(([t,n],i)=>{tx(x,t,h*.14,h*(.24+i*.27),h*.2,'left');tx(x,n,w-h*.14,h*(.24+i*.27),h*.2,'right');}))),mm('86'),mm('85'),as(3.06,green((x,w,h)=>tx(x,'Long Key Channel',w/2,h/2,h*.36,'center',w*.86))),board('#f6f6f2','#15171a',[['SPEED',.19,.16],['LIMIT',.36,.16],['55',.7,.42]],.79),board('#f4ecd6','#1f5c74',[['TIDE & TANGLE BAIT CO.',.52,.52]],6),board('#17627a','#fff3cf',[['LIVE SHRIMP',.24,.22],['ICE · RODS · BAIT',.5,.15],['COLD DRINKS',.75,.2]],1.52),board('#fbf4e2','#b5452c',[['SALTY HERON',.3,.24],['MARINA',.58,.3],['BOAT RENTALS · FUEL',.84,.11]],1.64),board('#138a55','#d9f5e2',[['17',.53,.55]],1),as(1,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#d2372c';x.beginPath();x.moveTo(w/2,h*.02);x.lineTo(w*.98,h*.94);x.lineTo(w*.02,h*.94);x.fill();x.fillStyle='#fff';tx(x,'18',w/2,h*.66,h*.34);})],384,192,SG,1.05));
 return g;
}
export default{ bend: .6, hill: .2,
 sky:SKYH.replace('void main(){',PNOISE+SKC+`\n#define ss smoothstep\n
float wy(vec2 p,float per){vec2 i=floor(p),f=fract(p);float m=2.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+vec2(ph(i+g,per),ph(i+g+vec2(57.,0.),per))-f;m=min(m,dot(r,r));}return 1.-sqrt(m);}
float bil(vec2 p,float per){p+=.35*vec2(pn(p*2.+9.,per*2.),pn(p*2.+31.,per*2.));return.44*wy(p,per)+.26*wy(p*2.+3.,per*2.)+.16*wy(p*4.+5.,per*4.)+.09*wy(p*8.+1.,per*8.)+.05*pn(p*23.,per*23.);}
float bum(float az,float c,float w){float d=abs(mod(az-c+3.14159,6.28318)-3.14159)/w;return exp(-d*d);}
void main(){`)+`
c=skyc(el);vec3 D=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)),S=normalize(vec3(.32,.766,-.557));float sd=max(dot(D,S),0.);c+=vec3(.55,.62,.62)*pow(sd,7.)*.35+vec3(1.3,1.25,1.1)*pow(sd,60.)+vec3(60.,56.,48.)*ss(.9994,.9997,sd);
for(int k=0;k<4;k++){float K=float(k),P=K<1.?26.:K<2.?19.:K<3.?13.:9.,a=az/6.28318*P+K*.37,id=mod(floor(a),P);vec2 h=vec2(ph(vec2(id,K*3.+1.),289.),ph(vec2(id,K*3.+2.),289.));float w=.09+.36*h.y*h.y,x=(fract(a)-.5-(h.x-.5)*(1.-2.2*w))/w,eb=.19+K*.12+(h.x-.5)*.12,hh=w*6.28318/P*cos(eb)*.52;float per=floor(150./(1.+K*.35));vec2 p=vec2(el,az*cos(eb))*per/6.28318;float az2=az*per/6.28318;p.y=az2;
float y=(el-eb)/hh,q=bil(p,per),q2=bil(p+vec2(.24,.1*sin(.52-az)),per),f=(1.-x*x)*(.12+1.35*q)-y-.12;float A=ss(.0,.3,f)*ss(-.12,.1,y+(q-.5)*.22)*step(abs(x),1.)*step(.36,fract(h.x*7.+h.y*3.));float lt=clamp(.4+.42*y+(q-q2)*2.4,0.,1.);vec3 cc=mix(vec3(.56,.66,.84),vec3(1.62,1.59,1.54),lt);c=mix(c,cc,A*.94);}
if(el<.5)for(int k=0;k<3;k++){float K=float(k),P=k==0?96.:k==1?52.:27.,H=k==0?.042:k==1?.105:.21,b0=k==0?.012:k==1?.03:.062;float a=az/6.28318;
float t=pn(vec2(K*7.+1.,a*P*.25),P*.25)*.62+pn(vec2(K*5.+3.,a*P),P)*.38;t=ss(k==2?.5:.36,.86,t);if(k==2)t=max(t*.8,max(ss(.12,.75,bum(az,-.66,.21))*(.62+.5*pn(vec2(4.,a*52.),52.)),max(ss(.1,.7,bum(az,.74,.17))*.78*(.6+.6*pn(vec2(6.,a*60.),60.)),bum(az,2.5,.3))));if(k==1)t=max(t,max(ss(.1,.8,bum(az,.27,.14))*.8*(.6+.6*pn(vec2(3.,a*90.),90.)),ss(.1,.8,bum(az,-.2,.1))*.62));
t*=ss(.04,.3,t);if(k==2)b0+=.012*(pn(vec2(9.,a*14.),14.)-.5);float T_=H*t;vec2 p=vec2(el,az)*P/6.28318*1.6;float per=P*1.6;per=floor(per+.5);p.y=a*per;p.x=el*per/6.28318;vec2 L=normalize(vec2(1.,.55*sin(.52-az)));
vec2 pl=p*2.;float ql=wy(pl+.5*vec2(pn(pl*1.5,per*3.),pn(pl*1.5+7.,per*3.)),per*2.),ql2=wy(pl+L*.55+.5*vec2(pn((pl+L*.55)*1.5,per*3.),pn((pl+L*.55)*1.5+7.,per*3.)),per*2.);
float q=bil(p,per),q2=bil(p+L*.3,per),q3=bil(p+L*.075,per),y=el-b0-(q-.5)*(.004+.012*K),f=T_*(.12+.72*q+.62*ql)-y;float A=ss(0.,.004+.004*K,f)*ss(-.002,.003+.008*K,y);if(T_<.004)A=0.;
float r=clamp(y/max(T_,.01),0.,1.),front=.5-.5*cos(az-.52);float lt=clamp(.16+.42*r+(ql-ql2)*.75+(q-q2)*1.9+(q-q3)*2.6+.14*front,0.,1.);lt*=mix(.42,1.,ss(.0,.42,r+(q-.5)*.3));vec3 cc=mix(vec3(.4,.5,.67),vec3(1.62,1.58,1.5),lt);cc+=vec3(.5,.48,.42)*ss(.03,.0,f)*step(.35,r)*(1.-front);
cc=mix(cc,skyc(el)*1.05,max(.58-.22*K,.75*ss(.115,.03,el)));c=mix(c,cc,A*(.8+.09*K));}
float il=pn(vec2(2.,az/6.28318*23.),23.)*.86+pn(vec2(8.,az/6.28318*230.),230.)*.14;float ih=.0062*ss(.42,.95,il);c=mix(c,vec3(.68,.84,.96),exp(-el*42.)*.55);c=mix(c,mix(vec3(.5,.7,.8),vec3(.34,.53,.6),ss(.0,.004,el)),ss(ih,ih-.0008,el)*ss(.0,.0015,ih)*.85);
gl_FragColor=vec4(c,1.);}`,
 build:()=>trim(build()),wet:.1,rain:0,night:0,fog:[.6,.82,1.0],fogD:.00034,lamp:[1,.9,.7,40],lampP:[9,9,0],amb:[.62,.74,.92],base:[.25,.238,.218],line2:[.95,.94,.88],sunC:[2.75,2.55,2.2],sun:SUN,hemi:[0xbfe0ff,0x9fb7a8,1.9],env:.8,expo:.64,sat:1.14,tint:[1.0,1,1],lift:[0,0,0],bloom:.06,low:[.2,.5,.56],beam:0,
 mirror:{h:[.62,.82,.98],z:[.1,.28,.7],land:[.3,.42,.36],city:0},traffic:['pickup','suv','coupe','sedan','pickup','van','suv'],paint:[0xf4f4f0,0xd8dcdd,0x2f7f9c,0xc23b2c,0xf0c64a,0x23282d,0x8fc7bd,0x9aa1a4]
};
