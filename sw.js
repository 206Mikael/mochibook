const CACHE_NAME = 'mochibook-v6';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/apple-touch-icon.png',
  './icons/icon-512.png',
  './styles/tokens.css',
  './styles/main.css',
  './styles/editor.css',
  './styles/flipbook.css',
  './styles/pet.css',
  './styles/mobile.css',
  './js/app.js',
  './js/cloud.js',
  './js/db.js',
  './js/data.js',
  './js/crypto.js',
  './js/state.js',
  './js/components/cloudModal.js',
  './js/components/pinLock.js',
  './js/components/bookshelf.js',
  './js/components/editor.js',
  './js/components/scrapbook.js',
  './js/components/audio.js',
  './js/components/handDrawn.js',
  './js/components/flipbook.js',
  './js/components/exporter.js',
  './js/components/pet.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
