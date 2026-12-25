-- Migration 007: Follow Trader Accounts (/@handle)

CREATE TABLE IF NOT EXISTS trader_follows (
  id TEXT PRIMARY KEY,
  follower_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  followed_trader_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  UNIQUE(follower_id, followed_trader_id)
);

CREATE INDEX IF NOT EXISTS idx_trader_follows_follower ON trader_follows(follower_id, created_at DESC);
