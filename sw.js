// Offline copy of the game. Online, the newest page always wins; the copy is only used when the network is missing or very slow.
const V = '25c9893e4e', FILES = ["vendor/three-0.187.0/three.module.js","vendor/three-0.187.0/three.core.js","vendor/fonts/saira-semi-condensed-latin-ext-500-normal.woff2","vendor/fonts/saira-semi-condensed-latin-ext-600-normal.woff2","vendor/fonts/saira-semi-condensed-latin-ext-700-normal.woff2","vendor/fonts/saira-semi-condensed-latin-500-normal.woff2","vendor/fonts/saira-semi-condensed-latin-600-normal.woff2","vendor/fonts/saira-semi-condensed-latin-700-normal.woff2","v/25c9893e4e/js/audio.js","v/25c9893e4e/js/bikemodel.js","v/25c9893e4e/js/bikes.js","v/25c9893e4e/js/core.js","v/25c9893e4e/js/main.js","v/25c9893e4e/js/maps/atlas.js","v/25c9893e4e/js/maps/fuji.js","v/25c9893e4e/js/maps/iceland.js","v/25c9893e4e/js/maps/keys.js","v/25c9893e4e/js/maps/kit.js","v/25c9893e4e/js/maps/list.js","v/25c9893e4e/js/maps/monument.js","v/25c9893e4e/js/maps/oaxaca.js","v/25c9893e4e/js/maps/tokyo.js","v/25c9893e4e/js/maps.js","v/25c9893e4e/js/post.js","v/25c9893e4e/js/save.js","v/25c9893e4e/js/savecode.js","v/25c9893e4e/js/screen.js","v/25c9893e4e/js/tilt.js","v/25c9893e4e/js/town.js","v/25c9893e4e/js/ui.js","v/25c9893e4e/js/vehicles.js","v/25c9893e4e/style.css","v/25c9893e4e/js/web.js"];
const HOME = self.registration.scope, OURS = 'afterdark-highway ' + new URL(HOME).pathname + ' ', NAME = OURS + V, at = p => new URL(p, HOME).href;
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  try { // the page and its files must be the same version, so stop if the site is halfway through an update
    const page = await fetch(HOME, { cache: 'reload' }); if (!page.ok || !(await page.clone().text()).includes('v/' + V + '/')) throw new Error('not ready');
    await c.put(HOME, page); await c.addAll(FILES.map(at));
  } catch (x) { await caches.delete(NAME); throw x; }
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith(OURS) && k !== NAME) await caches.delete(k); })()));
async function page() {
  const c = await caches.open(NAME), old = await c.match(HOME), net = fetch(HOME, { cache: 'no-cache' }).then(r => r.ok ? r : Promise.reject(new Error('bad answer')));
  if (!old) return net; return Promise.race([net.catch(() => old.clone()), new Promise(r => setTimeout(() => r(old.clone()), 3500))]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return; const p = u.origin + u.pathname;
  if (e.request.mode === 'navigate') { if (p === HOME || p === at('index.html')) e.respondWith(page()); return; }
  e.respondWith((async () => (await (await caches.open(NAME)).match(p)) || fetch(e.request))());
});
