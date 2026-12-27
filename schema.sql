-- walloftrade D1 schema (Zero raw PII or raw wallet data stored)

CREATE TABLE IF NOT EXISTS traders (
  id TEXT PRIMARY KEY,
  handle TEXT UNIQUE NOT NULL,
  email_hash TEXT UNIQUE NOT NULL,
  x_id_hash TEXT,                     -- HMAC-SHA256(EMAIL_PEPPER, "x:" + x_user_id) — never raw OAuth token
  wallet_hash TEXT,                   -- HMAC-SHA256(EMAIL_PEPPER, walletAddress) — never raw address
  wallet_mask TEXT,                   -- redacted hint e.g. "0x2E…190C"
  plan TEXT NOT NULL DEFAULT 'free' CHECK(plan IN ('free','pro')),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','private')),
  pnl_share_id TEXT,
  pnl_visibility TEXT NOT NULL DEFAULT 'public' CHECK(pnl_visibility IN ('public','view_once','members','private')),
  pnl_title TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  trader_id TEXT NOT NULL REFERENCES traders(id),
  firm TEXT NOT NULL,
  broker_server TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('ACTIVE','BLOWN')),
  equity_cents INTEGER NOT NULL DEFAULT 0,
  ytd_bps INTEGER NOT NULL DEFAULT 0,
  max_dd_bps INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payouts (
  id TEXT PRIMARY KEY,                -- short ID e.g. wot-9k4m2
  trader_id TEXT NOT NULL REFERENCES traders(id),
  firm TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  tier INTEGER NOT NULL CHECK(tier IN (1,2,3)),
  label TEXT NOT NULL,                -- "On-Chain Confirmed", "Signed Email Receipt"
  proof_hash TEXT UNIQUE NOT NULL,    -- Peppered SHA-256 anti-replay fingerprint
  trail_json TEXT NOT NULL,           -- JSON array of verification steps (0 B PII / 0 raw hashes)
  r2_card_key TEXT,                   -- cards/wot-9k4m2.svg
  verified_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS invite_links (
  id TEXT PRIMARY KEY,
  trader_id TEXT NOT NULL REFERENCES traders(id),
  token TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,                -- e.g. "24h Pass", "7d Pass", "1-View Pass"
  max_views INTEGER,                  -- NULL = unlimited until expiry
  views INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS promo_codes (
  id TEXT PRIMARY KEY,
  trader_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  firm TEXT NOT NULL,
  code TEXT NOT NULL,
  discount TEXT,
  url TEXT,
  created_at INTEGER NOT NULL
);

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

CREATE TABLE IF NOT EXISTS hl_follows (
  id TEXT PRIMARY KEY,
  trader_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  note TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE(trader_id, wallet_address)
);

CREATE TABLE IF NOT EXISTS trader_follows (
  id TEXT PRIMARY KEY,
  follower_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  followed_trader_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  UNIQUE(follower_id, followed_trader_id)
);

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

CREATE TABLE IF NOT EXISTS journal_accounts (
  id TEXT PRIMARY KEY,
  trader_id TEXT,
  firm TEXT NOT NULL,
  label TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'tradovate' CHECK(platform IN ('tradovate','vest_markets','other')),
  stage TEXT NOT NULL DEFAULT 'funded' CHECK(stage IN ('eval','funded','live','blown')),
  size_usd INTEGER NOT NULL DEFAULT 50000,
  monthly_goal_cents INTEGER NOT NULL DEFAULT 400000,
  eval_goal_cents INTEGER NOT NULL DEFAULT 300000,
  funded_goal_cents INTEGER NOT NULL DEFAULT 400000,
  live_goal_cents INTEGER NOT NULL DEFAULT 600000,
  eval_consistency_pct INTEGER DEFAULT NULL,
  funded_consistency_pct INTEGER DEFAULT NULL,
  live_consistency_pct INTEGER DEFAULT NULL,
  eval_max_dd_cents INTEGER DEFAULT NULL,
  funded_max_dd_cents INTEGER DEFAULT NULL,
  live_max_dd_cents INTEGER DEFAULT NULL,
  daily_max_loss_cents INTEGER NOT NULL DEFAULT 30000,
  is_public_pnl INTEGER NOT NULL DEFAULT 0,
  pnl_share_id TEXT,
  pnl_visibility TEXT NOT NULL DEFAULT 'public' CHECK(pnl_visibility IN ('public','view_once','members','private')),
  pnl_title TEXT,
  pnl_stage_label TEXT,
  pnl_unit TEXT NOT NULL DEFAULT 'usd' CHECK(pnl_unit IN ('usd','rr')),
  pnl_r_cents INTEGER DEFAULT NULL,
  pnl_show_discipline INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS journal_windows (
  id TEXT PRIMARY KEY,
  trader_id TEXT,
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
  stage TEXT NOT NULL DEFAULT 'funded' CHECK(stage IN ('eval','funded','live')),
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
  stage TEXT NOT NULL DEFAULT 'funded' CHECK(stage IN ('eval','funded','live')),
  fill_time_utc5 TEXT NOT NULL,
  fill_ts INTEGER NOT NULL,
  symbol TEXT,
  pnl_cents INTEGER NOT NULL,
  source TEXT NOT NULL DEFAULT 'tradovate',
  fill_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(account_id, fill_hash)
);

CREATE INDEX IF NOT EXISTS idx_traders_handle ON traders(handle);
CREATE UNIQUE INDEX IF NOT EXISTS idx_traders_pnl_share_id ON traders(pnl_share_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_journal_accounts_pnl_share_id ON journal_accounts(pnl_share_id);
CREATE INDEX IF NOT EXISTS idx_accounts_trader ON accounts(trader_id);
CREATE INDEX IF NOT EXISTS idx_payouts_trader ON payouts(trader_id, verified_at DESC);
CREATE INDEX IF NOT EXISTS idx_invites_token ON invite_links(token);
CREATE INDEX IF NOT EXISTS idx_invites_trader ON invite_links(trader_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_promo_codes_trader ON promo_codes(trader_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hl_claims_wallet ON hl_claims(wallet_address);
CREATE INDEX IF NOT EXISTS idx_hl_cache_indexable ON hl_cache(indexable, pnl_30d_cents DESC);
CREATE INDEX IF NOT EXISTS idx_hl_follows_trader ON hl_follows(trader_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trader_follows_follower ON trader_follows(follower_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_journal_sessions_acct_date ON journal_sessions(account_id, trade_date DESC);
CREATE INDEX IF NOT EXISTS idx_journal_sessions_status ON journal_sessions(status);
CREATE INDEX IF NOT EXISTS idx_journal_fills_acct_date ON journal_fills(account_id, trade_date DESC);

CREATE TABLE IF NOT EXISTS trader_api_tokens (
  id TEXT PRIMARY KEY,
  trader_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL DEFAULT 'Chrome Extension',
  created_at INTEGER NOT NULL,
  last_used_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_trader_api_tokens_trader ON trader_api_tokens(trader_id, created_at DESC);

CREATE TABLE IF NOT EXISTS mcp_auth_requests (
  id TEXT PRIMARY KEY,
  device_code_hash TEXT NOT NULL UNIQUE,
  user_code TEXT NOT NULL,
  mode TEXT NOT NULL CHECK(mode IN ('signup','authorize')),
  trader_id TEXT NOT NULL,
  handle TEXT NOT NULL,
  email_hash TEXT NOT NULL,
  client_name TEXT NOT NULL DEFAULT 'MCP Client',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','consumed','denied')),
  api_key_ephemeral TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  approved_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_mcp_auth_email_created ON mcp_auth_requests(email_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mcp_auth_expires ON mcp_auth_requests(expires_at);
