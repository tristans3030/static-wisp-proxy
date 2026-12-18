importScripts('./scramjet-static/scramjet-engine/scramjet-all.js');

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    await scramjet.loadConfig();
    if (!scramjet.route(event)) return fetch(event.request);
    return scramjet.fetch(event);
  })());
});