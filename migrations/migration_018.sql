-- Migration 018: Email-verified device-code onboarding for MCP clients
CREATE TABLE IF NOT EXISTS mcp_auth_requests (
  id TEXT PRIMARY KEY,
  device_code_hash TEXT NOT NULL UNIQUE,
  user_code TEXT NOT NULL,
  mode TEXT NOT NULL CHECK(mode IN ('signup','authorize')),
  trader_id TEXT NOT NULL,
  handle TEXT NOT NULL,
  email_hash TEXT NOT NULL,
  client_name TEXT NOT NULL DEFAULT 'MCP Client',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','consumed','denied')),
  api_key_ephemeral TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  approved_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_mcp_auth_email_created ON mcp_auth_requests(email_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mcp_auth_expires ON mcp_auth_requests(expires_at);
