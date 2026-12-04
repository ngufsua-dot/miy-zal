// Збірка: dist/pwa (встановлювана PWA) і dist/artifact.html (одна сторінка для перегляду в Claude).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = path.join(root, 'src'), dist = path.join(root, 'dist'), pwa = path.join(dist, 'pwa');
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(src, pwa, { recursive: true });

const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const css = fs.readFileSync(path.join(src, 'styles.css'), 'utf8');
const js = scripts.map(s => fs.readFileSync(path.join(src, s), 'utf8')).join('\n');

// Іконки
const { chromium } = require('playwright');
const svg = fs.readFileSync(path.join(root, 'tools/icon.svg'), 'utf8');
fs.mkdirSync(path.join(pwa, 'icons'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0}svg{width:${size}px;height:${size}px;display:block}</style>${svg}`);
  await page.screenshot({ path: path.join(pwa, 'icons', name) });
}
await browser.close();

// Маніфест
fs.writeFileSync(path.join(pwa, 'manifest.webmanifest'), JSON.stringify({
  name: 'Мій зал — щоденник тренувань', short_name: 'Мій зал', lang: 'uk',
  start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
  background_color: '#0b0c0e', theme_color: '#0b0c0e',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
}, null, 2));

// Service worker: офлайн-кеш оболонки, версія = хеш вмісту
const files = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', ...scripts, 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const ver = crypto.createHash('sha1').update(html + css + js).digest('hex').slice(0, 10);
fs.writeFileSync(path.join(pwa, 'sw.js'), `/* Офлайн-кеш. Версія змінюється при кожній збірці. */
const CACHE = 'gymlog-${ver}';
const FILES = ${JSON.stringify(files)};
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gymlog-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Спершу мережа (щоб отримувати оновлення), без мережі — кеш.
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
`);

// Сторінка для Claude: лише вміст (обгортку додає платформа)
const body = html.split('<!--BODY-->')[1].split('<!--/BODY-->')[0];
const art = `<title>Мій зал</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>
${css}
</style>
${body}
<script>
{
${js.replace(/<\/script/gi, '<\\/script')}
}
</script>
`;
fs.writeFileSync(path.join(dist, 'artifact.html'), art);
console.log('built', ver, 'artifact', (art.length / 1024).toFixed(1) + 'KB');
