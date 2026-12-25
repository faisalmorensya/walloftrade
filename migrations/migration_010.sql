-- Migration 010: Multi-stage PnL tracking & per-stage goals (eval, funded, live)

ALTER TABLE journal_accounts ADD COLUMN eval_goal_cents INTEGER NOT NULL DEFAULT 300000;
ALTER TABLE journal_accounts ADD COLUMN funded_goal_cents INTEGER NOT NULL DEFAULT 400000;
ALTER TABLE journal_accounts ADD COLUMN live_goal_cents INTEGER NOT NULL DEFAULT 600000;

ALTER TABLE journal_sessions ADD COLUMN stage TEXT NOT NULL DEFAULT 'funded' CHECK(stage IN ('eval','funded','live'));
ALTER TABLE journal_fills ADD COLUMN stage TEXT NOT NULL DEFAULT 'funded' CHECK(stage IN ('eval','funded','live'));

CREATE INDEX IF NOT EXISTS idx_journal_sessions_stage ON journal_sessions(account_id, stage, trade_date DESC);
CREATE INDEX IF NOT EXISTS idx_journal_fills_stage ON journal_fills(account_id, stage, trade_date DESC);
