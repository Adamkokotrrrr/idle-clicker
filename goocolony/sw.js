// Keeps the whole game on the device so it opens with no connection.
const VERSION = 'goocolony-42e90471', FILES = ["./", "app.webmanifest", "engine.js", "fonts/400.woff2", "fonts/500.woff2", "fonts/600.woff2", "fonts/700.woff2", "game.js", "icon-180.png", "icon-192.png", "icon-512.png", "nostr.js", "style.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('goocolony-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
