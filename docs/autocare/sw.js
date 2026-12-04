/* AutoCare: офлайн-кеш. Версія змінюється при кожній збірці. */
const CACHE = 'autocare-c3320891';
const FILES = ["./","index.html","styles.css","manifest.webmanifest","js/data.js","js/db.js","js/logic.js","js/ui.js","js/charts.js","js/notify.js","js/report.js","js/demo.js","js/views/home.js","js/views/maint.js","js/views/expenses.js","js/views/car.js","js/views/reminders.js","js/views/profile.js","js/app.js","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('autocare-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Спершу мережа (щоб отримувати оновлення), без мережі — кеш.
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || c.match('index.html')))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const url = (e.notification.data && e.notification.data.url) || './';
    for (const c of list) { if ('focus' in c) { c.navigate && c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
