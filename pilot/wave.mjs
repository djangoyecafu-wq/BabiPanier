// Adaptateur isolé, jamais importé par le pilote. Reçoit une commande validée côté serveur.
export function waveCheckout({token,origin,transport=fetch}){
 if(!token||!origin||new URL(origin).origin!==origin||!origin.startsWith('https://'))throw Error('Configuration Wave manquante ou incorrecte')
 const api='https://api.wave.com/v1/checkout/sessions'
 async function call(path,body){
  const r=await transport(api+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(10000),body:body?JSON.stringify(body):undefined})
  if(!r.ok)throw Error('Wave indisponible. Réconcilier la commande avant toute nouvelle tentative.')
  return r.json()
 }
 function invoice(order){
  const amount=order.amount+(order.charge||0)
  if(!Number.isSafeInteger(amount)||amount<=0||!/^BP-[a-zA-Z0-9-]{12,60}$/.test(order.reference||''))throw Error('Commande non valide')
  return {amount:String(amount),client_reference:order.reference,currency:'XOF'}
 }
 const match=(session,order)=>Object.entries(invoice(order)).every(([k,v])=>session[k]===v)
 return {
  async prepare(order){
   const data=await call('',{...invoice(order),success_url:origin+'/?wave=return',error_url:origin+'/?wave=cancel'})
   if(!match(data,order)||!/^cos-[a-zA-Z0-9_-]+$/.test(data.id)||new URL(data.wave_launch_url).origin!=='https://pay.wave.com')throw Error('Session incompatible')
   return {session:data.id,url:data.wave_launch_url}
  },
  async reconcile(order,session){
   if(!/^cos-[a-zA-Z0-9_-]+$/.test(session))throw Error('Identifiant incorrect')
   const data=await call('/'+session)
   if(!match(data,order)||data.id!==session)throw Error('Rapprochement impossible')
   if(data.checkout_status==='complete'&&data.payment_status==='succeeded'&&data.transaction_id)return {state:'paid',transaction:data.transaction_id}
   return {state:['expired','cancelled'].includes(data.checkout_status)||data.payment_status==='cancelled'?'failed':'pending'}
  }
 }
}
