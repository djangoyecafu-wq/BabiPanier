import assert from 'node:assert/strict'
import {waveCheckout} from './wave.mjs'
import {verification} from './sms.mjs'
assert.throws(()=>waveCheckout({}))
assert.throws(()=>verification({}))
let response={id:'cos-demo',amount:'5500',client_reference:'BP-demo-123456789',currency:'XOF',payment_status:'processing',wave_launch_url:'https://pay.wave.com/c/cos-demo'}
const order={amount:4000,charge:1500,reference:response.client_reference}
const mock=async(url,args)=>{
 if(args.method==='POST')assert.equal(JSON.parse(args.body).amount,'5500')
 return Response.json(response)
}
const adapter=waveCheckout({origin:'https://example.invalid',token:'fake',transport:mock})
const {session}=await adapter.prepare(order)
assert.equal((await adapter.reconcile(order,session)).state,'pending')
response={...response,checkout_status:'complete',payment_status:'succeeded',transaction_id:'fake-tx'}
assert.equal((await adapter.reconcile(order,session)).state,'paid')
for(const patch of [{amount:'5000'},{currency:'EUR'},{client_reference:'other'},{id:'cos-different'}]){
 const original=response
 response={...original,...patch}
 await assert.rejects(adapter.reconcile(order,session))
 response=original
}
const sid='VE'+'0'.repeat(32),service='VA'+'0'.repeat(32),num='+2250700000000'
const auth=verification({account:'AC'+'0'.repeat(32),service,secret:'fake',transport:async (url,args)=>Response.json({sid,to:num,service_sid:service,status:url.endsWith('/Verifications')?'pending':args.body.get('Code')==='123456'?'approved':'pending'})})
assert.equal(await auth.start(num),sid)
assert(await auth.confirm(num,sid,'123456'))
assert(!await auth.confirm(num,sid,'111111'))
assert(!await auth.confirm('+2250500000000',sid,'123456'))
console.log('Adaptateurs Wave et SMS validés sur réponses fictives. Aucun appel réseau.')
