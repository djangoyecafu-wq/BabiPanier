import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker,{normalizeId} from './worker.mjs'

const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
const wrap=sql=>{const stmt=db.prepare(sql);return{
  bind:(...a)=>({run:()=>{const r=stmt.run(...a);return{meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}},
                 first:()=>stmt.get(...a)??null,all:()=>({results:stmt.all(...a)})}),
  run:()=>{const r=stmt.run();return{meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}},
  first:()=>stmt.get()??null,all:()=>({results:stmt.all()})}}
const env={DB:{prepare:wrap,batch:stmts=>{db.exec('BEGIN');try{const r=stmts.map(s=>s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}},
  FOUNDER_ID:'boss@example.org',STAFF_IDS:'christ@example.org',WAVE_NUMBER:'0700000000'}
const origin='https://babipanier.example.org'
async function call(path,{body,cookie,from=origin}={}){
  const r=await worker.fetch(new Request(origin+path,{method:body?'POST':'GET',
    headers:{origin:from,'content-type':'application/json',...(cookie?{cookie}:{})},
    body:body?JSON.stringify(body):undefined}),env)
  return {status:r.status,data:await r.json().catch(()=>({})),cookie:r.headers.get('set-cookie')}
}
const act=async(cookie,body,status=200)=>{const r=await call('/api/action',{body,cookie});assert.equal(r.status,status,r.data.error);return r}
const me=async cookie=>(await call('/api/me',{cookie})).data

assert.equal(normalizeId('07 08 50 85 32'),'+2250708508532')
assert.equal(normalizeId('Christ@Example.org'),'christ@example.org')
assert.equal(normalizeId('123'),'')

// Inscriptions : fondateur, Christ (équipe), commerçant, client
const boss=(await act(null,{op:'signup',identifier:'boss@example.org',password:'motdepasse1',name:'Arnaud',kind:'client'})).cookie.split(';')[0]
const christ=(await act(null,{op:'signup',identifier:'christ@example.org',password:'motdepasse2',name:'Christ',kind:'client'})).cookie.split(';')[0]
const merchant=(await act(null,{op:'signup',identifier:'0701020304',password:'motdepasse3',name:'Boulangerie Test',kind:'merchant'})).cookie.split(';')[0]
const client=(await act(null,{op:'signup',identifier:'client@example.org',password:'motdepasse4',name:'Cliente',kind:'client'})).cookie.split(';')[0]
assert.equal((await me(boss)).user.founder,true)
assert.equal((await me(christ)).user.staff,true)
assert.equal((await me(client)).user.founder,false)
assert.equal((await me(client)).user.staff,false)
// Doublon et mauvais mot de passe refusés, origine étrangère refusée
await act(null,{op:'signup',identifier:'client@example.org',password:'motdepasse4',name:'X',kind:'client'},400)
await act(null,{op:'login',identifier:'client@example.org',password:'mauvais'},400)
assert.equal((await call('/api/action',{body:{op:'logout'},cookie:client,from:'https://evil.invalid'})).status,400)

// Commerce déposé par le commerçant, invisible avant validation, validé par Christ sur place
await act(merchant,{op:'applyShop',name:'Boulangerie Test',area:'Angré Nouveau CHU',city:'Cocody',phoneWave:'0701020304'})
assert.equal((await me(merchant)).shop.status,'pending')
await act(client,{op:'publish',name:'X',description:'Y',price:1500,value:3000,qty:1,day:new Date().toISOString().slice(0,10),hour:23,allergy:['gluten']},400)
const pending=(await me(christ)).pendingShops
assert.equal(pending.length,1)
await act(client,{op:'reviewShop',id:pending[0].id,status:'ok'},400)
await act(christ,{op:'reviewShop',id:pending[0].id,status:'ok'})
assert.equal((await me(merchant)).shop.status,'ok')

// Publication panier avec cases allergènes, prix cible
const day=new Date(Date.now()+86400000).toISOString().slice(0,10)
await act(merchant,{op:'publish',name:'Panier surprise du jour',description:'Viennoiseries du soir',price:1500,value:3000,qty:2,day,hour:18,allergy:['gluten','lait'],storage:["À manger aujourd'hui"]})
const offers=(await call('/api/catalog')).data.offers
assert.equal(offers.length,1);assert.equal(offers[0].left,2)
assert.match(offers[0].allergy,/gluten/)

// Réservation client : code caché avant paiement, expiration 30 min
const reserved=await act(client,{op:'reserve',offerId:offers[0].id})
const orderId=reserved.data.orderId
let mine=(await me(client)).orders[0]
assert.equal(mine.status,'pending_payment');assert.equal(mine.code,null);assert.equal(mine.amount,1500);assert.equal(mine.fee,225)
assert.equal((await call('/api/catalog')).data.offers[0].left,1)
// Le commerçant ne peut pas réserver son propre panier, le client ne confirme pas son paiement
await act(merchant,{op:'reserve',offerId:offers[0].id},400)
await act(client,{op:'confirmPayment',orderId,paymentRef:'WAVE-TEST-1'},400)
// Christ confirme après vérification historique Wave ; référence unique
await act(christ,{op:'confirmPayment',orderId,paymentRef:'WAVE-TEST-1'})
mine=(await me(client)).orders[0]
assert.equal(mine.status,'paid');assert.ok(mine.code)
// Mauvais code puis bon code au retrait
await act(merchant,{op:'pickup',orderId,code:'MAUVAIS'},400)
await act(merchant,{op:'pickup',orderId,code:mine.code})
assert.equal((await me(client)).orders[0].status,'picked')

// Annulation commerçant d'une commande payée -> remboursement intégral à traiter
const client2=(await act(null,{op:'signup',identifier:'client2@example.org',password:'motdepasse5',name:'Client Deux',kind:'client'})).cookie.split(';')[0]
const r2=await act(client2,{op:'reserve',offerId:offers[0].id})
await act(christ,{op:'confirmPayment',orderId:r2.data.orderId,paymentRef:'WAVE-TEST-1'},400) // référence déjà utilisée
await act(boss,{op:'confirmPayment',orderId:r2.data.orderId,paymentRef:'WAVE-TEST-2'})
await act(merchant,{op:'cancelOrder',orderId:r2.data.orderId})
assert.equal((await me(client2)).orders[0].status,'refund_due')
assert.equal((await me(christ)).queue.some(o=>o.id===r2.data.orderId),true)
await act(christ,{op:'markRefunded',orderId:r2.data.orderId})
assert.equal((await me(client2)).orders[0].status,'refunded')

// Expiration réservation non payée : stock libéré
await act(merchant,{op:'publish',name:'Panier du soir',description:'Pains',price:1000,value:2000,qty:1,day,hour:19,allergy:['Je ne sais pas'],storage:[]})
const offer2=(await call('/api/catalog')).data.offers.find(o=>o.name==='Panier du soir')
const r3=await act(client,{op:'reserve',offerId:offer2.id})
db.prepare("UPDATE orders SET expires_at=? WHERE id=?").run(Date.now()-1000,r3.data.orderId)
assert.equal((await me(client)).orders.find(o=>o.id===r3.data.orderId).status,'expired')
assert.equal((await call('/api/catalog')).data.offers.find(o=>o.id===offer2.id).left,1)

// Page publique et règles affichées, Admin jamais exposé aux clients
const page=await worker.fetch(new Request(origin+'/'),env)
const text=await page.text()
assert.match(text,/retrait sur place uniquement/i)
assert.match(text,/remboursement intégral/i)
assert.match(text,/jamais sur une capture/i)
assert.equal((await me(client)).queue.length,0)
assert.equal((await me(client)).pendingShops.length,0)

console.log('Public pilote : auth, rôles, validation commerçant, panier, Wave manuel, retrait, remboursement, expiration OK')
