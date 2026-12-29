// Tilt steering: reads how far the phone is rolled, whatever way up it is held.
import { S } from './save.js';
import { view } from './screen.js';
export const tilt = { value: 0, raw: 0, live: 0, state: 'off' }; // state: off | asking | on | unavailable
let on = false, zero = null, got = 0;
function read(e) {
  if (e.beta == null || e.gamma == null) return; got = performance.now();
  const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180, a = (((screen.orientation?.angle ?? window.orientation ?? 0) + view.rot) % 360) * Math.PI / 180;
  const ux = -Math.cos(b) * Math.sin(g), uy = Math.sin(b); tilt.raw = -(ux * Math.cos(a) - uy * Math.sin(a)); // sideways part of "up", in screen space
  if (zero === null) zero = Math.abs(tilt.raw) < .35 ? tilt.raw : 0; const full = [.5, .36, .24][S.sens ?? 1]; let v = (tilt.raw - zero) / full; const d = .05; v = Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d);
  tilt.value = Math.max(-1, Math.min(1, v));
}
export const level = () => { zero = tilt.raw; tilt.value = 0; };
export const useTilt = () => S.tilt === 1 && tilt.state === 'on' && performance.now() - got < 1500;
/** Call from a tap. Resolves to true once the phone is sending movement. */
export async function startTilt() {
  if (on && performance.now() - got < 1500) return true; tilt.state = 'asking';
  try { // the page itself needs a go-ahead before the browser asks
    const ios = typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission; let first = null; if (ios) first = DeviceOrientationEvent.requestPermission().catch(() => 'later');
    const p = await Promise.race([undefined?.use?.('permissions') ?? null, new Promise(r => setTimeout(r, 4000, null))]); if (p) { let st = null; try { st = await p.state('motion'); } catch { } if (st === 'unavailable') { tilt.state = 'unavailable'; return false; } if (st !== 'granted') await p.request(['motion']); }
    if (ios && await first !== 'granted') { const r = await DeviceOrientationEvent.requestPermission().catch(() => 'denied'); if (r !== 'granted') { tilt.state = 'unavailable'; return false; } }
  } catch { }
  if (!on) { addEventListener('deviceorientation', read); on = true; } const t0 = performance.now(); while (performance.now() - t0 < 1600) { if (got > t0) { tilt.state = 'on'; return true; } await new Promise(r => setTimeout(r, 80)); }
  tilt.state = 'unavailable'; return false;
}
