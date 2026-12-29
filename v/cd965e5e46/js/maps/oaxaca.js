// Oaxaca: coastal highway at sunset.
import { T, U, LOOP, BEND, LAMP, uber, Geo, scatter, rng, asphalt, canvasTex, NOISE, FOGV, FOGF, SKYH, wrapU, INST, towers, signs, range, JP, roadSign, HALF, LANES } from '../maps.js';
import { HOUSES, plants, boulder, lowHouse } from '../town.js';

// ---------- OAXACA: coastal highway at sunset ----------
function oaxaca() {
  const R = rng(5), g = new T.Group(), add = (...a) => g.add(...a), mat = (o = {}) => uber({ wrap: 1, ...o });
  // hillside: 400 m tile, seamless
  const hN = (x, s) => { const a = s / 400 * Math.PI * 2, k = Math.max(0, x - 11); const n = Math.sin(a * 2 + x * .05) * .5 + Math.sin(a * 5 + x * .13 + 1) * .3 + Math.sin(a * 11 + x * .29) * .16 + Math.sin(a * 23 - x * .5) * .07; return Math.min(k * .5, 5 + k * .06) * (.75 + n * .55) + (k * k * .0016 / (1 + k * .009)) * (1 + n * .5 + .16 * Math.sin(a * 17 + x * .11) + .1 * Math.sin(a * 31 - x * .17) + .07 * Math.sin(a * 53 + x * .3)); };
  const hill = (side) => { const xs = [8.5, 9.5, 11, 13, 15, 18, 22, 27, 34, 44, 56, 68, 82, 98, 116, 136, 158, 182, 208, 240], N = 100, G = new Geo(), pos = [], col = [], idx = [], c = new T.Color();
    const Y = (x, s) => side < 0 ? hN(x, s) : -Math.max(0, x - 9.2) * .55 - .1 + Math.sin(s / 400 * 6.283 * 9 + x) * .3;
    const X = side < 0 ? xs : [8.4, 9.2, 11, 14, 18, 24, 32, 42, 52];
    for (let j = 0; j <= N; j++) for (const x of X) { const s = j * 4, jx = 0; pos.push(side * (x + jx), Y(x, s), -s); }
    const W = X.length; for (let j = 0; j < N; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, d = a + W, e = d + 1; side < 0 ? idx.push(a, d, b, b, d, e) : idx.push(a, b, d, b, e, d); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals();
    const nn = q.attributes.normal; for (let i = 0; i < W; i++) { const e = N * W + i, v = new T.Vector3(nn.getX(i) + nn.getX(e), nn.getY(i) + nn.getY(e), nn.getZ(i) + nn.getZ(e)).normalize(); nn.setXYZ(i, v.x, v.y, v.z); nn.setXYZ(e, v.x, v.y, v.z); } // seamless tiles
    G.add(q, { r: .96, p: 3 }); if (side > 0) for (let i = 0; i < G.p.length; i += 3) if (G.p[i + 1] < -11) { c.set(0xd9b98a).toArray(G.c, i); G.m[i / 3 * 4] = 1; } return G.done(); };
  add(scatter(hill(-1), mat({ behind: 430 }), [0, 400, 800].map(s => ({ s })))); add(scatter(hill(1), mat({ behind: 430 }), [0, 400, 800].map(s => ({ s }))));
  // ocean
  const og = new T.PlaneGeometry(1400, 2400, 30, 80); og.rotateX(-Math.PI / 2); og.translate(700 + 26, -14, -1050);
  const om = new T.ShaderMaterial({ uniforms: { ...U, uWrap: { value: new T.Vector2() } }, vertexShader: `varying vec3 w; ${FOGV} ${BEND} void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; p=viewMatrix*bendW(p,0.); fd=-p.z; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying vec3 w; ${FOGF} ${NOISE} uniform float uTime; uniform vec3 uSun,uSunC; uniform vec4 uBend; void main(){ float s=uBend.z-w.z, sh=w.x-34.; float dist=length(w.xz); vec2 p=vec2(w.x,s);
      float a=1./(1.+dist*.006); vec2 n=vec2(vn(p*.35+uTime*.9)-vn(p*.35+vec2(.7,0.)+uTime*.9)+(vn(p*1.3-uTime*1.4)-.5)*.6,vn(p*.3+vec2(0.,uTime))-vn(p*.3+vec2(0.,.8+uTime))+(vn(p*1.1+uTime)-.5)*.6)*a; vec3 N=normalize(vec3(n.x*.9,1.,n.y*.9)), V=normalize(cameraPosition-w);
      float F=.03+.97*pow(1.-max(dot(N,V),0.),4.); vec3 deep=mix(vec3(.02,.13,.15),vec3(.012,.045,.085),smoothstep(0.,120.,sh)); vec3 R=reflect(-V,N); vec3 sky=mix(vec3(1.15,.5,.24),vec3(.2,.2,.42),smoothstep(0.,.5,R.y)); sky+=vec3(1.2,.5,.15)*pow(max(dot(normalize(vec3(R.x,.1,R.z)),uSun),0.),6.);
      vec3 c=mix(deep,sky,F*.85); float g=pow(max(dot(N,normalize(V+uSun)),0.),420.); c+=vec3(9.,4.6,1.6)*g; float gl=pow(max(dot(reflect(-V,normalize(N+vec3(0.,1.5,0.))),uSun),0.),60.); c+=vec3(1.6,.7,.25)*gl*step(.6,vn(p*2.2+uTime*2.));
      float wv=sin(sh*.42+uTime*.9+vn(p*.05)*7.); float foam=smoothstep(.86,1.,wv)*smoothstep(46.,2.,sh)*(.4+.6*vn(p*1.6))+smoothstep(5.,0.,sh+sin(s*.12+uTime*.6)*2.)*(.55+.45*vn(p*2.)); c=mix(c,vec3(1.1,.82,.68),clamp(foam,0.,.9)); gl_FragColor=vec4(fogit(c,1.),1.); }` });
  const oc = new T.Mesh(og, om); oc.frustumCulled = false; add(oc);
  // guard rail
  let G = new Geo(); const ST = { c: 0xa7a9a8, r: .42, m: .7 }; G.box(.05, .13, 10, 0, .72, 0, ST).box(.05, .13, 10, 0, .54, 0, ST).box(.03, .1, 10, .04, .63, 0, ST); for (const z of [-3.3, 0, 3.3]) G.box(.12, .8, .16, .1, .4, z, { c: 0x6e6a64, r: .8 }); G.box(.03, .09, .09, -.05, .85, 0, { c: 0xffb03a, e: 1.6 });
  add(scatter(G.done(), mat({ far: 600 }), range(120, i => ({ x: 8.5, s: i * 10 }))));
  const clearOf = (x, s) => s > 292 && s < 568 && x < 21, placeL = (n, lo, hi, f) => range(n, () => { let x, s; do { x = lo + R() ** 1.5 * (hi - lo); s = R() * LOOP; } while (clearOf(x, s)); return { x: -x, y: hN(x, s % 400) - .15, s, ry: R() * 6.28, ...f() }; });
  const town = s => s > 300 && s < 560;
  // palms, flowering shrubs, scrub and dry grass
  const small = (...o) => o.forEach(m => { m.layers.set(2); add(m); }), PL = plants(), at = (n, a, b) => range(n, () => { const x = a + R() * (b - a); return { x, y: -(x - 9.2) * .55 - .4, s: R() * LOOP, ry: R() * 6.28, sc: .8 + R() * .55 }; }), pm = [...at(46, 11, 23), ...placeL(26, 11, 24, () => ({ sc: .75 + R() * .5 }))];
  PL.mat.uniforms.uFar.value = 320; // plants further than this are below a pixel or lost in the haze
  add(scatter(PL.trunk(), mat({ far: 520 }), pm), scatter(PL.palm(), PL.mat, pm), scatter(PL.bougain(), PL.mat, placeL(70, 9.9, 24, () => ({ sc: .8 + R() * 1 })))); small(scatter(PL.shrub(), PL.mat, [...placeL(420, 9.8, 75, () => ({ sc: .6 + R() * 1.3 })), ...at(60, 9.6, 20)]), scatter(PL.grass(), PL.mat, [...placeL(900, 9.1, 34, () => ({ sc: .6 + R() * .8 })), ...range(420, () => ({ x: 8.9 + R() * 1.6, y: -.15, s: R() * LOOP, ry: R() * 6.28, sc: .5 + R() * .6 }))]));
  // organ-pipe cactus, agave, bougainvillea, boulders
  G = new Geo(); const CA = { c: 0x4f6b34, r: .85 }; for (let k = 0; k < 9; k++) { const a = k * 2.4, r = .16 + k * .07, h = 3.6 - k * .22; G.tube([[0, .2, 0], [Math.cos(a) * r * 1.8, .7, Math.sin(a) * r * 1.8], [Math.cos(a) * r * 2.2, h, Math.sin(a) * r * 2.2]], .13, k % 2 ? CA : { c: 0x627d3e, r: .85 }, 8, 7); G.ball(Math.cos(a) * r * 2.2, h, Math.sin(a) * r * 2.2, .13, .16, .13, CA, 6); }
  small(scatter(G.done(), mat(), placeL(110, 11.5, 60, () => ({ sc: .7 + R() * 1 }))));
  G = new Geo(); for (let k = 0; k < 18; k++) { const a = k * 2.4, t = .3 + (k % 6) * .17; G.add(new T.ConeGeometry(.12, 1.25, 4), { c: k % 2 ? 0x6d8f86 : 0x86a596, r: .6 }, new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeRotationZ(-t)).multiply(new T.Matrix4().makeTranslation(0, .62, 0))); }
  small(scatter(G.done(), mat(), [...placeL(170, 9.7, 40, () => ({ sc: .6 + R() * .8 })), ...range(60, () => ({ x: 9.3 + R(), y: -.2, s: R() * LOOP, ry: R() * 6, sc: .5 + R() * .4 }))]));
  small(scatter(boulder(), mat(), [...placeL(90, 10.8, 70, () => ({ sc: .35 + R() ** 3 * 3 })), ...range(26, () => ({ x: 44 + R() * 60, y: -14, s: R() * LOOP, ry: R() * 6, sx: 2 + R() * 6, sy: 2 + R() ** 2 * 15, sz: 2 + R() * 6 }))]));
  // painted houses: four façades, eight limewash colours
  const COL = [0xb8604a, 0x4a8792, 0xcfa355, 0xa85a70, 0x6a8f72, 0xd3c6a8, 0x737ba0, 0xc4815a], lots = HOUSES.map(() => []), SG = []; let hs = 300;
  for (let i = 0; hs < 556; i++) { const k = [0, 1, 3, 2, 1, 0, 2, 3][i % 8], w = HOUSES[k].w, s = hs + w / 2, x = -13.3 - (i % 3) * .25; lots[k].push({ x, y: .05, s, c: COL[(i * 3 + 1) % 8] }); if (k === 3 || k === 0) SG.push({ k: i % 8, x: x + 3.06, y: k === 3 ? 3.72 : 3.45, s: k === 3 ? s + 1.6 : s - 2.9, sx: 2.6, sy: .65, ry: Math.PI / 2 }); hs += w + .12; }
  for (let i = 0; i < 26; i++) { const x = 27 + R() * 26, s = 300 + R() * 260; lots[i % 2 ? 0 : 3].push({ x: -x, y: hN(x, s % 400) + .3, s, c: COL[(i * 3) % 8], ry: (R() - .5) * .3 }); }
  // houses: full detail within 160 m, a light version (about a tenth of the triangles) beyond it
  HOUSES.forEach((h, i) => { const hi = scatter(h.g(), mat({ far: 650 }), lots[i]), lo = scatter(lowHouse(h), mat({ far: 650 }), lots[i]); hi.userData.cull.near = 160; lo.userData.cull.min = 160; add(hi, lo); });
  const shop = (t, bg, fg) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(9, 9, w - 18, h - 18); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${Math.min(h * .56, w * 1.5 / t.length)}px "Saira Semi Condensed","Arial Narrow",Arial,sans-serif`; x.fillText(t, w / 2, h / 2 + 3); x.globalAlpha = .16; for (let i = 0; i < 160; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect((i * 97) % w, (i * 53) % h, 6, 2); } x.globalAlpha = 1; };
  add(signs([shop('ABARROTES', '#f1e4c8', '#a32a1f'), shop('MEZCAL', '#1f3b36', '#f0d79a'), shop('PANADERÍA', '#e9c25a', '#5a2a17'), shop('CAFÉ', '#5a2f1c', '#f3e6cf'), shop('FARMACIA', '#f3f1ea', '#1f7a4a'), shop('TACOS', '#c93b26', '#ffe9a8'), shop('ARTESANÍAS', '#1f6f86', '#fbe7c0'), shop('HOTEL MAR', '#f6efe0', '#1c4d78')], 512, 128, SG, .62));
  G = new Geo(); G.box(1.35, .22, 10, 0, .0, 0, { c: 0x9a9186, r: .95 }).box(.16, .26, 10, .62, .0, 0, { c: 0xb5aa98, r: .95 }); for (let i = -4; i < 5; i++) G.box(1.3, .004, .02, 0, .112, i * 1.11, { c: 0x4a443c, r: 1 }); add(scatter(G.done(.1), mat(), range(26, i => ({ x: -9.55, s: 305 + i * 10 }))));
  G = new Geo(); for (const [x, y] of [[-9, 8.9], [-8.6, 8.9], [-9.4, 8.9], [-9, 7.6]]) { const P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([x, y - 1.1 * (1 - (t * 2 - 1) ** 2) * (y < 8 ? .6 : 1), -t * 19]); } G.tube(P, .014, { c: 0x0b0b0c, r: .8 }, 12, 4); } add(scatter(G.done(), mat({ behind: 45 }), range(12, i => ({ s: 308 + i * 19 }))));
  // church above the town
  G = new Geo(); const CH = { c: 0xd9b777, r: .92, p: 4 }, CR = { c: 0xa5502f, r: .85, p: 5 }, WT = { c: 0xe9dcc3, r: .9, p: 4 }; G.box(16, 16, 10, 0, 4, 0, CH).box(10, 12, 9, -10, 3, 0, CH); for (const z of [5.6, -5.6]) { G.box(4.6, 24, 4.6, 7, 6, z, CH).box(5.1, .5, 5.1, 7, 18, z, WT).box(5.1, .5, 5.1, 7, 12, z, WT).box(2.2, 3, 4.7, 7, 15, z, { c: 0x4a2d1c }).box(4.7, 3, 1.6, 7, 15, z, { c: 0xffb45a, e: 1.2 }).ball(7, 18.4, z, 2.1, 2.6, 2.1, CR).rod([7, 21, z], [7, 22.8, z], .09, WT).rod([7, 22.2, z - .5], [7, 22.2, z + .5], .07, WT); } G.plate([[-1.6, 0], [1.6, 0], [1.6, 3.2], [1.1, 4.3], [0, 4.8], [-1.1, 4.3], [-1.6, 3.2]], 8.35, .4, WT, { side: 1, bevel: .04, holes: [[[-1.2, .01], [1.2, .01], [1.2, 3.1], [.8, 4], [0, 4.35], [-.8, 4], [-1.2, 3.1]]] }); for (const z of [5.6, -5.6]) for (const y of [2, 7]) G.box(.3, 2.4, .5, 9.35, y, z - 1.7, WT).box(.3, 2.4, .5, 9.35, y, z + 1.7, WT).box(.12, 1.7, 1.1, 9.32, y, z, { c: 0x1c1410, r: .5 }); for (const z of [-3, 3]) G.rod([8.3, 0, z], [8.3, 9, z], .34, WT, .3, 14).box(.9, .4, .9, 8.3, 9.2, z, WT).box(.9, .4, .9, 8.3, .1, z, WT); G.box(.9, .5, 9, 8.2, 9.6, 0, WT).box(.7, .4, 9.6, 8.2, 12.1, 0, WT);
  G.ball(-9, 9, 0, 4.6, 5, 4.6, CR, 20).ball(8, 10, 0, .4, 1.5, 1.5, { c: 0xffb45a, e: 2 }).box(.5, 4.6, 2.8, 8, 2.6, 0, { c: 0x5a3520 });
  add(scatter(G.done(.3), mat({ behind: 40 }), [{ x: -42, y: hN(42, 30) + 1, s: 430, ry: -.45 }]));
  // papel picado strung over the road
  const cut = [0xff3d7f, 0xffb31a, 0x18b7a6, 0xff6a2b, 0x7b4fd6, 0x2f9fe0].map(c => '#' + c.toString(16).padStart(6, '0'));
  const flags = canvasTex(1024, 128, (x, w, h) => { for (let i = 0; i < 12; i++) { const a = i * w / 12 + 3, b = w / 12 - 6; x.fillStyle = cut[i % 6]; x.fillRect(a, 6, b, h - 26); for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(a + b * (k + .5) / 5, h - 20, b / 10, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 8; k++) { x.beginPath(); x.ellipse(a + b / 2 + Math.cos(k * .785) * 17, 48 + Math.sin(k * .785) * 17, 7, 4, k * .785, 0, 7); x.fill(); } x.beginPath(); x.arc(a + b / 2, 48, 6, 0, 7); x.fill(); for (let k = 0; k < 4; k++) x.fillRect(a + 9 + k * (b - 12) / 4, 86, 9, 7); x.globalCompositeOperation = 'source-over'; } x.fillStyle = '#ddd'; x.fillRect(0, 3, w, 4); });
  const fg = new T.PlaneGeometry(18.5, 1.35, 48, 3); const fm = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...wrapU(25), t: { value: flags } }, vertexShader: `varying vec2 v; uniform float uTime; ${FOGV} ${BEND} void main(){ v=uv; vec3 q=position; q.y-=1.5*(1.-pow(q.x/9.25,2.)); q.z+=sin(q.x*2.3+uTime*5.+instanceMatrix[3].z)*(1.-uv.y)*.35; vec4 p=instanceMatrix*vec4(q,1.); p=viewMatrix*bendW(modelMatrix*p,instanceMatrix[3].z); fd=-p.z; gl_Position=projectionMatrix*p; }`, fragmentShader: `varying vec2 v; uniform sampler2D t; ${FOGF} void main(){ vec4 c=texture2D(t,v); if(c.a<.5) discard; gl_FragColor=vec4(fogit(c.rgb*1.25,1.),1.); }` });
  add(scatter(fg, fm, range(13, i => ({ y: 8.3 + (i % 3) * .4, s: 308 + i * 19, ry: (i % 2 ? .05 : -.05) }))));
  G = new Geo(); G.rod([0, -.5, 0], [0, 9.4, 0], .1, { c: 0x4b3a2c, r: .9 }, .07).box(.9, .08, .08, 0, 8.9, 0, { c: 0x4b3a2c, r: .9 }).box(.24, .32, .24, -.5, 8.0, 0, { c: 0xffc477, e: 6 });
  add(scatter(G.done(), mat(), range(26, i => ({ x: i % 2 ? 9 : -9, s: 308 + (i >> 1) * 19, ry: i % 2 ? 0 : Math.PI }))));
  // road signs
  G = new Geo(); for (const x of [-1.6, 1.6]) G.rod([x, -.6, -.1], [x, 4, -.1], .06, ST); const ss = [90, 250, 640, 830, 1040]; add(scatter(G.done(), mat(), ss.map(s => ({ x: -11, s }))));
  const mx = (a, b) => (x, w, h) => { x.fillStyle = '#0a6b41'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f7faf5'; x.lineWidth = 7; x.beginPath(); x.roundRect(12, 12, w - 24, h - 24, 18); x.stroke(); x.fillStyle = '#fbfffb'; x.font = `700 ${h * .235}px "Helvetica Neue",Arial,sans-serif`; [a, b].forEach((r, i) => { x.textAlign = 'left'; x.fillText(r[0], 38, h * (.42 + i * .34), w * .66); x.textAlign = 'right'; x.fillText(r[1], w - 38, h * (.42 + i * .34)); }); };
  add(signs([mx(['Mazunte', '18'], ['Zipolite', '24']), mx(['Puerto Ángel', '31'], ['Huatulco', '74']), mx(['Pto. Escondido', '42'], ['Oaxaca', '260'])], 512, 256, ss.map((s, i) => ({ k: i % 3, x: -11, y: 3.6, s: s - .05, sx: 4.4, sy: 2.2 })), .85));
  return g;
}

export default {
  sky: SKYH + `
    vec2 sp=vec2(az-.42,el-.085); float sd=length(sp); float up=smoothstep(0.,1.1,el);
    c=mix(vec3(1.35,.52,.17),vec3(.62,.3,.36),smoothstep(0.,.32,el)); c=mix(c,vec3(.06,.14,.4),smoothstep(.1,.85,el)); c=mix(c,vec3(.33,.22,.42),(1.-exp(-abs(sp.x)*.55))*.75*(1.-up*.4));
    c+=vec3(1.5,.62,.16)*exp(-sd*3.2)*.9; c+=vec3(2.4,1.2,.4)*exp(-sd*14.);
    float cl=fbm(vec2(az*1.7+1.,el*9.-az*.4)+fbm(vec2(az*3.,el*12.))*.9); float cv=smoothstep(.46,.78,cl)*smoothstep(.03,.2,el);
    vec3 lit=mix(vec3(.3,.16,.3),vec3(1.9,.62,.3),exp(-sd*1.3)); lit+=vec3(1.6,.9,.45)*smoothstep(.5,.56,cl)*(1.-smoothstep(.56,.68,cl))*exp(-sd*1.6); c=mix(c,lit,cv*.85);
    float lr=sd/.044; c+=mix(vec3(26.,15.,6.),vec3(14.,5.,1.4),lr*lr)*smoothstep(.044,.038,sd)+vec3(3.,1.5,.5)*exp(-sd*38.);
    for(int k=0;k<3;k++){ float K=float(k); float side=smoothstep(.28-K*.06,-.55,az)+smoothstep(2.2,3.1,az); float h=(fbm(vec2(az*(3.+K*2.)+K*9.,K))*.42-.07)*side*(1.-K*.26); vec3 mc=mix(vec3(.5,.27,.33),vec3(.12,.085,.14),K*.5); mc=mix(mc,vec3(1.,.42,.2),exp(-sd*1.5)*.5); if(el<h) c=mc*(.85+.3*fbm(vec2(az*40.,el*60.))); }
    c=mix(c,vec3(1.05,.5,.27)*(.55+.6*exp(-abs(az-.42)*1.2)),exp(-el*34.)*.8); gl_FragColor=vec4(c,1.);}`,
  build: oaxaca,
  wet: .22, rain: 0, night: 0, fog: [.74, .4, .27], fogD: .00092, lamp: [1, .6, .3, 40], lampP: [9, 9, 0], start: 320, poles: [9, 19, 9.4, 0], polesS: [308, 536], amb: [.5, .45, .55], base: [.2, .19, .185], line2: [1, .92, .74], sunC: [2.5, 1.25, .55], sun: [.41, .19, -.9], hemi: [0x9b8bc4, 0xa86a48, 1.9], env: .8, expo: .74, sat: 1.0, tint: [1.02, 1, .97], lift: [.8, .3, .5], bloom: .1, low: [.62, .33, .25], beam: .12, traffic: ['pickup', 'sedan', 'truck', 'suv', 'pickup', 'van', 'bus', 'coupe'], paint: [0xf2efe6, 0xb3261c, 0x2a6f8f, 0xe0a32a, 0x7b8a7f, 0x20242a, 0x3f7a58]
};
