-- Migration 008: Admin-only Telegram Whale Alerts config + deduplication state

CREATE TABLE IF NOT EXISTS telegram_alert_config (
  id TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0,
  bot_token TEXT,
  chat_id TEXT,
  thread_id TEXT,
  source TEXT NOT NULL DEFAULT 'followed',
  trigger_mode TEXT NOT NULL DEFAULT 'fills',
  min_notional_usd INTEGER NOT NULL DEFAULT 25000,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS hl_alert_state (
  address TEXT PRIMARY KEY,
  last_fill_ms INTEGER NOT NULL DEFAULT 0,
  last_order_ids_json TEXT NOT NULL DEFAULT '[]',
  updated_at INTEGER NOT NULL
);
