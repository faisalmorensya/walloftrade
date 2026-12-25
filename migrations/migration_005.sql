-- Migration 005: Hyperliquid wallet claims & SEO PnL cache
CREATE TABLE IF NOT EXISTS hl_claims (
  id TEXT PRIMARY KEY,
  trader_id TEXT UNIQUE NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  wallet_address TEXT UNIQUE NOT NULL,
  wallet_mask TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','private')),
  pnl_7d_cents INTEGER NOT NULL DEFAULT 0,
  pnl_30d_cents INTEGER NOT NULL DEFAULT 0,
  pnl_all_cents INTEGER NOT NULL DEFAULT 0,
  equity_cents INTEGER NOT NULL DEFAULT 0,
  win_rate_bps INTEGER NOT NULL DEFAULT 0,
  trades_count INTEGER NOT NULL DEFAULT 0,
  claimed_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS hl_cache (
  address TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  pnl_30d_cents INTEGER NOT NULL DEFAULT 0,
  volume_30d_cents INTEGER NOT NULL DEFAULT 0,
  trades_count INTEGER NOT NULL DEFAULT 0,
  indexable INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_hl_claims_wallet ON hl_claims(wallet_address);
CREATE INDEX IF NOT EXISTS idx_hl_cache_indexable ON hl_cache(indexable, pnl_30d_cents DESC);
