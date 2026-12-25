-- Migration 014: Trader API tokens for Chrome Extension auto-sync (TradingView & Vest Markets)
CREATE TABLE IF NOT EXISTS trader_api_tokens (
  id TEXT PRIMARY KEY,
  trader_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL DEFAULT 'Chrome Extension',
  created_at INTEGER NOT NULL,
  last_used_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_trader_api_tokens_trader ON trader_api_tokens(trader_id, created_at DESC);
