// Tokyo: elevated expressway, rain, midnight.
import { T, U, LOOP, BEND, LAMP, uber, Geo, scatter, rng, asphalt, canvasTex, NOISE, FOGV, FOGF, SKYH, wrapU, INST, towers, signs, range, JP, roadSign, HALF, LANES } from '../maps.js';
import { HOUSES, plants, boulder } from '../town.js';

// ---------- TOKYO: elevated expressway, rain, midnight ----------
function tokyo() {
  const R = rng(11), g = new T.Group(), add = (...a) => g.add(...a), mat = (o = {}) => uber({ wrap: 1, ...o });
  const CON = { c: 0x4a4d52, r: .75 }, STL = { c: 0x30343a, r: .45, m: .6 };
  // parapet with rail and amber reflectors
  let G = new Geo(); G.box(.35, .95, 10, 0, .47, 0, CON).box(.5, .12, 10, 0, .06, 0, CON).box(.1, .07, 10, -.02, 1.22, 0, STL); for (let i = -2; i < 3; i++) G.box(.07, .3, .1, 0, 1.08, i * 2, STL); G.box(.05, .09, .14, -.2, .72, 0, { c: 0xff8a1c, e: 5 }).box(.05, .09, .14, -.2, .72, 5, { c: 0xff8a1c, e: 5 });
  add(scatter(G.done(), mat(), range(240, i => ({ x: i % 2 ? 8.75 : -8.75, s: (i >> 1) * 10, ry: i % 2 ? 0 : Math.PI }))));
  // light canopy: curved glass wall with a tube of light along the top edge
  G = new Geo(); const pf = [[.1, 1], [.18, 2.4], [0, 3.8], [-.5, 5], [-1.3, 5.9]];
  for (let i = 0; i < 4; i++) { const [a, b] = [pf[i], pf[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); G.box(.05, l, 9.7, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, i % 2 ? { c: 0x10181d, r: .15, m: .5 } : { c: 0x1b2126, r: .4, m: .3 }, 0, 0, Math.atan2(-(b[0] - a[0]), b[1] - a[1])); }
  G.tube(pf.map(p => [p[0] + .12, p[1], 5]), .09, STL, 12, 6); G.rod([-1.34, 5.88, -5], [-1.34, 5.88, 5], .065, { e: 6, p: 1 }); G.rod([-.03, 3.8, -5], [-.03, 3.8, 5], .022, { e: 2, p: 1 });
  const can = []; for (let i = 0; i < 120; i++) { const s = i * 10; if ((s >= 80 && s < 420) || (s >= 640 && s < 1010)) for (const f of [0, 1]) can.push({ x: f ? 9.1 : -9.1, s, ry: f ? 0 : Math.PI, c: s < 420 ? 0x17c8ec : (f ? 0xff2a63 : 0x17c8ec) }); }
  add(scatter(G.done(), mat(), can));
  // sodium lamps
  G = new Geo(); G.rod([0, .8, 0], [0, 8.4, 0], .11, STL, .07).tube([[0, 8.3, 0], [-.25, 9.1, 0], [-1.2, 9.4, 0], [-2.1, 9.4, 0]], .05, STL).box(.95, .1, .34, -2.1, 9.36, 0, STL).box(.82, .05, .28, -2.1, 9.29, 0, { c: 0xffa94d, e: 13 });
  add(scatter(G.done(), mat(), range(60, i => ({ x: i % 2 ? 8.95 : -8.95, s: (i >> 1) * 40, ry: i % 2 ? 0 : Math.PI }))));
  // gantries and direction signs
  G = new Geo(); for (const x of [9, -9]) G.box(.34, 7.6, .34, x, 3.8, 0, STL); for (const y of [6.4, 7.5]) for (const z of [.35, -.35]) G.rod([-9, y, z], [9, y, z], .06, STL); for (let i = -9; i < 9; i++) G.rod([i, 6.4, .35], [i + 1, 7.5, .35], .035, STL); for (const x of [-4.4, 4.4]) G.box(2.2, .07, .2, x, 8.25, .9, { c: 0xe9f4ff, e: 1.5 });
  const gs = [60, 330, 560, 830, 1080]; add(scatter(G.done(), mat(), gs.map(s => ({ s }))));
  add(signs([roadSign('渋谷', 'Shibuya', '3km', '↖'), roadSign('新宿', 'Shinjuku', '6km', '↑'), roadSign('羽田空港', 'Haneda Airport', '14km', '↗'), roadSign('銀座', 'Ginza', '2km', '↖'), roadSign('横浜', 'Yokohama', '28km', '↑'), roadSign('レインボーブリッジ', 'Rainbow Bridge', '5km', '↗')], 512, 256, gs.flatMap((s, i) => [{ k: i % 6, x: -4.4, y: 6.9, s: s - .5, sx: 5, sy: 2.5 }, { k: (i + 3) % 6, x: 4.4, y: 6.9, s: s - .5, sx: 5, sy: 2.5 }]), 1.05));
  // crossing expressway deck
  G = new Geo(); G.box(120, 1.6, 11, 0, 13.4, 0, CON).box(120, 1, .3, 0, 14.6, 5.4, CON).box(120, .2, .1, 0, 12.8, 5.6, { c: 0x17c8ec, e: 5 }); for (const x of [-13, 13]) G.box(2.2, 34, 3, x, -3, 0, CON); for (let x = -50; x < 51; x += 10) G.box(.3, .1, .1, x, 15.1, 5.4, { c: 0xffb060, e: 5 });
  add(scatter(G.done(), mat(), [{ s: 500, ry: .1 }, { s: 1130, ry: -.12 }]));
  // city
  const B = [], S = []; const wall = [0, 0];
  for (let i = 0; i < 330; i++) { const f = i % 2 ? 1 : -1, near = i < 150, s = near ? (i >> 1) * 16 + R() * 5 : R() * LOOP, d = near ? 17 + R() * 9 : 40 + R() * 150, sx = 11 + R() * 14, sz = near ? 10 + R() * 5 : 14 + R() * 18, tall = R() ** 2, H = (near ? 26 + tall * 52 : 40 + tall * 120), y = -16;
    B.push({ x: f * (d + sx / 2), y, s, sx, sy: H, sz, c: (R() * 0xffffff) | 0 });
    if (near && R() < .82) { const vert = R() < .68, h = vert ? 6 + R() * 7 : 2.4 + R() * 1.6, w = vert ? h * .25 : h * 2, top = Math.min(H + y - 1, 7 + R() * 17); S.push({ v: vert, k: Math.floor(R() * 8), x: f * (d - w / 2 - .3), y: top - h / 2, s: s - sz / 2 - .2, sx: w, sy: h }); if (R() < .5) S.push({ v: false, k: Math.floor(R() * 8), x: f * (d + sx * .45), y: Math.min(H + y - 3, 4 + R() * 14), s: s - sz / 2 - .2, sx: 6.4, sy: 3.2 }); } }
  add(towers(B, 1.25));
  const P = ['#ff2d62', '#18d4ff', '#ffd23c', '#ff6a1a', '#3dffb0', '#f4f7ff', '#ff3bd0', '#5a8cff'];
  const V = ['ラーメン', 'カラオケ', '居酒屋', '喫茶店', 'ホテル', '薬局', '寿司', '酒場'], H = ['24時間', 'BAR 夜風', 'ゲーム', 'COFFEE', '焼肉', 'サウナ', 'RECORDS', '本屋'];
  const tube = (x, t, a, b, c, px) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${px}px ${JP}`; x.shadowColor = c; x.shadowBlur = px * .3; x.fillStyle = c; x.fillText(t, a, b); x.shadowBlur = 0; x.fillStyle = '#fff'; x.globalAlpha = .55; x.fillText(t, a, b); x.globalAlpha = 1; };
  add(signs(V.map((t, i) => (x, w, h) => { const c = P[i], fill = i % 3 === 1; x.fillStyle = fill ? c : '#07080c'; x.fillRect(0, 0, w, h); x.strokeStyle = c; x.lineWidth = 8; x.strokeRect(9, 9, w - 18, h - 18); [...t].forEach((q, j) => { const st = (h - 40) / t.length; if (fill) { x.fillStyle = '#0a0a0e'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${Math.min(w * .7, st * .8)}px ${JP}`; x.fillText(q === 'ー' ? '｜' : q, w / 2, 20 + st * (j + .5)); } else tube(x, q === 'ー' ? '｜' : q, w / 2, 20 + st * (j + .5), c, Math.min(w * .7, st * .8)); }); }), 128, 512, S.filter(o => o.v), 2.6));
  add(signs(H.map((t, i) => (x, w, h) => { const c = P[(i * 3 + 1) % 8]; x.fillStyle = '#08090d'; x.fillRect(0, 0, w, h); x.strokeStyle = c; x.lineWidth = 7; x.beginPath(); x.roundRect(10, 10, w - 20, h - 20, 22); x.stroke(); tube(x, t, w / 2, h / 2 + 4, c, Math.min(h * .52, w * .8 / t.length * 1.25)); }), 256, 128, S.filter(o => !o.v), 2.6));
  // broadcast tower, lit from below
  G = new Geo(); const tw = y => 15 * (1 - y / 135) ** 2.1 + .7, OR = { c: 0xff5a1c, e: 1.15, r: .6 };
  for (let y = 0; y < 128; y += 8) { const a = tw(y), b = tw(y + 8); for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { G.rod([p * a, y, q * a], [p * b, y + 8, q * b], .42, OR, .38, 5); const [p2, q2] = [q, -p]; G.rod([p * a, y, q * a], [p2 * b, y + 8, q2 * b], .2, OR, .2, 4); G.rod([p * b, y + 8, q * b], [p2 * b, y + 8, q2 * b], .24, OR, .24, 4); } }
  G.box(9, 3.6, 9, 0, 64, 0, { c: 0xfff0d8, e: 2.2 }).box(4, 2.6, 4, 0, 102, 0, { c: 0xfff0d8, e: 2.2 }).rod([0, 126, 0], [0, 152, 0], .4, { c: 0xffffff, e: 1.5 });
  add(scatter(G.done(), mat({ behind: 60 }), [{ x: -96, y: -16, s: 760 }]));
  return g;
}

export default {
  sky: SKYH + `
    float cl=fbm(vec2(az*2.2+3.,el*7.)+fbm(vec2(az*4.,el*9.))*.8);
    c=mix(vec3(.026,.036,.06),vec3(.004,.006,.013),smoothstep(0.,.9,el)); c+=vec3(.07,.055,.075)*exp(-el*6.)*(.6+cl); c+=vec3(.028,.036,.05)*smoothstep(.42,.8,cl)*exp(-el*1.4);
    for(int k=0;k<4;k++){ float K=float(k), n=70.+K*34.; float a=az*n/6.28318*4.+K*13.7; float id=floor(a); float r=h1(id+K*51.); float cen=.35+.65*pow(max(0.,cos(az*1.-.12+K*.1)),3.);
      float h=(.03+.24*pow(r,2.6)*cen)*(1.15-K*.12); float f=fract(a); float wd=.12*h1(id*3.1); float in_=step(wd,f)*step(f,1.-wd);
      if(el<h&&in_>0.){ vec2 w=vec2(floor(f*(7.+5.*r)),floor(el*(210.+90.*r))); float on=step(.62+.2*h1(id*7.),h2(w+id*17.)); vec3 wc=mix(vec3(1.,.72,.42),vec3(.62,.82,1.),step(.5,h1(id*9.+K)));
        vec2 g=vec2(fract(f*(7.+5.*r)),fract(el*(210.+90.*r))); float px=step(.18,g.x)*step(g.x,.82)*step(.25,g.y)*step(g.y,.8);
        float haze=.3+K*.2; c=mix(vec3(.007,.009,.015),vec3(.05,.045,.065),(1.-haze)*exp(-el*9.)); c+=wc*on*px*(.25+.7*h2(w*3.+id))*haze; c+=vec3(1.,.08,.05)*2.*step(h-.0045,el)*step(.47,f)*step(f,.53)*haze; c+=mix(vec3(1.,.12,.4),vec3(.05,.7,1.),r)*step(.86,h1(id*5.+K))*step(h*.72,el)*step(el,h*.8)*haze*1.6; } }
    c+=vec3(.05,.04,.055)*exp(-el*22.); gl_FragColor=vec4(c,1.);}`,
  build: tokyo,
  wet: 1, rain: 1, night: 1, fog: [.03, .031, .045], fogD: .0021, lamp: [1, .56, .24, 40], lampP: [6.9, 9.2, 1.5], amb: [.05, .06, .085], base: [.11, .112, .118], line2: [.72, .72, .7], sunC: [0, 0, 0], sun: [.2, .5, -1], hemi: [0x3b5470, 0x17120f, .9], env: 1.6, expo: 1.25, sat: 1.12, tint: [1, .985, 1.03], lift: [.2, .5, .9], bloom: .16, low: [.03, .031, .045], beam: 1, traffic: ['sedan', 'taxi', 'van', 'neonTruck', 'coupe', 'suv', 'bus', 'taxi'], paint: [0x15171b, 0xd8dadd, 0x7d848c, 0x9b1420, 0x15306b, 0xf0f0ee, 0x24413a]
};
