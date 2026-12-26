-- OpsKitAI D1 Migration 0002: Admin security tables & soft-delete tombstones

ALTER TABLE products ADD COLUMN thumbnail_url TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN status_badge TEXT DEFAULT '';
ALTER TABLE products ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0;
ALTER TABLE reels ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS admin_revocations (
  jti TEXT PRIMARY KEY,
  exp INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_login_attempts (
  ip_hash TEXT PRIMARY KEY,
  failures INTEGER NOT NULL DEFAULT 0,
  window_start INTEGER NOT NULL,
  locked_until INTEGER NOT NULL DEFAULT 0
);
