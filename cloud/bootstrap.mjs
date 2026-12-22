// Initial schema for a dedicated empty staging database. No drops or updates.
const schema=[
 "CREATE TABLE IF NOT EXISTS clients (owner TEXT PRIMARY KEY NOT NULL, nickname TEXT NOT NULL, city TEXT NOT NULL, journey TEXT NOT NULL DEFAULT 'customer' CHECK (journey IN ('customer','merchant')), accepted_at TEXT, version TEXT)",
 "CREATE TABLE IF NOT EXISTS pilot (id INTEGER PRIMARY KEY, rev INTEGER NOT NULL, payload TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS offer_photos (id TEXT PRIMARY KEY NOT NULL, body BLOB NOT NULL CHECK(length(body) BETWEEN 100 AND 337500))"
]
export async function initialize(db){
 const existing=await db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('clients','pilot','offer_photos')").first()
 if(existing.n===0)await db.batch(schema.map(sql=>db.prepare(sql)))
 else if(existing.n!==3)throw Error('Schéma incomplet')
 await db.prepare('SELECT owner,nickname,city,journey,accepted_at,version,rev,payload,offer_photos.body FROM clients,pilot,offer_photos LIMIT 0').first()
}
