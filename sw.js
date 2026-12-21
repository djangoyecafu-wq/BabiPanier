// Ne conserve jamais les pages privées, profils, photos ni commandes.
const CACHE='babipanier-shell-v5-1'
const files=['/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 for(const path of files){
  try{
   const r=await fetch(path,{redirect:'error'})
   if(r.ok&&/^(application\/manifest\+json|application\/json|image\/png)/.test(r.headers.get('content-type')||''))await cache.put(path,r)
  }catch{}
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('babipanier-shell-')&&key!==CACHE)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==self.location.origin)return
 if(files.includes(u.pathname)&&!u.search)event.respondWith(caches.open(CACHE).then(async c=>(await c.match(req))||fetch(req)))
 else if(req.mode==='navigate'&&u.pathname==='/')event.respondWith(fetch(req).catch(()=>new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:18px system-ui;color:#07553e;background:#f9faf5;padding:12% 6%"><h1>BabiPanier</h1><p>Connexion interrompue. Vérifie ton réseau puis consulte Mes paniers avant de réserver à nouveau.</p><a href="/">Réessayer</a></body>',{headers:{'Content-Type':'text/html; charset=utf-8'}})))
})
