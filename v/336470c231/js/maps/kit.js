// Shared building blocks for the scenic maps: seamless noise, terrain tiles, natural surfaces and leaf cards.
import { T, U, LOOP, BEND, LAMP, NOISE, FOGV, FOGF, scatter } from '../maps.js';

/** Noise that repeats along y every `per` cells (whole number), so patterns meet cleanly where the 1200 m loop closes. */
export const PNOISE = `
float ph(vec2 i,float per){ i.y=mod(i.y,per); i.x=mod(i.x,289.); vec3 q=fract(vec3(i.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float pn(vec2 p,float per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ph(i,per),ph(i+vec2(1,0),per),f.x),mix(ph(i+vec2(0,1),per),ph(i+vec2(1,1),per),f.x),f.y); }
float pfbm(vec2 p,float per){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*pn(p,per); p=p*2.+vec2(17.,0.); per*=2.; a*=.5; } return s; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;

const FADE = 'uniform vec2 uFade; void farFade(float d){ if(ign(gl_FragCoord.xy)<smoothstep(uFade.x,uFade.y,d)) discard; }';
const fadeOf = (behind, f) => ({ value: new T.Vector2(...(f || [LOOP - behind - 190, LOOP - behind - 25])) });
const HEAD = `uniform float uHead; vec3 headlamp(vec3 w){ float hz=-w.z-1.2; return vec3(1.,.95,.86)*exp(-pow(w.x/(1.6+hz*.24),2.))*exp(-pow(max(0.,w.y-1.)/(1.+hz*.09),2.))*smoothstep(0.,6.,hz)*14./(14.+hz*hz*.02)*uHead; }`;

/**
 * Natural surface for terrain, rock, water edges, snow: lit by the map's sun and sky, fogged, bent with the road and faded in at the far end.
 * o.surf: GLSL body of `vec3 surf(vec3 p, inout vec3 N, float d, out float spec)`; p = (x, height, metres along the road), N = world normal, d = distance.
 *         Return the surface colour (linear). Use pn/pfbm with periods that divide the loop: pn(p.xz*vec2(.1,.1), 120.) because 1200*.1 = 120.
 * o.pre: extra GLSL functions/uniform declarations. o.uniforms: extra uniforms. o.amb: sky light from above, o.bounce: light from below (linear rgb arrays).
 */
export function landMat(o) {
  const behind = o.behind ?? 130;
  return new T.ShaderMaterial({ side: o.side ?? T.FrontSide, uniforms: { ...U, uWrap: { value: new T.Vector2(LOOP, behind) }, uFade: fadeOf(behind, o.fade), uAmb: { value: new T.Color().setRGB(...(o.amb || [.5, .55, .65])) }, uBou: { value: new T.Color().setRGB(...(o.bounce || [.2, .17, .14])) }, uHead: { value: o.head || 0 }, ...(o.uniforms || {}) },
    vertexShader: `attribute vec3 iC; varying vec3 vN,vP,vW,vT; ${FOGV} ${BEND} void main(){ mat3 m=mat3(instanceMatrix); vec3 s2=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); vN=m*(normal/s2); vT=iC;
      vec4 p=instanceMatrix*vec4(position,1.); vP=vec3(p.x,p.y,-p.z); p=bendW(modelMatrix*p,instanceMatrix[3].z); float bd=max(0.,-p.z); vW=p.xyz-vec3(uBend.x*bd*bd,uBend.y*bd*bd,0.); p=viewMatrix*p; fd=-p.z; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec3 vN,vP,vW,vT; ${FOGF} uniform vec4 uBend; uniform vec3 uSun,uSunC,uAmb,uBou; uniform float uTime; ${LAMP} ${NOISE} ${PNOISE} ${FADE} ${HEAD} ${o.pre || ''}
      vec3 surf(vec3 p, inout vec3 N, float d, out float spec){ spec=0.; ${o.surf} }
      void main(){ farFade(fd); vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float sp; vec3 c=surf(vP,N,fd,sp); N=normalize(N); float sd=max(dot(N,uSun),0.);
        vec3 l=mix(uBou,uAmb,N.y*.5+.5)+uSunC*sd+headlamp(vW)*max(.15,dot(N,normalize(vec3(-vW.x,1.2-vW.y,-vW.z)))); if(uLampP.z>0.) l+=uLamp.rgb*lampAt(vW,uBend.z)*(.3+.7*max(N.y,0.));
        vec3 o=c*l; if(sp>0.){ vec3 V=normalize(cameraPosition-vW), H=normalize(V+uSun); o+=uSunC*pow(max(dot(N,H),0.),60.)*sp; }
        gl_FragColor=vec4(fogit(o,1.),1.); }` });
}

/**
 * One terrain tile, to be repeated with scatter(tile, landMat(...), tiles(L)). Normals come from the height function, so tiles join without a seam.
 * o.h(x, s): height; must repeat in s every o.L metres (o.L divides 1200). x is signed (left is negative). o.xs: x positions from the road outwards, positive numbers.
 */
export function terrainTile(o) {
  const { h, L, side } = o, n = o.n ?? 25, xs = o.xs, P = [], N = [], I = [], e = .25;
  for (let j = 0; j <= n; j++) for (const x0 of xs) { const x = side * x0, s = j / n * L; P.push(x, h(x, s), -s); const dx = (h(x + e, s) - h(x - e, s)) / (2 * e), ds = (h(x, s + e) - h(x, s - e)) / (2 * e), l = Math.hypot(dx, 1, ds); N.push(-dx / l, 1 / l, ds / l); }
  const W = xs.length; for (let j = 0; j < n; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; side < 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const tiles = L => Array.from({ length: LOOP / L }, (_, i) => ({ s: i * L }));

/** JS value noise that repeats in s every `per` cells; for height functions. pnoise(x*f, s*f, L*f) with L*f a whole number. */
export function pnoise(x, y, per, seed = 0) {
  const H = (i, j) => { j = ((j % per) + per) % per; let t = Math.imul(i * 374761393 + j * 668265263 + seed * 69069, 1274126177); t = Math.imul(t ^ t >>> 13, 1103515245); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
  return (H(X, Y) * (1 - u) + H(X + 1, Y) * u) * (1 - v) + (H(X, Y + 1) * (1 - u) + H(X + 1, Y + 1) * u) * v;
}
export function pfbmJS(x, y, per, oct = 5, seed = 0) { let a = .5, s = 0; for (let i = 0; i < oct; i++) { s += a * pnoise(x, y, per, seed + i); x *= 2; y *= 2; per *= 2; a *= .5; } return s; }

/** Leaf, blossom and grass cards for geometry from town.js cardGeo (4 cells side by side in one atlas). Sways in the wind, light shines through. */
export function leafMat(tex, o = {}) {
  const behind = o.behind ?? 25;
  return new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...U, uWrap: { value: new T.Vector2(LOOP, behind) }, uFade: fadeOf(behind, o.fade), t: { value: tex }, uAmb: { value: new T.Color().setRGB(...(o.amb || [.55, .6, .66])) }, uHead: { value: o.head || 0 }, sway: { value: o.sway ?? .035 }, thru: { value: o.through ?? .45 } },
    vertexShader: `attribute float sh; attribute vec3 iC; varying vec2 v; varying vec3 n,vW,vT; varying float s; uniform float uTime,sway; ${FOGV} ${BEND} void main(){ v=uv; s=sh; vT=iC; n=normalize(mat3(instanceMatrix)*normal); vec4 p=instanceMatrix*vec4(position,1.); float w=max(0.,p.y-instanceMatrix[3].y); p.x+=sin(uTime*1.7+p.z*.4+p.y)*sway*w; p=bendW(modelMatrix*p,instanceMatrix[3].z); float bd=max(0.,-p.z); vW=p.xyz-vec3(uBend.x*bd*bd,uBend.y*bd*bd,0.); p=viewMatrix*p; fd=-p.z; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec2 v; varying vec3 n,vW,vT; varying float s; ${FOGF} uniform vec4 uBend; uniform sampler2D t; uniform vec3 uAmb,uSun,uSunC; uniform float thru; ${PNOISE} ${FADE} ${HEAD} ${LAMP}
      void main(){ vec4 c=texture2D(t,v); if((c.a-.4)/max(fwidth(c.a),.0001)+.5<.5) discard; farFade(fd); float d=dot(n,uSun); vec3 l=uAmb*(.55+.45*n.y)+uSunC*(max(d,0.)*.85+pow(max(-d,0.),2.)*thru)+headlamp(vW)*.7; if(uLampP.z>0.) l+=uLamp.rgb*lampAt(vW,uBend.z)*.5;
        gl_FragColor=vec4(fogit(c.rgb*vT*l*s,1.),1.); }` });
}
/** Keep small things out of the road's mirror picture: cheaper, and nobody sees them there. */
export const small = (g, ...m) => m.forEach(o => { o.layers.set(2); g.add(o); });

/**
 * Keeps a finished map light on a phone: each small thing is only drawn while it is near enough to be seen. Call as `return trim(g)` at the end of build().
 * The bigger a thing is, the further it shows (its size in metres x `k`, and twice that where it cannot dissolve softly); big landmarks and ground always stay. Lists are refreshed a few times per 100 m, one mesh at a time.
 */
export function trim(g, k = 110, near = 230) {
  const uses = new Map(), L = [], S = 30; g.traverse(m => { if (m.isInstancedMesh) for (const x of [m.geometry, m.material]) uses.set(x, (uses.get(x) || 0) + 1); });
  g.traverse(m => {
    if (!m.isInstancedMesh || m.count < 14 || uses.get(m.geometry) > 1) return; const geo = m.geometry, n = m.count, M = m.instanceMatrix.array.slice(); if (!geo.boundingBox) geo.computeBoundingBox(); const b = geo.boundingBox; let size = 0, reach = 0;
    for (let i = 0; i < n; i++) { const c = a => Math.hypot(M[i * 16 + a], M[i * 16 + a + 1], M[i * 16 + a + 2]), sx = c(0), sy = c(4), sz = c(8), turned = Math.abs(M[i * 16 + 8]) > .5 * sz, w = (b.max.x - b.min.x) * sx, d = (b.max.z - b.min.z) * sz; size = Math.max(size, (b.max.y - b.min.y) * sy, turned ? d : w); reach = Math.max(reach, w, d); }
    const own = m.material, fade = uses.get(own) === 1 && /farFade\(/.test(own.fragmentShader || '') && own.uniforms.uFade, far = Math.max(near, size * k * (fade ? 1 : 2)), back = Math.max(60, reach + 40); if (far + back + S > LOOP) return; if (fade && fade.value.y > far) fade.value.set(far * .78, far);
    const at = Object.values(geo.attributes).filter(a => a.isInstancedBufferAttribute).map(a => ({ a, all: a.array.slice(), n: a.itemSize })); at.push({ a: m.instanceMatrix, all: M, n: 16 }); at.forEach(x => x.a.setUsage(T.DynamicDrawUsage)); L.push({ m, n, M, at, far, back, cell: NaN, off: L.length * 7.3 });
  });
  const up = g.updateMatrixWorld; g.updateMatrixWorld = function (f) {
    const s = U.uBend.value.z; for (const e of L) { const cell = Math.floor((s + e.off) / S); if (cell === e.cell) continue; e.cell = cell; let j = 0;
      for (let i = 0; i < e.n; i++) { let r = -e.M[i * 16 + 14] - s + e.back; r = (r % LOOP + LOOP) % LOOP - e.back; if (r > e.far + S) continue; for (const { a, all, n } of e.at) for (let q = 0; q < n; q++) a.array[j * n + q] = all[i * n + q]; j++; }
      e.m.count = j; for (const { a, n } of e.at) { a.clearUpdateRanges(); a.addUpdateRange(0, j * n); a.needsUpdate = true; } }
    up.call(this, f); };
  return g;
}
