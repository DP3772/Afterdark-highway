// Light in the air and speed: sun shafts marched through the valley's own shadows and cloud gaps, and a blur that follows how the camera moves.
// The jets are marked in the picture's alpha, so what flies with you stays sharp.
import * as T from 'three';
import { SKYUV } from '../surf/sky.js';
import { GAPS } from './land.js';
const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Air {
  constructor(P, land) {
    this.P = P; const L = land.u, m = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false }), I = this.I = { value: new T.Matrix4() }, d = this.d = { value: null }, C = L.uCam; this.B = { value: new T.Matrix4() };
    const at = `uniform sampler2D d; uniform mat4 I; uniform vec3 uCam; vec3 dir(vec2 p){ vec4 q=I*vec4(p*2.-1.,1.,1.); return q.xyz/q.w-uCam; } vec3 spot(vec2 p,float z){ vec4 q=I*vec4(vec3(p,z)*2.-1.,1.); return q.xyz/q.w; }`;
    this.ray = m(`precision highp float; varying vec2 v; ${at} uniform sampler2D tS,noi,env; uniform vec2 uMap; uniform vec3 L,sunC; uniform float uTime,N,uHaze; ${SKYUV}${GAPS}
      void main(){ float z=texture2D(d,v).r; vec3 r=dir(v); float far=length(r); r/=far; float D=z>.99999?9000.:min(distance(spot(v,z),uCam),9000.); float E=min(D,5200.); if(r.y>.02) E=min(E,max(0.,(2300.-uCam.y)/r.y));
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s=0.; for(float i=0.;i<14.;i++){ if(i>=N) break; float a=(i+j)/N; a*=a; float t=E*a, w=E*2.*(i+j)/(N*N); vec3 p=uCam+r*t; vec2 u=(p.xz/10.+vec2(uMap.x*.5+.5,.5))/uMap; float top=texture2D(tS,u).g*2600.; float lit=smoothstep(top-15.,top+45.,p.y)*gap(p); s+=lit*w*(.28+exp(-max(p.y,0.)*.0034))*exp(-t*.00012); }
        float c=dot(r,L), ph=.15+.45*pow(max(c*.5+.5,0.),5.)+1.15*pow(max(c,0.),24.); gl_FragColor=vec4(vec3(min(s*uHaze*ph*(1.-.62*smoothstep(.15,.75,L.y)),1.5)),D); }`, { d, I, uCam: C, tS: L.tS, noi: L.noi, env: L.env, uMap: L.uMap, L: L.L, sunC: L.sunC, uTime: L.uTime, N: { value: 14 }, uHaze: { value: 2.5e-4 } });
    // evens out the grain of the march, without crossing the edge of a mountain
    this.soft = m(`varying vec2 v; uniform sampler2D a; uniform vec2 px; void main(){ vec4 c=texture2D(a,v); vec2 s=vec2(0.); for(int y=0;y<4;y++)for(int x=0;x<4;x++){ vec4 e=texture2D(a,v+(vec2(x,y)-1.5)*px); float w=1./(.03+abs(e.a-c.a)/max(c.a,1.)); s+=vec2(e.r,1.)*w; } gl_FragColor=vec4(vec3(s.x/s.y),c.a); }`, { a: { value: null }, px: { value: new T.Vector2() } });
    this.mix = m(`precision highp float; varying vec2 v; ${at} uniform sampler2D t,a; uniform mat4 B; uniform vec2 px,rs; uniform vec3 sunC; uniform float sh,N,ray;
      vec3 get(vec2 p){ return max(min(texture2D(t,p).rgb,vec3(30.)),vec3(0.)); }
      void main(){ float z=texture2D(d,v).r; vec3 P=spot(v,z); vec4 c0=texture2D(t,v); vec3 c=max(min(c0.rgb,vec3(30.)),vec3(0.)); float me=step(c0.a,.75);
        if(sh>0.&&me<.5){ vec4 q=B*vec4(P,1.); vec2 k=(v-(q.xy/q.w*.5+.5))*sh; float l=length(k*rs), cap=rs.x*.022; if(q.w>0.&&l>1.2){ k*=min(1.,cap/l); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), w=1.; for(float i=0.;i<8.;i++){ if(i>=N) break; vec4 s=texture2D(t,v+k*((i+j)/N-.5)); float ww=1.-.95*step(s.a,.75); c+=max(min(s.rgb,vec3(30.)),vec3(0.))*ww; w+=ww; } c/=w; } }
        if(ray>0.){ float D=z>.99999?9000.:min(distance(P,uCam),9000.); vec2 g=v/px-.5, f=fract(g), b=(floor(g)+.5)*px; vec2 s=vec2(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1),float(i>>1)); vec4 e=texture2D(a,b+o*px); float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)+.001; w/=.02+abs(e.a-D)/max(D,1.); s+=vec2(e.r,1.)*w; } c+=sunC*vec3(1.,.96,.88)*(s.x/s.y)*ray; }
        c=vec3(c.r>0.?c.r:0.,c.g>0.?c.g:0.,c.b>0.?c.b:0.); gl_FragColor=vec4(min(c,vec3(30.)),1.); }`, { d, I, uCam: C, t: { value: null }, a: { value: null }, B: this.B, px: { value: new T.Vector2() }, rs: { value: new T.Vector2() }, sunC: L.sunC, sh: { value: 0 }, N: { value: 7 }, ray: { value: 1 } }); this.V = new T.Matrix4(); this.dt = 0;
  }
  /** draws the scene into P.mix with the air and the blur added. det 1 or 2; dt seconds since the last picture; cut: the camera jumped */
  draw(scene, cam, det, dt, cut) {
    const P = this.P, r = P.r, W = Math.max(1, P.W >> 2), H = Math.max(1, P.H >> 2); if (!this.rt || this.rt.width !== W || this.rt.height !== H) { this.rt?.dispose(); this.r2?.dispose(); this.rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: false }); this.r2 = this.rt.clone(); }
    r.setRenderTarget(P.world); r.clear(); r.render(scene, cam); const vp = (Air.M ||= new T.Matrix4()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.I.value.copy(vp).invert(); this.B.value.copy(cut || !this.was ? vp : this.V); this.V.copy(vp); this.was = 1; this.d.value = P.world.depthTexture; const u = this.mix.uniforms; this.ray.uniforms.N.value = det > 1 ? 14 : 8; P.pass(this.ray, this.rt); this.soft.uniforms.a.value = this.rt.texture; this.soft.uniforms.px.value.set(1 / W, 1 / H); P.pass(this.soft, this.r2); u.t.value = P.world.texture; u.a.value = this.r2.texture; u.px.value.set(1 / W, 1 / H); u.rs.value.set(P.W, P.H); u.N.value = det > 1 ? 7 : 4; u.sh.value = cut || !(dt > 0) ? 0 : Math.min(1.2, .011 / dt); P.pass(this.mix, P.mix);
  }
}
