-- HánNgữ Speak (汉语说) — Cloudflare D1 Cloud Sync Schema
CREATE TABLE IF NOT EXISTS user_profiles (
  sync_code TEXT PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT 'Học viên HánNgữ',
  pin_hash TEXT NOT NULL,
  progress_json TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 1,
  avg_elsa INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_updated_at
  ON user_profiles(updated_at DESC);
