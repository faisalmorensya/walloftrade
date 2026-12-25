-- Migration 015: Anonymous Read-Only PnL Calendar Viewer (/pnl/<share_id>)
ALTER TABLE traders ADD COLUMN pnl_share_id TEXT;
ALTER TABLE traders ADD COLUMN pnl_visibility TEXT NOT NULL DEFAULT 'public';
ALTER TABLE traders ADD COLUMN pnl_title TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_traders_pnl_share_id ON traders(pnl_share_id);
ALTER TABLE journal_accounts ADD COLUMN is_public_pnl INTEGER NOT NULL DEFAULT 0;
