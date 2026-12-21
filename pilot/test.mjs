import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './server.mjs'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('pilot/0000_clients.sql','utf8'))
const env={DB:{prepare(sql){const stmt=db.prepare(sql);return {first:()=>stmt.get()??null,bind:(...args)=>({run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args)??null})}}}}
const call=(id,data,origin='https://test.local')=>worker.fetch(new Request('https://test.local/api/client',{headers:{'oai-authenticated-user-id':id,origin,'content-type':'application/json'},method:data?'POST':'GET',body:JSON.stringify(data)}),env)
assert.equal((await call('')).status,401)
assert.equal((await call('a',{city:1,nickname:'A'},'https://other.local')).status,403)
assert.equal((await call('a',{city:50,nickname:'A'})).status,400)
await call('a',{city:1,nickname:'Abidjan'})
assert.equal((await (await call('a')).json()).nickname,'Abidjan')
assert.equal(await (await call('b')).json(),null)
await call('a',{remove:true})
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
const m=await ask('pro',{op:'apply',name:'A',area:'B',city:0})
let review={op:'review',id:m.shops[0].id,status:'ok'}
await ask('pro',review,400)
await ask('admin',review)
const p=await ask('pro',{op:'publish',name:'Croissant',desc:'Démo',k:1,p:1000,old:3000,h:18,img:0,qty:1})
const id=p.offers[0].id
const reserve={op:'reserve',id,method:1}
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
const r=await ask('admin',{op:'resolve',id:b.id})
assert.equal(r.all[0].fee,150)
assert(r.all[0].resolved)
await ask('admin',{...review,status:'paused'})
assert(!(await ask('a2')).offers.some(x=>x.id===id))
console.log('stock, rôles, validation, retrait, commission, avis, réclamation OK')
