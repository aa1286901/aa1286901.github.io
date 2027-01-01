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
  const assets = ['team-demo.json','team-ui.css','team-ui.js','wl-icons.js','inventory.js','crm.js','logistics.js','finance.js']
  if (url.pathname === home.pathname || assets.some(file => new URL(file, home).pathname === url.pathname)) {
    event.respondWith(fetch(request, {cache: 'no-store'}))
  }
})
