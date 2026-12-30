export const html=`<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>BabiPanier · Abidjan</title>
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#07553e">
<meta name="description" content="BabiPanier : paniers surprise anti-gaspillage à Abidjan, retrait sur place.">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="BabiPanier">
<link rel="apple-touch-icon" href="/icon-180.png">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<style>
body{font-family:system-ui,sans-serif;margin:0;background:#f9faf5;color:#12352a}
header{background:#07553e;color:#fff;padding:16px}header b{font-size:24px}
main{max-width:720px;margin:auto;padding:16px}
.card{background:#fff;border:1px solid #dce5dc;border-radius:16px;padding:16px;margin:12px 0}
button{background:#076447;color:#fff;border:0;border-radius:12px;padding:12px 16px;font-size:16px;cursor:pointer}
button.ghost{background:#eef4ee;color:#07553e}
input,select,textarea{width:100%;box-sizing:border-box;padding:12px;margin:6px 0 12px;border:1px solid #c9d6c9;border-radius:10px;font-size:16px}
label{font-weight:600}small{color:#55705f}.price{font-size:22px;font-weight:800;color:#07553e}
del{color:#8a9a8d}.tag{display:inline-block;background:#e8f3e8;border-radius:999px;padding:2px 10px;margin:2px}
#msg{white-space:pre-wrap;background:#fff8e6;border:1px solid #ecd9a0;border-radius:12px;padding:12px;display:none}
fieldset{border:1px solid #dce5dc;border-radius:12px;margin:10px 0}
</style></head><body>
<header><b>BabiPanier</b><div>Paniers surprise anti-gaspillage à Abidjan · retrait sur place uniquement</div></header>
<main>
<div id="msg" role="status"></div>
<section id="install" class="card" hidden>
<h2>Installer l'application BabiPanier</h2>
<p>Ajoute BabiPanier sur l'écran d'accueil de ton téléphone : elle s'ouvrira comme une vraie application, en plein écran, sans passer par un store.</p>
<button id="installBtn" hidden>Installer l'application</button>
<p id="installIos" hidden><b>Sur iPhone :</b> appuie sur <b>Partager</b> en bas de Safari, puis sur <b>« Sur l'écran d'accueil »</b>, puis <b>Ajouter</b>.</p>
<p id="installAndroid" hidden><b>Sur Android :</b> ouvre le menu <b>⋮</b> de Chrome, puis <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.</p>
</section>
<section id="auth" class="card">
<h2>Connexion / inscription</h2>
<label>E-mail ou numéro mobile ivoirien<input id="identifier" autocomplete="username" placeholder="ex. 07 00 00 00 00"></label>
<label>Mot de passe (8 caractères minimum)<input id="password" type="password" autocomplete="current-password"></label>
<label>Nom (inscription)<input id="name" autocomplete="name"></label>
<label>Type de compte (inscription)<select id="kind"><option value="client">Client</option><option value="merchant">Commerçant</option></select></label>
<button onclick="auth('login')">Se connecter</button>
<button class="ghost" onclick="auth('signup')">Créer mon compte</button>
<p><button class="ghost" onclick="document.getElementById('reset').hidden=!document.getElementById('reset').hidden">Mot de passe oublié ?</button></p>
<div id="reset" hidden>
<h3>Mot de passe oublié</h3>
<p><small>1. Entre ton e-mail ou ton numéro mobile ci-dessus, puis demande un code. 2. L’équipe BabiPanier te transmet un code temporaire par WhatsApp ou par ton canal habituel, valable 1 heure. 3. Entre ce code et ton nouveau mot de passe ci-dessous. Ne partage ce code avec personne d’autre.</small></p>
<button class="ghost" onclick="act('requestReset',{identifier:document.getElementById('identifier').value})">Demander un code temporaire</button>
<label>Code temporaire reçu<input id="resetCode" autocomplete="one-time-code" placeholder="XXXX-XXXX-XX"></label>
<label>Nouveau mot de passe (8 caractères minimum)<input id="resetPassword" type="password" autocomplete="new-password"></label>
<button onclick="act('resetPassword',{identifier:document.getElementById('identifier').value,code:document.getElementById('resetCode').value,password:document.getElementById('resetPassword').value})">Réinitialiser mon mot de passe</button>
</div>
<p><small>Aucun code secret Wave ou Orange Money ne te sera jamais demandé ici.</small></p>
</section>
<section id="me" class="card" hidden></section>
<h2>Paniers disponibles</h2><div id="offers"></div>
<section id="orders" class="card" hidden><h2>Mes commandes</h2><div id="orderList"></div></section>
<section id="pro" class="card" hidden></section>
<section id="team" class="card" hidden></section>
<section class="card"><h2>Règles du pilote</h2>
<p>Retrait sur place uniquement, dans le créneau indiqué. Panier surprise du jour : si tu as une allergie, demande au commerçant avant de manger.</p>
<p>Paiement par Wave : ta réservation bloque le panier 30 minutes. Paie le montant exact avec la référence de commande, puis l’équipe BabiPanier confirme après vérification dans l’historique Wave — jamais sur une capture d’écran. Sans paiement sous 30 minutes, la réservation expire et le panier repart en vente.</p>
<p>Si le commerçant annule une commande payée : remboursement intégral. Premier non-retrait pendant le pilote : avoir du montant payé. Non-retraits suivants : pas d’avoir.</p>
</section>
<p><small><a href="/privacy">Politique de confidentialité</a> · Contact : djangoyecafu@gmail.com</small></p>
</main>
<script>
let state=null;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number(n).toLocaleString('fr-FR')+' FCFA';
function show(m){$('msg').style.display='block';$('msg').textContent=m;window.scrollTo({top:0,behavior:'smooth'})}
async function api(op,body={}){
  const r=await fetch('/api/action',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,...body})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'Erreur.');
  return d;
}
async function act(op,body={}){try{const d=await api(op,body);show(d.message||'C’est fait.');await load()}catch(e){show(e.message)}}
async function auth(op){await act(op,{identifier:$('identifier').value,password:$('password').value,name:$('name').value,kind:$('kind').value})}
async function load(){
  const [cat,me]=await Promise.all([fetch('/api/catalog').then(r=>r.json()),fetch('/api/me').then(r=>r.json())]);
  state=me;
  $('offers').innerHTML=cat.offers.length?cat.offers.map(o=>'<article class="card"><h3>'+esc(o.name)+'</h3><p>'+esc(o.description)+'</p><p class="price">'+money(o.price)+' <del>'+money(o.value)+'</del></p><p>'+esc(o.shop)+' · '+esc(o.area)+' · '+esc(o.city)+'<br>Retrait le '+esc(o.day)+' entre '+o.hour+'h et '+(o.hour+1)+'h · reste '+o.left+'</p><p>Allergènes : '+esc(o.allergy)+'<br>Conservation : '+esc(o.storage)+'</p><p><small>Panier surprise du jour : si tu as une allergie, demande au commerçant avant de manger.</small></p>'+(me.user?'<button onclick="act(\\'reserve\\',{offerId:'+o.id+'})">Réserver et payer par Wave</button>':'<small>Connecte-toi pour réserver.</small>')+'</article>').join(''):'<div class="card">Aucun panier disponible pour le moment. Reviens un peu plus tard.</div>';
  const u=me.user;
  $('auth').hidden=!!u;$('me').hidden=!u;$('orders').hidden=!u;
  if(u){
    $('me').innerHTML='<h2>Bonjour '+esc(u.name)+'</h2><p>'+esc(u.identifier)+' · '+(u.kind==='merchant'?'Commerçant':'Client')+(u.founder?' · Fondateur':'')+(u.staff?' · Équipe BabiPanier':'')+(u.credit?' · Avoir : '+money(u.credit):'')+'</p>'
    +'<details><summary>Changer mon mot de passe</summary><label>Mot de passe actuel<input id="curPass" type="password" autocomplete="current-password"></label><label>Nouveau mot de passe (8 caractères minimum)<input id="newPass" type="password" autocomplete="new-password"></label><button class="ghost" onclick="act(\'changePassword\',{currentPassword:document.getElementById(\'curPass\').value,password:document.getElementById(\'newPass\').value})">Modifier</button></details>'
    +'<button class="ghost" onclick="act(\\'logout\\')">Se déconnecter</button>';
    $('orderList').innerHTML=me.orders.length?me.orders.map(o=>{
      let extra='';
      if(o.status==='pending_payment')extra='<p><b>À payer sous 30 minutes :</b> '+money(o.amount)+' par Wave, référence <b>'+esc(o.id)+'</b>'+(me.wave.link?' · <a href="'+esc(me.wave.link)+'" target="_blank" rel="noopener">Lien de paiement Wave</a>':'')+(me.wave.number?' · numéro '+esc(me.wave.number):'')+'<br><small>L’équipe confirme après vérification dans l’historique Wave. N’envoie pas de capture comme preuve.</small></p>';
      if(o.status==='paid')extra='<p><b>Code de retrait : '+esc(o.code)+'</b></p>';
      const label={pending_payment:'En attente de paiement Wave',paid:'Payée, à retirer',picked:'Retirée',cancelled:'Annulée',expired:'Expirée sans paiement',refund_due:'Remboursement en cours',refunded:'Remboursée',no_show:'Non retirée',credit:'Non retirée, avoir accordé'}[o.status]||o.status;
      return '<div class="card"><b>'+esc(o.offer)+'</b> × '+o.count+' · '+money(o.amount)+'<br>'+esc(o.shop)+' · '+esc(o.day)+' '+o.hour+'h<br><span class="tag">'+esc(label)+'</span>'+extra+(['pending_payment','paid'].includes(o.status)?'<button class="ghost" onclick="act(\\'cancelOrder\\',{orderId:\\''+o.id+'\\'})">Annuler</button>':'')+'</div>';
    }).join(''):'<p>Aucune commande.</p>';
  }
  renderPro(me);renderTeam(me);
}
function renderPro(me){
  const el=$('pro');const u=me.user;
  if(!u||u.kind!=='merchant'){el.hidden=true;return}
  el.hidden=false;
  if(!me.shop){
    el.innerHTML='<h2>Inscrire mon commerce</h2><label>Nom du commerce<input id="shopName"></label><label>Quartier / repère<input id="shopArea"></label><label>Commune<select id="shopCity">'+me.cities.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select></label><label>Numéro Wave / WhatsApp<input id="shopWave"></label><button onclick="act(\\'applyShop\\',{name:document.getElementById(\\'shopName\\').value,area:document.getElementById(\\'shopArea\\').value,city:document.getElementById(\\'shopCity\\').value,phoneWave:document.getElementById(\\'shopWave\\').value})">Déposer mon commerce</button><p><small>Validation par BabiPanier avant publication. Commission pilote : 15 % sur les paniers vendus, reversement du reste au commerçant.</small></p>';
    return;
  }
  const s=me.shop;
  let h='<h2>'+esc(s.name)+'</h2><p>Statut : <b>'+esc({pending:'En validation',ok:'Validé',paused:'Suspendu',refused:'Corrections demandées'}[s.status]||s.status)+'</b>'+(s.reason?' · '+esc(s.reason):'')+'</p>';
  if(s.status==='ok'){
    const today=new Date().toISOString().slice(0,10);
    h+='<h3>Publier un panier</h3><label>Nom<input id="oName" value="Panier surprise du jour"></label><label>Description<input id="oDesc"></label>'
    +'<label>Prix du panier (cible pilote 1 000 à 1 500 FCFA)<input id="oPrice" type="number" value="1500" min="300" max="5000"></label>'
    +'<label>Valeur réelle<input id="oValue" type="number" value="3000"></label>'
    +'<label>Stock<input id="oQty" type="number" value="3" min="1" max="99"></label>'
    +'<label>Jour de retrait<input id="oDay" type="date" value="'+today+'"></label>'
    +'<label>Heure de début du retrait<input id="oHour" type="number" value="18" min="8" max="22"></label>'
    +'<fieldset><legend>Allergènes possibles</legend>'+['arachide','lait','œuf','poisson','gluten','Je ne sais pas'].map(a=>'<label><input type="checkbox" class="alg" value="'+a+'" style="width:auto"> '+a+'</label><br>').join('')+'</fieldset>'
    +'<fieldset><legend>Conservation</legend>'+["À manger aujourd'hui",'À garder au frais'].map(a=>'<label><input type="checkbox" class="sto" value="'+a+'" style="width:auto"> '+a+'</label><br>').join('')+'</fieldset>'
    +'<button onclick="publish()">Publier le panier</button>';
  }
  h+='<h3>Commandes du commerce</h3>'+(me.proOrders.length?me.proOrders.map(o=>'<div class="card"><b>'+esc(o.offer)+'</b> × '+o.count+' · '+money(o.amount)+' · net commerçant '+money(o.amount-o.fee)+'<br>'+esc(o.day)+' '+o.hour+'h · '+esc(o.status)
    +(o.status==='paid'?'<br><label>Code de retrait du client<input id="code-'+o.id+'"></label><button onclick="act(\\'pickup\\',{orderId:\\''+o.id+'\\',code:document.getElementById(\\'code-'+o.id+'\\').value})">Valider le retrait</button> <button class="ghost" onclick="act(\\'cancelOrder\\',{orderId:\\''+o.id+'\\'})">Annuler (remboursement intégral)</button> <button class="ghost" onclick="act(\\'noShow\\',{orderId:\\''+o.id+'\\'})">Non-retrait</button>':'')
    +'</div>').join(''):'<p>Aucune commande.</p>');
  el.innerHTML=h;
}
function publish(){
  act('publish',{name:$('oName').value,description:$('oDesc').value,price:Number($('oPrice').value),value:Number($('oValue').value),qty:Number($('oQty').value),day:$('oDay').value,hour:Number($('oHour').value),
    allergy:[...document.querySelectorAll('.alg:checked')].map(x=>x.value),
    storage:[...document.querySelectorAll('.sto:checked')].map(x=>x.value)});
}
function renderTeam(me){
  const el=$('team');const u=me.user;
  if(!u||!(u.founder||u.staff)){el.hidden=true;return}
  el.hidden=false;
  el.innerHTML='<h2>Équipe BabiPanier</h2><h3>Mots de passe oubliés</h3>'
  +((me.resetRequests||[]).length?me.resetRequests.map(r=>'<div class="card"><b>'+esc(r.name)+'</b> · '+esc(r.identifier)+' · '+esc(r.kind==='merchant'?'Commerçant':'Client')+'<br>Demande : '+esc(r.status==='issued'?'code déjà généré':'en attente de code')+'<br><small>Vérifie que c’est bien la personne (WhatsApp habituel ou en personne) avant de transmettre le code.</small><br><button onclick="act(\'issueResetCode\',{id:'+r.id+'})">Générer un code temporaire</button></div>').join(''):'<p>Aucune demande en attente.</p>')
  +'<h3>Commerces en validation</h3>'
  +(me.pendingShops.length?me.pendingShops.map(s=>'<div class="card"><b>'+esc(s.name)+'</b> · '+esc(s.area)+' · '+esc(s.city)+' · '+esc(s.phone_wave)+'<br><button onclick="act(\\'reviewShop\\',{id:'+s.id+',status:\\'ok\\'})">Valider</button> <button class="ghost" onclick="act(\\'reviewShop\\',{id:'+s.id+',status:\\'refused\\',reason:prompt(\\'Corrections demandées ?\\')||\\'\\'})">Refuser</button></div>').join(''):'<p>Aucun commerce en attente.</p>')
  +'<h3>Paiements Wave à vérifier / remboursements</h3>'
  +(me.queue.length?me.queue.map(o=>'<div class="card"><b>'+esc(o.id)+'</b> · '+esc(o.offer)+' · '+esc(o.shop)+' · '+money(o.amount)+' · '+esc(o.status)
    +(o.status==='pending_payment'?'<br><label>Référence transaction Wave (vérifiée dans l’historique)<input id="ref-'+o.id+'"></label><button onclick="act(\\'confirmPayment\\',{orderId:\\''+o.id+'\\',paymentRef:document.getElementById(\\'ref-'+o.id+'\\').value})">Confirmer le paiement</button>':'')
    +(o.status==='refund_due'?'<br><button onclick="act(\\'markRefunded\\',{orderId:\\''+o.id+'\\'})">Marquer remboursé</button>':'')
    +'</div>').join(''):'<p>Rien en attente.</p>');
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
// Installation PWA : bouton natif Android/Chrome quand il est proposé,
// instructions manuelles sinon (iPhone Safari ne propose pas de bouton).
(function(){
  const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
  if(standalone)return; // déjà installée et ouverte comme application
  const box=$('install'),btn=$('installBtn');
  const isIos=/iphone|ipad|ipod/i.test(navigator.userAgent);
  let deferred=null;
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();deferred=e;box.hidden=false;btn.hidden=false;
    $('installAndroid').hidden=true;
  });
  btn.onclick=async()=>{
    if(!deferred)return;
    deferred.prompt();
    const choice=await deferred.userChoice.catch(()=>null);
    deferred=null;btn.hidden=true;
    if(choice&&choice.outcome==='accepted'){box.hidden=true;show('BabiPanier est installée sur ton téléphone. Retrouve son icône sur ton écran d’accueil.')}
    else $('installAndroid').hidden=false;
  };
  window.addEventListener('appinstalled',()=>{box.hidden=true});
  if(isIos){box.hidden=false;$('installIos').hidden=false}
  else if(/android/i.test(navigator.userAgent)){box.hidden=false;$('installAndroid').hidden=false}
})();
load().catch(e=>show(e.message));
</script></body></html>`
