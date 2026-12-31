// Saves every game on the device so they all work offline.
// Online: always fetches the newest version (falls back to the saved copy if the network is slow or gone).
const CACHE = 'games-v1';
const GAMES = ['hole', 'sky', 'salon', 'colouring', 'world', 'words', 'bubbles', 'sort', 'fruit', 'driver', 'pizza', 'tower', 'runner', 'tt'];
const FILES = ['./', 'manifest.webmanifest', 'shared/ui.css', 'shared/ui.js', 'shared/update.js', 'shared/tilt.js', 'shared/geo.js', 'shared/three.module.min.js', 'shared/grandstander.woff2', 'shared/icon-180.png', 'shared/icon-192.png', 'shared/icon-512.png',
  'colouring/pages.js', 'sky/jets.js', 'sky/flight.js', 'sky/sound.js', 'sky/sim.js', 'sky/simfly.js', 'sky/simworld.js', 'sky/simplanes.js', 'sky/simmissions.js', 'sky/simcockpit.js', 'world/people.js', 'world/scenes.js', 'world/draw.js', 'world/things.js', 'world/kit.js', 'world/map.js', 'world/sprites.js', 'world/brain.js', 'world/manor.js', 'salon/animals.js', 'salon/rig.js', 'salon/wear.js', 'salon/tools.js', 'salon/room.js', 'salon/noises.js', 'runner/models.js', 'tt/course.js', 'tt/bikes.js', 'tt/dash.js', 'tt/pit.js', ...GAMES.flatMap(g => [`${g}/`, `${g}/game.js`, `${g}/game.css`, `shared/thumbs/${g}.webp`])];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('games-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// shared/update.js asks for this when a new version has been published.
self.addEventListener('message', e => { if (e.data !== 'refresh') return;
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => true, () => false).then(ok => e.ports[0]?.postMessage(ok))); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), saved = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok && !r.redirected) e.waitUntil(c.put(u.origin + u.pathname, r.clone())); return r; });
    if (!saved) return net;
    net.catch(() => {});
    return Promise.race([net.then(r => r.ok ? r : saved), new Promise(r => setTimeout(r, 2500, saved))]).catch(() => saved);
  })());
});
