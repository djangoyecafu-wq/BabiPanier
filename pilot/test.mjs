import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './server.mjs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('pilot/0000_clients.sql','utf8'))
db.exec("INSERT INTO clients(owner,nickname,city) VALUES('legacy','Profil existant','3')")
db.exec(readFileSync('pilot/0002_enrollment.sql','utf8'))
db.exec(readFileSync('pilot/0003_profile_version.sql','utf8'))
assert.deepEqual({...db.prepare("SELECT nickname,city,journey,accepted_at FROM clients WHERE owner='legacy'").get()},{nickname:'Profil existant',city:'3',journey:'customer',accepted_at:null})
const env={PILOT_ENROLLMENT_EMAILS:'a@test.local,b@test.local,pro@test.local,a2@test.local,field@test.local,ops@test.local,newshop@test.local',DB:{prepare(sql){const stmt=db.prepare(sql);return {first:()=>stmt.get()??null,bind:(...args)=>({run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args)??null})}}}}
const call=(id,data,origin='https://test.local')=>worker.fetch(new Request('https://test.local/api/client',{headers:{'oai-authenticated-user-id':id,'oai-authenticated-user-email':id+'@test.local',origin,'content-type':'application/json'},method:data?'POST':'GET',body:JSON.stringify(data)}),env)
assert.equal((await call('')).status,401)
assert.equal((await call('a',{city:1,nickname:'A'},'https://other.local')).status,403)
assert.equal((await call('a',{city:50,nickname:'A'})).status,400)
await call('a',{city:1,nickname:'Abidjan',acceptPilot:true,journey:'customer'})
assert.equal((await (await call('a')).json()).nickname,'Abidjan')
assert.equal(await (await call('b')).json(),null)
await call('a',{remove:true,version:(await (await call('a')).json()).version})
assert.equal(await (await call('a')).json(),null)
console.log('API OK')
db.exec(readFileSync('pilot/0001_pilot.sql','utf8'))
env.PILOT_OWNER='admin@test.local'
let rev=0
async function ask(id,body,expected=200){
 const req=new Request('https://test.local/api/pilot',{headers:{'oai-authenticated-user-id':id,'oai-authenticated-user-email':id+'@test.local',origin:'https://test.local','content-type':'application/json'},method:body?'POST':'GET',body:body?JSON.stringify({rev,...body}):undefined})
 const res=await worker.fetch(req,env);const info=await res.json()
 assert.equal(res.status,expected,JSON.stringify(info).slice(0,100))
 if(res.ok)rev=info.rev
 return info
}
await ask('pro',{op:'apply',name:'A',area:'B',city:0},403)
for(const id of ['pro','a','b'])assert.equal((await call(id,{nickname:id,city:0,acceptPilot:true,journey:'customer'})).status,200)
const m=await ask('pro',{op:'apply',name:'A',area:'B',city:0})
let review={op:'review',id:m.shops[0].id,status:'ok'}
await ask('pro',review,400)
await ask('admin',{...review,status:'refused'},400)
await ask('admin',review)
const p=await ask('pro',{op:'publish',day:new Date(Date.now()+86400000).toISOString().slice(0,10),allergy:'Blé',storage:'Au frais',name:'Croissant',desc:'Démo',k:1,p:1000,old:3000,h:18,img:0,qty:1})
const id=p.offers[0].id
const reserve={op:'reserve',id,method:1}
await ask('pro',reserve,400)
assert.equal((await ask('pro')).offers[0].left,1)
const [a]=await Promise.all([ask('a',reserve),ask('b',reserve,409)])
assert.equal(a.offers[0].left,0)
await ask('b',reserve,400)
const order=a.own[0]
assert.equal((await ask('pro')).pro[0].code,undefined)
assert.equal((await ask('b')).own.length,0)
await ask('b',{op:'cancel',id:order.id},400)
assert.equal((await ask('a',{op:'cancel',id:order.id})).offers[0].left,1)
const b=(await ask('b',reserve)).own[0]
const pickup={op:'pickup',code:b.code,id:b.id}
await ask('b',pickup,400)
assert((await ask('pro',{...pickup,code:'bad'})).error)
await ask('pro',pickup)
await ask('pro',pickup,400)
await ask('b',{op:'rate',id:b.id,rating:5})
await ask('b',{op:'report',id:b.id,issue:'abc'})
await ask('b',{op:'rate',id:b.id,rating:1},400)
await ask('b',{op:'report',id:b.id,issue:'Réécriture'},400)
assert.equal((await ask('admin')).all[0].issue,'abc')
const disputedSale=(await ask('pro')).pro.find(x=>x.id===b.id)
assert.equal(disputedSale.issue,undefined)
assert.equal(disputedSale.disputed,true)
await ask('admin',{op:'settle',id:b.id},400)
const r=await ask('admin',{op:'resolve',id:b.id})
assert.equal(r.all[0].fee,150)
assert(r.all[0].resolved)
assert.equal((await ask('pro')).pro.find(x=>x.id===b.id).disputed,false)
await ask('admin',{...review,status:'paused'})
assert(!(await ask('a2')).offers.some(x=>x.id===id))
console.log('stock, rôles, validation, retrait, commission, avis, réclamation OK')
const bucket=new Map()
env.BUCKET={put:(k,v)=>bucket.set(k,v),get:k=>bucket.has(k)?{body:bucket.get(k)}:null,delete:k=>bucket.delete(k)}
async function trial(person,body,expected=200,user='admin',endpoint='pilot'){
 const req=new Request('https://test.local/api/'+endpoint+'?as='+person,{headers:{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@test.local',origin:'https://test.local','content-type':'application/json'},method:body?'POST':'GET',body:body?JSON.stringify({rev,...body}):undefined})
 const res=await worker.fetch(req,env)
 assert.equal(res.status,expected)
 if(!res.ok)return
 const x=await res.json()
 rev=x?.rev??rev
 return x
}
await trial('seller',null,403,'other')
await trial('buyer',null,403,'other','client')
await trial('invalid',null,403)
const applicant=await trial('seller',{op:'apply',name:'Koffi',area:'Cité',city:2})
assert(!applicant.admin)
const permit={op:'review',id:applicant.shops[0].id,status:'ok'}
await trial('seller',permit,400)
await trial('self',permit)
const offer={op:'publish',day:new Date(Date.now()+86400000).toISOString().slice(0,10),allergy:'Blé',storage:'Au frais',name:'Test',desc:'Démo',k:1,p:1000,old:3000,h:18,img:0,qty:2}
await trial('seller',{...offer,photo:'data:text/html;base64,YnA='},400)
const fake=Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(100),Buffer.from([255,217])])
const created=await trial('seller',{...offer,photo:'data:image/jpeg;base64,'+fake.toString('base64')})
const aid=created.offers[0].id
async function photo(as,status,user='admin'){
 const r=await worker.fetch(new Request('https://test.local/api/photo?id='+aid+'&as='+as,{headers:{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@test.local'}}),env)
 assert.equal(r.status,status)
 if(status===200)assert.deepEqual(Buffer.from(await r.arrayBuffer()),fake)
}
await photo('buyer',200)
await photo('seller',403,'stranger')
await trial('seller',{op:'pause',id:aid})
await photo('buyer',404);await photo('seller',200)
await trial('seller',{op:'pause',id:aid})
await trial('buyer',{op:'favorite',id:aid})
assert(!(await trial('seller')).favorites.includes(aid))
assert((await trial('buyer')).favorites.includes(aid))
const ticket=(await trial('buyer',{op:'reserve',id:aid,method:1})).own[0]
assert(!(await trial('seller')).pro[0].code)
assert.equal((await trial('self')).own.length,0)
await trial('seller',{op:'pickup',id:ticket.id,code:ticket.code})
assert.equal((await trial('buyer')).own[0].status,'picked')
await trial('buyer',{nickname:'Awa',city:1,acceptPilot:true,journey:'customer'},200,'admin','client')
assert.equal(await trial('seller',null,200,'admin','client'),null)
console.log('Profils séparés, droits, photos, favoris et commande V4 OK')
const tomorrow=offer.day
await trial('seller',{...offer,day:'2020-01-01'},400)
await trial('seller',{...offer,allergy:' '},400)
await trial('seller',{...offer,storage:''},400)
await trial('seller',offer,400)
await trial('seller',{op:'stock',id:aid,qty:0},400)
await trial('buyer',{op:'stock',id:aid,qty:5},400)
assert.equal((await trial('seller',{op:'stock',id:aid,qty:5})).offers[0].left,4)
const relist={op:'relist',id:aid,day:tomorrow,h:19,qty:2,confirm:true}
await trial('seller',{...relist,confirm:false},400)
await trial('buyer',{op:'hold',id:aid,reason:'Test'},400)
await trial('self',{op:'hold',id:aid,reason:'Test'})
await trial('seller',relist,400)
await trial('buyer',{op:'reserve',id:aid,method:1},400)
await trial('self',{op:'release',id:aid})
const fresh=(await trial('seller',relist)).offers[0]
assert.equal(fresh.left,2)
assert.equal(fresh.allergy,'Blé')
assert.equal(fresh.photo,created.offers[0].photo)
await trial('seller',relist,400)
const clock=Date.now
Date.now=()=>Date.parse(tomorrow+'T20:00:00Z')
assert(!(await trial('buyer')).offers.find(a=>a.id===fresh.id))
await trial('buyer',{op:'reserve',id:fresh.id,method:1},400)
Date.now=clock
console.log('V4.1 · dates, fiches, contrôle, stock et remise en vente OK')
const send={op:'reserve',id:fresh.id,method:1,express:true,zone:2,spot:1,count:2,charge:0}
await trial('buyer',{...send,count:3},400)
await trial('buyer',{...send,zone:99},400)
const firstRun=await trial('buyer',send)
const parcel=firstRun.own[0]
assert.equal(parcel.charge,1000)
assert.equal(parcel.amount,2000)
assert.equal(parcel.code,null)
assert.equal(parcel.fee,undefined)
assert.equal((await trial('self')).all.find(o=>o.id===parcel.id).fee,300)
assert.equal(firstRun.offers[0].left,0)
assert.equal((await trial('seller')).pro[0].spot,undefined)
await trial('seller',{op:'stock',id:fresh.id,qty:1},400)
await trial('seller',{op:'pickup',id:parcel.id,code:'00000000'},400)
assert.equal((await trial('buyer',{op:'cancel',id:parcel.id})).offers[0].left,2)
const again=(await trial('buyer',{...send,zone:0})).own[0]
assert.equal(again.charge,1500)
const step={op:'advance',id:again.id,step:0}
await trial('buyer',step,400)
await trial('seller',{...step,step:1},400)
await trial('seller',step)
const travelling=(await trial('buyer',{...step,step:1})).own[0]
assert(travelling.code)
await trial('buyer',{op:'cancel',id:again.id},400)
const deliver={...step,step:2,code:travelling.code}
await trial('seller',deliver,400)
assert((await trial('buyer',{...deliver,code:'INVALID'})).error)
const finished=(await trial('buyer',deliver)).own[0]
assert.equal(finished.step,3)
assert.equal(finished.status,'picked')
await trial('buyer',deliver,400)
console.log('Babi Express OK')
const settlement={op:'settle',id:finished.id}
await trial('buyer',settlement,400)
await trial('seller',settlement,400)
await trial('self',{...settlement,id:parcel.id},400)
await trial('self',settlement)
await trial('self',settlement,400)
await trial('buyer',{nickname:'Awa',city:1},400,'admin','client')
console.log('V5 settlement and profile controls OK')
async function staff(user,token,body,expected=200,email=user+'@test.local'){
 const req=new Request('https://test.local/api/pilot',{headers:{'oai-authenticated-user-id':user,'oai-authenticated-user-email':email,origin:'https://test.local','x-team-session':token.repeat(64),'content-type':'application/json'},method:body?'POST':'GET',body:body?JSON.stringify({rev,...body}):undefined})
 const res=await worker.fetch(req,env)
 const x=await res.json()
 assert.equal(res.status,expected,JSON.stringify(x).slice(0,100))
 if(res.ok)rev=x.rev
 return x
}
const first={op:'member',email:'field@test.local',role:'field',rights:['shops','orders']}
const second={op:'member',email:'ops@test.local',role:'ops',rights:['support','offers']}
await ask('admin',{...first,rights:['fee']},400)
await ask('admin',{...first,email:'admin@test.local'},400)
await ask('admin',first)
await ask('admin',first,400)
await ask('admin',second)
await ask('admin',{...second,email:'third@test.local'},400)
const keys={}
for(const [user,key] of [['field','a'],['ops','b']]){
 const pending=await staff(user,key,{op:'access'})
 assert(!pending.staff.active&&!pending.queue&&!pending.history)
 const m=(await ask('admin')).team.find(m=>m.role===user)
 keys[user]=m.id
 const approval={op:'approveStaff',id:m.id,request:m.request,code:pending.staff.code}
 await ask('admin',{...approval,code:'bad'},400)
 await ask('admin',approval)
 await ask('admin',approval,400)
 const v=await staff(user,key)
 assert(v.staff.active&&!v.admin&&!v.team&&!v.history&&v.fee===undefined&&!v.all.length)
 assert(!(await staff(user,'c')).staff.active)
 assert(!(await staff('impostor',key,null,200,user+'@test.local')).staff)
 for(const op of [first,{op:'fee',fee:23},{op:'revoke',id:m.id},{op:'settle',id:finished.id}])await staff(user,key,op,400)
}
await call('newshop',{nickname:'New',city:2,acceptPilot:true,journey:'customer'})
const pendingShop=(await ask('newshop',{op:'apply',name:'Boutique',area:'Sud',city:2})).shops[0]
const validate={op:'review',status:'ok',id:pendingShop.id}
await staff('ops','b',validate,400)
await staff('field','a',validate)
await staff('field','a',{...validate,status:'paused'},400)
await trial('buyer',{op:'report',id:finished.id,issue:'Test équipe'})
const resolve={op:'resolve',id:finished.id}
const q=(await staff('field','a')).queue.find(o=>o.id===finished.id)
for(const name of ['fee','code','amount','issue','client','spot','method'])assert(!(name in q))
await staff('field','a',resolve,400)
await staff('ops','b',resolve)
const holdOffer={op:'hold',id:fresh.id,reason:'Test'}
await staff('ops','b',holdOffer)
await staff('ops','b',{op:'release',id:fresh.id})
const stale=rev
await ask('admin',{...first,id:keys.field,rights:['orders']})
await staff('field','a',{...validate,rev:stale},409)
assert(!(await staff('field','a')).staff.active)
const journal=await ask('admin',{op:'revoke',id:keys.ops})
assert(journal.history.some(x=>x.actor===second.email&&x.action==='resolve'))
assert(!(await staff('ops','b')).staff)
await staff('ops','b',holdOffer,400)
console.log('V5.1 · droits, sessions distinctes, contrôles financiers, révocation, conflit et journal OK')
const realTime=Date.now
const pending2=await staff('field','a',{op:'access'})
const req2=(await ask('admin')).team[0].request
Date.now=()=>realTime()+601000
await ask('admin',{op:'approveStaff',request:req2,id:keys.field,code:pending2.staff.code},400)
const pending3=await staff('field','a',{op:'access'})
const req3=(await ask('admin')).team[0].request
await ask('admin',{op:'approveStaff',request:req3,id:keys.field,code:pending3.staff.code})
assert.deepEqual((await staff('field','a')).staff.rights,['orders'])
Date.now=()=>realTime()+9*3600000
assert(!(await staff('field','a')).staff.active)
Date.now=realTime
await ask('admin',{op:'endStaff',request:req3,id:keys.field})
await staff('field','a',{op:'access'})
await staff('field','a',{op:'logoutStaff'})
assert(!(await ask('admin')).team[0].request)
console.log('V5.1 · expiration à 10 min et 8 h, fermeture et annulation OK')
const hide={op:'examples',hide:true}
await ask('a',hide,400)
await ask('admin',hide)
assert(!(await ask('a')).offers.some(x=>x.visible&&!x.sid))
await ask('a',{op:'reserve',id:0,method:1},400)
await ask('admin',{...hide,hide:false})
assert.equal((await ask('a')).offers.filter(x=>x.visible&&!x.sid).length,12)
await ask('a',{op:'reward'},400)
const invite=(await ask('a',{op:'clubCode'})).club.code
assert(invite.startsWith('BP'))
await ask('a',{op:'joinClub',code:invite},400)
await ask('b',{op:'joinClub',code:invite},400)
await ask('newshop',{op:'joinClub',code:invite})
await ask('newshop',{op:'joinClub',code:invite},400)
assert.equal((await ask('a')).club.referred,0)
const testSale=(await ask('newshop',{op:'reserve',id:0,count:4,method:0})).own[0]
await ask('admin',{op:'pickup',code:testSale.code,id:testSale.id})
assert.equal((await ask('a')).club.referred,1)
assert.equal((await ask('newshop')).club.earned,5)
assert.equal((await ask('newshop',{op:'reward'})).club.used,5)
await ask('newshop',{op:'reward'},400)
console.log('V7 · séparation du catalogue, parrainage et décompte des badges OK')

assert.equal((await call('a',{city:0,nickname:'A',acceptPilot:true,journey:'customer',extra:'a'.repeat(5000)})).status,400)
assert.equal((await call('a',{city:0,nickname:'A',acceptPilot:true,journey:'customer',version:(await (await call('a')).json()).version})).status,200)
const bad=await worker.fetch(new Request('https://test.local/api/client',{method:'POST',headers:{origin:'https://test.local','content-type':'application/json','oai-authenticated-user-id':'a','oai-authenticated-user-email':'a@test.local'},body:'{'}),env)
assert.equal(bad.status,400)
await ask('admin',{op:'examples',hide:true,reason:'x'.repeat(501000)},400)
assert.equal((await ask('admin')).hideExamples,false)
console.log('V7.1 · refus des auto-achats, confidentialité des litiges, validation des données OK')
await ask('admin',{op:'revoke',id:keys.field})
const pair={op:'setupTeam',field:'terrain73@test.local',ops:'operations73@test.local'}
await ask('a',pair,400)
await ask('admin',{...pair,ops:pair.field},400)
assert.equal((await ask('admin')).team.length,0)
const batch=await ask('admin',pair)
assert.equal(batch.team.length,2)
assert.equal(batch.team[0].role,'field')
await ask('admin',pair,400)
for(const [user,key,role] of [['terrain73','d','field'],['operations73','e','ops']]){
 const m=(await staff(user,key,{op:'access'})).staff
 assert(m.code&&!m.active)
 assert((await staff(user,'f')).staff.elsewhere)
 const request=(await ask('admin')).team.find(x=>x.role===role)
 await ask('admin',{op:'approveStaff',id:request.id,code:m.code,request:request.request})
}
const ground=await staff('terrain73','d')
const operations=await staff('operations73','e')
assert(ground.staff.active&&operations.staff.active)
assert(ground.staff.rights.includes('shops')&&!ground.staff.rights.includes('support'))
assert(!operations.staff.rights.includes('shops')&&operations.staff.rights.includes('support'))
assert(!operations.team&&!ground.history&&!operations.admin)
const visit={op:'visit',name:'Essai Cocody',stage:1,date:new Date().toISOString().slice(0,10),city:0}
await staff('operations73','e',visit,400)
await ask('a',visit,400)
assert.equal(ground.leads.length,5)
assert(!operations.leads&&!(await ask('a')).leads)
const pinned={...visit,name:ground.leads[0][0],lead:0,city:1}
await staff('terrain73','d',{...pinned,city:0},400)
const prospect=(await staff('terrain73','d',visit)).visits[0]
await staff('terrain73','d',visit,400)
await staff('terrain73','d',{...visit,id:prospect.id,outcome:3},400)
await staff('terrain73','d',{...visit,id:prospect.id,barrier:99},400)
const closed=(await staff('terrain73','d',{...visit,id:prospect.id,outcome:3,stage:4,barrier:2})).visits[0]
assert.equal(closed.date,'')
assert.equal(closed.barrier,2)
assert(!(await ask('a')).visits)
assert(!(await staff('operations73','e')).visits)
assert.equal((await ask('admin',{...visit,id:prospect.id,stage:3})).visits[0].date,'')
assert.equal((await staff('terrain73','d',pinned)).visits.at(-1).lead,0)
const trial10={...visit,id:prospect.id,agent:2,stage:3,outcome:1,step:8}
for(const bad of [{agent:4},{step:9},{step:1.2},{outcome:0},{stage:2}])await staff('terrain73','d',{...trial10,...bad},400)
assert.equal((await staff('terrain73','d',trial10)).visits[0].step,8)
assert.equal((await ask('admin')).visits[0].agent,2)
assert.equal((await ask('admin',{...trial10,stage:4,outcome:3})).visits[0].step,0)
console.log('V10 · validations terrain et synchronisation OK')
await staff('terrain73','d',pinned,400)
await ask('admin',{op:'revoke',id:batch.team[0].id})
assert.equal((await call('terrain73')).status,403)
assert((await staff('operations73','e')).staff.active)
const existing=(await (await call('a')).json())
const edit={...existing,city:3,acceptPilot:true}
assert.equal((await call('a',edit)).status,200)
assert.equal((await call('a',edit)).status,409)
assert.equal((await call('a',{remove:true,version:existing.version})).status,409)
console.log('V7.3 · installation en binôme, deux sessions simultanées, révocation, synchronisation OK')
await trial('buyer',{op:'rehearsal',enabled:true},400)
await trial('self',{op:'rehearsal',enabled:true})
await trial('buyer',{op:'reserve',id:aid,method:1},400)
await trial('buyer',{op:'reserve',id:aid,method:0,express:true,zone:1,spot:1},400)
await trial('self',{op:'examples',hide:false},400)
await trial('self',{op:'rehearsal',enabled:false})
