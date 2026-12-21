import {withPhotos} from './photos.mjs'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import '../pilot/build.mjs'
let src=read('dist/server/index.js','utf8')
let html=read('index.html','utf8')
function edit(a,b){
 const next=html.replace(a,b)
 assert.notEqual(next,html,String(a))
 html=next
}
edit('const cloud=false','const cloud=true')
edit(/const person=.*\n/,"const person='self'\n")
edit("$('#persona').hidden=!state.founder","$('#persona').hidden=true")
edit('Ce profil est lié à ton compte ChatGPT','Ce profil est lié à ton accès BabiPanier')
edit('deux adresses ChatGPT','deux adresses autorisées dans Cloudflare Access')
edit('V10 · ESSAI','V12 · TEST PRIVÉ')
edit('window.setInterval(refresh,20000)','window.setInterval(refresh,10000)')
edit("extra.innerHTML+=memberPanel()",`extra.innerHTML+=box('<h3>Session privée</h3><p>Les réservations sont simulées. Les profils et le stock sont partagés entre tes appareils.</p><a href="/cdn-cgi/access/logout">Se déconnecter</a>')+memberPanel()`)
edit("if(quiet&&JSON.stringify(state.team)", "if(quiet&&state.rev===result.rev&&JSON.stringify(state.team)")
edit(/function catalogPanel\(\)\{[\s\S]*?\n\}/,"function catalogPanel(){return box('<h3>Catalogue des partenaires</h3><p>Seules les offres des commerces validés sont proposées aux clients.</p>')}")
edit("if(res.status===401||res.status===403&&!body)", "if(res.redirected||res.status===401||res.status===403&&!body)")
src=src.slice(0,src.lastIndexOf('const html='))
src=src.slice(0,src.indexOf('  // These headers'))+`
  const account=await identity(req,env)
  if(!account)return new Response('Connexion Cloudflare Access requise.',{status:401,headers})
  const {uid,email}=account
  const founder=email===env.PILOT_OWNER?.trim().toLowerCase()
  if(founder&&url.pathname==='/'&&req.method==='GET'){
   try{await initialize(env.DB)}catch{
    return new Response('Base de test indisponible ou incomplète. Vérifie la liaison DB.',{status:503,headers})
   }
  }
  if(url.searchParams.has('as')&&url.searchParams.get('as')!=='self')return new Response(null,{status:403,headers})
`+src.slice(src.indexOf("  if(url.pathname==='/')"))
src=src.replace('offers:seed.map(a=>({...a,sid:0,qty:4,open:true}))','offers:[],hideExamples:true')
 .replace("case 'examples':check(","case 'examples':check(b.hide===true&&")
assert(src.includes('offers:[],hideExamples:true')&&!src.includes('oai-authenticated')&&src.includes('await identity(req,env)'))
src=withPhotos(src)
mkdirSync('cloud/out',{recursive:true})
write('cloud/out/worker.mjs',"import {initialize} from '../bootstrap.mjs'\nimport {identity} from '../access.mjs'\n"+src+'const html='+JSON.stringify(html)+';\n')
