// Final picture for the surf game: the scene in one pass, then the bike game's own glow and film steps.
import * as T from 'three';
let flip; // a full-screen square with left and right swapped, for waves that break the other way
export function drawLook(P, scene, cam, { time, sky, sat = 1.05, fade = 1, bloom = .08, ca = 0, tint = [1, 1, 1], lift = [0, 0, 0], mir = 1, first = null }) {
  const r = P.r; cam.layers.enableAll(); if (first) first(); else { r.setRenderTarget(P.mix); r.clear(); r.render(scene, cam); }
  let src = P.mix; P.bl.forEach((x, i) => { const d = P.down.uniforms; d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; P.pass(P.down, x); src = x; });
  for (let i = P.bl.length - 1; i > 0; i--) { const x = P.bl[i], q = P.up.uniforms; q.t.value = x.texture; q.px.value.set(1 / x.width, 1 / x.height); q.k.value = .92; P.pass(P.up, P.bl[i - 1], false); }
  const f = P.fin.uniforms; f.t.value = P.mix.texture; f.b.value = P.bl[0].texture; f.time.value = time % 10; f.ca.value = ca; f.fade.value = fade; f.sat.value = sat; f.expo.value = sky.expo; f.tint.value.set(...tint); f.lift.value.set(...lift); f.bl.value = bloom; const q = P.quad, g = q.geometry;
  if (mir < 0) { if (!flip) { flip = new T.PlaneGeometry(2, 2); const u = flip.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } q.geometry = flip; } P.pass(P.fin, null); q.geometry = g;
}
