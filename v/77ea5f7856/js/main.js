import * as T from 'three';
import { U, LOOP, uber, scatter, Geo, cullWrapped } from './core.js';
import { Pipeline } from './post.js';
import { MAPS, LIST, loadMap, LANES, HALF, makeRoad, makeDome, makeRain, bakeSky } from './maps.js';
import { TYPES, wheelGeo } from './vehicles.js';
import { BIKES, drawDash } from './bikes.js';
import { buildBike } from './bikemodel.js';
import { S, save, connect, stats, cfgOf, level } from './save.js';
import { startAudio, sound, whoosh, thud, ping, muffle, scrape } from './audio.js';
import { initUI, ui } from './ui.js';
import { layout, size, pt, view } from './screen.js';
import { tilt, useTilt, startTilt } from './tilt.js';

const $ = i => document.getElementById(i), cv = $('gl'), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
let R; try { R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); } catch { $('load').textContent = 'This phone or browser could not start 3D graphics.'; throw 0; }
R.info.autoReset = true; R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.debug.checkShaderErrors = location.hostname === 'localhost';
const P = new Pipeline(R), scene = new T.Scene(), root = new T.Group(), cam = new T.PerspectiveCamera(70, 1, .06, 1700); scene.add(root);
const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight(), head = new T.SpotLight(0xfff0dc, 260, 70, .42, .8, 1.6); [hemi, sun, head].forEach(l => l.layers.enableAll()); scene.add(hemi, sun, sun.target, head, head.target);
const road = makeRoad(), rain = makeRain(); root.add(road, rain);
// sparks when the bike slides on its side: drawn crisp on top, glowing through the bloom
const SPK = 140, spk = { p: new Float32Array(SPK * 3), v: new Float32Array(SPK * 3), l: new Float32Array(SPK), n: 0 }, spkG = new T.BufferGeometry();
spkG.setAttribute('position', new T.BufferAttribute(spk.p, 3)); spkG.setAttribute('life', new T.BufferAttribute(spk.l, 1));
const sparks = new T.Points(spkG, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute float life; varying float L; void main(){ L=life; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(26./-p.z,1.,9.)*(.4+L); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float L; void main(){ vec2 q=gl_PointCoord-.5; float a=smoothstep(.5,.1,length(q))*L; if(a<.01) discard; gl_FragColor=vec4(vec3(4.,1.9,.6)*a,a); }' }));
sparks.frustumCulled = false; sparks.layers.set(1); scene.add(sparks);
function crashStart() { G.mode = 'crash'; G.crashT = 0; G.spin = 0; G.shake = .8; thud(); scrape(); muffle(1); inp.wheel = 0; ui.mode('crash'); }

// ---------- world ----------
let map, world, dome, sky, bike, pools = [], wheels, tmat;
function setMap(id) {
  map = MAPS[id]; G.s = map.start ?? 40; const u = road.material.uniforms, C = (t, a) => t.setRGB(...a);
  if (world) { root.remove(world, dome); world.traverse(o => { o.geometry?.dispose(); const m = o.material; if (m) { m.map?.dispose(); for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture) u.value.dispose(); m.dispose?.(); } }); sky.dispose(); pools.forEach(p => { root.remove(p.m); p.m.geometry.dispose(); }); root.remove(wheels); wheels.geometry.dispose(); }
  world = map.build(); sky = bakeSky(R, map.sky); dome = makeDome(sky.texture, map.low); root.add(world, dome);
  C(U.uFog.value, map.fog); U.uFogD.value = map.fogD; U.uLamp.value.set(...map.lamp); U.uLampP.value.set(...map.lampP); U.uSun.value.set(...map.sun).normalize(); C(U.uSunC.value, map.sunC);
  u.wet.value = map.wet; u.paint.value.set(map.edge ?? 1, map.dash ?? 1); u.rain.value = map.rain; C(u.amb.value, map.amb); C(u.line.value, map.line2); C(u.base.value, map.base); u.beam.value = map.beam; u.poles.value.set(...(map.poles || [0, 1, 0, 0])); u.polesS.value.set(...(map.polesS || [0, 0])); rain.visible = !!map.rain;
  scene.fog = new T.FogExp2(new T.Color().setRGB(...map.fog), map.fogD); hemi.color.set(map.hemi[0]); hemi.groundColor.set(map.hemi[1]); hemi.intensity = map.hemi[2];
  sun.color.setRGB(...map.sunC); sun.intensity = map.night ? 0 : 1.5; sun.position.copy(U.uSun.value).multiplyScalar(50); head.intensity = map.night ? 260 : 0;
  // reflections on paint and chrome come from this map's own sky
  const es = new T.Scene(), ed = makeDome(sky.texture, map.low); es.add(ed); for (const [x, y, z, w, c, k] of map.envLights ?? (map.night ? [[-9, 7, -8, 1, 0xff9a48, 14], [9, 7, 6, 1, 0xff9a48, 14], [-12, 5, 4, .4, 0x18c8f0, 12], [12, 5, -5, .4, 0xff2f66, 12]] : [])) { const o = new T.Mesh(new T.BoxGeometry(w, w, 14), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); o.position.set(x, y, z); es.add(o); }
  const mr = map.mirror || {}; U.uMirH.value.setRGB(...(mr.h || [.75, .42, .42])); U.uMirZ.value.setRGB(...(mr.z || [.14, .16, .38])); U.uMirL.value.setRGB(...(mr.land || [.22, .15, .09])); U.uMirC.value = mr.city ?? 1;
  const pm = new T.PMREMGenerator(R), e = pm.fromScene(es, .02, .1, 2000); scene.environment?.dispose(); scene.environment = e.texture; scene.environmentIntensity = map.env; pm.dispose();
  // traffic pools
  // each kind has a detailed version for cars near the rider and a light one for the rest; near cars get turning wheels
  tmat ||= uber({ env: 1.2, mark: 1 }); const kinds = [...new Set(map.traffic)], pool = (k, lod) => { const g = lod ? TYPES[k].g() : TYPES[k].lo(), m = scatter(g, tmat, Array.from({ length: 5 }, () => ({ s: 0 }))); m.instanceMatrix.setUsage(T.DynamicDrawUsage); g.attributes.iC.setUsage(T.DynamicDrawUsage); g.setAttribute('iL', new T.InstancedBufferAttribute(new Float32Array(10), 2).setUsage(T.DynamicDrawUsage)); m.count = 0; root.add(m); return { k, lod, m }; };
  pools = kinds.flatMap(k => [pool(k, 1), pool(k, 0)]); wheels = scatter(wheelGeo(1), tmat, Array.from({ length: 160 }, () => ({ s: 0 }))); wheels.instanceMatrix.setUsage(T.DynamicDrawUsage); wheels.count = 0; root.add(wheels);
  cars.length = 0; warm();
}
/** Compile every shader the ride can need (cars near and far, wheels, sparks) now, so nothing stalls mid-ride. */
function warm() { cullT = 0; const hid = [...pools.map(p => p.m), wheels, sparks].filter(o => !o.visible); hid.forEach(o => { o.visible = true; o.count = Math.max(o.count ?? 1, 1); }); try { cam.layers.enableAll(); R.compile(scene, cam); } catch { } hid.forEach(o => { o.visible = false; if (o.isInstancedMesh) o.count = 0; }); cam.layers.set(0); }
let blob; function setBike() { if (bike) { root.remove(bike.g); bike.g.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); } bike = buildBike(S.cur, cfgOf()); root.add(bike.g); st = stats(); dashT = 0; }

// ---------- state ----------
const cars = [], G = { mode: 'menu', x: 1.75, v: 0, vx: 0, lean: 0, s: 40, dist: 0, steer: 0, brake: 0, boost: 0, nitro: 1, coins: 0, miss: 0, combo: 0, comboT: 0, life: 0, t: 0, cx: 0, cy: 0, head: 0, seg: 0, tc: 0, ty: 0, shake: 0, safe: 0, fade: 0, slow: 1, crashT: 0, gear: 1, rpm: .2, top: 0, orbit: 2.45, tilt: 0, el: .19, wh: 0, whT: 0, whDist: 0, seat: 0 };
let st = stats(), dashT = 0, carId = 0;
/** a paint from the map's list that no nearby car has, a little lighter or darker each time, so traffic doesn't look cloned */
function paintFor(z) { const P = map.paint, near = new Set(cars.filter(c => Math.abs(c.z - z) < 150).map(c => c.p0)); let c = P[Math.floor(Math.random() * P.length)]; for (let i = 0; i < 6 && near.has(c); i++) c = P[Math.floor(Math.random() * P.length)]; paintFor.last = c; return col.set(c).multiplyScalar(.88 + Math.random() * .2).getHex(); }
function spawn(z, lane = Math.floor(Math.random() * 4)) {
  const k = map.traffic[Math.floor(Math.random() * map.traffic.length)], t = TYPES[k]; if (cars.some(c => c.lane === lane && Math.abs(c.z - z) < c.t.hl + t.hl + 9)) return;
  // always leave a way through
  const same = new Set(cars.filter(c => Math.abs(c.z - z) < 20).map(c => c.lane)); if (same.size >= 3) return;
  if (cars.filter(c => c.k === k).length >= 5) return; const big = t.hl > 4, base = [27, 24, 21, 18][lane] * (big ? .82 : 1);
  cars.push({ id: carId++, k, t, lane, x: LANES[lane], z, v: base * (.88 + Math.random() * .22), v0: base, c: k === 'taxi' ? [0xf2f2ee, 0x101114, 0xd8a017][carId % 3] : paintFor(z), p0: paintFor.last, seen: 0, lc: 0, r: 0 });
}
/** In the garage, traffic keeps out of the lane the bike stands in and the one the camera is in. */
function garageLane() { const f = [0, 1, 2, 3].filter(l => Math.abs(LANES[l] - G.x) > 1.9 && Math.abs(LANES[l] - cam.position.x) > 2.3); return f[Math.floor(Math.random() * f.length)]; }
// window blur lets go and pauses on computers only: on phones a system prompt can count as a blur. Settings shows no Graphics level as chosen on a computer until one is picked.
/** let go of every control: on a new ride, a pause, or when the window loses focus */
function letGo() { inp.l = inp.r = inp.brake = inp.boost = inp.drag = inp.wheel = 0; }
function begin() { startAudio(); letGo(); { const k = $('keysride'); k.classList.remove('gone'); clearTimeout(begin.kt); begin.kt = setTimeout(() => k.classList.add('gone'), 7000); } if (S.tilt === 1 && !useTilt()) startTilt().then(ok => { if (!ok) ui.toast('Tilt is not available here. Drag to steer.'); }); Object.assign(G, { mode: 'ride', x: 1.75, v: 22, vx: 0, lean: 0, dist: 0, nitro: 1, blk: 0, coins: 0, miss: 0, combo: 0, comboT: 0, t: 0, safe: 0, slow: 1, crashT: 0, shake: 0, top: 0, bestCombo: 0, fade: 0, wh: 0, whT: 0, whDist: 0, seat: 0, spin: 0 }); spk.l.fill(0); muffle(0); st = stats(); G.life = st.life; cars.length = 0; for (let i = 0; i < 5; i++) spawn(-130 - i * 85); ui.mode('ride'); }
function menuAgain() { requestAnimationFrame(measure); }
function menu() { menuAgain(); G.wh = G.whT = G.whDist = 0; inp.wheel = 0; G.mode = 'menu'; G.v = 0; G.vx = G.lean = 0; G.x = 1.75; G.slow = 1; G.fade = 0; cars.length = 0; cam.position.x = G.x + Math.sin(G.orbit) * 4.5; ui.mode('menu'); }
function finish() {
  const km = G.dist / 1000, base = Math.round(km * 95), xp = Math.round(km * 130 + G.miss * 9), was = level(), rec = km > (S.best[S.map] || 0); if (rec) S.best[S.map] = +km.toFixed(2);
  const got = base + G.coins; S.coins += got; S.xp += xp; save(); G.mode = 'over'; ui.over({ km, base, bonus: G.coins, miss: G.miss, top: G.top, got, xp, rec, up: level() > was ? level() : 0 });
}
const inp = { l: 0, r: 0, drag: 0, brake: 0, boost: 0, wheel: 0 };

function update(dt) {
  const D = dt * G.slow, B = BIKES[S.cur], ev = B.dash === 'holo'; G.t += D;
  if (G.mode === 'ride') {
    const top = st.top / 3.6; if (G.nitro <= 0) G.blk = 1; else if (G.nitro >= .2) G.blk = 0; // an empty tank must refill to a fifth before boost works again
    const k = inp.boost && G.nitro > 0 && !G.blk ? 1 : 0; G.boost += (k - G.boost) * Math.min(1, dt * 6); if (k) G.nitro = Math.max(0, G.nitro - D / (2.6 * st.tank)); else G.nitro = Math.min(1, G.nitro + D * .022);
    G.brake += ((inp.brake ? 1 : 0) - G.brake) * Math.min(1, dt * 9); const lim = top + G.boost * st.kick / 3.6;
    let a = st.acc * (1 - (G.v / lim) ** 2) * (G.v > lim ? 3 : 1) + G.boost * 9 * Math.max(0, 1 - G.v / lim); if (inp.brake) a = -st.brake; if (G.shift > 0) { G.shift -= D; a *= .25; }
    G.v = Math.max(9, G.v + a * D);
    // wheelie: hold to lift the front, it creeps higher the longer it is held; past the balance point it loops out
    if (inp.wheel) G.whT += D; else G.whT = Math.max(0, G.whT - D * 1.5);
    const wT = inp.wheel ? .36 + Math.max(0, G.whT - 2.2) * .16 + G.boost * .08 : 0, wR = inp.wheel ? 2.3 * (st.acc / 9) ** .5 * (1.15 - .5 * Math.min(1, G.v / 80)) : inp.brake ? 7 : 3.4, was = G.wh;
    G.wh += (wT - G.wh) * Math.min(1, D * wR); if (G.wh > .12) G.whDist += G.v * D;
    if (G.wh > .74) { G.vx = (G.steer || .3) * 3; G.dir = Math.sign(G.vx) || 1; G.v *= .5; crashStart(); ui.toast('Looped it'); }
    else if (was > .1 && G.wh <= .1) { if (G.whDist > 15) { if (Math.abs(G.steer) > .55 || Math.abs(G.vx) > 3.2) { G.shake = 1; G.v *= .88; ui.toast('Crooked landing'); } else { const pt = Math.round(G.whDist * .12); G.coins += pt; ping(520); ui.miss(pt, 0, 0, `Wheelie ${Math.round(G.whDist)} m`); } } G.whDist = 0; }
    const tl = useTilt() ? tilt.value : 0, want = clamp(inp.drag + (inp.r - inp.l) + tl, -1, 1); G.steer += (want - G.steer) * Math.min(1, dt * (inp.drag || tl ? 13 : 8));
    const vmax = (st.grip + 2.4) * (.55 + .45 * Math.min(1, G.v / 40)) * (1 - .65 * Math.min(1, G.wh / .3)); G.vx += (G.steer * vmax - G.vx) * Math.min(1, D * (3.4 + st.grip * .42));
    const pull = -G.cx * G.v * G.v * .85 * (1 - st.hold) * (map.wet > .5 ? 1.1 : 1); G.x += (G.vx + pull) * D;
    const wall = HALF - .72; if (Math.abs(G.x) > wall) { G.x = clamp(G.x, -wall, wall); if (Math.abs(G.vx) > 1) { G.shake = Math.max(G.shake, .5); } G.vx *= .2; G.v = Math.max(9, G.v - G.v * .55 * D); G.combo = 0; }
    G.dist += G.v * D; G.top = Math.max(G.top, G.v * 3.6); if (G.safe > 0) G.safe -= D;
    // gearbox
    const n = B.gears, tr = clamp(G.v / top, 0, 1.1); if (ev) { G.gear = 'D'; G.rpm = clamp(tr * .92 + G.boost * .08, 0, 1); } else { let g = 1; while (g < n && tr > (g / n) ** .82) g++; if (g > G.gear) G.shift = .12; G.gear = g; const lo = ((g - 1) / n) ** .82 * .62, hi = (g / n) ** .82; G.rpm += (clamp(.3 + .7 * (tr - lo) / (hi - lo), .2, 1) - G.rpm) * Math.min(1, dt * 9); }
    if (G.comboT > 0) { G.comboT -= D; if (G.comboT <= 0) G.combo = 0; }
  } else if (G.mode === 'crash') { G.crashT += dt; G.slow = mix(G.slow, G.crashT < 1.2 ? .2 : .45, Math.min(1, dt * 5)); G.v *= Math.exp(-D * 1.1); G.vx *= Math.exp(-D * .8); G.x = clamp(G.x + G.vx * D, -HALF + .6, HALF - .6); G.tilt = Math.min(1, G.tilt + dt * 1.8); G.spin += (G.dir || 1) * D * .7 * Math.min(1, G.v / 20); G.rpm = .15; G.boost *= .9; if (G.crashT > 2.4) { muffle(0); finish(); } }
  else if (G.mode === 'over') { G.v *= Math.exp(-dt * 1.4); G.slow = mix(G.slow, .6, dt); }
  else { G.v = 0; G.rpm = .18; G.gear = ev ? 'P' : 1; G.boost = 0; }
  if (G.mode !== 'crash' && G.mode !== 'over') G.tilt *= Math.exp(-dt * 6);
  if (G.mode !== 'ride') G.wh *= Math.exp(-dt * 5);
  // bends and rises
  const v = G.v; if ((G.seg -= v * D) < 0) { G.seg = 260 + Math.random() * 420; const c = (Math.random() * 2 - 1); G.tc = Math.sign(c) * Math.abs(c) ** .7 * .00036 * (map.bend ?? 1); G.ty = (Math.random() * 2 - 1) * .00007 * (map.hill ?? 1); }
  if (G.mode === 'menu') { G.tc = .00012; G.ty = 0; } const e = Math.min(1, D * .42); G.cx += (G.tc - G.cx) * e; G.cy += (G.ty - G.cy) * e; G.head += G.cx * 2 * v * D; G.head *= Math.exp(-D * .12);
  G.s = (G.s + v * D) % LOOP; G.shake *= Math.exp(-dt * 4);
  // traffic
  const dens = G.mode === 'menu' ? 7 : 6 + Math.min(15, G.dist / 420); if (cars.length < dens && Math.random() < dt * 5) G.mode === 'menu' ? spawn(60, garageLane()) : spawn(-420 - Math.random() * 200);
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i]; let lead = null; for (const o of cars) if (o !== c && o.lane === c.lane && o.z < c.z && (!lead || o.z > lead.z)) lead = o; const gap = lead ? c.z - lead.z - c.t.hl - lead.t.hl : 99; c.tap = Math.max(0, (c.tap || 0) - D); if (!c.tap && Math.random() < D * .02) c.tap = .8 + Math.random(); const pv = c.v; c.v += ((gap < 14 ? Math.min(c.v0, lead.v * .94) : c.tap ? c.v0 * .86 : c.v0) - c.v) * Math.min(1, D);
    // brake lamps follow how hard the car slows; indicators blink before and during a lane change
    c.brk += (((pv - c.v) / Math.max(D, 1e-3) > .6 || c.tap ? 1 : 0) - (c.brk || 0)) * Math.min(1, D * 12) || 0;
    if (c.sigT > 0) { c.sigT -= D; if (c.sigT <= 0) { const L = c.nl; if (!cars.some(o => o !== c && o.lane === L && Math.abs(o.z - c.z) < 16) && !(Math.abs(LANES[L] - G.x) < 1.2 && Math.abs(c.z) < 25)) { c.lane = L; c.lc = 1; } else c.sig = 0; } }
    if (!c.lc && !c.sig && G.mode === 'ride' && c.z < -45 && G.dist > 1200 && Math.random() < D * .05) { const L = c.lane + (Math.random() < .5 ? 1 : -1); if (L >= 0 && L < 4 && !cars.some(o => o !== c && o.lane === L && Math.abs(o.z - c.z) < 16)) { c.nl = L; c.sig = Math.sign(LANES[L] - LANES[c.lane]); c.sigT = 1.6; } }
    const dx = LANES[c.lane] - c.x, sp = clamp(dx * 1.2, -1.5, 1.5); c.x += sp * D; c.r = -sp / Math.max(8, c.v) * 1.1; if (Math.abs(dx) < .04 && c.lc) { c.lc = 0; c.sig = 0; } c.z += (v - c.v) * D; c.roll = ((c.roll || 0) + c.v * D) % 6283;
    if (c.z > 42 && v > c.v || c.z < -900 || (G.mode === 'menu' && c.z < -500)) { cars.splice(i, 1); continue; }
    if (G.mode !== 'ride') continue; const gapX = Math.abs(c.x - G.x) - c.t.hw - .36, gapZ = Math.abs(c.z) - c.t.hl - 1.0;
    if (gapX < 0 && gapZ < 0 && G.safe <= 0) { if (G.life > 0) { G.life--; G.safe = 2; G.shake = 1.2; G.v *= .6; thud(); ui.toast('Crash bars used'); G.combo = 0; continue; }
      G.vx = (G.x > c.x ? 1 : -1) * 3; G.dir = Math.sign(G.vx); G.v *= .45; crashStart(); }
    else if (!c.seen && c.z > 0 && v > c.v + 3) { c.seen = 1; if (gapX < 2.2) whoosh(c.x > G.x ? .8 : -.8, .45); if (gapX < 1.15) { G.miss++; G.combo++; G.bestCombo = Math.max(G.bestCombo || 0, G.combo); G.comboT = 3.4; const pt = Math.round((gapX < .5 ? 9 : 5) * Math.min(6, 1 + (G.combo - 1) * .5) * (v * 3.6 > 200 ? 1.5 : 1)); G.coins += pt; G.nitro = Math.min(1, G.nitro + .09 * st.fill); ping(660 + Math.min(12, G.combo) * 70); ui.miss(pt, G.combo, gapX < .5); } }
  }
}

// ---------- draw ----------
const q0 = new T.Quaternion(), p0 = new T.Vector3(), p1 = new T.Vector3(), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wm = new T.Matrix4(), wr = new T.Matrix4().makeRotationY(Math.PI), ws = new T.Vector3(), m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), one = new T.Vector3(1, 1, 1), v3 = new T.Vector3(), col = new T.Color(), vp = new T.Vector2(.5, .5); let fov = 70, run = 0, asp = 1, cullT = 0;
function draw(dt, now) {
  const D = dt * G.slow, seat = G.mode === 'menu' && G.seat, inMenu = G.mode === 'menu' && !seat, third = inMenu;
  U.uBend.value.set(G.cx, G.cy, G.s, 1); if ((cullT -= dt) <= 0 && world) { cullT = .25; cullWrapped(world, G.s, third ? 220 : 60, DET[det].ls); } U.uTime.value = now % 600; U.uSpeed.value = G.v; run = (run + G.v * D) % 3400; rain.material.uniforms.run.value = run; rain.material.uniforms.px.value = G.x;
  dome.rotation.y = G.head; U.uSun.value.set(...map.sun).normalize().applyAxisAngle(v3.set(0, 1, 0), G.head); sun.position.copy(U.uSun.value).multiplyScalar(60);
  // lean follows sideways speed, then the bend
  const tl = clamp(-G.vx * .062 - G.cx * G.v * G.v * .02, -.62, .62); G.lean += (tl - G.lean) * Math.min(1, dt * 8); const fall = G.tilt * (G.dir || 1) * -1.28;
  // sparks: spawn while sliding, fly back with the road, fade
  if (G.mode === 'crash' && G.v > 4) for (let k = 0; k < Math.min(6, G.v * .25); k++) { const i = spk.n++ % SPK, d = G.dir || 1; spk.p.set([G.x + d * (.3 + Math.random() * .25), .04, -.4 + Math.random() * 1.2], i * 3); spk.v.set([(Math.random() - .5) * 3 + d * 1.2, Math.random() * 2.6, G.v * (.25 + Math.random() * .35)], i * 3); spk.l[i] = 1; }
  for (let i = 0; i < SPK; i++) if (spk.l[i] > 0) { spk.l[i] -= D * 1.7; spk.v[i * 3 + 1] -= 9.8 * D; for (let k = 0; k < 3; k++) spk.p[i * 3 + k] += spk.v[i * 3 + k] * D; if (spk.p[i * 3 + 1] < 0) { spk.p[i * 3 + 1] = 0; spk.v[i * 3 + 1] *= -.35; } }
  spkG.attributes.position.needsUpdate = spkG.attributes.life.needsUpdate = true; sparks.visible = G.mode === 'crash' || G.mode === 'over';
  const b = bike.g; b.position.set(G.x, 0, 0); const buzz = Math.sin(now * 61) * .0009 * G.rpm + (Math.random() - .5) * .0016 * Math.min(1, G.v / 60); b.position.y = buzz;
  // suspension: the nose dips under braking and squats under power, settling on a damped spring; a light kick at each road joint
  if (G.mode === 'ride') { const acc = clamp((G.v - (G.pv ?? G.v)) / Math.max(dt, 1e-3), -40, 40), want = clamp(acc * .0035, -.05, .025) * (G.wh > .01 ? 0 : 1), j = Math.floor(G.dist / 14.5); G.pv = G.v;
    if (j !== G.joint) { G.joint = j; G.spv = (G.spv || 0) + (Math.random() < .5 ? -1 : 1) * .05 * clamp(G.v / 60, 0, 1.3); }
    G.spv = (G.spv || 0) + ((want - (G.sp || 0)) * 140 - (G.spv || 0) * 15) * Math.min(dt, .05); G.sp = clamp((G.sp || 0) + G.spv * Math.min(dt, .05), -.07, .05); } else { G.sp = 0; G.spv = 0; G.pv = G.v; }
  const th = G.wh + G.sp, RZ = .7; b.rotation.set(th, inMenu || seat ? 0 : -G.vx / Math.max(18, G.v) * .8, G.lean + fall, 'YXZ'); b.position.y += RZ * Math.sin(th); b.position.z = RZ * (1 - Math.cos(th)); if (inMenu) b.rotation.z = .1; if (seat) b.rotation.z = 0; bike.steer.rotation.set(0, 0, 0); bike.steer.rotation.y = inMenu ? .3 : -G.steer * .05; bike.spin.forEach(w => w.rotation.x -= G.v * D / .305); const cb = G.mode === 'crash' || G.mode === 'over' ? sm(G.mode === 'over' ? 1 : G.crashT / 1.5) : 0; bike.arms.visible = !inMenu && cb < .12; if (cb) b.rotation.y += G.spin || 0; if (bike.holo) bike.holo.mesh.visible = !third;
  // traffic instances
  // the four nearest cars behind, for the mirrors
  { const back = cars.filter(c => c.z > 2 && c.z < 140).sort((a, b) => a.z - b.z); for (let i = 0; i < 4; i++) { const c = back[i]; U.uMirCar.value[i].set(c ? c.x : 0, c ? c.z : 0, c ? c.t.hw : 0, c ? c.t.hl : 0); if (c) U.uMirCarC.value[i].set(c.c); } }
  pools.forEach(p => p.m.count = 0); wheels.count = 0; const near = [];
  for (const c of cars) { const lod = Math.abs(c.z) < DET[det].lod ? 1 : 0, p = pools.find(p => p.k === c.k && p.lod === lod), i = p.m.count++; m4.compose(v3.set(c.x, Math.sin(now * 9 + c.id) * .006, c.z), q.setFromEuler(eu.set(0, c.r, 0)), one); p.m.setMatrixAt(i, m4); col.set(c.c).toArray(p.m.geometry.attributes.iC.array, i * 3); p.m.geometry.attributes.iL.array.set([c.brk || 0, c.sig || 0], i * 2); near.push(c);
    if (lod) for (const [x, y, z, r] of TYPES[c.k].wheels) { if (wheels.count >= 160) break; const a = (c.roll || 0) / r; wm.makeRotationX(x < 0 ? a : -a); if (x < 0) wm.premultiply(wr); wm.scale(ws.set(1, r, r)); wm.setPosition(x, y, z); wm.premultiply(m4); wheels.setMatrixAt(wheels.count++, wm); } }
  pools.forEach(p => { p.m.instanceMatrix.needsUpdate = true; p.m.geometry.attributes.iC.needsUpdate = true; p.m.geometry.attributes.iL.needsUpdate = true; p.m.visible = p.m.count > 0; }); wheels.instanceMatrix.needsUpdate = true; wheels.visible = wheels.count > 0;
  near.sort((a, b) => Math.abs(a.z) - Math.abs(b.z)); road.material.uniforms.shN.value = DET[det].shN; const cu = road.material.uniforms.cars.value, ch = road.material.uniforms.carH.value; for (let i = 0; i < 12; i++) { const c = near[i - 1]; i === 0 ? cu[0].set(G.x, 0, .16, .85) : c ? cu[i].set(c.x, c.z, c.t.hw - .15, c.t.hl - .1) : cu[i].set(0, 900, .1, .1); ch[i] = i === 0 ? (G.mode === 'ride' ? 1.5 : 0) : !c ? 0 : c.t.hw > 1.1 ? 3.1 : /suv|van|pickup/.test(c.k) ? 1.75 : 1.4; } road.material.uniforms.px.value = G.x;
  // camera
  const kv = clamp(G.v / 95, 0, 1), sh = G.shake * .05, sx = (Math.random() - .5) * sh + Math.sin(now * 23) * .0012 * kv * 2.6 + Math.sin(now * 71) * .0005 * kv * kv, sy = (Math.random() - .5) * sh + Math.sin(now * 31) * .0016 * kv * 2.6 + Math.sin(now * 89) * .0006 * kv * kv;
  if (inMenu) { const sideways = asp > 1.1 && !G.studio && free, fw = sideways ? free[1] - free[0] : 0, a = G.orbit + Math.sin(now * .17) * .05, r = G.studio ? 2.75 : asp < 1 ? 4.5 : 4.1 * (sideways ? clamp(400 / Math.max(fw, 1), 1, 1.55) : 1), e = G.el; cam.position.set(G.x + Math.sin(a) * r * Math.cos(e), .62 + Math.sin(e) * r, Math.cos(a) * r * Math.cos(e)); cam.rotation.set(0, 0, 0); cam.up.set(0, 1, 0); cam.lookAt(G.x + (asp > 1.1 && !G.studio && !free ? 1.05 * Math.cos(a) : 0), asp < 1 ? -.02 : .55, asp > 1.1 && !G.studio && !free ? -1.05 * Math.sin(a) : 0); fov += (44 - fov) * Math.min(1, dt * 7);
    // centre the bike in the space the garage panel leaves free
    if (sideways) { const [W, H] = size(); cam.setViewOffset(W, H, W / 2 - (free[0] + free[1]) / 2, 0, W, H); } else if (cam.view) cam.clearViewOffset(); }
  else { if (cam.view?.enabled) cam.clearViewOffset(); const E = bike.eye, l = G.lean * .62; const c = Math.cos(G.lean), s = Math.sin(G.lean); const ct = Math.cos(th), st2 = Math.sin(th), rz = E[1] - RZ; cam.position.set(G.x - s * E[0] * .8 + sx, E[0] * (.25 + c * .75) + sy - G.tilt * .75 - G.brake * .025 + E[0] * (ct - 1) - rz * st2, E[1] + G.boost * .05 - G.brake * .04 + E[0] * st2 + rz * (ct - 1)); cam.rotation.set(E[2] - G.brake * .035 + G.boost * .012 + th * .8, 0, l + fall * .55, 'YXZ'); fov += (60 + kv * 13 + G.boost * 9 - fov) * Math.min(1, dt * 5); }
  // after a fall the view leaves the rider's eyes and settles behind the sliding bike
  if (cb > 0) { q0.copy(cam.quaternion); p0.copy(cam.position); const d = G.dir || 1, o = G.mode === 'over' ? now * .06 : 0; p1.set(G.x - d * (2.2 + Math.sin(o)), 1.35 + cb * .25, 3.4 + Math.cos(o) * .4); cam.position.copy(p1); cam.up.set(0, 1, 0); cam.lookAt(G.x, .3, -.4); cam.position.lerpVectors(p0, p1, cb); cam.quaternion.slerpQuaternions(q0, cam.quaternion, cb); }
  if (window.dev?.free) { const F = window.dev.free; cam.position.set(F[0], F[1], F[2]); cam.rotation.set(F[3], F[4], 0, 'YXZ'); fov = F[5]; b.visible = false; } else b.visible = true;
  // fov is set across the shorter need: portrait phones keep a usable width
  const hf = Math.tan(fov * Math.PI / 360); cam.fov = 2 * Math.atan(asp < 1 ? Math.max(hf * (inMenu ? 1 : 1.0), hf * (inMenu ? .62 : .82) / asp) : hf * (inMenu ? .8 : .86)) * 180 / Math.PI; cam.near = third ? .2 : .05; cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (map.night) { head.position.set(G.x, .95, -1); head.target.position.set(G.x, .2, -26); head.target.updateMatrixWorld(); }
  v3.set(cam.position.x + G.cx * 3600, cam.position.y + G.cy * 3600 - .3, -60).project(cam); vp.set(v3.x * .5 + .5, v3.y * .5 + .5);
  dashT -= dt; if (dashT <= 0) { dashT = .06; const d = new Date(); drawDash(bike, { kmh: G.v * 3.6, rpm: G.rpm, gear: G.gear, nitro: G.nitro, km: G.dist / 1000, lean: G.lean, brake: inp.brake ? 1 : 0, boost: G.boost, steer: G.steer, night: map.night, t: now, clock: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }); }
  P.render(scene, cam, { root, road, bikeInMirror: third, dz: inMenu ? 0 : G.v * G.slow * (.024 + G.boost * .014), zb: inMenu ? 0 : kv * kv * .05 + G.boost * .045, sk: inMenu ? 0 : clamp((kv - .4) / .6, 0, 1) * .9 + G.boost * .7, vp, map, time: now, ca: .004 + kv * .008 + G.boost * .03, fade: G.mode === 'over' ? .5 : G.mode === 'crash' ? 1 - .5 * sm((G.crashT - 1.6) / .8) : 1, sat: G.mode === 'crash' || G.mode === 'over' ? Math.max(.25, 1 - G.crashT * .5) : 1 });
}

// ---------- loop, with automatic resolution ----------
// Graphics choice in Settings: Sharp (default), Balanced, Battery saver. Each has a start, a lowest and a highest
// render scale; the game only goes lower when frames stay slow for a few seconds, and never below the lowest.
const GFX = [{ start: 2, floor: 1.5, cap: 2, det: 2 }, { start: 1.5, floor: 1, cap: 1.5, det: 2 }, { start: 1.1, floor: .75, cap: 1.25, det: 1 }];
// detail levels for the extras: car shadows drawn (nearest first), town pole shadows, distance of the detailed car models, share of the detailed scenery distance
// when the frame rate stays low the game drops a detail level before it lowers the picture's sharpness, and raises detail again last
const DET = [{ shN: 0, lod: 45, ls: .55 }, { shN: 5, lod: 60, ls: .75 }, { shN: 12, lod: 80, ls: 1 }];
let det = 2, detMax = 2, detUp = 0;
let alt = null; // the surf game while it is open
let last = 0, paused = false, pr = 1, slowT = 0, ft = 16, cap = 2, floor = 1, slowN = 0, fastN = 0, settle = 0, fpsT = 0, fpsN = 0;
// PCs and Chromebooks (mouse or trackpad) start lighter until the player picks a Graphics level: laptops often have small graphics chips
const desk = matchMedia('(hover: hover) and (pointer: fine)').matches; document.documentElement.classList.toggle('desk', desk);
// a laptop that calls itself a touch screen still gets the mouse layout once its mouse moves
const moused = e => { if (e.pointerType !== 'mouse') return; document.documentElement.classList.add('mouse'); removeEventListener('pointermove', moused); }; addEventListener('pointermove', moused);
const gfx = () => { const d = devicePixelRatio || 1, g = desk && !S.gfxSet ? { start: 1, floor: .7, cap: 1.25, det: 2 } : GFX[S.gfx] || GFX[0]; return { start: Math.min(d, g.start), floor: Math.min(d, g.floor), cap: Math.min(d, g.cap), det: g.det }; };
/** The part of the screen beside the garage panel, measured from the page: [left, right] in game pixels, or null. */
let free = null; function measure() { const sh = $('sheet'), tp = $('top'); free = null; if (!view.land || !sh || !sh.offsetWidth || sh.offsetTop > size()[1] * .4) return; const l = tp.offsetLeft - 6, r = sh.offsetLeft - 10; if (r - l > 120) free = [l, r]; }
function resize() { layout(); const [w, h] = size(); if (!w || !h) return; asp = w / h; requestAnimationFrame(measure); const g = gfx(); cap = g.cap; floor = g.floor; pr = clamp(pr, floor, cap); settle = 2.5; P.size(w, h, pr); }
function regfx() { const g = gfx(); pr = g.start; detMax = det = g.det; detUp = 0; G.capped = 0; G.tries = 0; slowN = 0; ft = 16; resize(); }
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000 || .016), raw = ms - last; last = ms; if (paused || document.hidden) return;
  ft += (Math.min(80, raw) - ft) * .05; slowT += dt; settle -= dt; if (slowT > 1) { slowT = 0; slowN = ft > 19 && settle < 0 ? slowN + 1 : 0; fastN = ft < 16.9 ? fastN + 1 : 0; if (slowN > 0 && det > 0) { slowN = 0; det--; settle = 2.5; } else if (slowN > 0 && pr > floor) { slowN = 0; pr = Math.max(floor, pr * .93); resize(); } else if (fastN > 4 && det < detMax && (pr >= cap || G.capped) && detUp < 3) { fastN = 0; det++; detUp++; settle = 2.5; } else if (fastN > 2 && pr < cap && !G.capped) { fastN = 0; const was = pr; pr = Math.min(cap, pr * 1.04); G.tries = (G.tries || 0) + (was < cap ? 1 : 0); if (G.tries > 14) G.capped = 1; resize(); } }
  if (alt) alt.frame(dt); else if (map) { update(dt); draw(dt, ms / 1000); ui.tick(G, st); }
  fpsN++; fpsT += raw; if (fpsT > 500) { if (S.fps) ui.fps(fpsN * 1000 / fpsT, pr, det); fpsN = fpsT = 0; }
  if (!alt && map) sound({ on: S.sound && G.mode !== 'menu', rpm: G.rpm, thr: inp.brake ? 0 : 1, kmh: G.v * 3.6 * G.slow, ev: BIKES[S.cur].dash === 'holo', rain: map.rain, boost: G.boost, eng: S.bikes[S.cur]?.parts?.engine || 0 });
}
function controls() {
  let id = null, x0 = 0; const z = $('steer');
  z.addEventListener('pointerdown', e => { if (G.mode === 'crash' && G.crashT > .35) { G.crashT = 9; return; } const [px] = pt(e); if (G.mode === 'menu') { id = e.pointerId; x0 = px; G.o0 = G.orbit; z.setPointerCapture(id); return; } if (id !== null) return; id = e.pointerId; x0 = px; z.setPointerCapture(id); if (S.tilt === 2) { inp.drag = px < size()[0] / 2 ? -.9 : .9; ui.stick(inp.drag); } });
  z.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const [px] = pt(e), d = px - x0; if (G.mode === 'menu') { G.orbit = G.o0 - d * .008; return; } if (S.tilt === 2) { inp.drag = px < size()[0] / 2 ? -.9 : .9; ui.stick(inp.drag); return; } const r = Math.min(62, size()[0] * .16); inp.drag = clamp(d / r, -1, 1); if (Math.abs(d) > r) x0 = px - Math.sign(d) * r; ui.stick(inp.drag); });
  const up = e => { if (e.pointerId === id) { id = null; inp.drag = 0; ui.stick(0); } }; z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up);
  for (const k of ['brake', 'boost', 'wheel']) { const b = $('b-' + k); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); inp[k] = 1; b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { inp[k] = 0; b.classList.remove('on'); }); }
  // keyboard: riding, the garage, the end screen and the boxes, for PCs and Chromebooks
  const atMenu = () => { const b = document.body, m = b.dataset.mode; return !b.classList.contains('hall') && !b.classList.contains('seat') && (m === 'menu' || b.dataset[m] === 'menu'); }; // the menu of whichever game is open
  const open = id => !$(id).hidden, click = id => { const b = $(id); if (b && !b.hidden && !b.disabled) b.click(); };
  const key = (e, d) => { const K = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (d && K === 'g' && !e.repeat && !e.ctrlKey && !e.metaKey && !open('setbox') && !/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') && !document.querySelector('.up') && atMenu()) return click('tohall'); if (alt) return alt.key(e, d); const k = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowDown: 'brake', s: 'brake', ArrowUp: 'wheel', w: 'wheel', ' ': 'boost', Shift: 'boost' }[K];
    if (!d) { if (k) inp[k] = 0; return; } // a key let go always lets go, whatever screen is showing
    if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') || document.querySelector('.up')) return; // typing, or the save code window is open
    if (k && G.mode === 'ride' && !paused) { inp[k] = 1; e.preventDefault(); return; } if (e.repeat) return;
    if (open('setbox')) { if (K === 'Escape' || K === 'Enter') click('setdone'); return; }
    if (G.mode === 'ride') { if (K === 'Escape' || K === 'p') { letGo(); ui.pause(!paused); e.preventDefault(); } else if (paused && K === 'Enter') click('resume'); return; }
    if (G.mode === 'over') { if (K === 'Enter' || K === 'r') click('again'); else if (K === 'g' || K === 'Escape') click('garage'); return; }
    if (G.mode === 'menu') { if (document.body.classList.contains('seat')) { if (K === 'Escape') click('seatback'); return; }
      if (K === 'Enter') { click('go'); e.preventDefault(); } else if (K === 'Escape') click('b-set'); else if (K === 'f') document.querySelector('.b-full')?.click();
      else if (K === 'ArrowLeft' || K === 'ArrowRight') { G.orbit += K === 'ArrowLeft' ? .25 : -.25; e.preventDefault(); } else if ('1234'.includes(K) && K !== ' ') document.querySelectorAll('[data-t]')[+K - 1]?.click(); } };
  addEventListener('keydown', e => key(e, 1)); addEventListener('keyup', e => key(e, 0)); addEventListener('blur', () => { if (!desk) return; if (alt) return alt.hide(); letGo(); if (G.mode === 'ride' && !paused) ui.pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { alt?.hide(); inp.l = inp.r = inp.brake = inp.boost = inp.drag = inp.wheel = 0; if (G.mode === 'ride') ui.pause(true); } }); document.addEventListener('contextmenu', e => e.preventDefault());
}
export const game = { begin, menu, setBike, setMap: async id => { $('load').hidden = false; try { await loadMap(id); await new Promise(r => setTimeout(r, 30)); setMap(id); } catch { ui.toast('That map could not load. Try again.'); } $('load').hidden = true; }, setPaused: p => { paused = p; if (p) sound({ on: 0, rpm: 0, thr: 0, kmh: 0, rain: 0, boost: 0 }); }, G, inp, preview: c => { bike && root.remove(bike.g); bike = buildBike(c.id, c); root.add(bike.g); dashT = 0; }, seat: on => { G.seat = on ? 1 : 0; } };
/** the road, built when the motorcycle is first picked and again only if another map was chosen meanwhile */
async function toRoad() { if (!LIST.some(m => m.id === S.map)) S.map = 'tokyo'; if (map && map === MAPS[S.map]) return; $('load').textContent = 'Warming the tyres'; $('load').hidden = false; await new Promise(r => setTimeout(r, 40)); try { await loadMap(S.map); } catch { S.map = 'tokyo'; await loadMap('tokyo'); } setMap(S.map); $('load').hidden = true; }
// The garage opens first; the files of every game load only when it is picked
const host = { R, P, ui, asp: () => asp, det: () => det, desk: () => desk, take: (a, k = 'surf') => { alt = ui.alt = a; G.mode = k; ui.mode(k === 'hall' ? 'menu' : k); sound({ on: 0, rpm: 0, thr: 0, kmh: 0, rain: 0, boost: 0 }); }, give: () => { alt = ui.alt = null; R.setRenderTarget(null); menu(); }, bike: () => bike, rehome: () => { if (bike && bike.g.parent !== root) root.add(bike.g); } }; let surf, jets, skate, ski, swing, hall, cur = '';
const OTHER = { hall: ['Opening the garage', 'The garage', () => import('./garage/garage.js')], surf: ['Waxing the board', 'Surfing', () => import('./surf/surf.js')], jets: ['Fuelling the jet', 'Fighter jets', () => import('./jets/jets.js')], skate: ['Sweeping the sidewalk', 'Skateboarding', () => import('./skate/skate.js')], ski: ['Waxing the skis', 'Skiing', () => import('./ski/ski.js')], swing: ['Checking the ropes', 'Swinging', () => import('./swing/swing.js')] }, on = {};
export async function pickGame(k) {
  if (k === cur || pickGame.busy) return; if (k !== 'bikes' && !OTHER[k]) { ui.toast('Skiing is on its way.'); return; } pickGame.busy = 1; const from = cur, o = OTHER[k], L = $('load'); if (from === 'hall') await hall.approach(k);
  if (o && !on[k]) { L.textContent = o[0]; L.hidden = false; try { const m = await o[2](); m.mount(host); on[k] = m; if (k === 'surf') surf = m; else if (k === 'jets') jets = m; else if (k === 'skate') skate = m; else if (k === 'ski') ski = m; else if (k === 'swing') swing = m; else hall = m; } catch { L.hidden = true; if (from) ui.toast(o[1] + ' could not load. Check your connection and try again.', 4000); if (from === 'hall') { hall.stay(); pickGame.busy = 0; return; } k = 'bikes'; } }
  if (alt) on[cur].leave(); cur = ''; if (k !== 'bikes') { await on[k].enter(); if (alt) cur = k; } if (!cur) { if (k !== 'bikes' && k !== 'hall' && hall) { await hall.enter(); if (alt) cur = 'hall'; } if (!cur) { try { await toRoad(); cur = 'bikes'; if (!alt) menu(); } catch { L.textContent = 'The game could not load. Check your connection and reopen it.'; L.hidden = false; } } } pickGame.busy = 0; mark(); }
const mark = () => document.querySelectorAll('#gpick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.game === cur)); document.querySelectorAll('#gpick button').forEach(b => b.onclick = () => pickGame(b.dataset.game)); $('tohall').onclick = () => pickGame('hall');
setTimeout(async () => {
  { const g = gfx(); pr = g.start; det = detMax = g.det; } setBike(); resize(); addEventListener('resize', resize); addEventListener('gfx', regfx); controls(); initUI(game); requestAnimationFrame(t => { last = t; frame(t); }); connect(async () => { ui.refresh(); setBike(); alt?.refresh(); if (G.mode === 'menu' && map && !pickGame.busy) await toRoad(); });
  if (location.hostname === 'localhost') window.dev = { get det() { return det; }, get pr() { return pr; }, R, scene, G, S, inp, update, draw, begin, setMap, setBike, cars, spawn, P, resize, pickGame, get surf() { return surf; }, get jets() { return jets; }, get skate() { return skate; }, get ski() { return ski; }, get swing() { return swing; }, get hall() { return hall; }, frame, pause: p => paused = p };
  await pickGame('hall');
}, 30);
