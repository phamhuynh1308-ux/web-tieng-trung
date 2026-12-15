-- Daily Study Reminder Web Push Subscriptions (v23.0)
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  reminder_hour INTEGER NOT NULL DEFAULT 20,
  tz_offset_min INTEGER NOT NULL DEFAULT 420,
  enabled INTEGER NOT NULL DEFAULT 1,
  last_sent_date TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_push_enabled_hour ON push_subscriptions (enabled, reminder_hour);
