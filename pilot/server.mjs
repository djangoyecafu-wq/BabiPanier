const cities='Cocody Marcory Yopougon Plateau Treichville Abobo Adjamé Attécoubé Koumassi Port-Bouët'.split(' ');
const seed=[
['Douceurs du matin','Boulangerie du quartier',0,1,1500,4500,16,0,'Croissants et pains au chocolat'],
['Poulet braisé & attiéké','Saveurs de Babi',0,2,2500,6000,19,1,'Poulet grillé, attiéké et crudités'],
['Panier du marché','Le Verger',0,3,2000,5000,17,2,'Mangues, bananes et ananas'],
['Légumes de saison','Chez Aya',1,3,1200,3000,17,3,'Tomates, carottes et poivrons'],
['Pains du fournil','Pain doré',2,1,1000,2500,18,4,'Baguettes et pains de campagne'],
['Alloco à partager','La Pause',3,2,1200,3000,15,5,'Bananes plantains frites et sauce pimentée'],
['Fruits tropicaux','Marché du soir',4,3,1800,4500,18,2,'Papaye et ananas'],
['Goûter surprise','Le Petit Four',5,1,1000,2500,16,0,'Viennoiseries assorties'],
['Panier maraîcher','Les Jardins',6,3,1500,3000,17,3,'Légumes frais variés'],
['Alloco du soir','Le Maquis',7,2,1000,2000,19,5,'Plantains et piment à part'],
['Pain à partager','Four du Sud',8,1,900,1800,18,4,'Pains assortis'],
['Poulet du littoral','Côté plage',9,2,2000,5000,19,1,'Poulet et attiéké']
].map(([name,shop,c,k,p,old,h,img,desc],id)=>({name,shop,city:cities[c],k,p,old,h,img,desc,id}));
function dayAt(offset=0){return new Date(Date.now()+offset*86400000).toISOString().slice(0,10)}
function slotClosed(a){return !!a.day && Date.parse(a.day+'T'+String(a.h+1).padStart(2,'0')+':00:00Z')<=Date.now()}
function validateSlot(day,h){
 check(typeof day==='string'&&[0,1,2,3,4,5,6].some(i=>dayAt(i)===day)&&!slotClosed({day,h}),'Choisis un créneau à venir dans les sept prochains jours.')
}


function initial(){
 return {next:100,shops:[],offers:seed.map(a=>({...a,sid:0,qty:4,open:true})),sales:[],fee:15}
}
function units(orders){return orders.reduce((n,o)=>n+(o.count||1),0)}
function shipping(a,zone){return a.city===cities[zone]?1000:1500}
function available(s,a){return a.qty-units(s.sales.filter(o=>o.aid===a.id&&o.status!=='cancelled'))}
function check(ok,msg='Action non autorisée.'){if(!ok)throw new Error(msg)}
function memberSummary(s,user){
 const people=s.club||[],me=people.find(p=>p.user===user)
 const done=new Set(s.sales.filter(o=>o.status==='picked').map(o=>o.client))
 const referred=people.filter(p=>p.parent===user&&done.has(p.user)).length
 const earned=units(s.sales.filter(o=>o.client===user&&o.status==='picked'))+referred+Number(!!me?.parent&&done.has(user))
 return {code:me?.code,linked:!!me?.parent,referred,earned,used:me?.used||0,canJoin:!me?.parent&&!done.has(user)&&!people.some(p=>p.parent===user)}
}
function clubAction(s,b,user){
 const people=s.club??=[]
 let me=people.find(p=>p.user===user)
 const status=memberSummary(s,user)
 if(b.op==='joinClub'){
  const parent=people.find(p=>p.code===b.code)
  check(status.canJoin&&parent&&parent!==me,'Code invalide ou parrainage déjà utilisé.')
  if(!me)people.push(me={user})
  me.parent=parent.user
 }else if(b.op==='clubCode'){
  check(!me?.code)
  const code='BP'+crypto.randomUUID().replaceAll('-','').slice(0,10).toUpperCase()
  check(!people.some(p=>p.code===code))
  if(!me)people.push(me={user})
  me.code=code
 }else{
  check(status.earned-status.used>=5,'Solde insuffisant.')
  if(!me)people.push(me={user})
  me.used=status.used+5
 }
}

function change(s,b,user,admin,permission=null){
 const shop=s.shops.find(x=>x.owner===user)
 const a=s.offers.find(x=>x.id===b.id)
 const o=s.sales.find(x=>x.id===b.id)
 const active=x=>!x.sid||s.shops.some(m=>m.id===x.sid&&m.status==='ok')
 const owns=x=>x&&(x.sid===0?admin:shop?.id===x.sid)
 const num=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
 const str=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max
 switch(b.op){
 case 'rehearsal':
  check(admin&&typeof b.enabled==='boolean')
  if(b.enabled&&!s.rehearsal){
   check(s.offers.some(x=>x.sid&&active(x)&&x.open&&!x.blocked&&!slotClosed(x)&&available(s,x)>0),'Publie d’abord une offre partenaire disponible.')
   s.runs??=[]
   s.runs.unshift({id:s.next++,start:Date.now()})
   s.previousHide=!!s.hideExamples;s.hideExamples=true;s.rehearsal=true
  }else if(!b.enabled&&s.rehearsal){if(s.runs?.length)s.runs[0].end=Date.now();s.hideExamples=s.previousHide;s.rehearsal=false}
  break
 case 'examples':check(!s.rehearsal&&admin&&typeof b.hide==='boolean');s.hideExamples=b.hide;break
 case 'clubCode':case 'joinClub':case 'reward':clubAction(s,b,user);break
 case 'favorite':{
  check(a?.sid||!s.hideExamples)
  check(a&&active(a)&&a.open&&!a.blocked&&!slotClosed(a))
  s.favorites=s.favorites||[]
  const found=s.favorites.some(x=>x.uid===user&&x.id===a.id)
  if(found)s.favorites=s.favorites.filter(x=>x.uid!==user||x.id!==a.id)
  else s.favorites.push({uid:user,id:a.id})
  break}
 case 'relist':{
  check(a&&a.sid&&!a.blocked&&owns(a)&&active(a)&&num(b.qty,1,99)&&num(b.h,8,22)&&b.confirm===true,'Vérifie le stock et le contenu du jour.')
  validateSlot(b.day,b.h)
  check(a.allergy&&a.storage,'Complète d’abord les informations alimentaires.')
  const duplicate=s.offers.some(x=>x.sid===a.sid&&x.name===a.name&&x.open&&x.day===b.day&&x.h===b.h)
  check(!duplicate,'Ce panier est déjà publié à cette heure. Ajuste le stock.')
  s.offers.unshift({...a,id:s.next++,open:true,day:b.day,h:b.h,qty:b.qty});break}
 case 'stock':{
  check(a&&a.sid&&!a.blocked&&owns(a)&&active(a)&&!slotClosed(a)&&num(b.qty,0,99),'Stock indisponible.')
  const taken=a.qty-available(s,a)
  check(b.qty>=taken,'Tu as déjà '+taken+' panier(s) réservé(s) ou retiré(s).')
  a.qty=b.qty;break}
 case 'revise':{
  check(shop?.status==='refused'&&str(b.name,40)&&str(b.area,50)&&num(b.city,0,9))
  Object.assign(shop,{name:b.name.trim(),area:b.area.trim(),city:b.city,status:'pending',reason:''});break}
 case 'hold':{
  check((admin||permission==='offers')&&a&&a.sid&&str(b.reason,150))
  a.blocked=b.reason.trim();break}
 case 'release':check((admin||permission==='offers')&&a&&a.blocked);delete a.blocked;break
 case 'apply':
  check(!shop&&str(b.name,40)&&str(b.area,50)&&num(b.city,0,9),'Vérifie les informations du commerce.')
  s.shops.push({id:s.next++,owner:user,status:'pending',name:b.name.trim(),area:b.area.trim(),city:b.city});break
 case 'review':{
  const m=s.shops.find(x=>x.id===b.id)
  check((admin||permission==='shops')&&m&&['ok','paused','refused'].includes(b.status))
  check(b.status!=='refused'||str(b.reason,150),'Précise les corrections demandées.')
  m.reason=b.status==='refused'&&str(b.reason,150)?b.reason.trim():''
  m.status=b.status;break}
 case 'publish':
  check(shop?.status==='ok')
  check(str(b.name,48)&&str(b.desc,120)&&num(b.p,1,999998)&&num(b.old,b.p+1,999999)&&num(b.qty,1,99)&&num(b.img,0,5)&&num(b.k,1,3)&&num(b.h,8,22),'Vérifie le prix réduit, le stock et le contenu.')
  validateSlot(b.day,b.h)
  check(str(b.allergy,120)&&str(b.storage,120),'Précise les allergènes et la conservation.')
  check(!s.offers.some(x=>x.sid===shop.id&&x.open&&x.name===b.name&&x.day===b.day&&x.h===b.h),'Créneau déjà publié. Ajuste le stock.')
  s.offers.unshift({day:b.day,allergy:b.allergy.trim(),storage:b.storage.trim(),id:s.next++,sid:shop.id,name:b.name,desc:b.desc,shop:shop.name,area:shop.area,city:cities[shop.city],p:b.p,old:b.old,qty:b.qty,img:b.img,k:b.k,h:b.h,open:true});break
 case 'pause':check(a&&owns(a)&&active(a));a.open=!a.open;break
 case 'fee':check(admin&&num(b.fee,0,30),'Choisis un taux entre 0 et 30 %.');s.fee=b.fee;break
 case 'reserve':{
  if(s.rehearsal)check(a?.sid&&b.method===0&&!b.express,'Répétition privée · retrait simulé uniquement.')
  check(a?.sid||!s.hideExamples,'Les exemples sont désactivés.')
  check(!a?.sid||a.sid!==shop?.id,'Utilise un profil client distinct pour tester ton propre commerce.')
  const count=b.count??1,express=b.express===true
  check(!express,'Retrait sur place uniquement pendant le pilote.')
  check(a&&!a.blocked&&!slotClosed(a)&&a.open&&active(a)&&num(count,1,5)&&available(s,a)>=count,'Quantité indisponible. Actualise le catalogue.')
  check(num(b.method,0,4)&&!s.sales.some(x=>x.client===user&&x.aid===a.id&&x.status==='waiting'),'Déjà réservé.')
  if(express)check(num(b.zone,0,cities.length-1)&&num(b.spot,0,2),'Sélectionne un point de livraison fictif.')
  const charge=express?shipping(a,b.zone):0
  const amount=count*a.p
  s.sales.unshift({...(s.rehearsal&&s.runs?.length?{run:s.runs[0].id}:{}),id:s.next++,aid:a.id,sid:a.sid,client:user,method:b.method,count,express,charge,...(express?{zone:b.zone,spot:b.spot,step:0}:{}),code:crypto.randomUUID().slice(0,8).toUpperCase(),amount,fee:Math.round(a.p*s.fee/100)*count,status:'waiting',time:Date.now(),attempts:0});break}
 case 'advance':{
  check(o?.express&&o.status==='waiting'&&o.step===b.step&&active(o)&&!s.offers.find(x=>x.id===o.aid)?.blocked,'Étape indisponible.')
  if(o.step===0)check(owns(o)||admin||(!o.sid&&o.client===user))
  else if(o.step===1)check(owns(o)||admin||o.client===user)
  else if(o.step===2){
   check(o.client===user||admin)
   check(o.attempts<5,'Code bloqué. Signale un souci.')
   if(o.code!==b.code){o.attempts++;return 'Code de réception incorrect.'}
   o.status='picked'
  }else throw Error('Déjà livré.')
  o.step++;break}
 case 'cancel':check(o&&o.status==='waiting'&&!(o.express&&o.step>=2)&&(o.client===user||owns(o)||admin),'Annulation impossible après le départ.');o.status='cancelled';break
 case 'pickup':
  check(o&&!o.express&&owns(o)&&active(o)&&!s.offers.find(x=>x.id===o.aid)?.blocked&&o.status==='waiting','Retrait indisponible.')
  check(o.attempts<5,'Trop d’essais. Annule puis renouvelle la réservation.')
  if(o.code!==b.code){o.attempts++;return 'Code incorrect. Il reste '+(5-o.attempts)+' essai(s).'}
  o.status='picked';break
 case 'settle':
  check(admin&&o?.sid&&o.method>0&&o.status==='picked'&&!o.settledAt&&(!o.issue||o.resolved),'Reversement impossible ou déjà enregistré.')
  o.settledAt=Date.now();break
 case 'rate':check(o&&o.client===user&&o.status==='picked'&&!o.rating&&num(b.rating,1,5));o.rating=b.rating;break
 case 'report':check(o&&o.client===user&&!o.issue&&str(b.issue,180));o.issue=b.issue;o.resolved=false;break
 case 'resolve':check((admin||permission==='support')&&o?.issue&&!o.resolved);o.resolved=true;break
 default:throw Error('Action inconnue.')
 }
}
function view(s,user,admin){
 const shop=s.shops.find(x=>x.owner===user)
 const own=s.sales.filter(x=>x.client===user)
 const pro=x=>x.sid===0?admin:x.sid===shop?.id
 const clean=({code,client,attempts,spot,...x})=>x
 return {admin,...(admin?{runs:s.runs||[]}:{}),rehearsal:!!s.rehearsal,hideExamples:!!s.hideExamples,club:memberSummary(s,user),favorites:(s.favorites||[]).filter(x=>x.uid===user).map(x=>x.id),fee:s.fee,shops:s.shops.filter(x=>admin||x===shop).map(({owner,...x})=>({...x,mine:owner===user})),
 offers:s.offers.map(x=>{
 const visible=(!s.hideExamples||!!x.sid)&&!x.blocked&&!slotClosed(x)&&x.open&&(!x.sid||s.shops.some(m=>m.id===x.sid&&m.status==='ok'))
 const rated=s.sales.filter(o=>o.aid===x.id&&o.rating)
 return {...x,unavailable:!!x.sid&&!s.shops.some(m=>m.id===x.sid&&m.status==='ok'),blocked:(admin||pro(x))?x.blocked:!!x.blocked,expired:slotClosed(x),visible,left:available(s,x),stars:rated.length?(rated.reduce((t,o)=>t+o.rating,0)/rated.length).toFixed(1):null}
 }).filter(x=>admin||x.visible||pro(x)||own.some(o=>o.aid===x.id)),
 own:own.map(o=>({...clean(o),spot:o.spot,code:o.status==='waiting'&&(!o.express||o.step===2)?o.code:null})),
 pro:s.sales.filter(pro).map(o=>{const {issue,...row}=clean(o);return {...row,disputed:!!issue&&!o.resolved}}),
 all:admin?s.sales.map(clean):[]}
}

const grants=['shops','offers','orders','support']
function record(s,actor,action,target){
 s.history=[{actor,action,target,time:Date.now()},...(s.history||[])].slice(0,200)
}
async function staffContext(s,req,uid,email,admin){
 const member=!admin&&email&&(s.team||[]).find(m=>m.email===email.toLowerCase()&&(!m.uid||m.uid===uid))
 const key=req.headers.get('x-team-session')
 let hash=''
 if(member&&/^[a-f0-9]{64}$/.test(key||'')){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
  hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
 }
 const session=member?.session
 const own=!!hash&&session?.hash===hash&&session.uid===uid&&session.until>Date.now()
 const active=own&&session.approved
 return {member,hash,own,active,can:p=>!!active&&member.rights.includes(p)}
}
const marcoryLeads=[
 ["Chri’s Saveur et Gourmandise","Angle des rues du 7 Décembre et Paul Langevin","2721258369","https://www.goafricaonline.com/ci/127702-chris-saveur-gourmandise-boulangeries-patisseries-abidjan-cote-ivoire"],
 ["Maison Kayser · Zone 4","Rue du 7 Décembre","0787443535","https://baab.ci/etablissements_baab/maison-kayser-zone-4/"],
 ["Des Gâteaux et du Pain · Zone 4","Rue du Dr Blanchard","0748988366","https://baab.ci/etablissements_baab/des-gateaux-et-du-pain-zone-4/"],
 ["Pistache et Chocolat","Prima Center","0779066760","https://baab.ci/etablissements_baab/pistache-et-chocolat/"],
 ["Pikado","Zone 4 · confirmer le repère par téléphone","0705661111","https://baab.ci/etablissements_baab/pikado/"]
]

function staffChange(s,b,uid,admin,ctx,ownerEmail){
 const {member,hash,can}=ctx
 if(b.op==='visit'){
  check(admin||can('shops'))
  const name=typeof b.name==='string'?b.name.trim().replace(/\s+/g,' '):''
  check(name&&name.length<=60&&Number.isInteger(b.city)&&cities[b.city]&&Number.isInteger(b.stage)&&b.stage>=0&&b.stage<=4,'Vérifie la fiche du commerce.')
  const outcome=b.outcome??0,barrier=b.barrier??0
  check(Number.isInteger(outcome)&&outcome>=0&&outcome<=3&&Number.isInteger(barrier)&&barrier>=0&&barrier<=6,'Bilan invalide.')
  check(outcome!==3||b.stage===4,'Un refus clôt le suivi.')
  const date=b.stage<3?b.date:''
  if(b.stage<3)check(typeof date==='string'&&/^\d{4}-\d\d-\d\d$/.test(date)&&date>=dayAt()&&date<=dayAt(365)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date,'Choisis une date valide dans les 365 prochains jours.')
  s.visits??=[]
  const old=s.visits.find(x=>x.id===b.id)
  check(b.id===undefined||old)
  check(!s.visits.some(x=>x!==old&&x.city===b.city&&x.name.toLowerCase()===name.toLowerCase()),'Cette enseigne figure déjà dans cette commune.')
  const lead=old?.lead??b.lead
  if(lead!==undefined){
   check(Number.isInteger(lead)&&marcoryLeads[lead]&&b.city===1&&name===marcoryLeads[lead][0],'Enseigne ou commune incorrecte.')
   check(!s.visits.some(x=>x!==old&&x.lead===lead),'Un suivi existe déjà.')
  }
  const row=old||{id:s.next++}
  if(lead!==undefined)row.lead=lead
  const agent=b.agent??old?.agent??0,step=b.step??old?.step??0
  check(Number.isInteger(agent)&&agent>=0&&agent<=3&&Number.isInteger(step)&&step>=0&&step<=8,'Attribution ou étape incorrecte.')
  check(!step||outcome===1||b.stage===4,'Confirme que le commerce souhaite un essai.')
  check(step!==8||b.stage===3||b.stage===4,'Sélectionne Essai terminé pour valider le parcours.')
  Object.assign(row,{name,city:b.city,stage:b.stage,date,outcome,barrier,agent,step:b.stage===4?0:step})
  if(!old)s.visits.push(row)
  record(s,admin?'Fondateur':member.email,'visit',row.id)
  return
 }
 if(b.op==='setupTeam'){
  check(admin&&!s.team?.length,'Des collaborateurs sont déjà enregistrés.')
  for(const [role,email,rights] of [['field',b.field,['shops','offers','orders']],['ops',b.ops,['orders','support','offers']]]){
   staffChange(s,{op:'member',email,rights,role},uid,admin,ctx,ownerEmail)
  }
  return
 }
 if(b.op==='access'){
  check(member&&hash)
  check(!member.session||member.session.until<=Date.now(),'Une session existe déjà. Demande au fondateur de la fermer.')
  member.session={hash,uid,approved:false,request:crypto.randomUUID(),until:Date.now()+600000}
  record(s,member.email,'access',member.id)
  return
 }
 if(b.op==='logoutStaff'){
  check(ctx.own)
  delete member.session
  record(s,member.email,'logoutStaff',member.id)
  return
 }
 if(['member','revoke','approveStaff','endStaff'].includes(b.op)){
  check(admin)
  s.team??=[]
  let m=s.team.find(x=>x.id===b.id)
  if(b.op==='member'){
   check(['field','ops'].includes(b.role)&&Array.isArray(b.rights)&&b.rights.length&&b.rights.every(p=>grants.includes(p)),'Choisis au moins un droit.')
   if(b.id===undefined){
    const address=typeof b.email==='string'?b.email.trim().toLowerCase():''
    check(address.length<=150&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)&&address!==ownerEmail?.trim().toLowerCase()&&!s.team.some(x=>x.email===address),'Adresse invalide, déjà utilisée ou réservée au fondateur.')
    check(s.team.length<2,'Deux collaborateurs maximum dans le pilote.')
    m={id:s.next++,email:address}
    s.team.push(m)
   }
   check(m)
   m.role=b.role
   m.rights=[...new Set(b.rights)]
   delete m.session
  }else{
   check(m)
   if(b.op==='revoke')s.team=s.team.filter(x=>x!==m)
   else{
    check(m.session&&b.request===m.session.request)
    if(b.op==='endStaff')delete m.session
    else{
     check(!m.session.approved&&m.session.until>Date.now()&&b.code===m.session.hash.slice(0,6).toUpperCase(),'Code incorrect ou demande expirée.')
     m.uid=m.session.uid
     m.lastApproval=Date.now()
     m.session.approved=true
     m.session.until=Date.now()+8*3600000
    }
   }
  }
  record(s,'Fondateur',b.op,m.email+(b.op==='member'?' · '+m.role+' · '+m.rights.join(', '):''))
  return
 }
 check(typeof b.op==='string')
 const scope=({review:'shops',hold:'offers',release:'offers',resolve:'support'})[b.op]
 if(!admin&&scope&&can(scope)){
  if(b.op==='review'){
   const shop=s.shops.find(x=>x.id===b.id)
   check(shop&&shop.owner!==uid&&shop.status==='pending'&&['ok','refused'].includes(b.status),'Seul le fondateur peut suspendre ou réactiver un commerce.')
  }
  if(b.op==='release'||b.op==='hold'){
   const a=s.offers.find(x=>x.id===b.id)
   check(a&&s.shops.some(m=>m.id===a.sid&&m.owner!==uid))
   if(b.op==='release')check(a.heldBy===member.id,'Seul le fondateur peut lever ce blocage.')
   else check(!a.blocked)
  }
  if(b.op==='resolve'){
   const o=s.sales.find(x=>x.id===b.id)
   check(o&&o.client!==uid&&!s.shops.some(m=>m.id===o.sid&&m.owner===uid)&&!o.resolved)
  }
  const clean={op:b.op,id:b.id,status:b.status,reason:b.reason}
  change(s,clean,uid,false,scope)
 }else{
  const result=change(s,b,uid,admin)
  if(result)return result
 }
 if(b.op==='hold')s.offers.find(x=>x.id===b.id).heldBy=admin?0:member.id
 if(b.op==='release')delete s.offers.find(x=>x.id===b.id).heldBy
 if(admin||ctx.active){
  const target=[Number.isInteger(b.id)?b.id:null,b.op==='review'?b.status:null,b.op==='fee'?b.fee:null,b.op==='examples'?(b.hide?'Masqués':'Visibles'):null].filter(x=>x!=null)
  record(s,admin?'Fondateur':member.email,b.op,target.join(' · '))
 }
}
function staffView(s,uid,admin,ctx){
 const v=view(s,uid,admin)
 const {member,own,active,can}=ctx
 if(admin||can('shops')){v.visits=s.visits||[];v.leads=marcoryLeads}
 if(admin){
  v.team=(s.team||[]).map(({id,email,role,rights,session,lastApproval})=>({id,email,role,rights,lastApproval,...(session?.until>Date.now()?{until:session.until,request:session.request,approved:session.approved}:{})}))
  v.history=s.history||[]
 }
 if(member){
  const session=member.session
  v.staff={elsewhere:!own&&!!session&&session.until>Date.now(),role:member.role,active:!!active,rights:active?member.rights:[],until:own?session.until:0,code:own&&!active?session.hash.slice(0,6).toUpperCase():''}
 }
 if(!admin){
  if(!v.shops.some(m=>m.mine&&m.status==='ok'))delete v.fee
  for(const order of v.own){delete order.fee;delete order.settledAt}
 }
 for(const a of v.offers)delete a.heldBy
 if(active){
  if(can('shops'))v.dossiers=s.shops.filter(m=>m.owner!==uid&&m.status==='pending').map(({id,name,area,city})=>({id,name,area,city}))
  if(can('offers'))v.quality=s.offers.filter(a=>a.sid&&!slotClosed(a)&&s.shops.some(m=>m.id===a.sid&&m.owner!==uid&&m.status==='ok')).map(({id,name,shop,allergy,storage,blocked,heldBy})=>({id,name,shop,allergy,storage,blocked,canRelease:heldBy===member.id}))
  if(can('orders')||can('support'))v.queue=s.sales.filter(o=>can('orders')||(o.issue&&!o.resolved)).map(o=>{
   const a=s.offers.find(a=>a.id===o.aid)
   return {id:o.id,shop:a?.shop,name:a?.name,status:o.status,step:o.step,express:o.express,...(can('support')&&o.client!==uid&&!s.shops.some(m=>m.owner===uid&&m.id===o.sid)?{issue:o.issue,resolved:o.resolved}:{})}
  })
 }
 return v
}

// Adaptateur réservé à l’hébergement privé Sites, derrière son authentification.
async function readBody(req,maxBytes){
 if(!req.body)return null
 const reader=req.body.getReader(),decoder=new TextDecoder()
 let size=0,text=''
 try{
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   size+=value.byteLength
   if(size>maxBytes){await reader.cancel();return null}
   text+=decoder.decode(value,{stream:true})
  }
  return JSON.parse(text+decoder.decode())
 }catch{return null}
 finally{reader.releaseLock()}
}
export default {
 async fetch(req,env) {
  const url=new URL(req.url)
  const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
  headers['Referrer-Policy']='no-referrer'
  headers['Permissions-Policy']='camera=(), microphone=(), geolocation=(self)'
  if(typeof assets!=='undefined'&&Object.hasOwn(assets,url.pathname)){
   const [type,data]=assets[url.pathname]
   return new Response(Uint8Array.from(atob(data),x=>x.charCodeAt(0)),{headers:{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}})
  }
  // These headers are inserted by the trusted private Sites gateway. The
  // worker must not be deployed directly or with public Sites access.
  const uid=req.headers.get('oai-authenticated-user-id')
  const email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
  if(!uid||!email)return new Response(null,{status:401,headers})
  const founder=email===env.PILOT_OWNER?.trim().toLowerCase()
  const invited=(env.PILOT_ENROLLMENT_EMAILS||'').split(',').some(entry=>entry.trim().toLowerCase()===email)
  if(!founder&&!invited){
   // Admission nominative de l’équipe, en plus du contrôle d’accès privé du site.
   const roster=await env.DB.prepare('SELECT rev,payload FROM pilot WHERE id=1').first()
   const named=roster&&(JSON.parse(roster.payload).team||[]).some(m=>m.email===email&&(!m.uid||m.uid===uid))
   if(!named)return new Response('Ce compte n’est pas autorisé dans le pilote.',{status:403,headers})
  }
  if(url.pathname==='/') return new Response(html,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
  const role=url.searchParams.get('as')||'self'
  if(role!=='self'&&(!founder||!['buyer','seller'].includes(role)))return new Response(null,{status:403,headers})
  const owner=role==='self'?uid:'trial:'+role+':'+uid
  const admin=founder&&role==='self'
  if(url.pathname==='/api/photo'&&req.method==='GET'){
   const row=await env.DB.prepare('SELECT rev,payload FROM pilot WHERE id=1').first()
   const id=Number(url.searchParams.get('id'))
   const offer=row&&view(JSON.parse(row.payload),owner,admin).offers.find(x=>x.id===id)
   if(!offer?.photo)return new Response(null,{status:404,headers})
   const blob=await env.BUCKET.get('offers/'+offer.photo)
   if(!blob)return new Response(null,{status:404,headers})
   return new Response(blob.body,{headers:{...headers,'Content-Type':'image/jpeg','Content-Security-Policy':"default-src 'none'; sandbox"}})
  }

  if(url.pathname==='/api/pilot'){
   if(!owner)return new Response(null,{status:401,headers})
   if(req.method!=='GET'&&(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json'))return new Response(null,{status:403,headers})
   const row=await env.DB.prepare('SELECT rev,payload FROM pilot WHERE id=1').first()
   const s=row?JSON.parse(row.payload):initial()
   const context=()=>staffContext(s,req,owner,role==="self"?email:null,admin)
   let error
   if(req.method==='POST'){
    if(Number(req.headers.get('content-length'))>500000)return Response.json({error:'Envoi trop volumineux.'},{status:413,headers})
    const body=await readBody(req,500000)
    if(!body||typeof body.op!=='string')return Response.json({error:'Demande invalide.'},{status:400,headers})
    if(body.rev!==(row?.rev||0))return Response.json({error:'Le stock a changé. Actualise puis réessaie.'},{status:409,headers})
    if(!founder&&['apply','publish','relist','reserve','clubCode','joinClub','reward'].includes(body.op)){
     const account=await env.DB.prepare('SELECT nickname FROM clients WHERE owner=?').bind(owner).first()
     if(!account)return Response.json({error:'Crée ton profil avant de continuer.'},{status:403,headers})
    }
    try{error=staffChange(s,body,owner,admin,await context(),env.PILOT_OWNER)}catch(e){return Response.json({error:e.message},{status:400,headers})}
    let photoKey
    if(body.op==='publish'&&body.photo){
     try{
      check(typeof body.photo==='string'&&body.photo.length<450000&&body.photo.startsWith('data:image/jpeg;base64,'))
      const bytes=Uint8Array.from(atob(body.photo.split(',')[1]),x=>x.charCodeAt(0))
      check(bytes.length>=100&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217)
      photoKey=crypto.randomUUID()
      await env.BUCKET.put('offers/'+photoKey,bytes)
      s.offers[0].photo=photoKey
     }catch{return Response.json({error:'Photo non enregistrée. Réessaie avec un JPEG plus petit.'},{status:400,headers})}
    }
    const result=await env.DB.prepare('INSERT INTO pilot(id,rev,payload) VALUES(1,1,?) ON CONFLICT(id) DO UPDATE SET rev=rev+1,payload=excluded.payload WHERE rev=?').bind(JSON.stringify(s),body.rev).run()
    if(!result.meta.changes&&photoKey)await env.BUCKET.delete('offers/'+photoKey)
    if(!result.meta.changes)return Response.json({error:'Modification simultanée. Actualise puis réessaie.'},{status:409,headers})
   }
   const enrolled=admin?(await env.DB.prepare("SELECT COUNT(*) AS n FROM clients WHERE owner NOT LIKE 'trial:%'").first()).n:undefined
   return Response.json({...staffView(s,owner,admin,await context()),enrolled,founder,rev:(row?.rev||0)+(req.method==='POST'?1:0),error},{headers})
  }
  if(url.pathname!=='/api/client')return new Response(null,{status:404})
  if(!owner)return new Response(null,{status:401,headers})
  const json=x=>Response.json(x,{headers})
  const current=await env.DB.prepare('SELECT nickname,city,journey,version FROM clients WHERE owner=?').bind(owner).first()
  if(req.method==='GET')return json(current)
  if(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return new Response(null,{status:403,headers})
  const body=await readBody(req,4096)
  const conflict=()=>Response.json({error:'Compte modifié sur un autre appareil.'},{status:409,headers})
  if(body?.remove===true){
    if(!current||body.version!==current.version)return conflict()
    const deleted=await env.DB.prepare('DELETE FROM clients WHERE owner=? AND version IS ?').bind(owner,current.version).run()
    return deleted.meta.changes?json(null):conflict()
  }
  if(body?.acceptPilot!==true||typeof body?.nickname!=='string'||!body.nickname.trim()||body.nickname.length>32||!Number.isInteger(body.city)||body.city<0||body.city>9)return new Response(null,{status:400,headers})
  if(!['customer','merchant'].includes(body.journey))return new Response(null,{status:400,headers})
  if((body.version??null)!==(current?.version??null))return conflict()
  const profile={nickname:body.nickname.trim(),city:String(body.city),journey:body.journey,version:crypto.randomUUID()}
  const args=[profile.nickname,profile.city,profile.journey,new Date().toISOString(),profile.version,owner]
  const written=current?await env.DB.prepare('UPDATE clients SET nickname=?,city=?,journey=?,accepted_at=COALESCE(accepted_at,?),version=? WHERE owner=? AND version IS ?').bind(...args,current.version).run()
   :await env.DB.prepare('INSERT INTO clients(nickname,city,journey,accepted_at,version,owner) VALUES(?,?,?,?,?,?) ON CONFLICT(owner) DO NOTHING').bind(...args).run()
  return written.meta.changes?json(profile):conflict()
 }
}
