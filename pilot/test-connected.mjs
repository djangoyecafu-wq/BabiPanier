import worker from '../dist/server/index.js'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
const db=new DatabaseSync(':memory:')
for(const f of ['0000_clients','0001_pilot'])db.exec(readFileSync('pilot/'+f+'.sql','utf8'))
const env={PILOT_OWNER:'test@test.local',DB:{prepare(sql){const stmt=db.prepare(sql);return {first:()=>stmt.get()??null,bind:(...args)=>({run:()=>({meta:stmt.run(...args)}),first:()=>stmt.get(...args)??null})}}}}
let user='unit'
const fetch=(path,opts={})=>worker.fetch(new Request('https://test.local'+path,{...opts,headers:{...opts.headers,origin:'https://test.local','oai-authenticated-user-id':user,'oai-authenticated-user-email':user==='unit'?'test@test.local':'user@test.local'}}),env)
const html=await (await fetch('/')).text()
function load(){
const elements={},document={querySelector:s=>elements[s]??={style:{},options:[{},{},{},{}],insertAdjacentHTML(){},value:'',add(){},showModal(){this.open=true},close(){this.open=false}}}
const ctx=vm.createContext({document,fetch,crypto,setTimeout,clearTimeout,Option:class{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},scrollTo(){}})
vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx)
return s=>vm.runInContext(s,ctx)
}
const run=load()
await new Promise(r=>setTimeout(r,60))
assert(run('cloud&&state.admin&&data.length===12'))
await run("request({op:'apply',name:'Boutique',city:2,area:'Z'})")
await run("request({op:'review',id:100,status:'ok'})")
run("go(4)")
assert(run("extra.innerHTML.includes('Créer un panier')"))
console.log('Connected pilot OK')
for(const file of ['manifest.webmanifest','sw.js','icon-180.png','icon-192.png','icon-512.png']){
 const res=await fetch('/'+file)
 assert.equal(res.status,200)
 assert.deepEqual(Buffer.from(await res.arrayBuffer()),readFileSync(file))
}
console.log('Assets OK')
run("testPayment(2,{express:true,zone:0,spot:1,method:1,count:1});$('#acceptTest').onclick()")
await new Promise(r=>setTimeout(r,80))
assert(run("state.own[0].method===1&&state.own[0].express"))
run('receipt(state.own[0].id)')
assert(run("dialog.innerHTML.includes('Wave')"))
console.log('Connected Express with Wave test OK')
run("go(5)")
assert(run("extra.innerHTML.includes('Gérer mon équipe')"))
run("go(6);editMember(0,0)")
assert(run("dialog.innerHTML.includes('Vérifier les commerces')"))
await run("request({op:'member',email:'terrain@example.invalid',role:'field',rights:['shops','orders']})")
assert(run("extra.innerHTML.includes('terrain@example.invalid')"))
run('showLog()')
assert(run("dialog.innerHTML.includes('Droits enregistrés')"))
run("state={...state,admin:false,team:undefined,history:undefined,staff:{role:'field',active:true,until:Date.now()+10000},dossiers:[{id:7,name:'Test & Co',area:'B',city:2}],queue:[]};go(5)")
assert(run("extra.innerHTML.includes('Test &amp; Co')&&!extra.innerHTML.includes('Commissions')"))
console.log('Team screens OK')
user='customer'
const client=load()
await new Promise(r=>setTimeout(r,80))
assert(client('!state.admin&&!state.founder'))
client("checkout(1)")
assert(client('page===3&&resumeBasket===1'))
await client("changeProfile({city:1,nickname:'Aya',acceptPilot:true})")
assert(client("page===0&&resumeBasket===null&&dialog.innerHTML.includes('Ma réservation')&&dialog.innerHTML.includes(getOffer(1).name)"))
console.log('Retour au panier après création de profil OK')
