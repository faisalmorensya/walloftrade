-- Migration 019: Public PnL calendar display unit (USD vs R-multiple) and discipline data sharing
ALTER TABLE journal_accounts ADD COLUMN pnl_unit TEXT NOT NULL DEFAULT 'usd' CHECK(pnl_unit IN ('usd','rr'));
ALTER TABLE journal_accounts ADD COLUMN pnl_r_cents INTEGER DEFAULT NULL;
ALTER TABLE journal_accounts ADD COLUMN pnl_show_discipline INTEGER NOT NULL DEFAULT 0;
