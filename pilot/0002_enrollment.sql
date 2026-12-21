-- Additive migration. Existing profiles keep their original data.
ALTER TABLE clients ADD COLUMN journey TEXT NOT NULL DEFAULT 'customer'
  CHECK (journey IN ('customer', 'merchant'));
ALTER TABLE clients ADD COLUMN accepted_at TEXT;
