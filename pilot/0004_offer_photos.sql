-- Optional D1 photo storage for the separate Cloudflare pilot.
CREATE TABLE IF NOT EXISTS offer_photos (
  id TEXT PRIMARY KEY NOT NULL,
  body BLOB NOT NULL CHECK(length(body) BETWEEN 100 AND 337500)
);
