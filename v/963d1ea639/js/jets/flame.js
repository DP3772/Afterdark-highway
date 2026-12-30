// Afterburner flame and the heat inside the nozzle. Two draw calls per engine, no textures.
// makeFlame(T, r): T = three.js, r = exit radius in metres with the nozzle fully open. The group points along +Z, origin at the nozzle's exit.
// set(k, t, open): k 0 idle .. 1 full afterburner, t seconds, open 0 nozzle closed .. 1 open (drive the petals with the same value).
// Light is summed along the view ray through a small cylinder, so there is no surface to see from any angle.
const NOISE = `float wob(vec3 p,float t){ return sin(p.x*9.+p.z*3.1-t*31.)*sin(p.y*8.-p.z*2.3+t*23.+1.7)+.5*sin(p.x*17.-p.y*13.+p.z*7.3-t*57.); }`;
const SAFE = `vec3 safe8(vec3 c){ c=vec3(c.r>0.?c.r:0.,c.g>0.?c.g:0.,c.b>0.?c.b:0.); return min(c,vec3(7.5)); }`; // a NaN fails the test and turns into 0
export function makeFlame(T, r) {
  const g = new T.Group(), S = r / .47, add = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, toneMapped: false };
  const u = { k: { value: 0 }, t: { value: 0 }, ro: { value: r }, rb: { value: r * 1.55 }, L: { value: 7 * S }, S: { value: S }, op: { value: 1 }, uTint: { value: new T.Vector4(1, 1, 1, 0) } };
  // ---- 1. the plume
  const hull = new T.CylinderGeometry(1, 1, 1, 20, 1, false); hull.rotateX(Math.PI / 2); hull.translate(0, 0, .5);
  const plume = new T.Mesh(hull, new T.ShaderMaterial({ ...add, side: T.BackSide, uniforms: u,
    vertexShader: `uniform float rb,L; varying vec3 q; varying vec3 e; void main(){ q=vec3(position.xy*rb*1.013,position.z*L+.004); e=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`,
    fragmentShader: `precision highp float; varying vec3 q,e; uniform float k,t,ro,rb,L,S; uniform vec4 uTint; ${NOISE} ${SAFE}
    #define N 18
    void main(){ vec3 d=q-e; float D=max(length(d),1e-4); d/=D; float dd=max(dot(d.xy,d.xy),1e-7), sn=sqrt(dd), b=dot(e.xy,d.xy), c=dot(e.xy,e.xy)-rb*rb, h=max(b*b-dd*c,0.);
      float t0=max((-b-sqrt(h))/dd,0.), t1=D, dz=abs(d.z)<1e-5?(d.z<0.?-1e-5:1e-5):d.z, za=-e.z/dz, zb=(L-e.z)/dz; t0=max(t0,min(za,zb));
      // looking in from behind, the ray goes on into the nozzle, as far as its opening lets it
      float in0=0., r0=length(e.xy+d.xy*za); if(d.z<0.&&e.z>0.){ in0=1.-smoothstep(ro*.70,ro*.93,r0); if(in0>0.) t1=max(t1,za+min(1.0*S/-dz,3.*S)*in0); }
      if(t1<=t0){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
      // more samples where the ray is close to the middle of the flame
      float tc=-b/dd; tc=clamp(tc,t0,t1); float w=max(ro*.55/max(sn,.10),.05), a0=atan((t0-tc)/w), a1=atan((t1-tc)/w), da=(a1-a0)/float(N), j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec3 sum=vec3(0.); float vi=.22+.78*smoothstep(.02,.55,sn), lc=ro*2.25, fl=1.+.05*sin(t*41.)+.04*sin(t*67.+1.)+.03*sin(t*23.+2.);
      for(int i=0;i<N;i++){ float ta=tan(a0+(float(i)+.25+.5*j)*da), s=tc+w*ta, ds=w*(1.+ta*ta)*da; vec3 p=e+d*s; float z=p.z, f=clamp(z/L,0.,1.), rh=length(p.xy);
        float R=ro*(.90-.64*f+.03*exp(-z*3./S))*(1.+(.03+.16*f)*wob(p/S,t)), x=rh/max(R,.02);
        // shock cells: a cone closing on the axis, a bright knot, a cone opening again
        float ph=z/lc*(1.+.30*f)-.10*f*sin(t*19.), n=floor(ph), y=fract(ph), dy=(y-.60); float cr=exp(-1.5*f*f*4.)*exp(-pow(abs(ds*d.z)/lc*1.1,2.)), so=.07+1.1*f;
        float kn=1.-x*2.35-(dy<0.?-dy*2.5:dy*2.6); float dia=smoothstep(-so*.35,so+.45,kn)*1.25*(1.+1.0*exp(-dy*dy*120.)*exp(-x*x*8.));
        float co=smoothstep(.30*so+.10,0.,abs(x-abs(y-.60)*1.65))*exp(-x*1.2)*step(x,1.6);
        float fade=pow(1.-f,1.7), body=exp(-x*x*2.3), rim=exp(-(x-.74)*(x-.74)*16.), hot=smoothstep(.10,.62,f), isin=z<0.?in0*exp(z*1.6/S):1., out1=smoothstep(-.12*S,.10*S,z);
        vec3 E=out1*body*fade*mix(vec3(.17,.27,.95)*(.35+.65*vi),vec3(1.15,.46,.15),hot)*.72;              // gas: blue-violet, then orange
        E+=out1*rim*fade*exp(-f*4.)*vec3(.16,.25,1.0)*.70*vi;                                      // burning edge of the jet
        E+=out1*mix(.26,dia*.92+.08,cr)*exp(-x*x*1.2)*pow(1.-f,1.4)*exp(-f*.7)*mix(vec3(3.1,1.75,.80),vec3(3.0,1.15,.32),smoothstep(0.,.35,f))*1.9;
        E+=out1*co*cr*fade*exp(-f*4.)*mix(vec3(1.0,.55,.35),vec3(1.0,.75,1.4),vi)*.50;
        E+=exp(-x*x*.75)*pow(1.-f,2.5)*mix(vec3(.10,.10,.34)*vi,vec3(.30,.10,.03),hot)*.28*smoothstep(0.,.35*S,z); // soft surroundings
        E+=(1.-out1)*vec3(1.5,.52,.10)*.20*body;
        float edge=smoothstep(rb,rb*.62,rh)*smoothstep(1.,.82,f); sum+=E*isin*edge*ds; }
      sum*=k*k*(3.-2.*k)*fl/S; float I=max(sum.r,max(sum.g,sum.b)); sum*=1.45/(1.+I*.50); sum=mix(sum,uTint.rgb*max(sum.r,max(sum.g,sum.b))*(.75+.25*sum),uTint.w); gl_FragColor=vec4(safe8(sum),1.); }` }));
  // ---- 2. heat on the walls inside: flame-holder, burner tube, petals (the petals' part opens and closes with them)
  const V = [], I = [], sg = 28, prof = [[-2.062, .02], [-2.062, .165], [-2.062, .30], [-2.062, .440], [-1.5, .443], [-.90, .443], [-.80, .405], [-.62, .352], [-.49, .338], [-.25, .356], [-.012, .380]];
  prof.forEach(([z, q], i) => { for (let j = 0; j <= sg; j++) V.push(j / sg, q, z); if (i) for (let j = 0; j < sg; j++) { const a = (i - 1) * (sg + 1) + j, b = a + sg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } });
  const lin = new T.BufferGeometry(); lin.setAttribute('position', new T.Float32BufferAttribute(V, 3)); lin.setIndex(I);
  const heat = new T.Mesh(lin, new T.ShaderMaterial({ ...add, side: T.DoubleSide, uniforms: u,
    vertexShader: `uniform float S,op; varying vec3 q; varying vec2 c; void main(){ float a=position.x*6.2831853, r=position.y+(position.z>-.95?(position.z+.95)*-.0:0.); r+=(op-.5)*.116*clamp((position.z+.95)/.95,0.,1.); q=vec3(position.x,position.y,position.z); c=vec2(cos(a),sin(a))*position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(vec3(cos(a)*r,sin(a)*r,position.z)*S,1.); }`,
    fragmentShader: `precision highp float; varying vec3 q; varying vec2 c; uniform float k,t; uniform vec4 uTint; ${SAFE}
    void main(){ float z=q.z, r=length(c), fl=1.+.06*sin(t*47.)+.05*sin(t*29.+1.); vec3 o; float K=k*k*(3.-2.*k);
      if(z<-2.05){ float ring=exp(-pow((r-.165)/.022,2.))+exp(-pow((r-.300)/.022,2.)), a=q.x*12.+.5, sp=abs(fract(a)-.5)*r*.5236, rad=exp(-pow(sp/.016,2.))*step(.07,r); float G=min(ring+rad+.55*exp(-r*r*260.),1.2);
        o=vec3(.045,.008,.001)*(.22+1.0*G)*exp(-r*1.8)+K*(vec3(2.6,1.25,.40)*(.10+1.15*G))*(.9+.2*sin(c.x*40.+t*50.)*sin(c.y*37.-t*43.)); }
      else { float m=1.-smoothstep(-2.05,-.9,z), out0=smoothstep(-.55,-.01,z), pl=abs(fract(q.x*14.+.25*0.-.0)-.5)*2.; float seam=z>-.9?.45+.55*smoothstep(.02,.16,pl>.5?1.-pl:pl+.5):1.;
        o=vec3(.028,.005,.001)*m+K*mix(vec3(.95,.27,.045),vec3(.30,.062,.010),out0)*(.34+.30*m)*mix(1.,.22,out0*out0)*seam; }
      o=mix(o,mix(uTint.rgb,vec3(1.),.25)*max(o.r,max(o.g,o.b)),uTint.w*.7*k); gl_FragColor=vec4(safe8(o*fl),1.); }` }));
  plume.frustumCulled = heat.frustumCulled = false; heat.renderOrder = 6; plume.renderOrder = 7; g.add(heat, plume);
  return { g, plume, heat, tint(c) { u.uTint.value.set(...c); },
    set(k, t, open = 1) { const f = x => Number.isFinite(x) ? x : 0; k = Math.min(1, Math.max(0, f(k))); open = Math.min(1, Math.max(0, f(open))); u.k.value = k; u.t.value = f(t) % (Math.PI * 20); u.op.value = open; u.ro.value = r * (.766 + .234 * open); u.L.value = 7 * S * (.30 + .70 * k); plume.visible = k > .01; },
    dispose() { hull.dispose(); lin.dispose(); plume.material.dispose(); heat.material.dispose(); } };
}
