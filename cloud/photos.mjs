// Adapt the isolated build without changing the existing private server.
export function withPhotos(source){
 const code=source
  .replace("env.BUCKET.get('offers/'+offer.photo)", "env.DB.prepare('SELECT body FROM offer_photos WHERE id=?').bind(offer.photo).first()")
  .replace('let photoKey','let photoKey,photoBytes')
  .replace("await env.BUCKET.put('offers/'+photoKey,bytes)",'photoBytes=bytes.buffer')
  .replace("const result=await env.DB.prepare('INSERT INTO pilot", "const update=env.DB.prepare('INSERT INTO pilot")
  .replace(/\.bind\(JSON.stringify\(s\),body.rev\)\.run\(\)\n +if\(!result.meta.changes&&photoKey\).*delete.*\n/,`.bind(JSON.stringify(s),body.rev)
    // Only the winning publication stores its bytes. A failed insert rolls back both writes.
    let result
    try{result=photoKey?(await env.DB.batch([
     update,
     env.DB.prepare("INSERT INTO offer_photos(id,body) SELECT ?,? FROM pilot WHERE id=1 AND rev=? AND json_extract(payload,'$.offers[0].photo')=?")
       .bind(photoKey,photoBytes,body.rev+1,photoKey)
    ]))[0]:await update.run()}catch{
     return Response.json({error:'Enregistrement indisponible. Actualise le catalogue avant de réessayer.'},{status:503,headers})
    }
`)
 if(code.includes('env.BUCKET')||!code.includes('env.DB.batch([')||!code.includes('const update=env.DB.prepare'))throw Error('Adaptation D1 à vérifier')
 return code
}
