const cacheName='pocket-store-shell-1';
const shell=['./','./index.html','./style.css','./app.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('pocket-store-shell-')&&k!==cacheName)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!shell.includes(e.request.url))return;
 e.respondWith((async()=>{
 const c=await caches.open(cacheName);
 try{const response=await fetch(e.request,{cache:'no-cache'});if(response.ok)await c.put(e.request,response.clone());return response}
 catch{return (await c.match(e.request))||Response.error()}
 })())
});
