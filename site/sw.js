const CACHE = 'nova-care-app-v3';
const SHELL = ['./', './index.html', './styles.css', './app.js', './products.js', './settings.js', './languages.js',
  './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  ...['computer','headphones','lamp','shoes','watch','speaker','chair'].map(name => './images/' + name + '.svg')];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('nova-care-app-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request).then(saved =>
    saved || (event.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
