// Shading for everything that isn't water: lit by the same sun, sky picture and shadow of the wave.
import * as T from 'three';
import { SKYUV } from './sky.js';
export const light = sky => ({ env: { value: sky.envRT.texture }, L: { value: sky.L }, sunC: { value: sky.sunC }, uSv: { value: 1 }, uAo: { value: 1 }, uFog: { value: 0 }, uTeal: { value: new T.Color(.05, .44, .42) } });
export const LIT = `uniform sampler2D env; uniform vec3 L,sunC,uTeal; uniform float uSv,uAo,uFog; ${SKYUV}
  vec3 lit(vec3 alb,vec3 N,vec3 V,float rough,float spec,float ao,float wrap){ vec3 I=textureLod(env,vec2(.5,.72),8.).rgb; float up=N.y*.5+.5; vec3 amb=(textureLod(env,skyUV(normalize(vec3(N.x,.5*(N.y+sqrt(N.y*N.y+.06))+.2,N.z))),6.).rgb*.55+I*.45)*(.35+.65*up)*uAo+dot(I,vec3(.33))*uTeal*((1.-up)*.55+(1.-uAo)*.5);
    float nl=(dot(N,L)+wrap)/(1.+wrap); vec3 c=alb*(amb*ao+sunC*max(nl,0.)*uSv*.30); vec3 R=reflect(-V,N); float f=spec+(1.-spec)*pow(clamp(1.-dot(N,V),0.,1.),5.)*(1.-rough*.8); float dn=1.-smoothstep(-.06-rough*.45,.10+rough*.35,R.y); R.y=.5*(R.y+sqrt(R.y*R.y+.05)); c+=mix(textureLod(env,skyUV(normalize(R)),1.5+rough*7.).rgb,dot(I,vec3(.33))*uTeal*1.1,dn)*f*ao*uAo;
    vec3 H=normalize(V+L); float a=rough*rough, a2=a*a, nh=max(dot(N,H),0.), d=nh*nh*(a2-1.)+1.; c+=sunC*min(a2/(3.14159*d*d)*.25,12.)*max(dot(N,L),0.)*f*uSv; return c; }
  vec3 haze(vec3 c,vec3 V,float D){ if(uFog<=0.) return c; float h=1.-exp(-D*uFog); return mix(c,textureLod(env,skyUV(normalize(vec3(-V.x,.03,-V.z))),3.).rgb,h); }`;
