-- Migration 011: Optional per-stage consistency rule percentage (1-99%, NULL = disabled)

ALTER TABLE journal_accounts ADD COLUMN eval_consistency_pct INTEGER DEFAULT NULL;
ALTER TABLE journal_accounts ADD COLUMN funded_consistency_pct INTEGER DEFAULT NULL;
ALTER TABLE journal_accounts ADD COLUMN live_consistency_pct INTEGER DEFAULT NULL;
