/* Офлайн-кеш. Версія змінюється при кожній збірці. */
const CACHE = 'gymlog-787b52207e';
const FILES = ["./","index.html","styles.css","manifest.webmanifest","js/catalog.js","js/store.js","js/ui.js","js/stats.js","js/chart.js","js/timer.js","js/views/home.js","js/views/workout.js","js/views/history.js","js/views/progress.js","js/views/settings.js","js/app.js","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gymlog-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Спершу мережа (щоб отримувати оновлення), без мережі — кеш.
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
