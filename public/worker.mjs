// BabiPanier — version publique pilote (séparée de la recette privée).
// Auth par identifiant (e-mail ou mobile CI) + mot de passe haché PBKDF2,
// sessions cookie HttpOnly, rôles recalculés côté serveur à chaque requête.
// Paiement pilote : lien/numéro Wave manuel, confirmation par l'équipe après
// vérification dans l'historique Wave, jamais sur capture du client.
import {html} from './html.mjs'
import {manifest,serviceWorker} from './pwa.mjs'
import {icons} from './icons.mjs'
import {assetLinks,privacyHtml} from './legal.mjs'

const CITIES=['Cocody','Marcory','Yopougon','Plateau','Treichville','Abobo','Adjamé','Attécoubé','Koumassi','Port-Bouët']
const ALLERGENS=['arachide','lait','œuf','poisson','gluten','Je ne sais pas']
const STORAGE=["À manger aujourd'hui",'À garder au frais']
const FEE_RATE=15
const ORDER_TTL_MS=30*60*1000
const SESSION_MS=30*24*3600*1000
const enc=new TextEncoder()
const hex=buf=>[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')
const check=(ok,msg='Action non autorisée.')=>{if(!ok)throw new Error(msg)}
const str=(v,max)=>typeof v==='string'&&v.trim()&&v.trim().length<=max
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max

export function normalizeId(raw){
  if(typeof raw!=='string')return ''
  const v=raw.trim().toLowerCase()
  if(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))return v
  const digits=v.replace(/[\s.-]/g,'').replace(/^\+/,'')
  if(/^2250[157]\d{8}$/.test(digits))return '+'+digits
  if(/^0[157]\d{8}$/.test(digits))return '+225'+digits
  return ''
}
async function hashPassword(password,salt){
  const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:60000},key,256)
  return hex(bits)
}
const sha256=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))
function timingSafeEqual(a,b){
  if(a.length!==b.length)return false
  let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i)
  return d===0
}
function roles(env,identifier){
  const founder=!!identifier&&normalizeId(env.FOUNDER_ID||'')===identifier
  const staff=!founder&&!!identifier&&(env.STAFF_IDS||'').split(',').map(normalizeId).includes(identifier)
  return {founder,staff,team:founder||staff}
}
function dayAt(offset=0){return new Date(Date.now()+offset*86400000).toISOString().slice(0,10)}
function slotEnd(day,hour){return Date.parse(day+'T'+String(hour+1).padStart(2,'0')+':00:00Z')}
function validateSlot(day,hour){
  check(int(hour,8,22)&&typeof day==='string'&&[0,1,2,3,4,5,6].some(i=>dayAt(i)===day)&&slotEnd(day,hour)>Date.now(),
    'Choisis un créneau à venir dans les sept prochains jours.')
}

async function expireOrders(db){
  await db.prepare("UPDATE orders SET status='expired' WHERE status='pending_payment' AND expires_at<?")
    .bind(Date.now()).run()
}
async function currentUser(req,env){
  const cookie=req.headers.get('cookie')||''
  const match=cookie.match(/(?:^|;\s*)bp_session=([a-f0-9]{64})/)
  if(!match)return null
  const row=await env.DB.prepare(
    'SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?')
    .bind(await sha256(match[1]),Date.now()).first()
  if(!row)return null
  return {...row,...roles(env,row.identifier)}
}
async function audit(db,actor,action,target=''){
  await db.prepare('INSERT INTO audit(actor,action,target,ts) VALUES(?,?,?,?)')
    .bind(actor,action,String(target),Date.now()).run()
}
async function rateLimit(env,identifier,ip){
  const since=Date.now()-3600*1000
  const row=await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE identifier=? AND ip=? AND ts>?')
    .bind(identifier,ip,since).first()
  check((row?.n||0)<10,'Trop de tentatives. Réessaie dans une heure.')
  await env.DB.prepare('INSERT INTO login_attempts(identifier,ip,ts) VALUES(?,?,?)')
    .bind(identifier,ip,Date.now()).run()
}
async function startSession(env,userId){
  const token=hex(crypto.getRandomValues(new Uint8Array(32)).buffer)
  await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)')
    .bind(await sha256(token),userId,Date.now()+SESSION_MS,Date.now()).run()
  return token
}
const sessionCookie=token=>`bp_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_MS/1000}`

async function catalog(env){
  await expireOrders(env.DB)
  const {results}=await env.DB.prepare(`
    SELECT o.id,o.name,o.description,o.price,o.value,o.qty,o.day,o.hour,o.allergy,o.storage,
           s.name AS shop,s.area,s.city,
           o.qty-COALESCE((SELECT SUM(count) FROM orders WHERE offer_id=o.id
             AND status IN ('pending_payment','paid','picked','refund_due','no_show','credit')),0) AS left
    FROM offers o JOIN shops s ON s.id=o.shop_id
    WHERE o.open=1 AND s.status='ok' ORDER BY o.day,o.hour,o.id`).all()
  return results.filter(o=>slotEnd(o.day,o.hour)>Date.now()&&o.left>0)
}
function publicUser(u){
  if(!u)return null
  return {id:u.id,identifier:u.identifier,kind:u.kind,name:u.name,phone:u.phone,
    credit:u.credit_fcfa,founder:u.founder,staff:u.staff}
}

async function handleApi(req,env,url){
  const db=env.DB
  if(req.method==='GET'&&url.pathname==='/api/catalog')return Response.json({offers:await catalog(env),cities:CITIES})
  const user=await currentUser(req,env)
  if(req.method==='GET'&&url.pathname==='/api/me'){
    let shop=null,orders=[],proOrders=[],queue=[],pendingShops=[]
    if(user){
      await expireOrders(db)
      shop=await db.prepare('SELECT id,name,area,city,phone_wave,status,reason FROM shops WHERE owner_id=?').bind(user.id).first()
      orders=(await db.prepare(`
        SELECT o.id,o.count,o.amount,o.fee,o.status,o.expires_at,o.created_at,
               CASE WHEN o.status IN ('paid') THEN o.code ELSE NULL END AS code,
               f.name AS offer,f.day,f.hour,s.name AS shop
        FROM orders o JOIN offers f ON f.id=o.offer_id JOIN shops s ON s.id=f.shop_id
        WHERE o.client_id=? ORDER BY o.created_at DESC LIMIT 50`).bind(user.id).all()).results
      if(shop)proOrders=(await db.prepare(`
        SELECT o.id,o.count,o.amount,o.fee,o.status,o.created_at,f.name AS offer,f.day,f.hour
        FROM orders o JOIN offers f ON f.id=o.offer_id
        WHERE f.shop_id=? ORDER BY o.created_at DESC LIMIT 50`).bind(shop.id).all()).results
      if(user.team){
        queue=(await db.prepare(`
          SELECT o.id,o.count,o.amount,o.fee,o.status,o.created_at,o.expires_at,f.name AS offer,f.day,f.hour,s.name AS shop
          FROM orders o JOIN offers f ON f.id=o.offer_id JOIN shops s ON s.id=f.shop_id
          WHERE o.status IN ('pending_payment','refund_due') ORDER BY o.created_at DESC LIMIT 100`).all()).results
        pendingShops=(await db.prepare(
          "SELECT id,name,area,city,phone_wave,status,created_at FROM shops WHERE status='pending' ORDER BY created_at").all()).results
      }
    }
    return Response.json({user:publicUser(user),shop,orders,proOrders,queue,pendingShops,
      wave:{link:env.WAVE_PAYMENT_LINK||'',number:env.WAVE_NUMBER||''},fee:FEE_RATE,cities:CITIES})
  }
  check(req.method==='POST'&&req.headers.get('origin')===url.origin&&req.headers.get('content-type')==='application/json','Demande refusée.')
  const body=await req.json().catch(()=>null)
  check(body&&typeof body.op==='string','Demande invalide.')
  const ip=req.headers.get('cf-connecting-ip')||''

  if(body.op==='signup'||body.op==='login'){
    const identifier=normalizeId(body.identifier)
    check(identifier,'Entre un e-mail valide ou un numéro mobile ivoirien.')
    check(str(body.password,128)&&body.password.length>=8,'Mot de passe : 8 caractères minimum.')
    await rateLimit(env,identifier,ip)
    if(body.op==='signup'){
      check(['client','merchant'].includes(body.kind)&&str(body.name,60),'Vérifie ton nom et ton type de compte.')
      const existing=await db.prepare('SELECT id FROM users WHERE identifier=?').bind(identifier).first()
      check(!existing,'Un compte existe déjà avec cet identifiant. Connecte-toi.')
      const salt=hex(crypto.getRandomValues(new Uint8Array(16)).buffer)
      const phone=identifier.startsWith('+')?identifier:(str(body.phone,20)?body.phone.trim():'')
      const inserted=await db.prepare(
        'INSERT INTO users(identifier,kind,name,phone,pass_hash,salt,created_at) VALUES(?,?,?,?,?,?,?)')
        .bind(identifier,body.kind,body.name.trim(),phone,await hashPassword(body.password,salt),salt,Date.now()).run()
      const token=await startSession(env,inserted.meta.last_row_id)
      return Response.json({ok:true},{headers:{'Set-Cookie':sessionCookie(token)}})
    }
    const row=await db.prepare('SELECT * FROM users WHERE identifier=?').bind(identifier).first()
    check(row&&timingSafeEqual(await hashPassword(body.password,row.salt),row.pass_hash),'Identifiant ou mot de passe incorrect.')
    const token=await startSession(env,row.id)
    return Response.json({ok:true},{headers:{'Set-Cookie':sessionCookie(token)}})
  }
  check(user,'Connecte-toi pour continuer.')
  if(body.op==='logout'){
    const match=(req.headers.get('cookie')||'').match(/bp_session=([a-f0-9]{64})/)
    if(match)await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(match[1])).run()
    return Response.json({ok:true},{headers:{'Set-Cookie':'bp_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'}})
  }
  await expireOrders(db)
  const shop=await db.prepare('SELECT * FROM shops WHERE owner_id=?').bind(user.id).first()

  switch(body.op){
    case 'applyShop':{
      check(user.kind==='merchant','Crée un compte commerçant pour déposer un commerce.')
      check(!shop,'Tu as déjà un commerce enregistré.')
      check(str(body.name,60)&&str(body.area,80)&&CITIES.includes(body.city),'Vérifie les informations du commerce.')
      await db.prepare('INSERT INTO shops(owner_id,name,area,city,phone_wave,created_at) VALUES(?,?,?,?,?,?)')
        .bind(user.id,body.name.trim(),body.area.trim(),body.city,str(body.phoneWave,20)?body.phoneWave.trim():'',Date.now()).run()
      return Response.json({ok:true,message:'Commerce déposé. Validation par BabiPanier avant publication.'})
    }
    case 'reviewShop':{
      check(user.team,'Validation réservée à l’équipe BabiPanier.')
      const target=await db.prepare('SELECT * FROM shops WHERE id=?').bind(body.id).first()
      check(target&&target.owner_id!==user.id,'Commerce introuvable ou propre commerce.')
      check(['ok','refused','paused'].includes(body.status))
      check(body.status!=='paused'||user.founder,'Seul le fondateur peut suspendre un commerce.')
      check(body.status!=='refused'||str(body.reason,200),'Précise les corrections demandées.')
      await db.prepare('UPDATE shops SET status=?,reason=?,reviewed_by=?,reviewed_at=? WHERE id=?')
        .bind(body.status,body.status==='refused'?body.reason.trim():'',user.identifier,Date.now(),target.id).run()
      await audit(db,user.identifier,'reviewShop',target.id+' '+body.status)
      return Response.json({ok:true})
    }
    case 'publish':{
      check(shop?.status==='ok','Ton commerce doit être validé avant de publier un panier.')
      check(str(body.name,60)&&str(body.description,160)&&int(body.price,300,5000)&&int(body.value,body.price+1,20000)
        &&int(body.qty,1,99),'Vérifie le nom, le prix réduit, la valeur et le stock.')
      validateSlot(body.day,body.hour)
      const allergy=Array.isArray(body.allergy)?body.allergy.filter(a=>ALLERGENS.includes(a)):[]
      const storage=Array.isArray(body.storage)?body.storage.filter(s=>STORAGE.includes(s)):[]
      check(allergy.length,'Coche au moins une case allergènes, ou « Je ne sais pas ».')
      await db.prepare(`INSERT INTO offers(shop_id,name,description,price,value,qty,day,hour,allergy,storage,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?)`)
        .bind(shop.id,body.name.trim(),body.description.trim(),body.price,body.value,body.qty,body.day,body.hour,
          allergy.join(', '),(storage.length?storage:[STORAGE[0]]).join(' · '),Date.now()).run()
      return Response.json({ok:true,message:'Panier publié.'})
    }
    case 'reserve':{
      const offer=await db.prepare(`SELECT o.*,s.owner_id,s.status AS shop_status FROM offers o
        JOIN shops s ON s.id=o.shop_id WHERE o.id=?`).bind(body.offerId).first()
      check(offer&&offer.open&&offer.shop_status==='ok'&&slotEnd(offer.day,offer.hour)>Date.now(),'Panier indisponible.')
      check(offer.owner_id!==user.id,'Tu ne peux pas réserver ton propre panier.')
      const count=body.count??1
      check(int(count,1,5),'Quantité invalide.')
      const taken=await db.prepare(`SELECT COALESCE(SUM(count),0) AS n FROM orders WHERE offer_id=?
        AND status IN ('pending_payment','paid','picked','refund_due','no_show','credit')`).bind(offer.id).first()
      check(offer.qty-taken.n>=count,'Quantité indisponible. Actualise le catalogue.')
      const dup=await db.prepare(`SELECT id FROM orders WHERE client_id=? AND offer_id=?
        AND status IN ('pending_payment','paid')`).bind(user.id,offer.id).first()
      check(!dup,'Tu as déjà une réservation en cours pour ce panier.')
      const amount=count*offer.price
      const id='BP-'+crypto.randomUUID().replaceAll('-','').slice(0,10).toUpperCase()
      const code=crypto.randomUUID().replaceAll('-','').slice(0,8).toUpperCase()
      await db.prepare(`INSERT INTO orders(id,offer_id,client_id,count,amount,fee,status,code,expires_at,created_at)
        VALUES(?,?,?,?,?,?,'pending_payment',?,?,?)`)
        .bind(id,offer.id,user.id,count,amount,Math.round(amount*FEE_RATE/100),code,Date.now()+ORDER_TTL_MS,Date.now()).run()
      return Response.json({ok:true,orderId:id,amount,expiresAt:Date.now()+ORDER_TTL_MS,
        message:'Réservation bloquée 30 minutes. Paie par Wave avec la référence '+id+', puis l’équipe confirme après vérification dans l’historique Wave.'})
    }
    case 'confirmPayment':{
      check(user.team,'Confirmation de paiement réservée à l’équipe BabiPanier.')
      check(str(body.paymentRef,80),'Entre la référence de transaction Wave vérifiée dans l’historique.')
      const order=await db.prepare('SELECT * FROM orders WHERE id=?').bind(body.orderId).first()
      check(order&&order.status==='pending_payment'&&order.expires_at>Date.now(),'Commande introuvable, expirée ou déjà traitée.')
      try{
        await db.prepare("UPDATE orders SET status='paid',payment_ref=?,paid_at=? WHERE id=? AND status='pending_payment'")
          .bind(body.paymentRef.trim(),Date.now(),order.id).run()
      }catch{throw new Error('Cette référence Wave est déjà utilisée pour une autre commande.')}
      await audit(db,user.identifier,'confirmPayment',order.id)
      return Response.json({ok:true,message:'Paiement confirmé. Le code de retrait est visible par le client.'})
    }
    case 'cancelOrder':{
      const order=await db.prepare(`SELECT o.*,f.shop_id,s.owner_id FROM orders o
        JOIN offers f ON f.id=o.offer_id JOIN shops s ON s.id=f.shop_id WHERE o.id=?`).bind(body.orderId).first()
      check(order&&['pending_payment','paid'].includes(order.status),'Annulation impossible.')
      const byMerchant=order.owner_id===user.id
      check(order.client_id===user.id||byMerchant||user.team,'Annulation non autorisée.')
      const next=order.status==='paid'?'refund_due':'cancelled'
      await db.prepare('UPDATE orders SET status=?,cancel_by=? WHERE id=?')
        .bind(next,byMerchant?'merchant':user.team?'team':'client',order.id).run()
      await audit(db,user.identifier,'cancelOrder',order.id+' '+next)
      return Response.json({ok:true,message:next==='refund_due'
        ?'Commande annulée. Remboursement intégral à traiter par BabiPanier.'
        :'Réservation annulée sans paiement.'})
    }
    case 'markRefunded':{
      check(user.team,'Remboursement réservé à l’équipe BabiPanier.')
      const r=await db.prepare("UPDATE orders SET status='refunded' WHERE id=? AND status='refund_due'").bind(body.orderId).run()
      check(r.meta.changes,'Aucun remboursement en attente pour cette commande.')
      await audit(db,user.identifier,'markRefunded',body.orderId)
      return Response.json({ok:true})
    }
    case 'pickup':{
      check(shop,'Retrait réservé au commerçant.')
      const order=await db.prepare(`SELECT o.* FROM orders o JOIN offers f ON f.id=o.offer_id
        WHERE o.id=? AND f.shop_id=?`).bind(body.orderId,shop.id).first()
      check(order&&order.status==='paid','Commande introuvable ou non payée.')
      check(order.attempts<5,'Trop d’essais de code. Contacte BabiPanier.')
      if(order.code!==String(body.code||'').trim().toUpperCase()){
        await db.prepare('UPDATE orders SET attempts=attempts+1 WHERE id=?').bind(order.id).run()
        throw new Error('Code incorrect. Il reste '+(4-order.attempts)+' essai(s).')
      }
      await db.prepare("UPDATE orders SET status='picked',picked_at=? WHERE id=?").bind(Date.now(),order.id).run()
      return Response.json({ok:true,message:'Retrait validé. Merci !'})
    }
    case 'noShow':{
      const order=await db.prepare(`SELECT o.*,f.day,f.hour,s.owner_id FROM orders o
        JOIN offers f ON f.id=o.offer_id JOIN shops s ON s.id=f.shop_id WHERE o.id=?`).bind(body.orderId).first()
      check(order&&order.status==='paid'&&(order.owner_id===user.id||user.team),'Non-retrait non autorisé.')
      check(slotEnd(order.day,order.hour)<=Date.now(),'Le créneau de retrait n’est pas terminé.')
      const client=await db.prepare('SELECT * FROM users WHERE id=?').bind(order.client_id).first()
      if(client.no_show_count===0){
        await db.batch([
          db.prepare("UPDATE orders SET status='credit' WHERE id=?").bind(order.id),
          db.prepare('UPDATE users SET no_show_count=no_show_count+1,credit_fcfa=credit_fcfa+? WHERE id=?').bind(order.amount,client.id)
        ])
        await audit(db,user.identifier,'noShowCredit',order.id)
        return Response.json({ok:true,message:'Premier non-retrait : avoir de '+order.amount+' FCFA accordé au client.'})
      }
      await db.batch([
        db.prepare("UPDATE orders SET status='no_show' WHERE id=?").bind(order.id),
        db.prepare('UPDATE users SET no_show_count=no_show_count+1 WHERE id=?').bind(client.id)
      ])
      await audit(db,user.identifier,'noShow',order.id)
      return Response.json({ok:true,message:'Non-retrait enregistré, sans avoir (règle du pilote).'})
    }
    default:throw new Error('Action inconnue.')
  }
}

export default {
  async fetch(req,env){
    const url=new URL(req.url)
    const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()'}
    try{
      // PWA installable : manifest, service worker et icônes publics.
      if(url.pathname==='/manifest.webmanifest')return Response.json(manifest,
        {headers:{...headers,'Cache-Control':'public, max-age=3600',
          'Content-Type':'application/manifest+json'}})
      if(url.pathname==='/sw.js')return new Response(serviceWorker,
        {headers:{...headers,'Cache-Control':'no-cache',
          'Content-Type':'text/javascript; charset=utf-8','Service-Worker-Allowed':'/'}})
      if(icons[url.pathname]){
        const bin=atob(icons[url.pathname])
        const bytes=new Uint8Array(bin.length)
        for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
        return new Response(bytes,{headers:{...headers,
          'Cache-Control':'public, max-age=604800, immutable','Content-Type':'image/png'}})
      }
      // Confidentialité (Google Play) et Digital Asset Links (TWA Android).
      if(url.pathname==='/privacy')
        return new Response(privacyHtml,{headers:{...headers,'Cache-Control':'public, max-age=3600',
          'Content-Type':'text/html; charset=utf-8',
          'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}})
      if(url.pathname==='/.well-known/assetlinks.json')
        return Response.json(assetLinks,{headers:{...headers,'Cache-Control':'public, max-age=3600'}})
      if(url.pathname.startsWith('/api/')){
        const res=await handleApi(req,env,url)
        for(const [k,v] of Object.entries(headers))if(!res.headers.has(k))res.headers.set(k,v)
        return res
      }
      if(url.pathname==='/'||url.pathname==='/index.html')
        return new Response(html,{headers:{...headers,'Content-Type':'text/html; charset=utf-8',
          'Content-Security-Policy':"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:"}})
      return new Response(null,{status:404,headers})
    }catch(e){
      return Response.json({error:e.message||'Erreur.'},{status:400,headers})
    }
  }
}
