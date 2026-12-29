// Offline copy of the game. Online, the newest page always wins; the copy is only used when the network is missing or very slow.
const V = 'c53fd742da', FILES = ["vendor/three-0.187.0/three.module.js","vendor/three-0.187.0/three.core.js","vendor/fonts/saira-semi-condensed-latin-ext-500-normal.woff2","vendor/fonts/saira-semi-condensed-latin-ext-600-normal.woff2","vendor/fonts/saira-semi-condensed-latin-ext-700-normal.woff2","vendor/fonts/saira-semi-condensed-latin-500-normal.woff2","vendor/fonts/saira-semi-condensed-latin-600-normal.woff2","vendor/fonts/saira-semi-condensed-latin-700-normal.woff2","v/c53fd742da/js/audio.js","v/c53fd742da/js/bikemodel.js","v/c53fd742da/js/bikes.js","v/c53fd742da/js/core.js","v/c53fd742da/js/main.js","v/c53fd742da/js/maps/atlas.js","v/c53fd742da/js/maps/fuji.js","v/c53fd742da/js/maps/iceland.js","v/c53fd742da/js/maps/keys.js","v/c53fd742da/js/maps/kit.js","v/c53fd742da/js/maps/list.js","v/c53fd742da/js/maps/monument.js","v/c53fd742da/js/maps/oaxaca.js","v/c53fd742da/js/maps/tokyo.js","v/c53fd742da/js/maps.js","v/c53fd742da/js/post.js","v/c53fd742da/js/save.js","v/c53fd742da/js/savecode.js","v/c53fd742da/js/screen.js","v/c53fd742da/js/surf/beaches.js","v/c53fd742da/js/surf/board.js","v/c53fd742da/js/surf/gear.js","v/c53fd742da/js/surf/look.js","v/c53fd742da/js/surf/motion.js","v/c53fd742da/js/surf/ride.js","v/c53fd742da/js/surf/shore.js","v/c53fd742da/js/surf/sky.js","v/c53fd742da/js/surf/solid.js","v/c53fd742da/js/surf/sound.js","v/c53fd742da/js/surf/spray.js","v/c53fd742da/js/surf/surf.js","v/c53fd742da/js/surf/surfer.js","v/c53fd742da/js/surf/water.js","v/c53fd742da/js/surf/wave.js","v/c53fd742da/js/surf/waves/beach.js","v/c53fd742da/js/surf/waves/gentle.js","v/c53fd742da/js/surf/waves/pipe.js","v/c53fd742da/js/surf/waves/point.js","v/c53fd742da/js/surf/waves/slab.js","v/c53fd742da/js/surf/world.js","v/c53fd742da/js/tilt.js","v/c53fd742da/js/town.js","v/c53fd742da/js/ui.js","v/c53fd742da/js/vehicles.js","v/c53fd742da/style.css","v/c53fd742da/js/web.js"];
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
