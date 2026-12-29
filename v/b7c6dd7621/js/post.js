// Frame pipeline: mirror pass -> world -> per-pixel motion blur -> bike on top -> bloom -> grade.
import * as T from 'three';
import { U } from './core.js';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';

export class Pipeline {
  constructor(r) {
    this.r = r; this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.Camera(); this.scale = 1;
    const m = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    // motion blur by depth, an extra zoom smear towards the screen edges, and wind streaks at speed (drawn under the bike)
    this.blur = m(`varying vec2 v; uniform sampler2D t,d; uniform vec2 vp,nf; uniform float dz,zb,sk,time,ar; uniform vec2 rs;
      float lin(float z){ return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }
      float hh(float n){ return fract(sin(n)*43758.5453); }
      void main(){ float D=lin(texture2D(d,v).r); vec2 q=v-vp; float r=length(q*vec2(ar,1.)); vec2 k=q*min(dz/(D+dz),.34)+q*zb*smoothstep(.12,.75,r);
        // traffic is marked in alpha: cars move with the rider, so they get a little blur and the road doesn't smear through them
        vec4 C0=texture2D(t,v); C0.rgb=max(min(C0.rgb,vec3(24.)),vec3(0.)); float cc=step(C0.a,.75); k*=mix(1.,.12,cc);
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 c=min(C0.rgb,vec3(24.)); float w=1.;
        if(length(k*rs)>.8) for(int i=0;i<10;i++){ float a=(float(i)+j)/10.-.5; vec4 S=texture2D(t,v-k*a); float ww=1.-.92*abs(step(S.a,.75)-cc); c+=max(min(S.rgb,vec3(24.)),vec3(0.))*ww; w+=ww; }
        c/=w;
        if(sk>0.){ float an=atan(q.y,q.x*ar+(abs(q.x)+abs(q.y)<1e-5?1e-5:0.))*28.6479, id=floor(an), fa=fract(an), h=hh(id*1.37+floor(time*.7+hh(id)*3.)*7.1);
          float lane=step(.86,h), thin=1.-smoothstep(.04,.22,abs(fa-.5)), seg=fract(r*1.8-time*(2.4+h*3.)+h*9.), dash=smoothstep(0.,.08,seg)*smoothstep(.55,.25,seg);
          float lum=dot(c,vec3(.2126,.7152,.0722)); c+=mix(vec3(.9,.95,1.),c/(lum+.001)*.9,.35)*lane*thin*dash*smoothstep(.2,.8,r)*sk*(.25+.35*h)*(1.-.85*cc); }
        gl_FragColor=vec4(c,1.); }`, { t: { value: null }, d: { value: null }, vp: { value: new T.Vector2(.5, .5) }, nf: { value: new T.Vector2(.1, 1600) }, dz: { value: 0 }, zb: { value: 0 }, sk: { value: 0 }, time: { value: 0 }, ar: { value: 1 }, rs: { value: new T.Vector2(1, 1) } });
    this.down = m(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 g(vec2 o){ vec3 c=max(min(texture2D(t,v+o*px).rgb,vec3(18.)),vec3(0.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.55,1.6,l); } return c; }
      void main(){ gl_FragColor=vec4(g(vec2(0.))*.2+(g(vec2(-1.))+g(vec2(1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)))*.2,1.); }`, { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } });
    this.up = m(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float k;
      void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ float w=(2.-abs(float(x)))*(2.-abs(float(y)))/16.; c+=texture2D(t,v+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(c*k,1.); }`, { t: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } });
    this.up.blending = T.CustomBlending; this.up.blendSrc = this.up.blendDst = T.OneFactor; this.up.transparent = true;
    this.fin = m(`varying vec2 v; uniform sampler2D t,b; uniform float time,ca,sat,expo,fade,bl; uniform vec3 tint,lift;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 q=v-.5; vec2 o=q*dot(q,q)*ca;
        vec3 c=max(min(vec3(texture2D(t,v-o).r,texture2D(t,v).g,texture2D(t,v+o).b),vec3(30.)),vec3(0.))+max(min(texture2D(b,v).rgb,vec3(30.)),vec3(0.))*bl;
        c*=expo*tint; c*=1.-dot(q,q)*.85; c=aces(c+lift*.012);
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat);
        c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));
        float n=fract(sin(dot(gl_FragCoord.xy+time*61.,vec2(12.9898,78.233)))*43758.5453)-.5;
        gl_FragColor=vec4((c+n*.012)*fade,1.); }`,
      { t: { value: null }, b: { value: null }, time: { value: 0 }, ca: { value: 0 }, sat: { value: 1.1 }, expo: { value: 1 }, fade: { value: 1 }, bl: { value: .11 }, tint: { value: new T.Color(1, 1, 1) }, lift: { value: new T.Color(0, 0, 0) } });
  }
  size(w, h, pr) {
    const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr)); if (W === this.W && H === this.H) return;
    this.W = W; this.H = H; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.mirDirty = 1;
    // at a high render scale the pixels are already tiny, so 2x anti-aliasing is enough; 4x below that
    const ms = pr >= 1.4 ? 2 : 4;
    this.all?.forEach(x => { x.depthTexture?.dispose(); x.dispose(); });
    const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: T.HalfFloatType, depthBuffer: false, ...o });
    this.world = rt(W, H, { depthBuffer: true, samples: ms, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) });
    this.mix = rt(W, H, { depthBuffer: true, samples: ms });
    this.mir = rt(W / 4, H / 4, { depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); // the wet road blurs it, so a quarter size is plenty
    this.bl = [2, 4, 8, 16, 32, 64].map(k => rt(W / k, H / k)); this.all = [this.world, this.mix, this.mir, ...this.bl];
  }
  pass(mat, to, clear = true) { this.quad.material = mat; this.r.setRenderTarget(to); this.r.autoClear = clear; this.r.render(this.qs, this.qc); this.r.autoClear = true; }
  render(scene, cam, { root, road, bikeInMirror, dz, vp, map, time, ca, fade, sat, zb = 0, sk = 0 }) {
    const r = this.r;
    // 1. mirror image of the world, used by the wet road
    // the reflection is redrawn every 2nd frame on wet roads and every 4th on dry ones
    this.f = (this.f || 0) + 1;
    if (map.wet > 0 && (this.mirDirty || this.f % (map.wet > .5 ? 2 : 4) === 0)) { this.mirDirty = 0;
      root.scale.y = -1; root.updateMatrixWorld(true); U.uBend.value.w = -1; road.visible = false;
      cam.layers.set(0); if (bikeInMirror) cam.layers.enable(1);
      r.setRenderTarget(this.mir); r.clear(); r.render(scene, cam);
      root.scale.y = 1; root.updateMatrixWorld(true); U.uBend.value.w = 1; road.visible = true;
    }
    road.material.uniforms.mir.value = this.mir.texture; road.material.uniforms.res.value.set(this.W, this.H);
    // 2. world
    cam.layers.set(0); cam.layers.enable(2); r.setRenderTarget(this.world); r.clear(); r.render(scene, cam);
    // 3. motion blur by real distance, so near things smear and the skyline stays sharp
    const b = this.blur.uniforms; b.t.value = this.world.texture; b.d.value = this.world.depthTexture; b.dz.value = dz; b.zb.value = zb; b.sk.value = sk; b.time.value = time % 600; b.ar.value = this.W / this.H; b.rs.value.set(this.W, this.H); b.vp.value.copy(vp); b.nf.value.set(cam.near, cam.far);
    this.pass(this.blur, this.mix);
    // 4. the bike stays crisp
    cam.layers.set(1); r.autoClear = false; r.setRenderTarget(this.mix); r.clearDepth(); r.render(scene, cam); r.autoClear = true; cam.layers.enable(0);
    // 5. bloom
    let src = this.mix; this.bl.forEach((x, i) => { this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set(1 / src.width, 1 / src.height); this.down.uniforms.first.value = i ? 0 : 1; this.pass(this.down, x); src = x; });
    for (let i = this.bl.length - 1; i > 0; i--) { const x = this.bl[i]; this.up.uniforms.t.value = x.texture; this.up.uniforms.px.value.set(1 / x.width, 1 / x.height); this.up.uniforms.k.value = .92; this.pass(this.up, this.bl[i - 1], false); }
    // 6. grade
    const f = this.fin.uniforms; f.t.value = this.mix.texture; f.b.value = this.bl[0].texture; f.time.value = time % 10; f.ca.value = ca; f.fade.value = fade; f.sat.value = sat * map.sat; f.expo.value = map.expo; f.tint.value.set(...map.tint); f.lift.value.set(...map.lift); f.bl.value = map.bloom;
    this.pass(this.fin, null);
  }
}
