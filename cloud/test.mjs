import './build.mjs'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const {default:worker}=await import('./out/worker.mjs')
const db=new DatabaseSync(':memory:')
const reference=new DatabaseSync(':memory:')
for(const f of ['0000_clients','0001_pilot','0002_enrollment','0003_profile_version','0004_offer_photos'])reference.exec(readFileSync('pilot/'+f+'.sql','utf8'))
const env={TEAM_DOMAIN:'https://test.cloudflareaccess.com',ACCESS_AUD:'test',PILOT_OWNER:'boss@example.org',
 DB:{prepare(sql){const stmt=db.prepare(sql);return {run:()=>({meta:stmt.run()}),first:()=>stmt.get()??null,bind:(...args)=>({run:()=>({meta:stmt.run(...args.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x))}),first:()=>stmt.get(...args)??null})}}}}
env.DB.batch=stmts=>{
 db.exec('BEGIN')
 try{
  const result=stmts.map(stmt=>stmt.run())
  db.exec('COMMIT')
  return result
 }catch(e){db.exec('ROLLBACK');throw e}
}
const alg={name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'}
const pair=await crypto.subtle.generateKey(alg,true,['sign','verify'])
let redirectCerts=false
globalThis.fetch=async (url,options)=>{
 // Workers with compatibility_date 2026-01-01 reject redirect: 'error' before I/O.
 if(options?.redirect==='error')throw new TypeError('Unsupported redirect mode')
 assert.equal(options?.redirect,'manual')
 if(redirectCerts)return Response.redirect('https://example.invalid/',302)
 assert.equal(url,env.TEAM_DOMAIN+'/cdn-cgi/access/certs')
 return Response.json({keys:[{...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'a'}]})
}
async function token(sub,more={}){
 const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url')
 const part=encode({alg:'RS256',kid:'a'})+'.'+encode({sub,iss:env.TEAM_DOMAIN,type:'app',aud:['test'],email:sub+'@example.org',exp:Date.now()/1000+120,...more})
 return part+'.'+Buffer.from(await crypto.subtle.sign(alg,pair.privateKey,Buffer.from(part))).toString('base64url')
}
const origin='https://beta.example.org'
const call=(jwt,path='/api/pilot',body,from=origin)=>worker.fetch(new Request(origin+path,{method:body?'POST':'GET',headers:{origin:from,'content-type':'application/json','Cf-Access-Jwt-Assertion':jwt,'oai-authenticated-user-email':env.PILOT_OWNER,'oai-authenticated-user-id':'boss'},body:JSON.stringify(body)}),env)
const [boss,shop,one,two]=await Promise.all(['boss','shop','one','two'].map(n=>token(n)))
redirectCerts=true
const redirected=await call(boss,'/')
assert.equal(redirected.status,401)
assert.match(await redirected.text(),/BP12-CERTIFICAT/)
redirectCerts=false
const valid=await call(one,'/')
assert.equal(valid.status,200)
console.log('Access · redirection refusée, certificat direct accepté')
for(const jwt of ['',one+'x',await token('boss',{exp:1}),await token('boss',{aud:['else']}),await token('boss',{iss:'another'})])assert.equal((await call(jwt)).status,401)
assert.equal((await call(boss,'/api/pilot?as=buyer')).status,403)
assert.equal((await call(one,'/api/pilot',{op:'apply'},'https://other.invalid')).status,403)
const state=async t=>(await call(t)).json()
const act=async(t,params,status=200)=>{
 const r=await call(t,'/api/pilot',{...params,rev:(await state(t)).rev})
 const data=await r.json()
 assert.equal(r.status,status,data.error)
 return data
}
const tables=d=>d.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(row=>row.name)
assert.equal((await call('', '/')).status,401)
await call(one,'/')
assert.deepEqual(tables(db),[])
assert.equal((await call(boss,'/')).status,200)
assert.deepEqual(tables(db),tables(reference))
for(const table of tables(db)){
 const columns=d=>d.prepare('PRAGMA table_info('+table+')').all()
 assert.deepEqual(columns(db),columns(reference))
}
console.log('Initialisation D1 réservée au fondateur, schéma conforme aux cinq migrations')
const html=await (await call(one,'/')).text()
assert(html.includes('V13 · TEST PRIVÉ'))
const storage=new Map()
const elements={},document={querySelector:s=>elements[s]??={style:{},options:[{},{},{},{}],insertAdjacentHTML(){},value:'',add(){},showModal(){this.open=true},close(){this.open=false}}}
const ctx=vm.createContext({document,fetch:(path,opt)=>call(one,path,opt?.body?JSON.parse(opt.body):undefined),crypto,setTimeout,clearTimeout,Option:class{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},scrollTo(){}})
const run=s=>vm.runInContext(s,ctx)
run(html.split('<script>')[1].split('</script>')[0])
await new Promise(r=>setTimeout(r,60))
assert(run("cloud&&!state.admin&&data.length===0"))
run('go(3)')
assert(run("extra.innerHTML.includes('Se déconnecter')"))
const apply={op:'apply',name:'Commerce test',city:1,area:'Zone 4'}
await act(shop,apply,403)
for(const jwt of [shop,one,two]){
 const r=await call(jwt,'/api/client',{nickname:'Essai',city:1,acceptPilot:true,journey:jwt===shop?'merchant':'customer'})
 assert.equal(r.status,200)
}
const m=(await act(shop,apply)).shops[0]
const review={op:'review',id:m.id,status:'ok'}
await act(one,review,400)
const publish={op:'publish',day:new Date(Date.now()+86400000).toISOString().slice(0,10),allergy:'Blé',storage:'Au frais',name:'Pain test',desc:'Baguettes',k:1,p:1000,old:3000,h:18,img:0,qty:1}
await act(shop,publish,400)
await act(boss,{...review,status:'refused',reason:'Précise le repère'})
await act(shop,{...apply,op:'revise',area:'Zone 4, face au marché'})
await act(boss,review)
const photo=Buffer.from([255,216,255,...Array(100).fill(0),255,217])
const a=(await act(shop,{...publish,photo:'data:image/jpeg;base64,'+photo.toString('base64')})).offers[0]
const image='/api/photo?id='+a.id
assert.equal((await call('',image)).status,401)
assert.deepEqual(Buffer.from(await (await call(one,image)).arrayBuffer()),photo)
assert.equal(db.prepare('SELECT count(*) n FROM offer_photos').get().n,1)
await run('request()')
assert(run("data.length===1&&data[0].name==='Pain test'"))
await act(shop,{op:'pause',id:a.id})
await act(one,{op:'reserve',id:a.id,method:0},400)
await act(shop,{op:'pause',id:a.id})
await act(shop,{op:'stock',id:a.id,qty:2})
assert.equal((await state(one)).offers[0].left,2)
await act(shop,{op:'stock',id:a.id,qty:1})
const order={op:'reserve',id:a.id,method:0,rev:(await state(one)).rev}
const results=await Promise.all([one,two].map(t=>call(t,'/api/pilot',order)))
assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
const [buyer,other]=results[0].ok?[one,two]:[two,one]
const sale=(await state(buyer)).own[0]
assert.equal((await state(other)).own.length,0)
assert.equal((await state(shop)).pro[0].code,undefined)
await act(other,{op:'cancel',id:sale.id},400)
await act(buyer,{op:'cancel',id:sale.id})
assert.equal((await state(shop)).offers[0].left,1)
console.log('V11/V12 OK · accès signé, profils, validation, photo, dernière unité, annulation')
const second=(await act(other,{op:'reserve',id:a.id,method:0})).own[0]
const pickup={op:'pickup',id:second.id,code:second.code}
await act(other,pickup,400)
await act(shop,pickup)
await act(shop,pickup,400)
assert.equal((await state(other)).own[0].status,'picked')
assert.equal((await state(shop)).offers[0].left,0)
console.log('Retrait unique par le commerce OK')
const nextPhoto={...publish,photo:'data:image/jpeg;base64,'+photo.toString('base64'),rev:(await state(shop)).rev}
const competing=await Promise.all(['Pain A','Pain B'].map(name=>call(shop,'/api/pilot',{...nextPhoto,name})))
assert.deepEqual(competing.map(x=>x.status).sort(),[200,409])
assert.equal(db.prepare('SELECT count(*) n FROM offer_photos').get().n,2)
const before=await state(shop)
db.exec("CREATE TRIGGER stop_photo BEFORE INSERT ON offer_photos BEGIN SELECT RAISE(ABORT,'storage unavailable'); END;")
assert.equal((await call(shop,'/api/pilot',{...nextPhoto,name:'Pain C',rev:before.rev})).status,503)
assert.equal((await state(shop)).rev,before.rev)
assert.equal((await state(one)).offers.length,2)
console.log('Photos D1 · accès, collision et annulation de publication en cas de panne OK')

assert.equal((await call(boss,'/')).status,200)
assert.equal((await state(one)).offers.length,2)
console.log('Réouverture sans perte de données OK')

for(const [jwt,code] of [['','SESSION'],['invalid','FORMAT'],[await token('boss',{aud:['other']}),'AUDIENCE'],[await token('boss',{type:'other'}),'TYPE'],[await token('boss',{email:null}),'PROFIL'],[await token('boss',{iss:'another'}),'DOMAINE']]){
 const result=await call(jwt,'/')
 assert.equal(result.status,401)
 const page=await result.text()
 assert.ok(page.includes('BP12-'+code))
 assert.ok(!page.includes(env.PILOT_OWNER)&&(!jwt||!page.includes(jwt)))
}
const normalized={...env,TEAM_DOMAIN:' '+env.TEAM_DOMAIN+'/',ACCESS_AUD:' test '}
assert.equal((await worker.fetch(new Request(origin+'/',{headers:{'Cf-Access-Jwt-Assertion':boss}}),normalized)).status,200)
console.log('Diagnostic sans données personnelles et normalisation Access OK')

for(const method of [1,2]){
 await act(shop,{op:'stock',id:a.id,qty:method+1})
 const delivery=(await act(one,{op:'reserve',id:a.id,method,express:true,zone:1,spot:0})).own.find(o=>o.status==='waiting')
 assert.equal(delivery.method,method)
 assert.equal(delivery.code,null)
 assert.ok(delivery.charge>0)
 for(const step of [0,1])await act(shop,{op:'advance',id:delivery.id,step})
 await act(one,{op:'advance',id:delivery.id,step:2,code:(await state(one)).own.find(o=>o.id===delivery.id).code})
 assert.equal((await state(one)).own.find(o=>o.id===delivery.id).status,'picked')
}
console.log('V13 · correction, stock, Wave et Orange Money avec Babi Express simulés OK')

// Exercise the preview against the generated Worker script without a browser.
ctx.merchantView=await state(shop)
ctx.draft={...publish,name:'Pain <test>',photo:'data:image/jpeg;base64,AAAA'}
const back={focus(){}},confirm={},img={}
let panel
document.createElement=()=>({
 style:{},querySelectorAll:()=>[back,confirm],querySelector:()=>img,
 remove(){panel=null}
})
const form=elements['#entry']={
 previousElementSibling:{},querySelector:()=>({disabled:false}),
 elements:{name:{focus(){}}},after(node){panel=node}
}
run('state=merchantView;previewOffer(draft)')
assert.equal(form.hidden,true)
assert(panel.innerHTML.includes('Pain &lt;test&gt;'))
assert.equal(img.src,ctx.draft.photo)
back.onclick()
assert.equal(form.hidden,false)
assert.equal(panel,null)
run('previewOffer(draft)')
assert.equal(img.src,ctx.draft.photo)
assert.equal(run('draft.name'),'Pain <test>')
console.log('V13 · aperçu, échappement, retour et photo conservée OK')
