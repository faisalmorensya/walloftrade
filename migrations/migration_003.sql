-- Migration 003: X (Twitter) OAuth handle verification & anti-squatting
ALTER TABLE traders ADD COLUMN x_id_hash TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_traders_x_id ON traders(x_id_hash) WHERE x_id_hash IS NOT NULL;
