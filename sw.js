const version='v6-8c5f04d68', scope=self.registration.scope, id='macau-trip-'+version+'-'+scope
const photos=["./photos/parisian-tree.webp", "./photos/parisian-lobby.webp", "./photos/dreams-sleigh.webp", "./photos/tap-seac-market.webp", "./photos/galaxy-pearl.webp", "./photos/galaxy-opal.webp", "./photos/galaxy-crystal.webp", "./photos/mgm-cotai-village.webp", "./photos/mgm-cotai-gingerbread.webp", "./photos/mgm-macau-glass.webp", "./photos/dreams-reindeer.webp", "./photos/dreams-lights.webp", "./photos/taipa-market.webp", "./photos/senado.webp", "./photos/border-gate.webp", "./photos/st-paul.webp", "./photos/wynn-macau-tree.webp", "./photos/wynn-palace-lake.webp", "./photos/venetian-canal.webp", "./photos/grand-lisboa-palace.webp", "./photos/londoner.webp", "./photos/food-glp-pork-bun.webp", "./photos/food-westwood-afternoon-tea.webp", "./photos/food-lord-stow.webp", "./photos/food-venetian-tim-ho-wan.webp", "./photos/food-londoner-tim-ho-wan.webp", "./photos/food-casa-da-rosa.webp", "./photos/food-choco-egg.webp", "./photos/food-chak-in-kei.webp", "./photos/food-portugalia.webp", "./photos/food-kika.webp", "./photos/food-cheong-kei.webp", "./photos/food-red-eight.webp"]
const core=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png']
const allowed=new Map([...photos,...core,'./'].map(f=>[new URL(f,scope).pathname,f==='./'?'./index.html':f]))
async function saveFile(cache,path){
 const response=await fetch(path==='./index.html'?path+'?build='+version:path,{cache:'reload'})
 if(!response.ok||response.redirected)throw Error(path)
 const type=response.headers.get('content-type')||''
 const data=await response.clone().arrayBuffer()
 if(!data.byteLength||(path.endsWith('.webp')&&!type.includes('image/'))||
 (path.endsWith('.html')&&!new TextDecoder().decode(data.slice(0,1024)).includes('data-release="'+version+'"')))throw Error(path)
 await cache.put(path,response)
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(id)
 await Promise.all(core.map(path=>saveFile(c,path)))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const key of await caches.keys())if(key!==id&&key.startsWith('macau-trip-')&&key.endsWith('-'+scope))await caches.delete(key)
})()))
const pending=new Map()
async function cached(c,path){
 const hit=await c.match(path,{ignoreVary:true})
 if(hit)return hit
 if(!pending.has(path))pending.set(path,saveFile(c,path).finally(()=>pending.delete(path)))
 await pending.get(path)
 return c.match(path,{ignoreVary:true})
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(scope))return
 const path=allowed.get(new URL(e.request.url).pathname)
 if(path)e.respondWith(caches.open(id).then(c=>cached(c,path)).catch(()=>fetch(e.request)))
})
self.addEventListener('message',e=>{
 if(e.data?.type!=='prepare')return
 const reply=(state,n)=>e.ports[0].postMessage({version,state,n,total:photos.length})
 e.waitUntil((async()=>{
  try{
   const cache=await caches.open(id)
   await Promise.all(core.map(path=>cached(cache,path)))
   let n=0,todo=photos.slice()
   async function run(){
    while(todo.length){
     const item=todo.shift()
     try{if(await cached(cache,item))reply('progress',++n)}catch{}
    }
   }
   await Promise.all(Array.from({length:4},run))
   const files=new Set((await cache.keys()).map(r=>r.url))
   const ok=core.concat(photos).every(path=>files.has(new URL(path,scope).href))
   reply(ok?'ready':'retry',n)
  }catch{reply('retry',0)}
 })())
})
