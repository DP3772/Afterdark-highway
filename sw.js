// Offline copy of the game. Online, the newest page always wins; the copy is only used when the network is missing or very slow.
const V = 'e6b0c7cf76', FILES = ["vendor/three-0.187.0/three.module.js","vendor/three-0.187.0/three.core.js","vendor/fonts/saira-semi-condensed-latin-ext-500-normal.woff2","vendor/fonts/saira-semi-condensed-latin-ext-600-normal.woff2","vendor/fonts/saira-semi-condensed-latin-ext-700-normal.woff2","vendor/fonts/saira-semi-condensed-latin-500-normal.woff2","vendor/fonts/saira-semi-condensed-latin-600-normal.woff2","vendor/fonts/saira-semi-condensed-latin-700-normal.woff2","v/e6b0c7cf76/js/audio.js","v/e6b0c7cf76/js/bikemodel.js","v/e6b0c7cf76/js/bikes.js","v/e6b0c7cf76/js/core.js","v/e6b0c7cf76/js/main.js","v/e6b0c7cf76/js/maps/atlas.js","v/e6b0c7cf76/js/maps/fuji.js","v/e6b0c7cf76/js/maps/iceland.js","v/e6b0c7cf76/js/maps/keys.js","v/e6b0c7cf76/js/maps/kit.js","v/e6b0c7cf76/js/maps/list.js","v/e6b0c7cf76/js/maps/monument.js","v/e6b0c7cf76/js/maps/oaxaca.js","v/e6b0c7cf76/js/maps/tokyo.js","v/e6b0c7cf76/js/maps.js","v/e6b0c7cf76/js/post.js","v/e6b0c7cf76/js/save.js","v/e6b0c7cf76/js/savecode.js","v/e6b0c7cf76/js/screen.js","v/e6b0c7cf76/js/tilt.js","v/e6b0c7cf76/js/town.js","v/e6b0c7cf76/js/ui.js","v/e6b0c7cf76/js/vehicles.js","v/e6b0c7cf76/style.css","v/e6b0c7cf76/js/web.js"];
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
