-- Migration 016: Per-account opaque PnL Calendar share link (/pnl/<id>)
ALTER TABLE journal_accounts ADD COLUMN pnl_share_id TEXT;
ALTER TABLE journal_accounts ADD COLUMN pnl_visibility TEXT NOT NULL DEFAULT 'public' CHECK(pnl_visibility IN ('public','view_once','members','private'));
ALTER TABLE journal_accounts ADD COLUMN pnl_title TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_journal_accounts_pnl_share_id ON journal_accounts(pnl_share_id);
