-- Migration 006: Hyperliquid Followed Wallets (Watchlist)
CREATE TABLE IF NOT EXISTS hl_follows (
  id TEXT PRIMARY KEY,
  trader_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  note TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE(trader_id, wallet_address)
);

CREATE INDEX IF NOT EXISTS idx_hl_follows_trader ON hl_follows(trader_id, created_at DESC);
