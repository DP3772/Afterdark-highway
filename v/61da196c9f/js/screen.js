// Sideways play: when the phone stays upright (rotation lock, or an app that won't rotate) the whole game is turned
// a quarter turn so it can be held sideways anyway. Also the full screen button.
import { S } from './save.js';
export const view = { rot: 0, land: false };
const H = document.documentElement;
export function layout() {
  const w = innerWidth, h = innerHeight, mode = S.side ?? 1, rot = mode && h > w * 1.05 ? (mode === 2 ? 270 : 90) : 0;
  view.rot = rot; view.land = !!rot || w > h * 1.05;
  H.style.setProperty('--vw', w + 'px'); H.style.setProperty('--vh', h + 'px'); H.style.setProperty('--cw', (rot ? h : w) + 'px'); H.style.setProperty('--ch', (rot ? w : h) + 'px'); H.dataset.rot = rot; H.classList.toggle('rot', !!rot); H.classList.toggle('land', view.land);
}
/** The game's own width and height, after any turn. */
export const size = () => view.rot ? [innerHeight, innerWidth] : [innerWidth, innerHeight];
/** A touch point in the game's own coordinates. */
export const pt = e => view.rot === 90 ? [e.clientY, innerWidth - e.clientX] : view.rot === 270 ? [innerHeight - e.clientY, e.clientX] : [e.clientX, e.clientY];
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
export const isFull = () => !!fsEl() || H.classList.contains('clean');
/** Real full screen where the browser allows it, with the phone locked sideways; otherwise a clean view without the extra readouts. Resolves to 'full', 'clean' or 'off'. */
export async function toggleFull() {
  if (fsEl()) { try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch { } return 'off'; }
  if (H.classList.contains('clean')) { H.classList.remove('clean'); return 'off'; }
  const f = H.requestFullscreen || H.webkitRequestFullscreen;
  if (f && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    try { await Promise.race([f.call(H, { navigationUI: 'hide' }), new Promise((_, n) => setTimeout(n, 1500))]); try { await screen.orientation?.lock?.('landscape'); } catch { } if (fsEl()) return 'full'; } catch { }
  }
  H.classList.add('clean'); return 'clean';
}
