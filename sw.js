// Service worker: makes the app work offline, like the Android version.
// Bump VERSION whenever app files change so clients pick up the new copy.
const VERSION = 'kitaphana-v23';
const DEV = ['localhost', '127.0.0.1'].includes(self.location.hostname);

const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/fonts.css',
  'css/styles.css',
  'js/app.js',
  'js/store.js',
  'js/i18n.js',
  'js/data.js',
  'js/icons.js',
  'js/ui.js',
  'js/appearance.js',
  'js/markdown.js',
  'js/nav.js',
  'js/cards.js',
  'js/ai-client.js',
  'js/whats-new.js',
  'js/pages/home.js',
  'js/pages/book.js',
  'js/pages/topic.js',
  'js/pages/saved.js',
  'js/pages/settings.js',
  'js/pages/about-app.js',
  'js/pages/about-us.js',
  'js/pages/ai.js',
  'data/ui.json',
  'data/content-TM.json',
  'assets/fonts/framd.ttf',
  'assets/fonts/source-serif-4-latin.woff2',
  'assets/fonts/source-serif-4-latin-ext.woff2',
  'assets/fonts/libre-franklin-latin.woff2',
  'assets/fonts/libre-franklin-latin-ext.woff2',
  'assets/img/icon_app.png',
  'assets/img/icon-192.png',
  ...['w', 's', 'su', 'a', 'r'].map((x) => `assets/img/icon_app_${x}.png`),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16].map((n) => `assets/img/kitap${n}.png`),
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.includes('/api/')) return;

  // Same-origin files: serve from cache, refresh in the background (stale-while-revalidate).
  const sameOrigin = url.origin === self.location.origin;
  if (!sameOrigin) return;

  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      if (DEV && sameOrigin) {
        // While developing locally: network first so edits show up on reload.
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone());
          return res;
        } catch {
          return (await cache.match(req, { ignoreSearch: true })) || Response.error();
        }
      }
      const cached = await cache.match(req, { ignoreSearch: sameOrigin });
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => cached || Response.error());
      return cached || network;
    }),
  );
});
