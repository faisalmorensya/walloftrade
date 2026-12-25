-- Migration 002: Zero-storage wallet ownership hash + redacted mask
ALTER TABLE traders ADD COLUMN wallet_hash TEXT;
ALTER TABLE traders ADD COLUMN wallet_mask TEXT;
