-- Migration 012: Multi-tenant Trading Journal (per-trader isolation for Pro subscribers + Admin)

ALTER TABLE journal_accounts ADD COLUMN trader_id TEXT;
ALTER TABLE journal_windows ADD COLUMN trader_id TEXT;

CREATE INDEX IF NOT EXISTS idx_journal_accounts_trader ON journal_accounts(trader_id, sort_order, created_at);
CREATE INDEX IF NOT EXISTS idx_journal_windows_trader ON journal_windows(trader_id, sort_order, created_at);

-- Backfill existing single-tenant admin records to bugpain_
UPDATE journal_accounts
SET trader_id = (SELECT id FROM traders WHERE LOWER(handle) = 'bugpain_' LIMIT 1)
WHERE trader_id IS NULL;

UPDATE journal_windows
SET trader_id = (SELECT id FROM traders WHERE LOWER(handle) = 'bugpain_' LIMIT 1)
WHERE trader_id IS NULL;
