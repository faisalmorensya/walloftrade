-- Migration 017: Optional stage badge override on per-account PnL share pages
ALTER TABLE journal_accounts ADD COLUMN pnl_stage_label TEXT;
