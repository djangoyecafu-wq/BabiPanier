-- BabiPanier public pilote — base de production séparée de la recette.
-- À appliquer uniquement sur la nouvelle base D1 de production.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  identifier TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('client','merchant')),
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  pass_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  no_show_count INTEGER NOT NULL DEFAULT 0,
  credit_fcfa INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  identifier TEXT NOT NULL,
  ip TEXT NOT NULL DEFAULT '',
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_attempts ON login_attempts(identifier, ip, ts);
CREATE TABLE IF NOT EXISTS shops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL UNIQUE REFERENCES users(id),
  name TEXT NOT NULL,
  area TEXT NOT NULL,
  city TEXT NOT NULL,
  phone_wave TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','ok','paused','refused')),
  reason TEXT NOT NULL DEFAULT '',
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS offers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL REFERENCES shops(id),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  price INTEGER NOT NULL,
  value INTEGER NOT NULL,
  qty INTEGER NOT NULL,
  day TEXT NOT NULL,
  hour INTEGER NOT NULL,
  allergy TEXT NOT NULL,
  storage TEXT NOT NULL,
  open INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_offers_day ON offers(day, hour);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  offer_id INTEGER NOT NULL REFERENCES offers(id),
  client_id INTEGER NOT NULL REFERENCES users(id),
  count INTEGER NOT NULL DEFAULT 1,
  amount INTEGER NOT NULL,
  fee INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment','paid','picked','cancelled','expired','refund_due','refunded','no_show','credit')),
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  payment_ref TEXT UNIQUE,
  cancel_by TEXT NOT NULL DEFAULT '',
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  picked_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_orders_offer ON orders(offer_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_client ON orders(client_id, created_at);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  ts INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reset_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  identifier TEXT NOT NULL,
  code_hash TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','issued','used','expired')),
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER,
  created_at INTEGER NOT NULL,
  issued_by TEXT NOT NULL DEFAULT '',
  issued_at INTEGER,
  used_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_reset_user ON reset_requests(user_id, status, created_at);
