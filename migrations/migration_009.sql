-- Migration 009: Admin-only Trading Session Discipline & Goal Pace Calendar

CREATE TABLE IF NOT EXISTS journal_accounts (
  id TEXT PRIMARY KEY,
  firm TEXT NOT NULL,
  label TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'tradovate' CHECK(platform IN ('tradovate','vest_markets','other')),
  stage TEXT NOT NULL DEFAULT 'funded' CHECK(stage IN ('eval','funded','live','blown')),
  size_usd INTEGER NOT NULL DEFAULT 50000,
  monthly_goal_cents INTEGER NOT NULL DEFAULT 400000,
  daily_max_loss_cents INTEGER NOT NULL DEFAULT 30000,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS journal_windows (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  start_utc5 TEXT NOT NULL,
  end_utc5 TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS journal_sessions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES journal_accounts(id) ON DELETE CASCADE,
  trade_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'live' CHECK(status IN ('live','closed')),
  start_utc5 TEXT NOT NULL,
  end_utc5 TEXT,
  started_at INTEGER NOT NULL,
  ended_at INTEGER,
  total_hours REAL NOT NULL DEFAULT 0,
  mood_log_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS journal_fills (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES journal_accounts(id) ON DELETE CASCADE,
  trade_date TEXT NOT NULL,
  fill_time_utc5 TEXT NOT NULL,
  fill_ts INTEGER NOT NULL,
  symbol TEXT,
  pnl_cents INTEGER NOT NULL,
  source TEXT NOT NULL DEFAULT 'tradovate',
  fill_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(account_id, fill_hash)
);

CREATE INDEX IF NOT EXISTS idx_journal_sessions_acct_date ON journal_sessions(account_id, trade_date DESC);
CREATE INDEX IF NOT EXISTS idx_journal_sessions_status ON journal_sessions(status);
CREATE INDEX IF NOT EXISTS idx_journal_fills_acct_date ON journal_fills(account_id, trade_date DESC);
