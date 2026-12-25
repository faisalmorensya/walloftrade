import { Env } from "./types";
import {
  createSignedToken,
  hashEmail,
  sendMcpApproveEmail,
  sessionCookieHeader,
  sha256Hex,
  verifySignedToken,
} from "./auth";
import { createTraderApiToken } from "./journal";
import { BASE_CSS, esc } from "./ui";

const PENDING_TTL_SEC = 15 * 60; // 15 minutes to click approval link
const CLAIM_TTL_SEC = 120; // 2 minutes for MCP client to claim one-time key after approval
const MAX_PENDING_PER_EMAIL_15M = 3;

const RESERVED_MCP_HANDLES = new Set([
  "api",
  "auth",
  "verify",
  "signin",
  "signup",
  "logout",
  "methodology",
  "ranks",
  "journal",
  "pnl",
  "mcp",
  "admin",
  "support",
  "help",
  "about",
  "pricing",
  "walloftrade",
  "assets",
  "p",
  "i",
  "u",
]);

interface McpAuthRequestRow {
  id: string;
  device_code_hash: string;
  user_code: string;
  mode: "signup" | "authorize";
  trader_id: string;
  handle: string;
  email_hash: string;
  client_name: string;
  status: "pending" | "approved" | "consumed" | "denied";
  api_key_ephemeral: string | null;
  created_at: number;
  expires_at: number;
  approved_at: number | null;
}

let mcpAuthSchemaReady = false;
async function ensureMcpAuthSchema(env: Env): Promise<void> {
  if (mcpAuthSchemaReady) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS mcp_auth_requests (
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
    )`
  ).run();
  await env.DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_mcp_auth_email_created ON mcp_auth_requests(email_hash, created_at DESC)"
  ).run();
  await env.DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_mcp_auth_expires ON mcp_auth_requests(expires_at)"
  ).run();
  mcpAuthSchemaReady = true;
}

function generateUserCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (let i = 0; i < bytes.length; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `WOT-${suffix}`;
}

function generateDeviceCode(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `wot_dev_${hex}`;
}

export async function startMcpRegistration(
  env: Env,
  input: { handle?: string; email?: string; clientName?: string }
): Promise<
  | {
      ok: true;
      mode: "signup" | "authorize";
      handle: string;
      userCode: string;
      deviceCode: string;
      expiresIn: number;
      pollIntervalSec: number;
      message: string;
      devLink?: string;
    }
  | { ok: false; status: number; error: string }
> {
  await ensureMcpAuthSchema(env);
  const email = (input.email || "").trim().toLowerCase();
  if (!email || !email.includes("@") || email.length > 254) {
    return { ok: false, status: 400, error: "Enter a valid email address." };
  }

  const clientName =
    String(input.clientName || "MCP Client")
      .trim()
      .slice(0, 40) || "MCP Client";
  const now = Math.floor(Date.now() / 1000);
  const emailHash = await hashEmail(email, env);

  // Opportunistic cleanup of old expired rows + rate limit check
  await env.DB.prepare("DELETE FROM mcp_auth_requests WHERE expires_at < ?").bind(now - 3600).run();
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM mcp_auth_requests WHERE email_hash = ? AND created_at >= ?"
  )
    .bind(emailHash, now - PENDING_TTL_SEC)
    .first<{ cnt: number }>();
  if ((recent?.cnt || 0) >= MAX_PENDING_PER_EMAIL_15M) {
    return {
      ok: false,
      status: 429,
      error: "Too many verification emails sent for this address. Please wait a few minutes.",
    };
  }

  const existingByEmail = await env.DB.prepare("SELECT id, handle FROM traders WHERE email_hash = ? LIMIT 1")
    .bind(emailHash)
    .first<{ id: string; handle: string }>();

  let mode: "signup" | "authorize";
  let traderId: string;
  let handle: string;

  if (existingByEmail) {
    mode = "authorize";
    traderId = existingByEmail.id;
    handle = existingByEmail.handle;
  } else {
    const rawHandle = (input.handle || "")
      .replace(/^@/, "")
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");
    if (rawHandle.length < 2 || rawHandle.length > 24) {
      return { ok: false, status: 400, error: "Handle is required for new accounts (2–24 letters, numbers, or _)." };
    }
    if (RESERVED_MCP_HANDLES.has(rawHandle)) {
      return { ok: false, status: 400, error: "That handle is reserved. Please pick another." };
    }
    const existingHandle = await env.DB.prepare("SELECT id FROM traders WHERE handle = ? LIMIT 1")
      .bind(rawHandle)
      .first<{ id: string }>();
    if (existingHandle) {
      return { ok: false, status: 409, error: `Handle @${rawHandle} is already taken. Pick another handle.` };
    }
    mode = "signup";
    traderId = crypto.randomUUID();
    handle = rawHandle;
  }

  const requestId = `mcpa-${crypto.randomUUID().slice(0, 12)}`;
  const deviceCode = generateDeviceCode();
  const deviceCodeHash = await sha256Hex(deviceCode);
  const userCode = generateUserCode();
  const expiresAt = now + PENDING_TTL_SEC;

  await env.DB.prepare(
    `INSERT INTO mcp_auth_requests
     (id, device_code_hash, user_code, mode, trader_id, handle, email_hash, client_name, status, api_key_ephemeral, created_at, expires_at, approved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, ?, ?, NULL)`
  )
    .bind(requestId, deviceCodeHash, userCode, mode, traderId, handle, emailHash, clientName, now, expiresAt)
    .run();

  const sent = await sendMcpApproveEmail(email, handle, requestId, userCode, clientName, mode === "signup", env);

  return {
    ok: true,
    mode,
    handle,
    userCode,
    deviceCode,
    expiresIn: PENDING_TTL_SEC,
    pollIntervalSec: 3,
    message:
      mode === "signup"
        ? `Verification email sent. Ask the user to check their inbox, confirm code ${userCode}, and click Approve to create @${handle} and issue your Sync Key.`
        : `Approval email sent for existing account @${handle}. Ask the user to confirm code ${userCode} in their inbox and click Approve.`,
    ...(sent.devLink ? { devLink: sent.devLink } : {}),
  };
}

export async function pollMcpRegistration(
  env: Env,
  rawDeviceCode: string
): Promise<
  | { ok: true; status: "pending"; handle: string; userCode: string; expiresIn: number }
  | { ok: true; status: "approved"; handle: string; apiKey: string; authHeader: string }
  | { ok: false; status: "expired" | "denied" | "consumed" | "invalid"; error: string }
> {
  await ensureMcpAuthSchema(env);
  const deviceCode = (rawDeviceCode || "").trim();
  if (!deviceCode) {
    return { ok: false, status: "invalid", error: "deviceCode is required." };
  }

  const deviceCodeHash = await sha256Hex(deviceCode);
  const row = await env.DB.prepare("SELECT * FROM mcp_auth_requests WHERE device_code_hash = ? LIMIT 1")
    .bind(deviceCodeHash)
    .first<McpAuthRequestRow>();
  if (!row) {
    return { ok: false, status: "invalid", error: "Unknown deviceCode." };
  }

  const now = Math.floor(Date.now() / 1000);
  if (row.status === "consumed") {
    return { ok: false, status: "consumed", error: "Sync Key was already claimed for this request." };
  }
  if (row.status === "denied") {
    return { ok: false, status: "denied", error: "Approval request was denied by the user." };
  }
  if (row.expires_at < now) {
    await env.DB.prepare("UPDATE mcp_auth_requests SET api_key_ephemeral = NULL WHERE id = ?").bind(row.id).run();
    return { ok: false, status: "expired", error: "Approval request expired. Start a new registration." };
  }

  if (row.status === "pending") {
    return {
      ok: true,
      status: "pending",
      handle: row.handle,
      userCode: row.user_code,
      expiresIn: Math.max(1, row.expires_at - now),
    };
  }

  // Status === 'approved': atomically claim once and wipe ephemeral key
  const key = row.api_key_ephemeral;
  if (!key) {
    return { ok: false, status: "consumed", error: "Sync Key was already claimed." };
  }
  const claimed = await env.DB.prepare(
    "UPDATE mcp_auth_requests SET status = 'consumed', api_key_ephemeral = NULL WHERE id = ? AND status = 'approved'"
  )
    .bind(row.id)
    .run();
  if ((claimed.meta?.changes || 0) !== 1) {
    return { ok: false, status: "consumed", error: "Sync Key was already claimed." };
  }

  return {
    ok: true,
    status: "approved",
    handle: row.handle,
    apiKey: key,
    authHeader: `Bearer ${key}`,
  };
}

function renderApproveShell(title: string, bodyHtml: string): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<meta name="robots" content="noindex,nofollow" />
<title>${esc(title)} · walloftrade</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<style>
${BASE_CSS}
.approve-wrap{flex:1;display:flex;align-items:center;justify-content:center;padding:24px 20px}
.approve-card{width:100%;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:24px 20px;text-align:center}
.approve-code{font-size:22px;font-weight:700;letter-spacing:.12em;padding:12px 14px;border-radius:10px;background:var(--soft);color:var(--ink);margin:14px 0}
.approve-meta{font-size:12.5px;color:var(--muted);line-height:1.5;margin:0 0 18px}
.approve-actions{display:flex;flex-direction:column;gap:8px}
</style>
</head>
<body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/"><span class="logo-mark" aria-hidden="true"></span>walloftrade</a>
    <span class="badge muted mono">MCP AUTH</span>
  </header>
  <main class="approve-wrap">
    <div class="approve-card">${bodyHtml}</div>
  </main>
</div>
</body>
</html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}

export async function renderMcpApprovePage(env: Env, token: string): Promise<Response> {
  await ensureMcpAuthSchema(env);
  const verified = await verifySignedToken(token, "mcp_approve", env);
  if (!verified) {
    return renderApproveShell(
      "Link expired",
      `<h1 style="font-size:18px;margin:0 0 8px;">Approval link expired</h1>
       <p class="approve-meta">This MCP approval link is invalid or has expired. Ask your AI client to start a new request.</p>
       <a class="cta sec" href="/">Back to walloftrade</a>`
    );
  }

  const row = await env.DB.prepare("SELECT * FROM mcp_auth_requests WHERE id = ? LIMIT 1")
    .bind(verified.sub)
    .first<McpAuthRequestRow>();
  const now = Math.floor(Date.now() / 1000);
  if (!row || row.expires_at < now) {
    return renderApproveShell(
      "Request expired",
      `<h1 style="font-size:18px;margin:0 0 8px;">Request expired</h1>
       <p class="approve-meta">This MCP onboarding request timed out. Ask your AI client to generate a fresh link.</p>
       <a class="cta sec" href="/">Back to walloftrade</a>`
    );
  }

  if (row.status !== "pending") {
    const label = row.status === "denied" ? "Request denied" : "Already approved";
    return renderApproveShell(
      label,
      `<h1 style="font-size:18px;margin:0 0 8px;">${esc(label)}</h1>
       <p class="approve-meta">This approval link has already been used for <strong>@${esc(row.handle)}</strong>.</p>
       <a class="cta" href="/journal">Open Journal →</a>`
    );
  }

  const heading =
    row.mode === "signup"
      ? `Create @${esc(row.handle)} & connect ${esc(row.client_name)}`
      : `Connect ${esc(row.client_name)} to @${esc(row.handle)}`;
  const desc =
    row.mode === "signup"
      ? "Confirm the code below matches what your AI client displayed. Approving creates your WallOfTrade account and issues a one-time MCP Sync Key."
      : "Confirm the code below matches what your AI client displayed. Approving mints a new MCP Sync Key you can revoke anytime in Journal ⚙.";

  return renderApproveShell(
    "Approve MCP Access",
    `<h1 style="font-size:18px;margin:0 0 8px;line-height:1.25;">${heading}</h1>
     <div class="approve-code mono">${esc(row.user_code)}</div>
     <p class="approve-meta">${desc}</p>
     <form method="POST" action="/auth/mcp-approve" class="approve-actions">
       <input type="hidden" name="token" value="${esc(token)}" />
       <button type="submit" name="decision" value="approve" class="cta">Approve &amp; Issue Sync Key</button>
       <button type="submit" name="decision" value="deny" class="cta sec">Deny</button>
     </form>`
  );
}

export async function handleMcpApproveAction(
  env: Env,
  token: string,
  decision: string
): Promise<Response> {
  await ensureMcpAuthSchema(env);
  const verified = await verifySignedToken(token, "mcp_approve", env);
  if (!verified) {
    return renderApproveShell(
      "Link expired",
      `<h1 style="font-size:18px;margin:0 0 8px;">Approval link expired</h1>
       <p class="approve-meta">Please start a new registration from your AI client.</p>`
    );
  }

  const row = await env.DB.prepare("SELECT * FROM mcp_auth_requests WHERE id = ? LIMIT 1")
    .bind(verified.sub)
    .first<McpAuthRequestRow>();
  const now = Math.floor(Date.now() / 1000);
  if (!row || row.expires_at < now || row.status !== "pending") {
    return renderApproveShell(
      "Request unavailable",
      `<h1 style="font-size:18px;margin:0 0 8px;">Request already processed or expired</h1>
       <p class="approve-meta">Return to your AI client or open your journal.</p>
       <a class="cta sec" href="/journal">Open Journal</a>`
    );
  }

  if (decision !== "approve") {
    await env.DB.prepare("UPDATE mcp_auth_requests SET status = 'denied', api_key_ephemeral = NULL WHERE id = ?")
      .bind(row.id)
      .run();
    return renderApproveShell(
      "Denied",
      `<h1 style="font-size:18px;margin:0 0 8px;">Request denied</h1>
       <p class="approve-meta">No account or Sync Key was created for <strong>${esc(row.client_name)}</strong>.</p>
       <a class="cta sec" href="/">Back to walloftrade</a>`
    );
  }

  let traderId = row.trader_id;
  let handle = row.handle;

  if (row.mode === "signup") {
    try {
      await env.DB.prepare(
        "INSERT INTO traders (id, handle, email_hash, plan, visibility, created_at) VALUES (?, ?, ?, 'free', 'public', ?)"
      )
        .bind(traderId, handle, row.email_hash, now)
        .run();
    } catch {
      const existing = await env.DB.prepare("SELECT id, handle FROM traders WHERE email_hash = ? LIMIT 1")
        .bind(row.email_hash)
        .first<{ id: string; handle: string }>();
      if (!existing) {
        await env.DB.prepare("UPDATE mcp_auth_requests SET status = 'denied' WHERE id = ?").bind(row.id).run();
        return renderApproveShell(
          "Handle taken",
          `<h1 style="font-size:18px;margin:0 0 8px;">Handle @${esc(handle)} was just taken</h1>
           <p class="approve-meta">Ask your AI client to retry registration with a different handle.</p>`
        );
      }
      traderId = existing.id;
      handle = existing.handle;
    }
  }

  const minted = await createTraderApiToken(env, traderId, row.client_name);
  if (!minted.ok) {
    return renderApproveShell(
      "Key limit reached",
      `<h1 style="font-size:18px;margin:0 0 8px;">Could not issue Sync Key</h1>
       <p class="approve-meta">${esc(minted.error)}</p>
       <a class="cta" href="/journal">Manage Keys in Journal →</a>`
    );
  }

  await env.DB.prepare(
    `UPDATE mcp_auth_requests
     SET status = 'approved', trader_id = ?, handle = ?, api_key_ephemeral = ?, approved_at = ?, expires_at = ?
     WHERE id = ? AND status = 'pending'`
  )
    .bind(traderId, handle, minted.token, now, now + CLAIM_TTL_SEC, row.id)
    .run();

  const sessionToken = await createSignedToken({ sub: traderId, handle, kind: "session" }, 60 * 60 * 24 * 30, env);
  const res = renderApproveShell(
    "Approved",
    `<div class="badge green mono" style="margin-bottom:10px;">✓ APPROVED</div>
     <h1 style="font-size:18px;margin:0 0 8px;">${esc(row.client_name)} is connected</h1>
     <p class="approve-meta">Signed in as <strong>@${esc(handle)}</strong>. You can return to your AI client now—it will automatically claim its one-time Sync Key within the next 2 minutes.</p>
     <a class="cta" href="/journal">Open My Journal →</a>`
  );
  const headers = new Headers(res.headers);
  headers.append("Set-Cookie", sessionCookieHeader(sessionToken));
  return new Response(res.body, { status: res.status, headers });
}
