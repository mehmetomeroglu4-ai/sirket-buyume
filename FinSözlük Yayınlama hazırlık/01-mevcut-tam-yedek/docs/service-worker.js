// FinSozluk production no longer uses the legacy offline app shell.
// Retire previously installed service workers and their stale cache so visitors
// cannot be served the old CompaniesMarketCap interface after the migration.
self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith('sirket-buyume-'))
        .map(key => caches.delete(key))
    );
    await self.registration.unregister();
  })());
});
