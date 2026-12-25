-- Migration 004: Prop-firm discount / affiliate promo codes per trader
CREATE TABLE IF NOT EXISTS promo_codes (
  id TEXT PRIMARY KEY,
  trader_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  firm TEXT NOT NULL,
  code TEXT NOT NULL,
  discount TEXT,
  url TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_promo_codes_trader ON promo_codes(trader_id, created_at DESC);
