// The demo is network-only. Retire the previous offline shell on upgrade.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys
      .filter(key => key.startsWith('workline-team-pwa-'))
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const home = new URL(self.registration.scope)
  const demo = new URL('./team-demo.json', home)
  if (url.pathname === home.pathname || url.pathname === demo.pathname) {
    event.respondWith(fetch(request, {cache: 'no-store'}))
  }
})
