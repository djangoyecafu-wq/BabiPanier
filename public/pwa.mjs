// PWA installable BabiPanier : manifest + service worker prudent.
// Le service worker ne met jamais en cache les API, l'authentification,
// les commandes ni les paiements : seuls le manifest et les icônes
// (fichiers publics statiques) sont conservés. Les pages sont en
// network-first, avec un message hors-ligne simple en secours.
export const manifest={
  id:'/',
  name:'BabiPanier · Abidjan',
  short_name:'BabiPanier',
  description:'Paniers surprise anti-gaspillage à Abidjan, retrait sur place.',
  lang:'fr-CI',
  dir:'ltr',
  display:'standalone',
  orientation:'portrait',
  scope:'/',
  start_url:'/',
  theme_color:'#07553e',
  background_color:'#f9faf5',
  categories:['food','shopping'],
  icons:[
    {src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
    {src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
    {src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}
  ]
}

export const serviceWorker=`
const CACHE='babipanier-pwa-v1'
const STATIC=['/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png']
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(c=>c.addAll(STATIC)).then(()=>self.skipWaiting()).catch(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(k=>k.startsWith('babipanier-')&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()))
})
self.addEventListener('fetch',event=>{
  const req=event.request
  const url=new URL(req.url)
  // Jamais de cache pour les API, l'auth, les commandes ou les paiements,
  // ni pour toute requête non-GET : le réseau répond toujours.
  if(req.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return
  if(STATIC.includes(url.pathname)&&!url.search){
    event.respondWith(caches.open(CACHE).then(async c=>{
      const hit=await c.match(req)
      if(hit)return hit
      const res=await fetch(req)
      if(res.ok)c.put(req,res.clone())
      return res
    }))
    return
  }
  if(req.mode==='navigate'){
    // Network-first : la page vient toujours du réseau quand il répond.
    event.respondWith(fetch(req).catch(()=>new Response(
      '<!doctype html><html lang="fr"><meta charset="utf-8">'
      +'<meta name="viewport" content="width=device-width,initial-scale=1">'
      +'<body style="font:18px system-ui,sans-serif;color:#07553e;background:#f9faf5;padding:12% 6%">'
      +'<h1>BabiPanier</h1><p>Connexion interrompue. Vérifie ton réseau, puis rouvre '
      +'l\\'application avant de réserver ou de payer.</p><a href="/">Réessayer</a></body></html>',
      {headers:{'Content-Type':'text/html; charset=utf-8'}})))
  }
})
`
