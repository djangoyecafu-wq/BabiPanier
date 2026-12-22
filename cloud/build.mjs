import {customer} from './customer.mjs'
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
edit('V10 · ESSAI','V13 · TEST PRIVÉ')
edit('window.setInterval(refresh,20000)','window.setInterval(refresh,10000)')
edit("extra.innerHTML+=memberPanel()",`extra.innerHTML+=box('<h3>Session privée</h3><p>Les réservations sont simulées. Les profils et le stock sont partagés entre tes appareils.</p><a href="/cdn-cgi/access/logout">Se déconnecter</a>')+memberPanel()`)
edit("if(quiet&&JSON.stringify(state.team)", "if(quiet&&state.rev===result.rev&&JSON.stringify(state.team)")
edit(/function catalogPanel\(\)\{[\s\S]*?\n\}/,"function catalogPanel(){return box('<h3>Catalogue des partenaires</h3><p>Seules les offres des commerces validés sont proposées aux clients.</p>')}")
edit("if(res.status===401||res.status===403&&!body)", "if(res.redirected||res.status===401||res.status===403&&!body)")
customer(edit)
edit('function publish(id){',()=>read(new URL('./pro.js',import.meta.url),'utf8')+'\nfunction publish(id){')
edit("'Publier dans le catalogue test',f=>request({op:'publish'", "'Vérifier mon panier',f=>previewOffer({op:'publish'")
edit("h:+f.hour+8},'Offre publiée.'))","h:+f.hour+8}))")
edit('extra.innerHTML=stockLab(mine)+box(h)+',"extra.innerHTML=box(h)+(mine.length?stockLab(mine):'')+")
edit("+(state.admin?'<small>Tu peux aussi valider les retraits des 12 commerces exemples.</small>':'')+",'+')
edit("let h='<h2>BabiPanier Pro</h2>'",`let h='<h2>BabiPanier Pro</h2>'+tag(!m||m.status==='refused'?'1 / 3 · Fiche du commerce':m.status==='ok'?'3 / 3 · Gestion des paniers':m.status==='paused'?'Commerce suspendu':'2 / 3 · Validation en cours')`)
edit(/function review\(id,status\).*\n/,'function review(id,status){confirmShop(id,status)}\n')
src=src.slice(0,src.lastIndexOf('const html='))
src=src.slice(0,src.indexOf('  // These headers'))+`
  const diagnostic={}
  const account=await identity(req,env,diagnostic)
  if(!account){
   const code=diagnostic.code||'ACCES'
   const message=code==='SESSION'?'Ouvre le lien dans ton navigateur habituel et reconnecte-toi.':'Si le problème persiste, communique uniquement le code ci-dessous à l’équipe.'
   const page='<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BabiPanier · Accès privé</title><style>body{background:#f8faf4;color:#103f30;font:17px/1.5 system-ui;margin:12vh auto;padding:24px;max-width:420px}b{font-size:26px;color:#076447}span{color:#d95606}h1{font-size:24px}a{display:block;color:white;background:#076447;border-radius:16px;text-decoration:none;padding:14px;text-align:center;margin-top:24px}</style><b>Babi<span>Panier</span></b><h1>Connexion privée interrompue</h1><p>'+message+'</p><strong>Code BP12-'+code+'</strong><a href="/">Réessayer</a></html>'
   if(url.pathname==='/'&&req.method==='GET')return new Response(page,{status:401,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
   return new Response('Connexion Cloudflare Access requise.',{status:401,headers})
  }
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
assert(src.includes('offers:[],hideExamples:true')&&!src.includes('oai-authenticated')&&src.includes('await identity(req,env,diagnostic)'))
src=withPhotos(src)
mkdirSync('cloud/out',{recursive:true})
write('cloud/out/worker.mjs',"import {initialize} from '../bootstrap.mjs'\nimport {identity} from '../access.mjs'\n"+src+'const html='+JSON.stringify(html)+';\n')
