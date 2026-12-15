const CACHE_PREFIX = 'workline-team-pwa-';
const CACHE = CACHE_PREFIX + 'v1';
const HOME = self.registration.scope;
const ASSETS = [HOME, './wl-data.js', './wl-icons.js', './team.webmanifest', './team-icon-192.png', './team-icon-512.png'];
const offlineFiles = new Set(ASSETS.map(path => new URL(path, HOME).href));

self.addEventListener('install', event => {
 event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
 event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)));
  await self.clients.claim();
 })());
});

self.addEventListener('fetch', event => {
 const request = event.request;
 const url = new URL(request.url);
 if(request.method !== 'GET' || url.origin !== self.location.origin) return;
 const appPage = request.mode === 'navigate' && url.pathname === new URL(HOME).pathname;
 if(!appPage && !offlineFiles.has(url.href)) return;
 const key = appPage ? HOME : request;
 event.respondWith((async () => {
  const cache = await caches.open(CACHE);
  try {
   const response = await fetch(request);
   if(response.ok) {
    await cache.put(key,response.clone());
    return response;
   }
   return (await cache.match(key)) || response;
  } catch {
   return (await cache.match(key)) || Response.error();
  }
 })());
});
