// Access issues RS256 application tokens. Trust only the configured team and app.
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0))
const decode=s=>JSON.parse(new TextDecoder().decode(bytes(s)))
let cache
async function signingKey(issuer,kid){
 if(cache?.issuer!==issuer||cache.until<Date.now()){
  const res=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(5000)})
  if(!res.ok)throw Error('Access unavailable')
  cache={issuer,until:Date.now()+60000,keys:(await res.json()).keys}
 }
 const key=cache.keys.find(k=>k.kid===kid&&k.kty==='RSA')
 return crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
}
export async function identity(req,env){
 try{
  const {TEAM_DOMAIN:issuer,ACCESS_AUD:aud}=env
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!aud)return null
  const token=req.headers.get('Cf-Access-Jwt-Assertion')||''
  if(token.length>16384||!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))return null
  const [head,payload,sig]=token.split('.'),h=decode(head)
  if(h.alg!=='RS256'||typeof h.kid!=='string'||h.crit)return null
  const key=await signingKey(issuer,h.kid)
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(sig),new TextEncoder().encode(head+'.'+payload)))return null
  const c=decode(payload),now=Date.now()/1000
  if(c.iss!==issuer||c.type!=='app'||![].concat(c.aud).includes(aud)||!Number.isFinite(c.exp)||c.exp<=now)return null
  if(c.nbf!==undefined&&(!Number.isFinite(c.nbf)||c.nbf>now))return null
  if(typeof c.sub!=='string'||!c.sub||typeof c.email!=='string'||!/^\S+@\S+$/.test(c.email))return null
  return {uid:'access:'+c.sub,email:c.email.toLowerCase()}
 }catch{return null}
}
