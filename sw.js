// Offline copy of the game. Online, the newest page always wins; the copy is only used when the network is missing or very slow.
const V = '9bc47357b1', FILES = ["vendor/three-0.187.0/three.module.js","vendor/three-0.187.0/three.core.js","vendor/fonts/saira-semi-condensed-latin-ext-500-normal.woff2","vendor/fonts/saira-semi-condensed-latin-ext-600-normal.woff2","vendor/fonts/saira-semi-condensed-latin-ext-700-normal.woff2","vendor/fonts/saira-semi-condensed-latin-500-normal.woff2","vendor/fonts/saira-semi-condensed-latin-600-normal.woff2","vendor/fonts/saira-semi-condensed-latin-700-normal.woff2","v/9bc47357b1/js/audio.js","v/9bc47357b1/js/bikemodel.js","v/9bc47357b1/js/bikes.js","v/9bc47357b1/js/core.js","v/9bc47357b1/js/main.js","v/9bc47357b1/js/maps/atlas.js","v/9bc47357b1/js/maps/fuji.js","v/9bc47357b1/js/maps/iceland.js","v/9bc47357b1/js/maps/keys.js","v/9bc47357b1/js/maps/kit.js","v/9bc47357b1/js/maps/list.js","v/9bc47357b1/js/maps/monument.js","v/9bc47357b1/js/maps/oaxaca.js","v/9bc47357b1/js/maps/tokyo.js","v/9bc47357b1/js/maps.js","v/9bc47357b1/js/post.js","v/9bc47357b1/js/save.js","v/9bc47357b1/js/savecode.js","v/9bc47357b1/js/screen.js","v/9bc47357b1/js/surf/beaches.js","v/9bc47357b1/js/surf/board.js","v/9bc47357b1/js/surf/gear.js","v/9bc47357b1/js/surf/look.js","v/9bc47357b1/js/surf/motion.js","v/9bc47357b1/js/surf/ride.js","v/9bc47357b1/js/surf/shore.js","v/9bc47357b1/js/surf/ski.js","v/9bc47357b1/js/surf/sky.js","v/9bc47357b1/js/surf/solid.js","v/9bc47357b1/js/surf/sound.js","v/9bc47357b1/js/surf/spray.js","v/9bc47357b1/js/surf/surf.js","v/9bc47357b1/js/surf/surfer-hi.js","v/9bc47357b1/js/surf/surfer-lo.js","v/9bc47357b1/js/surf/surfer.js","v/9bc47357b1/js/surf/water.js","v/9bc47357b1/js/surf/wave.js","v/9bc47357b1/js/surf/waves/beach.js","v/9bc47357b1/js/surf/waves/gentle.js","v/9bc47357b1/js/surf/waves/pipe.js","v/9bc47357b1/js/surf/waves/point.js","v/9bc47357b1/js/surf/waves/slab.js","v/9bc47357b1/js/surf/world.js","v/9bc47357b1/js/tilt.js","v/9bc47357b1/js/town.js","v/9bc47357b1/js/ui.js","v/9bc47357b1/js/vehicles.js","v/9bc47357b1/style.css","v/9bc47357b1/js/web.js"];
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
