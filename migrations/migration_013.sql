-- Migration 013: Optional per-stage max drawdown in cents (NULL = disabled)

ALTER TABLE journal_accounts ADD COLUMN eval_max_dd_cents INTEGER DEFAULT NULL;
ALTER TABLE journal_accounts ADD COLUMN funded_max_dd_cents INTEGER DEFAULT NULL;
ALTER TABLE journal_accounts ADD COLUMN live_max_dd_cents INTEGER DEFAULT NULL;
