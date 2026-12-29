// Surfboards: each is shaped the way a shaper would, from length, width, thickness, outline, rocker and tail, then glassed.
import * as T from 'three';
import { light, LIT } from './solid.js';
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
/** L length, W width, H thickness (m); nose/tail = width near each end as a share; wide = where it is widest (0 tail .. 1 nose); rn, rt = rocker (m); tailShape: squash, swallow, pin, round; fins */
export const SHAPES = {
  foam: { L: 2.44, W: .57, H: .085, nose: .78, tail: .72, wide: .52, rn: .12, rt: .05, tailShape: 'squash', fins: 3, pow: 2.6, base: 0xe9edf0, a: 0x1f8fc4, b: 0xf2c33c, design: 1, gloss: .55 },
  fish: { L: 1.75, W: .535, H: .064, nose: .74, tail: .76, wide: .56, rn: .10, rt: .045, tailShape: 'swallow', fins: 2, pow: 2.3, base: 0xf3e3b8, a: 0xd9502e, b: 0x1c5a6b, design: 2, gloss: .16 },
  short: { L: 1.86, W: .478, H: .060, nose: .60, tail: .74, wide: .50, rn: .135, rt: .058, tailShape: 'squash', fins: 3, pow: 2, base: 0xf4f5f2, a: 0x15181b, b: 0xe4382b, design: 3, gloss: .14 },
  step: { L: 2.03, W: .475, H: .066, nose: .56, tail: .62, wide: .52, rn: .15, rt: .065, tailShape: 'round', fins: 3, pow: 2, base: 0xf1f1ec, a: 0x0f6a63, b: 0xf0a22e, design: 4, gloss: .14 },
  gun: { L: 2.74, W: .515, H: .080, nose: .46, tail: .48, wide: .56, rn: .20, rt: .09, tailShape: 'pin', fins: 4, pow: 1.9, base: 0xf0ede2, a: 0xc6281f, b: 0x1b1b1d, design: 5, gloss: .12 },
  carbon: { L: 1.83, W: .482, H: .058, nose: .61, tail: .75, wide: .49, rn: .14, rt: .06, tailShape: 'squash', fins: 4, pow: 2, base: 0x15171a, a: 0x35e0c0, b: 0xf5f5f5, design: 6, gloss: .1 },
};
export const half = (S, t) => { // half width at t (0 tail .. 1 nose)
  const w = S.wide, W = S.W / 2; if (t >= w) { const q = (t - w) / (1 - w); return W * Math.max(0, 1 - q ** (2.1 + (S.nose - .5) * 4)) ** (.62 - (S.nose - .5) * .35); } const q = (w - t) / w, e = S.tailShape === 'pin' || S.tailShape === 'round' ? Math.sqrt(Math.max(0, 1 - q ** 14)) : 1; return W * (1 - (1 - S.tail * .78) * q ** 2.5) * (S.tailShape === 'pin' ? Math.max(0, 1 - q ** 5) ** .55 : S.tailShape === 'round' ? Math.max(0, 1 - q ** 9) ** .5 : 1) * e; };
export const rocker = (S, t) => S.rn * Math.max(0, (t - .42) / .58) ** 2.7 + S.rt * Math.max(0, (.40 - t) / .40) ** 2.3;
export class Board {
  constructor(sky, kind) { this.S = SHAPES[kind] || SHAPES.foam; const S = this.S, P = [], N = 54, K = 26, I = [], B = [], back = t => S.tailShape === 'swallow' ? t : t;
    // stations from tail to nose; each ring runs over the deck and back under the hull. Local space: +z nose, +y up, +x the board's left
    for (let i = 0; i <= N; i++) { let t = i / N; t = t < .12 ? t * t / .12 * .5 + t * .5 : t > .9 ? 1 - ((1 - t) ** 2 / .1 * .5 + (1 - t) * .5) : t; const w = Math.max(.0015, half(S, t)), th = S.H * (.30 + .70 * Math.sin(Math.PI * cl(.09 + t * .84, 0, 1)) ** .75) * (t > .97 ? .55 + .45 * (1 - t) / .03 : 1), y = rocker(S, t), z = (t - .5) * S.L; for (let k = 0; k <= K; k++) { const a = k / K * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), x = w * Math.sign(c) * Math.abs(c) ** .82, up = s > 0, h = up ? th * .66 * Math.abs(s) ** (.62) * (1 - .12 * (x / S.W * 2) ** 2) : -th * .34 * Math.abs(s) ** .55; let zz = z; if (S.tailShape === 'swallow' && t < .1) zz += (1 - Math.min(1, Math.abs(x) / (w * .62))) * .12 * (1 - t / .1); P.push(x, y + h + th * .34, zz); B.push(x / (S.W / 2), t, up ? 1 : 0); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + 1, c = a + K + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const cap = (i, f) => { const o = i * (K + 1); for (let k = 1; k < K - 1; k++) f ? I.push(o, o + k + 1, o + k) : I.push(o, o + k, o + k + 1); }; cap(0, 1); cap(N, 0);
    const fin = (x, z, h, l, toe, cant) => { const o = P.length / 3, n = 7, y0 = rocker(S, cl(z / S.L + .5, 0, 1)) + .004; for (let i = 0; i <= n; i++) { const v = i / n, c = l * (1 - v) ** .55 * (1 - .15 * v), sw = l * .75 * v ** 1.5; for (const [q, e] of [[.5, 0], [0, .004 * (1 - v)], [-.5, 0], [0, -.004 * (1 - v)]]) { const zz = z - sw + c * q; P.push(x + e + cant * v * h * Math.sign(x) + toe * (zz - z) * Math.sign(x), y0 - v * h, zz); B.push(9, 0, 0); } } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = o + i * 4 + k, b = o + i * 4 + (k + 1) % 4, c = a + 4, d = b + 4; I.push(a, b, c, b, d, c); } };
    const L = S.L; if (S.fins === 2) for (const s of [1, -1]) fin(s * S.W * .30, -L / 2 + .20, .13, .13, .03, .05); else { for (const s of [1, -1]) fin(s * S.W * .34, -L / 2 + .29, .112, .11, .06, .1); if (S.fins === 3) fin(.0001, -L / 2 + .10, .112, .11, 0, 0); else for (const s of [1, -1]) fin(s * S.W * .22, -L / 2 + .17, .10, .10, .03, .08); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('bd', new T.Float32BufferAttribute(B, 3)); g.setIndex(I); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i <= N; i++) { const a = i * (K + 1), b = a + K, x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; nn.setXYZ(a, x / l, y / l, z / l); nn.setXYZ(b, x / l, y / l, z / l); }
    this.u = { ...light(sky), cB: { value: new T.Color(S.base) }, cA: { value: new T.Color(S.a) }, cC: { value: new T.Color(S.b) }, uD: { value: S.design }, uG: { value: S.gloss } };
    this.mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: this.u, vertexShader: 'attribute vec3 bd; varying vec3 vN,vP,vB; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=mat3(modelMatrix)*normal; vB=bd; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `varying vec3 vN,vP,vB; uniform vec3 cB,cA,cC; uniform float uD,uG; ${LIT}
      float b(float a,float w){ float f=fwidth(a)+1e-4; return smoothstep(w+f,w-f,abs(a)); } float st(float e,float x){ float f=fwidth(x)+1e-4; return smoothstep(e-f,e+f,x); }
      void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); if(!gl_FrontFacing) N=-N; float x=vB.x,t=vB.y,top=vB.z,ax=abs(x); vec3 c=cB; float ro=uG;
        if(vB.x>5.){ c=mix(cA,vec3(.04),.35); ro=.25; } else {
        if(uD<1.5){ c=mix(c,cA,top*st(.62,ax)); c=mix(c,cC,top*b(t-.80,.018)); c=mix(c,cA,1.-top); }
        else if(uD<2.5){ c=mix(c,cA,st(.0,t-.78+ax*.10)); c=mix(c,cC,b(t-.755+ax*.10,.008)); c=mix(c,cC,top*b(x,.012)); c=mix(c,cA,(1.-top)*.9); }
        else if(uD<3.5){ c=mix(c,cC,top*b(ax-.34-(t-.5)*.25,.030)*st(.36,t)*st(-.93,-t)); c=mix(c,cA,top*b(ax-.44-(t-.5)*.25,.012)*st(.36,t)*st(-.93,-t)); }
        else if(uD<4.5){ c=mix(c,cA,st(0.,.30-t+ax*.12)); c=mix(c,cC,b(t-.315-ax*.12,.010)); c=mix(c,cA,st(0.,t-.90)); }
        else if(uD<5.5){ c=mix(c,cA,st(.50,ax+abs(t-.5)*.30)); c=mix(c,cC,b(ax+abs(t-.5)*.30-.50,.022)); }
        else { vec2 q=vec2(x*26.,t*170.); float w=step(.5,fract((floor(q.x)+floor(q.y))*.5)); c*=.75+.6*w; c=mix(c,cA,top*b(x-(t-.5)*.9,.030)); }
        if(uD>1.5&&uD<5.5) c=mix(c,vec3(.36,.22,.12),b(x,.009)*.75);
        if(top>.5&&t<.19&&ax<.72&&uD>1.5){ float g=step(.18,fract(x*13.))*step(.18,fract(t*74.)); c=mix(vec3(.02),vec3(.055),g); ro=.8; } // grip pad under the back foot
        else if(top>.5&&t>.2&&t<.75){ float n=fract(sin(dot(floor(vB.xy*vec2(38.,130.)),vec2(12.9,78.2)))*43758.5); c=mix(c,c*.93+.04,step(.55,n)*.7); ro=mix(ro,.5,step(.55,n)*.6); } } // wax
        vec3 o=lit(c,N,V,ro,.045,1.,0.); o+=c*uTeal*sunC*uSv*(1.-top)*.05; gl_FragColor=vec4(safe(o),1.); }` });
    this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; }
  dispose() { this.mesh.geometry.dispose(); this.mat.dispose(); }
}
