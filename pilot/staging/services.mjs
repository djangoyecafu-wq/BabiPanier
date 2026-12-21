// Ne pas déployer sur le site privé. Services côté serveur, sans route publique.
const requireOk=(ok)=>{if(!ok)throw Error('Demande refusée ou expirée')}
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('')
export function accounts(db,sms,limiter,clock=Date.now){
 const stmt=(sql,...args)=>db.prepare(sql).bind(...args)
 return {
  async start(phone,ip){
   requireOk(/^\+2250[157]\d{8}$/.test(phone)&&ip&&await limiter(ip,phone))
   const id=crypto.randomUUID(),now=clock()
   requireOk((await stmt('INSERT INTO challenges(id,phone,until_ms) VALUES(?,?,?) ON CONFLICT(phone) DO UPDATE SET id=excluded.id,until_ms=excluded.until_ms,sid=NULL,attempts=0 WHERE until_ms<=?',id,phone,now+300000,now).run()).meta.changes)
   const sid=await sms.start(phone)
   requireOk((await stmt('UPDATE challenges SET sid=? WHERE id=?',sid,id).run()).meta.changes)
   return id
  },
  async verify(id,code){
   const active=await stmt('UPDATE challenges SET attempts=attempts+1 WHERE id=? AND sid IS NOT NULL AND until_ms>? AND attempts<5 RETURNING phone,sid',id,clock()).first()
   requireOk(active&&await sms.confirm(active.phone,active.sid,code))
   requireOk((await stmt('DELETE FROM challenges WHERE id=? AND until_ms>?',id,clock()).run()).meta.changes)
   const account=await stmt('INSERT INTO identities(uid,phone) VALUES(?,?) ON CONFLICT(phone) DO UPDATE SET phone=excluded.phone RETURNING uid',crypto.randomUUID(),active.phone).first()
   const token=crypto.randomUUID()+crypto.randomUUID()
   await stmt('INSERT INTO sessions VALUES(?,?,?)',await digest(token),account.uid,clock()+3600000).run()
   return '__Host-bp='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=3600'
  },
  async read(token){
   return (await stmt('SELECT uid FROM sessions WHERE digest=? AND until_ms>?',await digest(token),clock()).first())?.uid
  },
  async logout(token){await stmt('DELETE FROM sessions WHERE digest=?',await digest(token)).run()}
 }
}
export function invoices(db,wave,readOrder){
 const stmt=(sql,...args)=>db.prepare(sql).bind(...args)
 const find=(uid,id)=>stmt('SELECT * FROM invoices WHERE uid=? AND order_id=?',uid,id).first()
 return {
  async create(uid,id){
   // readOrder est une lecture interne du prix et du stock réservé.
   const o=await readOrder(id)
   requireOk(uid&&o&&o.uid===uid&&o.status==='held'&&o.method==='wave'&&Number.isSafeInteger(o.amount)&&o.amount>0&&Number.isSafeInteger(o.charge)&&o.charge>=0)
   const reference='BP-'+crypto.randomUUID()
   const result=await stmt("INSERT INTO invoices(reference,uid,order_id,amount,charge,status) VALUES(?,?,?,?,?,'opening') ON CONFLICT(order_id) DO NOTHING",reference,uid,id,o.amount,o.charge).run()
   if(!result.meta.changes){
    const row=await find(uid,id)
    requireOk(row&&row.status==='pending'&&row.amount===o.amount&&row.charge===o.charge)
    requireOk(row.url)
    return row.url
   }
   // Résultat réseau incertain : garder opening pour réconciliation, sans second débit.
   const {session,url}=await wave.prepare({...o,reference})
   requireOk((await stmt("UPDATE invoices SET session=?,url=?,status='pending' WHERE reference=? AND status='opening'",session,url,reference).run()).meta.changes)
   return url
  },
  // Intervention interne après une réponse perdue. Ne jamais recréer la session.
  async recover(uid,id,session){
   const row=await find(uid,id)
   requireOk(row&&row.status==='opening'&&!row.session)
   const result=await wave.reconcile(row,session)
   requireOk(['paid','pending','failed'].includes(result.state))
   requireOk(result.state!=='paid'||result.transaction)
   const saved=await stmt("UPDATE invoices SET session=?,status=?,transaction_id=? WHERE reference=? AND status='opening' AND session IS NULL",session,result.state,result.transaction||null,row.reference).run()
   requireOk(saved.meta.changes)
   return result.state
  },
  async reconcile(uid,id){
   const row=await find(uid,id)
   requireOk(row&&row.session)
   if(row.status!=='pending')return row.status
   const result=await wave.reconcile(row,row.session)
   if(result.state==='paid'){
    requireOk(result.transaction)
    await stmt("UPDATE invoices SET status='paid',transaction_id=? WHERE reference=? AND status='pending'",result.transaction,row.reference).run()
   }else if(result.state==='failed'){
    await stmt("UPDATE invoices SET status='failed' WHERE reference=? AND status='pending'",row.reference).run()
   }
   return (await find(uid,id)).status
  }
 }
}
