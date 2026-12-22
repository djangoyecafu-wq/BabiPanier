// Access issues RS256 application tokens. Trust only the configured team and app.
const bytes=s=>Uint8Array.from(atob(s.padEnd(Math.ceil(s.length/4)*4,'=').replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0))
const decode=s=>JSON.parse(new TextDecoder().decode(bytes(s)))
let cache
async function signingKey(issuer,kid){
 if(cache?.issuer!==issuer||cache.until<Date.now()){
  const res=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'manual',signal:AbortSignal.timeout(5000)})
  if(res.status!==200)throw Error('Access unavailable')
  cache={issuer,until:Date.now()+60000,keys:(await res.json()).keys}
 }
 const key=cache.keys.find(k=>k.kid===kid&&k.kty==='RSA')
 return crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
}
export async function identity(req,env,diagnostic={}){
 const fail=code=>{diagnostic.code=code;return null}
 let stage="CONFIG"
 try{
  const issuer=env.TEAM_DOMAIN?.trim().replace(/\/$/,'')
  const aud=env.ACCESS_AUD?.trim()
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!aud)return fail('CONFIG')
  stage='FORMAT'
  const token=req.headers.get('Cf-Access-Jwt-Assertion')||''
  if(!token)return fail('SESSION')
  if(token.length>16384||!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))return fail(stage)
  const [head,payload,sig]=token.split('.'),h=decode(head)
  if(h.alg!=='RS256'||typeof h.kid!=='string'||h.crit)return fail(stage)
  stage='CERTIFICAT'
  const key=await signingKey(issuer,h.kid)
  stage='SIGNATURE'
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(sig),new TextEncoder().encode(head+'.'+payload)))return fail(stage)
  stage='FORMAT'
  const c=decode(payload),now=Date.now()/1000
  if(c.iss!==issuer)return fail('DOMAINE')
  if(c.type!=='app')return fail('TYPE')
  if(![].concat(c.aud).includes(aud))return fail('AUDIENCE')
  if(!Number.isFinite(c.exp)||c.exp<=now)return fail('SESSION')
  stage='SESSION'
  if(c.nbf!==undefined&&(!Number.isFinite(c.nbf)||c.nbf>now))return fail(stage)
  stage='PROFIL'
  if(typeof c.sub!=='string'||!c.sub||typeof c.email!=='string'||!/^\S+@\S+$/.test(c.email))return fail(stage)
  return {uid:'access:'+c.sub,email:c.email.toLowerCase()}
 }catch{return fail(stage)}
}
