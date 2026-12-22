function previewOffer(a){
 const form=$('#entry'),title=form.previousElementSibling
 if(form.hidden||form.querySelector('button').disabled)return
 if(a.p>=a.old||slotClosed(a)){
  const input=form.elements[a.p>=a.old?'p':'hour']
  input.setCustomValidity(a.p>=a.old?'Choisis un prix inférieur à la valeur du panier.':'Choisis un créneau encore ouvert.')
  input.reportValidity()
  input.setCustomValidity('')
  return
 }
 const panel=document.createElement('div')
 panel.style.overflowWrap='anywhere'
 const shop=ownShop()
 panel.innerHTML='<h2>Aperçu du panier</h2>'+
  (a.photo?'<img alt="Photo du panier" style="width:100%;max-height:210px;object-fit:cover;border-radius:16px">':pic({...a,sid:shop.id}))+
  '<h3>'+esc(a.name)+'</h3><p>'+esc(a.desc)+'</p><b>'+money(a.p)+' <del>'+money(a.old)+'</del></b>'+
  '<p>Stock · '+a.qty+'<br>Retrait · '+period(a)+'<br>'+esc(shop.name)+' · '+esc(shop.area)+' · '+cities[shop.city]+'</p>'+
  '<p>Allergènes · '+esc(a.allergy)+'<br>Conservation · '+esc(a.storage)+'</p>'+
  '<small>'+esc($('#net').textContent)+'</small>'+
  '<button type="button" class="link">Corriger le panier</button>'+
  '<button type="button" class="action">Publier dans le catalogue test</button>'
 if(a.photo)panel.querySelector('img').src=a.photo
 form.after(panel)
 title.hidden=form.hidden=true
 const [back,confirm]=panel.querySelectorAll('button')
 back.onclick=()=>{
  panel.remove()
  title.hidden=form.hidden=false
  dialog.scrollTop=0
  form.elements.name.focus()
 }
 confirm.onclick=async()=>{
  if(busy||confirm.disabled)return
  confirm.disabled=back.disabled=true
  try{await request(a,'Offre publiée.')}
  finally{confirm.disabled=back.disabled=false}
 }
 dialog.scrollTop=0
 back.focus({preventScroll:true})
}
function confirmShop(id,status){
 const shop=state.dossiers?.find(m=>m.id===id)||state.shops.find(m=>m.id===id)
 if(!shop)return
 const pause=status==='paused'
 modalForm(pause?'Suspendre le commerce ?':'Valider le commerce ?',
  '<b>'+esc(shop.name)+'</b><p>'+cities[shop.city]+' · '+esc(shop.area)+'</p>'+
  (pause?'Les offres seront masquées.':'Ce commerce pourra publier des paniers dans le pilote privé.'),
  pause?'Confirmer la suspension':'Confirmer la validation',
  ()=>request({op:'review',id,status},'Statut du commerce mis à jour.'))
}
