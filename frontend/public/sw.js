// Minimal service worker: makes the site installable without caching or
// intercepting any requests. All pages, API calls and images stay live from
// https://www.bsdosale.store.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {
  // Intentionally do not call respondWith: the browser uses the network.
});
