const id='macau-trip-v5-'+self.registration.scope;
self.addEventListener('install',e=>e.waitUntil(caches.open(id).then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
e.respondWith(caches.open(id).then(async c=>{const req=e.request;try{let res=await fetch(req);if(res.ok)await c.put(req,res.clone());return res}catch{return (await c.match(req,{ignoreSearch:true}))||(await c.match('./index.html'))}}))})
