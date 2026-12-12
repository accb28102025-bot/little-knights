// Little Knights service worker.
// Online: the app page always comes fresh from the network (so updates show at once).
// Offline: everything is served from the saved copy.
const CACHE = 'little-knights-66f182ad9a';
const MEDIA = 'little-knights-media'; // sounds and recorded voices: named by content, kept across updates
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const page = req.mode === 'navigate' || req.url.endsWith('/index.html');
  if (/\/(sfx|voice)\/[\w-]+\.mp3$/.test(new URL(req.url).pathname)) {
    e.respondWith(caches.open(MEDIA).then(c => c.match(req.url).then(hit => hit || fetch(req.url).then(r => { if (r && r.status === 200) c.put(req.url, r.clone()); return r; }))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    if (page) {
      try { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok) c.put('./index.html', r.clone()); return r; }
      catch (err) { return (await c.match('./index.html')) || (await c.match('./')); }
    }
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
