-- Base de préproduction indépendante du pilote.
CREATE TABLE challenges (id TEXT PRIMARY KEY, phone TEXT UNIQUE NOT NULL, sid TEXT, until_ms INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0);
CREATE TABLE identities (uid TEXT PRIMARY KEY, phone TEXT UNIQUE NOT NULL);
CREATE TABLE sessions (digest TEXT PRIMARY KEY, uid TEXT NOT NULL, until_ms INTEGER NOT NULL);
CREATE TABLE invoices (
 reference TEXT PRIMARY KEY, uid TEXT NOT NULL, order_id TEXT UNIQUE NOT NULL,
 amount INTEGER NOT NULL CHECK(amount>0), charge INTEGER NOT NULL CHECK(charge>=0),
 status TEXT NOT NULL CHECK(status IN ('opening','pending','paid','failed')),
 session TEXT UNIQUE, transaction_id TEXT UNIQUE, url TEXT
);
