// What the website needs around the game: opening full screen from the Home Screen, playing offline, and a screen that stays on.
import { S } from './save.js';
import { box, copyCode } from './savecode.js';
const H = document.documentElement, B = document.body, app = H.classList.contains('app');
const phone = /iPhone|iPod/.test(navigator.userAgent), safari = /Version\/[\d.]+.*Safari\//.test(navigator.userAgent), SEEN = 'afterdark-hint-v1';
const canFull = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);

// ---------- iPhone: full screen comes from the Home Screen icon ----------
function hint(fromButton) {
  const some = S.xp > 0;
  const e = box(`<h2>Play it full screen</h2><p>On iPhone, the game fills the screen when you open it from your Home Screen.</p><ol>${safari ? '' : '<li>Open this page in <b>Safari</b>.</li>'}<li>Tap the menu button beside the address, then <b>Share</b>.</li><li>Tap <b>View More</b>, then <b>Add to Home Screen</b>.</li><li>Keep <b>Open as Web App</b> on and tap <b>Add</b>.</li></ol><p class="q">${some ? 'Your progress stays in this browser. Copy a save code first, then use it in Settings after you open the game from the icon.' : 'Add it before your first ride, because progress made here does not move to the icon by itself.'}</p>${some ? '<button data-c>Copy save code</button>' : ''}<button class="alt" data-x>${fromButton ? 'Hide the extras instead' : 'Play here for now'}</button>${fromButton ? '<button class="alt" data-n>Close</button>' : ''}`);
  const c = e.querySelector('[data-c]'); if (c) c.onclick = async () => { if (await copyCode()) c.textContent = 'Copied'; };
  e.querySelector('[data-x]').onclick = () => { e.remove(); if (fromButton) fromButton(); }; const n = e.querySelector('[data-n]'); if (n) n.onclick = () => e.remove();
}
if (phone && !app) {
  let pass = false; // the game's own button still works when they choose it
  document.addEventListener('click', e => { const b = e.target.closest?.('.b-full'); if (!b || pass || canFull() || H.classList.contains('clean')) return; e.stopImmediatePropagation(); e.preventDefault(); const riding = B.dataset.mode === 'ride'; if (riding) document.getElementById('b-pause')?.click(); hint(() => { if (riding) document.getElementById('setdone')?.click(); pass = true; try { b.click(); } finally { pass = false; } }); }, true);
  let seen = 1; try { seen = localStorage.getItem(SEEN); localStorage.setItem(SEEN, '1'); } catch { } if (!seen) hint();
}

// ---------- the phone sometimes settles on its real size a moment after opening or turning ----------
let w = innerWidth, h = innerHeight, end = 0, timer = 0; addEventListener('resize', () => { w = innerWidth; h = innerHeight; });
function watch() { end = Date.now() + 2200; if (!timer) timer = setInterval(() => { if (innerWidth !== w || innerHeight !== h) dispatchEvent(new Event('resize')); if (Date.now() > end) { clearInterval(timer); timer = 0; } }, 100); }
for (const n of ['orientationchange', 'pageshow']) addEventListener(n, watch); document.addEventListener('visibilitychange', () => { if (!document.hidden) watch(); }); watch();

// ---------- keep the screen on during a ride, since tilt steering never touches it ----------
let lock = null, asking = false;
async function awake() {
  const want = B.dataset.mode === 'ride' && !document.hidden; if (!navigator.wakeLock || asking) return;
  if (want && (!lock || lock.released)) { asking = true; try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } asking = false; if (B.dataset.mode !== 'ride') awake(); } else if (!want && lock) { const l = lock; lock = null; try { await l.release(); } catch { } }
}
new MutationObserver(awake).observe(B, { attributes: true, attributeFilter: ['data-mode'] }); document.addEventListener('visibilitychange', awake);

// ---------- a newer version of the game: load it in the garage, never during a ride or with a window open ----------
const mine = import.meta.url.match(/\/v\/(\w+)\//)?.[1]; let newer = '', asked = Date.now();
const idle = () => B.dataset.mode === 'menu' && !document.hidden && !document.querySelector('.up') && document.getElementById('setbox')?.hidden !== false;
function swap() { // one try per version every five minutes, so a slow or half finished update can never make it loop
  if (!newer || !idle()) return; try { const [v, t] = (sessionStorage.getItem('afterdark-tried') || '').split(' '); if (v === newer && Date.now() - t < 3e5) return; sessionStorage.setItem('afterdark-tried', newer + ' ' + Date.now()); } catch { return; } location.reload();
}
async function look() {
  if (!mine || document.hidden) return; if (Date.now() - asked > 20000) { asked = Date.now(); try { const r = await fetch('./sw.js', { cache: 'no-store' }), v = r.ok && (await r.text()).match(/const V = '(\w+)'/)?.[1]; /* the one file the offline copy never answers itself */ if (v && v !== mine) newer = v; } catch { } } swap();
}
document.addEventListener('visibilitychange', look); addEventListener('pageshow', look); new MutationObserver(() => { if (B.dataset.mode === 'menu') look(); }).observe(B, { attributes: true, attributeFilter: ['data-mode'] });

// ---------- offline play ----------
if ('serviceWorker' in navigator && isSecureContext) { const go = () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => { }); document.readyState === 'complete' ? go() : addEventListener('load', go); }
