// Interface serveur de vérification uniquement, hors pilote et sans gestion de session.
export function verification({account,secret,service,transport=fetch}){
 if(!/^AC[0-9a-f]{32}$/i.test(account)||!/^VA[0-9a-f]{32}$/i.test(service)||!secret)throw Error('Configuration SMS absente')
 const post=async(path,data)=>{
  const response=await transport('https://verify.twilio.com/v2/Services/'+service+'/'+path,{method:'POST',headers:{Authorization:'Basic '+btoa(account+':'+secret),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(data),redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error('Vérification indisponible')
  return response.json()
 }
 return {
  async start(number){
   if(!/^\+2250[157]\d{8}$/.test(number))throw Error('Format mobile CI invalide')
   const r=await post('Verifications',{To:number,Channel:'sms'})
   if(r.status!=='pending'||!/^VE[0-9a-f]{32}$/i.test(r.sid)||r.to!==number)throw Error('Demande non confirmée')
   return r.sid
  },
  async confirm(number,challenge,code){
   if(!/^VE[0-9a-f]{32}$/i.test(challenge)||!/^\d{4,10}$/.test(code))return false
   const r=await post('VerificationCheck',{VerificationSid:challenge,Code:code})
   return r.status==='approved'&&r.to===number&&r.sid===challenge&&r.service_sid===service
  }
 }
}
