// The start-up garage: everything the player owns in one room, each as they have it now. Pick one and its game opens.
import * as T from 'three';
import { S, save, level, needXP } from '../save.js';
import { BIKES, drawDash } from '../bikes.js';
import { U } from '../core.js';
import { size, pt, view } from '../screen.js';
import { drawLook } from '../surf/look.js';
import { bakeTextures } from '../surf/water.js';
import { Board } from '../surf/board.js';
import { BOARDS, mine as surfing, slevel } from '../surf/gear.js';
import { deck, DECKS } from '../skate/deck.js';
import { mats } from '../skate/look.js';
import { mine as skating, slevel as klevel } from '../skate/gear.js';
import { SKIS, TOPS, buildSkis, buildPoles } from '../ski/skis.js';
import { mine as skiing, slevel as ilevel } from '../ski/gear.js';
import { SUITS } from '../swing/suits.js';
import { mine as swinging, slevel as wlevel } from '../swing/gear.js';
import { HeroJet } from '../jets/herojet.js';
import { JETS, mine as flying, jlevel, stats as jstats, ownTints } from '../jets/gear.js';
import { Room, load } from './room.js';
const $ = i => document.getElementById(i), cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, rad = Math.PI / 180, V = (x, y, z) => new T.Vector3(x, y, z), num = n => Math.round(n).toLocaleString('en-US');
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// where everything stands (metres; x right, z towards the player) and where its name goes. from: what the eye moves to when it is picked
export const SPOTS = {
  ski: { x: -2.85, z: -.30, r: .75, foot: .12, from: [-2.3, 1.0, 2.2] },
  bikes: { x: -.72, z: .35, r: 1.35, foot: .72, turn: -118, from: [.55, .95, 3.4] },
  swing: { x: .93, z: -1.05, r: .5, foot: .42, from: [1.15, 1.25, 1.9] },
  skate: { x: 1.72, z: .40, r: .75, foot: .62, from: [1.8, .75, 2.5] },
  surf: { x: 4.0, z: -3.0, r: .8, foot: .42, own: 1, from: [3.5, 1.15, .6] },
  jets: { x: -.60, z: -12.2, y: 2.02, r: 7.5, turn: -152, over: [3.1, 3.40, -8.6], from: [1.4, 1.5, -1.2] },
};
const ORDER = ['ski', 'bikes', 'swing', 'skate', 'surf', 'jets'], EYE = V(0, 1.25, 6.2), LOOK = V(0, .99, 0);
const CSS = `#hall{position:fixed;inset:0;display:none;z-index:2}body.hall #hall{display:block}#hall .pad{position:absolute;inset:0;touch-action:none}body.hall :is(#sheet,#go,#lvl,#top .xp,.keys.menu){display:none!important}body.hall #top{z-index:3;right:calc(18px + var(--r))!important}body.hall .wal{grid-auto-flow:column;align-items:center;gap:14px}body.hall .tb button{margin-top:0}
#gpick button{position:absolute;left:0;top:0;min-height:42px;padding:4px 13px 5px;border-radius:13px;background:rgba(9,12,14,.62);text-align:left;line-height:1.1;white-space:nowrap;text-shadow:none;transition:background .15s,color .15s;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}#gpick b{display:block;font-size:17px;font-weight:700}#gpick span{display:block;font-size:13px;font-weight:500;color:#c3ccc9}#gpick .on{background:var(--ink);color:#0a0d0f}#gpick .on span{color:#3c4644}#gpick .soon b{font-weight:600;color:#c3ccc9}#gpick .soon.on b{color:#0a0d0f}
#hall .keys{left:calc(18px + var(--l));transform:none}html.desk #gpick button{min-height:50px;padding:6px 16px 7px}html.desk #gpick b{font-size:20px}html.desk #gpick span{font-size:15px}
body.hall.tallhall #gpick{position:absolute;left:calc(12px + var(--l));right:calc(12px + var(--r));bottom:calc(14px + var(--b));display:grid;grid-template-columns:1fr 1fr;gap:8px}body.tallhall #gpick button{position:static;transform:none!important}`;
let H, D, room, scene, cam, at, hemi, key, spot, busy = false, t = 0, pick = -1, zoom = null, drift = 0, pan = 0, panTo = 0, fade = 0, was = {}, U0 = null, first = true, spotK = 0; const have = {}, hits = [];
export function mount(host) { H = host; const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const d = document.createElement('div'); d.id = 'hall'; d.innerHTML = '<div class="pad" id="h-pad"></div><p class="keys">← → choose · Enter open · Esc settings · F full screen</p>'; document.body.append(d); d.append($('gpick')); controls(); }

// ---------- the vehicles ----------
const plain = (k, f) => { const had = S[k], r = f(); if (!had) delete S[k]; return r; }; // looking at a game never played must not start a save for it
/** what the player has right now: a name, a line under it, and everything that changes how it looks */
export function now() {
  const o = {}; { const b = S.bikes[S.cur] || {}; o.bikes = { n: BIKES[S.cur].name, l: level(), k: [S.cur, b.parts, b.paint, b.glow] }; }
  plain('surf', () => { const m = surfing(); o.surf = { n: BOARDS[m.board].n, s: BOARDS[m.board].size, l: slevel(), k: m.board }; }); plain('skate', () => { const m = skating(); o.skate = { n: `${DECKS[m.board].n} deck`, l: klevel(), k: [m.board, m.wheel] }; });
  plain('ski', () => { const m = skiing(); o.ski = { n: `${SKIS[m.ski].n} skis`, l: ilevel(), k: [m.ski, m.top] }; });
  plain('swing', () => { const m = swinging(); o.swing = { n: `${SUITS[m.suit].n} suit`, l: wlevel(), k: m.suit }; });
  plain('jets', () => { const m = flying(); o.jets = { n: JETS[m.jet].n, l: jlevel(), k: [m.jet, m.paint, m.finish, m.fit, m.tint, jstats().miss], m: { ...m }, own: ownTints(), miss: jstats().miss }; }); return o;
}
const GAMES = { bikes: 'Motorcycle', surf: 'Surfing', skate: 'Skateboarding', jets: 'Fighter jet', ski: 'Skiing', swing: 'Swinging' };
function dress() {
  const o = now(); for (const k of ORDER) { const b = $('gpick').querySelector(`[data-game=${k}]`), q = o[k]; if (b) { b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = q ? q.n : 'Skis'; b.lastChild.textContent = q ? `${GAMES[k]}, level ${q.l}` : 'Coming soon'; b.classList.toggle('soon', !q); } }
  const c = $('coins'); if (c) c.textContent = num(S.coins); laid = ''; if (!scene) return; const old = was; was = Object.fromEntries(Object.entries(o).map(([k, q]) => [k, JSON.stringify(q.k)]));
  { const b = H.bike(), g = have.bikes; if (b.g.parent !== g) { g.clear(); g.add(b.g); } b.g.visible = true; b.g.position.set(0, 0, 0); b.g.rotation.set(0, 0, .10, 'YXZ'); b.steer.rotation.set(0, .30, 0); b.arms.visible = false; if (b.holo) b.holo.mesh.visible = false; drawDash(b, { kmh: 0, rpm: 0, gear: BIKES[S.cur].dash === 'holo' ? 'P' : 'N', nitro: 1, km: 0, lean: 0, brake: 0, boost: 0, steer: 0, night: 1, t: 0, clock: '' }); }
  if (old.surf !== was.surf) { const g = have.surf; g.userData.b?.dispose(); g.clear(); const b = new Board(D.lit, o.surf.k); b.u.uTeal.value = new T.Color(.10, .10, .11); g.userData.b = b; const L = b.S.L; b.mesh.rotation.set(-Math.PI / 2, 0, 0); const a = new T.Group(); a.rotation.y = Math.PI; a.position.set(0, L / 2 + .012, 0); a.add(b.mesh); const lean = new T.Group(); lean.rotation.set(L > 2.5 ? -.20 : -.10, -.18, 0, 'YXZ'); lean.add(a); lean.position.set(0, .075, .06); g.add(lean); }
  if (old.skate !== was.skate) { const g = have.skate; g.traverse(m => m.geometry?.dispose()); g.clear(); const m = deck(D.wood, ...o.skate.k); m.matrixAutoUpdate = true; m.rotation.z = Math.PI / 2; const a = new T.Group(); a.rotation.y = -Math.PI / 2; a.position.y = .41; a.add(m); const lean = new T.Group(); lean.rotation.set(-.27, -.05, .10, 'YXZ'); lean.position.set(0, 0, .315); lean.add(a); g.add(lean); }
  if (old.ski !== was.ski) { const g = have.ski; g.userData.d?.forEach(q => q.dispose()); g.clear(); const [ski, top] = o.ski.k, a = buildSkis({ ski, top }, { gap: .25, small: 1 }), p = buildPoles(), L = SKIS[ski].L, lean = new T.Group(); a.rotation.set(-Math.PI / 2, 0, Math.PI); a.position.set(0, L / 2 + .004, .035); p.position.set(0, 0, .03); lean.add(a, p); lean.rotation.x = -4 * rad; lean.position.set(0, .082, .085); g.add(lean); g.userData.d = [a, p]; }
  if (have.hero && old.swing !== was.swing) have.hero.wear(o.swing.k);
  if (have.jet && old.jets !== was.jets) { const J = have.jet, q = o.jets; J.missiles = q.miss; J.paint(q.m.paint, q.own); J.fit({ ...q.m.fit, finish: q.m.finish }); J.more.gear.visible = true; J.fly(null, 9); for (const f of J.fl) f.g.visible = false; J.g.updateMatrixWorld(); J.shadow(H.R); }
}
function build() {
  scene = new T.Scene(); cam = new T.PerspectiveCamera(36, 2, .1, 90); at = LOOK.clone(); room = new Room(H.R, D); scene.add(room.g); scene.environment = room.pm.texture; scene.environmentIntensity = 1.9; scene.fog = new T.FogExp2(0x000000, 0); // same kinds of light and haze as on the road, so the bike needs no new shaders there
  hemi = new T.HemisphereLight(0xb9c4de, 0x8a7662, 1.0); key = new T.DirectionalLight(0xffe0b8, 2.5); key.position.set(-2.2, 5.2, 5.4); spot = new T.SpotLight(0xfff0dc, 0, 70, .42, .8, 1.6); for (const l of [hemi, key, spot]) l.layers.enableAll(); scene.add(hemi, key, key.target, spot, spot.target);
  const L = key.position.clone().normalize(), sky = c => ({ envRT: room.env, L, sunC: new T.Color(...c) }); D.lit = sky([2.6, 2.2, 1.75]); D.air = sky([3.1, 2.65, 2.1]);
  const m = D.wood = mats(); for (const [k, v] of Object.entries({ sunD: L, sunC: new T.Color(1.55, 1.3, 1.02), skyC: new T.Color(.42, .40, .42), gndC: new T.Color(.26, .22, .19), lowC: new T.Color(.5, .3, .2), topC: new T.Color(.2, .2, .3), night: 0, shK: 0 })) m.uniforms[k] = { value: v }; // its own light, apart from the skating game's
  for (const k of ORDER) { const s = SPOTS[k], g = have[k] = new T.Group(); g.position.set(s.x, s.y || 0, s.z); g.rotation.y = (s.turn || 0) * rad; scene.add(g); }
  const box = (k, w, h, d, x = 0, y = h / 2, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d)); b.position.set(x, y, z); b.visible = false; b.userData.k = k; have[k].add(b); hits.push(b); return b; }; D.box = box;
  const keep = { ski: [[1, 1.9, .7]], skate: [[.85, 1, .7]], surf: [[.75, 2.3, .6]], swing: [[.62, 1.9, .6]], jets: [[2.8, 2.4, 16.5, 0, .1, -.6], [12.4, .7, 5.4, 0, 0, 1.6], [3.4, 2.6, 4, 0, 1.3, 5.4]] }, hold = new T.Group(); scene.add(hold); for (const [k, L] of Object.entries(keep)) for (const a of L) { const b = box(k, ...a); hold.attach(b); } { const b = box('bikes', .85, 1.25, 2.15); hold.attach(b); } scene.updateMatrixWorld(true);
}
async function jet() { const d = await HeroJet.load('small'); const J = have.jet = new HeroJet(d, D.air, 'steel'); J.u.uGround.value.setRGB(.20, .17, .15); J.g.position.copy(have.jets.position); J.g.rotation.y = have.jets.rotation.y; scene.add(J.g); }

/** Halyard himself, standing easy; he comes in a moment after the room, since his shape is a file of its own */
async function halyard() { const [{ Hero }, { Moves }, { uniforms }, { HIP }] = await Promise.all([import('../swing/hero.js'), import('../swing/moves.js'), import('../swing/stone.js'), import('../swing/fly.js')]); const u = uniforms(D.lit, D.noise ||= bakeTextures(H.R).noise), one = new T.DataTexture(new Uint8Array([0, 255, 0, 255]), 1, 1); one.needsUpdate = true; u.tMap.value = one; u.uShade.value = 0; u.uFog.value = 0; const h = have.hero = new Hero(u), s = SPOTS.swing, m = new Moves(h), f = { mode: 'run', p: V(s.x, HIP, s.z), v: V(0, 0, 0), face: 2.86, still: .5, stand: 1, landT: 9, landV: 0, t: 9, in: {}, foot: 0 }; for (let i = 0; i < 90; i++) m.update(1 / 60, f); h.g.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = false; }); h.wear(now().swing.k); scene.add(h.g); D.u = u; /* the soft dark under his boots */ const N = 64, d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const x = (i % N + .5) / N * 2 - 1, y = ((i / N | 0) + .5) / N * 2 - 1, g = (a, b, r) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / r), e = Math.max(0, 1 - Math.hypot(x, y)); d[i * 4 + 3] = 255 * Math.min(.8, .42 * e ** 1.2 + .55 * g(.17, .02, .016) + .55 * g(-.17, .02, .016)); } const t = new T.DataTexture(d, N, N); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; const q = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ map: t, color: 0, transparent: true, depthWrite: false, toneMapped: false })); q.rotation.x = -Math.PI / 2; q.position.set(s.x + .03, .006, s.z - .06); q.layers.enableAll(); scene.add(q); }
// ---------- coming and going ----------
const tall = () => H.asp() < 1.15;
export async function enter() {
  if (busy) return; busy = true; const l = $('load'); let ok = 0; if (!scene) { l.textContent = 'Opening the garage'; l.hidden = false; }
  try { if (!D) D = await Promise.race([load(), new Promise((_, n) => setTimeout(() => n(new Error('slow')), 25000))]); if (!scene) build(); if (!have.jet) await Promise.race([jet().then(() => { was.jets = ''; if (ok) dress(); }).catch(e => console.warn('garage jet', e)), new Promise(r => setTimeout(r, 9000))]); take(); ok = 1; if (!have.hero && !D.hero) D.hero = halyard().catch(e => { console.warn('garage hero', e); D.hero = null; }); } catch (e) { console.warn('garage', e); document.body.classList.remove('hall'); scene = null; }
  l.hidden = true; busy = false; return ok;
}
function take() {
  U0 = { b: U.uBend.value.clone(), l: U.uLampP.value.clone(), s: U.uSun.value.clone(), c: U.uSunC.value.clone() }; U.uBend.value.set(0, 0, 0, 1); U.uLampP.value.z = 0; U.uSun.value.copy(key.position).normalize(); U.uSunC.value.setRGB(0, 0, 0);
  document.body.classList.add('hall'); H.take(api, 'hall'); pick = -1; zoom = null; pan = panTo = 0; fade = calm ? 1 : 0; spotK = 0; dress(); mark();
}
export function leave() { document.body.classList.remove('hall', 'tallhall'); if (U0) { U.uBend.value.copy(U0.b); U.uLampP.value.copy(U0.l); U.uSun.value.copy(U0.s); U.uSunC.value.copy(U0.c); U0 = null; } H.rehome(); rest(); H.give(); }
/** gives the graphics memory back while another game is open; everything is sent again on the next visit */
function rest() { room.rest(); const J = have.jet; if (!J) return; for (const k of ['tM', 'tN', 'tK', 'tC']) J.u[k].value.dispose(); J.rt.dispose(); J.mesh.geometry.dispose(); was.jets = ''; }
/** the eye moves up to what was picked while the picture fades; resolves when its game may load */
export const approach = k => calm || !scene || H.asp() === 0 ? Promise.resolve() : new Promise(r => { zoom = { k, t: 0, done: r }; setTimeout(r, 700); });
/** a pick that came to nothing (no connection): back to the whole room */
export const stay = () => { zoom = null; fade = 1; };

// ---------- every frame ----------
const a3 = V(0, 0, 0), b3 = V(0, 0, 0);
function place(dt) {
  const A = H.asp(), T_ = tall(), k = ORDER[pick], s = SPOTS[k]; t += dt; drift = calm ? 0 : Math.sin(t * .22) * .16; pan += (panTo - pan) * (1 - Math.exp(-dt * 5)); cam.aspect = A;
  if (!T_) { cam.fov = 2 * Math.atan(Math.tan(32 * rad) / A) / rad; cam.position.set(EYE.x + drift + pan * .5, EYE.y + (calm ? 0 : Math.sin(t * .31) * .025), EYE.z); at.set(LOOK.x + drift * .35 + pan * .28, LOOK.y, LOOK.z); const extra = cam.fov - 32.1; if (extra > 0) at.y -= Math.tan(extra * .16 * rad) * 6.2; } // a taller window shows a little more floor than roof
  else { const x = (pick < 0 ? SPOTS.bikes : s).x * (k === 'jets' ? 0 : 1); panTo = cl(x, -2.9, 2.9); cam.fov = 58; cam.position.set(pan + drift * .5, 1.45, 5.4); at.set(pan, .55, 0); }
  if (zoom) { zoom.t += dt / .5; const q = sm(zoom.t), g = SPOTS[zoom.k], f = V(...g.from); cam.position.lerp(f, q * .8); at.lerp(a3.set(g.x, zoom.k === 'jets' ? 2.3 : .75, g.z), q); fade = 1 - sm((zoom.t - .35) / .65); if (zoom.t >= 1) { const d = zoom.done; zoom.done = () => { }; d(); } } else fade = Math.min(1, fade + dt * 3.2);
  cam.up.set(0, 1, 0); cam.lookAt(at); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
/** a place in the room to a place on the screen, in the game's own pixels */
function spotOn(x, y, z) { const [w, h] = size(); a3.set(x, y, z).project(cam); return [(a3.x * .5 + .5) * w, (.5 - a3.y * .5) * h]; }
/** where every name goes. q: for each vehicle, its place on the screen p, its name's size w and h, over (beside it, not under it) and own (at its own foot, not in the front row's line): the jet's name stays off the surfboard, and the surfboard's off the skateboard; I: how far notch and home bar reach in */
export function lay(q, I, w, h) { const lim = (x, a, b) => Math.min(b, Math.max(a, x)), low = Math.max(...q.filter(b => !b.over && !b.own).map(b => b.p[1])); let edge = I.l + 8; const board = q.find(b => b.own), deck = q.find(b => b.k === 'skate'); return q.map(b => { const row = !b.over && !b.own, right = w - I.r - b.w - 8, x = b.over ? lim(b.p[0], I.l + 8, Math.min(right, board ? board.p[0] - w * .034 - b.w : right)) : lim(b.own && deck ? Math.max(b.p[0] - b.w / 2, deck.p[0] + w * .05) : b.p[0] - b.w / 2, row ? edge : I.l + 8, right), y = Math.max(54, b.over ? b.p[1] - b.h : Math.min((row ? low : b.p[1]) + 8, h - I.b - b.h - 3)); if (row) edge = x + b.w + 8; return [x, y]; }); }
let laid = '', again = 0, names = []; function labels() {
  const [w, h] = size(), T_ = tall(), id = w + '/' + h + T_; if (laid !== id || ++again > 40) { laid = id; again = 0; document.body.classList.toggle('tallhall', T_); labels.in = api.insets || insets(); names = ORDER.map(k => { const e = $('gpick').querySelector(`[data-game=${k}]`), s = SPOTS[k]; return { k, e, w: e?.offsetWidth || 120, h: e?.offsetHeight || 42, over: !!s.over, own: !!s.own }; }).filter(b => b.e); } if (T_) return; // measured now and then, not every frame
  for (const b of names) { const s = SPOTS[b.k]; b.p = s.over ? spotOn(...s.over) : spotOn(s.x, 0, s.z + s.foot); } lay(names, labels.in, w, h).forEach(([x, y], i) => { const b = names[i], v = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (b.e.dataset.at !== v) b.e.style.transform = b.e.dataset.at = v; });
}
/** how far the notch and the home bar reach in, measured on the page since they depend on how the phone is held */
function insets() { const e = document.createElement('div'); e.style.cssText = 'position:fixed;visibility:hidden;left:var(--l);right:var(--r);top:var(--t);bottom:var(--b)'; document.body.append(e); const [w, h] = size(), r = { l: e.offsetLeft || 0, b: 0, r: 0 }; if (e.offsetWidth && e.offsetWidth <= w) { r.r = Math.max(0, w - e.offsetWidth - r.l); r.b = Math.max(0, h - e.offsetHeight - (e.offsetTop || 0)); } e.remove(); return r; }
const api = {
  frame(dt) { if (!scene || busy) return; place(dt); labels(); const k = ORDER[pick], s = SPOTS[k], u = room.u; spotK += ((s ? 1 : 0) - spotK) * (1 - Math.exp(-dt * 9)); if (s) u.uSel.value.set(s.x, s.z, 0, s.r); u.uSel.value.z = spotK * (k === 'jets' ? .55 : 1.1); this.draw(); },
  draw() { const P = H.P, d = H.det(); room.u.uT.value = t % 600; if (have.jet) have.jet.tick(cam.position, t, 0); drawLook(P, scene, cam, { time: t, sky: { expo: 1.18 }, sat: 1.06, bloom: .09, fade, first: () => { room.mirror(scene, cam, at, P.W, P.H, d > 1 ? 2 : d ? 3 : 5); if (have.jet) have.jet.u.uCam.value.copy(cam.position); H.R.setRenderTarget(P.mix); H.R.clear(); H.R.render(scene, cam); } }); },
  key(e, down) {
    if (!down || e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') || document.querySelector('.up')) return; const K = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (!$('setbox').hidden) { if (K === 'Escape' || K === 'Enter') $('setdone').click(); return; } if (busy || zoom) return;
    if (K === 'ArrowLeft' || K === 'a' || K === 'ArrowRight' || K === 'd') { const d = K === 'ArrowLeft' || K === 'a' ? -1 : 1; choose(pick < 0 ? 1 : (pick + d + ORDER.length) % ORDER.length); e.preventDefault(); } else if (K === 'Enter' || K === ' ') { e.preventDefault(); open(ORDER[pick < 0 ? 1 : pick]); } else if (K === 'Escape') $('b-set').click(); else if (K === 'f') document.querySelector('.b-full')?.click(); else if ('123456'.includes(K)) open(ORDER[+K - 1]);
  },
  adm(k, v) { if (k === 'lvl') S.xp = Math.max(S.xp, needXP(level() + v)); else S.coins += v; save(); dress(); return `Now riding level ${level()} with ${num(S.coins)} coins.`; }, get level() { return level(); }, hide() { }, refresh() { dress(); }, mode: 'menu', get have() { return have; }, get pick() { return ORDER[pick]; }, get scene() { return scene; }, get cam() { return cam; }, get at() { return at; }, get room() { return room; }, get names() { return names; }, get zoom() { return zoom; }, set t(v) { t = v; }, set fade(v) { fade = v; }, place, hit, dress,
};
export { api };
function mark() { for (const k of ORDER) $('gpick').querySelector(`[data-game=${k}]`)?.classList.toggle('on', ORDER[pick] === k); }
function choose(i) { if (i === pick) return; pick = i; mark(); }
const open = k => { if (k && !busy && !zoom) { choose(ORDER.indexOf(k)); $('gpick').querySelector(`[data-game=${k}]`)?.click(); } };
const ray = new T.Raycaster(), ndc = new T.Vector2(); ray.layers.enableAll();
/** which vehicle is at this spot of the screen; near ones win over the jet behind them */
function hit(x, y) { const [w, h] = size(); ndc.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(ndc, cam); const r = ray.intersectObjects(hits, false); return r.length ? r[0].object.userData.k : null; }
function controls() {
  const z = $('h-pad'); let id = null, x0 = 0, y0 = 0, moved = 0, p0 = 0;
  z.addEventListener('pointerdown', e => { if (!scene || id !== null) return; id = e.pointerId; [x0, y0] = pt(e); moved = 0; p0 = panTo; z.setPointerCapture?.(id); choose(ORDER.indexOf(hit(x0, y0))); });
  z.addEventListener('pointermove', e => { if (!scene || zoom) return; const [x, y] = pt(e); if (e.pointerId === id) { if (Math.hypot(x - x0, y - y0) > 12) moved = 1; if (moved && !tall()) panTo = cl(p0 - (x - x0) * .005, -1, 1); return; } if (e.pointerType === 'mouse') { const k = hit(x, y); choose(ORDER.indexOf(k)); z.style.cursor = k ? 'pointer' : ''; if (!tall()) panTo = (x / size()[0] - .5) * .7; } });
  const up = e => { if (e.pointerId !== id) return; id = null; if (!scene || e.type !== 'pointerup') return; const [x, y] = pt(e); if (!moved) { const k = hit(x, y); if (k) open(k); } else if (tall() && Math.abs(x - x0) > 40) choose(cl((pick < 0 ? 1 : pick) + (x < x0 ? 1 : -1), 0, ORDER.length - 1)); }; for (const n of ['pointerup', 'pointercancel']) z.addEventListener(n, up);
  $('gpick').addEventListener('pointerover', e => { const b = e.target.closest?.('[data-game]'); if (b && e.pointerType === 'mouse') choose(ORDER.indexOf(b.dataset.game)); });
}
