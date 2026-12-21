import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {accounts,invoices} from './services.mjs'
import {waveCheckout} from '../wave.mjs'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
const db={prepare(s){const q=sql.prepare(s);return {bind:(...p)=>({first:()=>q.get(...p),run:()=>({meta:q.run(...p)})})}}}
let t=0
const api=accounts(db,{start:async()=> 'demo',confirm:async(n,s,c)=>c==='123456'},ip=>ip==='local',()=>t)
const phone='+2250700000000'
await assert.rejects(api.start(phone,'denied'))
const challenge=await api.start(phone,'local')
await assert.rejects(api.start(phone,'local'))
await assert.rejects(api.verify(challenge,'111111'))
const cookie=await api.verify(challenge,'123456')
assert(cookie.includes('Secure; HttpOnly; SameSite=Strict'))
const token=cookie.split(';')[0].split('=')[1]
await assert.rejects(api.verify(challenge,'123456'))
const uid=await api.read(token)
assert(uid)
await api.logout(token)
assert(!await api.read(token))
const again=await api.verify(await api.start(phone,'local'),'123456')
const other=again.split(';')[0].split('=')[1]
assert.equal(await api.read(other),uid)
t+=3600001
assert(!await api.read(other))
const locked=await api.start(phone,'local')
for(let i=0;i<5;i++)await assert.rejects(api.verify(locked,'111111'))
await assert.rejects(api.verify(locked,'123456'))
let calls=0,data
const wave=waveCheckout({token:'test',origin:'https://test.invalid',transport:async(url,init)=>{
 if(init.method==='POST')data={...JSON.parse(init.body),id:'cos-demo'+(++calls),wave_launch_url:'https://pay.wave.com/c/demo'}
 return Response.json(data)
}})
const ledger=invoices(db,wave,async()=>({uid,amount:2000,charge:1000,method:'wave',status:'held'}))
await assert.rejects(ledger.create('wrong','a'))
const url=await ledger.create(uid,'a')
assert.equal(url,await ledger.create(uid,'a'))
assert.equal(calls,1)
assert.equal(data.amount,'3000')
await assert.rejects(ledger.reconcile('wrong','a'))
assert.equal(await ledger.reconcile(uid,'a'),'pending')
Object.assign(data,{payment_status:'succeeded',checkout_status:'complete',transaction_id:'demo1'})
assert.equal(await ledger.reconcile(uid,'a'),'paid')
assert.equal(await ledger.reconcile(uid,'a'),'paid')
await assert.rejects(ledger.create(uid,'a'))
await ledger.create(uid,'b')
Object.assign(data,{payment_status:'succeeded',checkout_status:'complete',transaction_id:'demo1'})
await assert.rejects(ledger.reconcile(uid,'b'))
console.log('Sessions SMS, expiration, anti-rejeu et registre Wave vérifiés sans réseau')
const interrupted=invoices(db,{async prepare(o){await wave.prepare(o);throw Error('Interruption de test')},reconcile:wave.reconcile},async()=>({uid,amount:2000,charge:1000,method:'wave',status:'held'}))
await assert.rejects(interrupted.create(uid,'c'))
const created=calls
await assert.rejects(interrupted.create(uid,'c'))
await assert.rejects(interrupted.recover(uid,'c','cos-other'))
const original=data.amount
data.amount='1'
await assert.rejects(interrupted.recover(uid,'c',data.id))
data.amount=original
assert.equal(await interrupted.recover(uid,'c',data.id),'pending')
await assert.rejects(interrupted.recover(uid,'c',data.id))
Object.assign(data,{payment_status:'succeeded',checkout_status:'complete',transaction_id:'demo3'})
assert.equal(await interrupted.reconcile(uid,'c'),'paid')
assert.equal(calls,created)
console.log('Wave · reprise après interruption sans seconde création OK')
