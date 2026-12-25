import { Env } from "./types";

const SESSION_COOKIE = "wot_session";
const THIRTY_DAYS = 60 * 60 * 24 * 30;
const FIFTEEN_MINS = 60 * 15;
const SENDER = "walloftrade <auth@mail.walloftrade.com>";

export type TokenKind = "magic" | "signup" | "link_email" | "session" | "wallet_nonce" | "mcp_approve";

export interface TokenPayload {
  sub: string;
  handle: string;
  kind: TokenKind;
  nonce?: string;
  emailHash?: string;
  exp: number;
}

export function getAdminHandle(env: Env): string {
  return (env.ADMIN_HANDLE || "bugpain_").trim().toLowerCase().replace(/^@/, "");
}

export function isAdminSession(session: { handle: string } | null, env: Env): boolean {
  if (!session?.handle) return false;
  return session.handle.trim().toLowerCase() === getAdminHandle(env);
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashWithPepper(value: string, env: Env): Promise<string> {
  const pepper = env.EMAIL_PEPPER || "dev-local-pepper";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pepper),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashEmail(email: string, env: Env): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const pepper = env.EMAIL_PEPPER || "dev-local-pepper";
  return sha256Hex(`${normalized}:${pepper}`);
}

export async function hashWallet(address: string, env: Env): Promise<string> {
  return hashWithPepper(`wallet:${address.trim().toLowerCase()}`, env);
}

export async function hashXId(xUserId: string, env: Env): Promise<string> {
  return hashWithPepper(`x:${xUserId.trim()}`, env);
}

export function isEmailLinked(trader: { email_hash: string }): boolean {
  return !trader.email_hash.startsWith("x:");
}

export function maskWallet(address: string): string {
  const clean = address.trim();
  if (clean.length < 10) return "0x…";
  return `${clean.slice(0, 4)}…${clean.slice(-4)}`;
}

async function importHmacKey(secret: string, usage: "sign" | "verify"): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage]
  );
}

function bytesToB64u(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function b64uToBytes(str: string): Uint8Array | null {
  try {
    const pad = str.replace(/-/g, "+").replace(/_/g, "/");
    const padded = pad + "=".repeat((4 - (pad.length % 4)) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const key = await importHmacKey(secret, "sign");
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return bytesToB64u(new Uint8Array(sig));
}

async function hmacVerify(payload: string, sigB64u: string, secret: string): Promise<boolean> {
  const sigBytes = b64uToBytes(sigB64u);
  if (!sigBytes) return false;
  const key = await importHmacKey(secret, "verify");
  return crypto.subtle.verify("HMAC", key, sigBytes, new TextEncoder().encode(payload));
}

function b64uEncode(obj: unknown): string {
  return btoa(JSON.stringify(obj))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function b64uDecode<T>(str: string): T | null {
  try {
    const pad = str.replace(/-/g, "+").replace(/_/g, "/");
    const padded = pad + "=".repeat((4 - (pad.length % 4)) % 4);
    return JSON.parse(atob(padded)) as T;
  } catch {
    return null;
  }
}

export async function createSignedToken(
  data: Omit<TokenPayload, "exp">,
  ttlSeconds: number,
  env: Env
): Promise<string> {
  const secret = env.SESSION_SECRET || "dev-local-session-secret";
  const body = b64uEncode({ ...data, exp: Math.floor(Date.now() / 1000) + ttlSeconds });
  const sig = await hmacSign(body, secret);
  return `${body}.${sig}`;
}

export async function verifySignedToken(
  token: string,
  expectedKind: TokenKind | TokenKind[],
  env: Env
): Promise<TokenPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const secret = env.SESSION_SECRET || "dev-local-session-secret";
  const ok = await hmacVerify(body, sig, secret);
  if (!ok) return null;

  const parsed = b64uDecode<TokenPayload>(body);
  const allowed = Array.isArray(expectedKind) ? expectedKind : [expectedKind];
  if (!parsed || !allowed.includes(parsed.kind)) return null;
  if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
  return parsed;
}

export async function getSession(
  req: Request,
  env: Env
): Promise<{ sub: string; handle: string } | null> {
  const cookieHeader = req.headers.get("Cookie") || "";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  if (!match) return null;
  const parsed = await verifySignedToken(match[1], "session", env);
  return parsed ? { sub: parsed.sub, handle: parsed.handle } : null;
}

export function sessionCookieHeader(token: string, clear = false): string {
  if (clear) {
    return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  }
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${THIRTY_DAYS}`;
}

async function fetchWithRetry(url: string, init: RequestInit, maxAttempts = 3): Promise<Response> {
  let attempt = 0;
  while (true) {
    attempt++;
    try {
      const res = await fetch(url, init);
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429) || attempt >= maxAttempts) {
        return res;
      }
      const retryAfter = Number(res.headers.get("retry-after"));
      const delayMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 300 * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, Math.min(delayMs, 3000)));
    } catch (err) {
      if (attempt >= maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, 300 * Math.pow(2, attempt - 1)));
    }
  }
}

export async function sendMagicLinkEmail(
  rawEmail: string,
  handle: string,
  traderId: string,
  env: Env,
  opts?: { isSignup?: boolean; isLinkEmail?: boolean; emailHash?: string }
): Promise<{ devLink?: string; emailId?: string }> {
  const isSignup = Boolean(opts?.isSignup);
  const isLinkEmail = Boolean(opts?.isLinkEmail);
  const kind: TokenKind = isLinkEmail ? "link_email" : isSignup ? "signup" : "magic";
  const token = await createSignedToken(
    isSignup || isLinkEmail
      ? { sub: traderId, handle, kind, emailHash: opts?.emailHash }
      : { sub: traderId, handle, kind: "magic" },
    FIFTEEN_MINS,
    env
  );
  const url = `${env.APP_URL.replace(/\/$/, "")}/auth/verify?token=${encodeURIComponent(token)}`;

  if (!env.RESEND_API_KEY) {
    return { devLink: url };
  }

  const subject = isLinkEmail
    ? `Confirm your payout email for @${handle}`
    : isSignup
    ? `Confirm your walloftrade handle (@${handle})`
    : `Sign in to walloftrade (@${handle})`;
  const heading = isLinkEmail
    ? `Confirm payout email for @${handle}`
    : isSignup
    ? `Confirm @${handle}`
    : `Sign in to @${handle}`;
  const bodyCopy = isLinkEmail
    ? "Tap below to link this payout email to your wall so you can verify DKIM .eml receipts. Expires in 15 minutes."
    : isSignup
    ? "Tap below to verify your email and activate your wall. This link expires in 15 minutes."
    : "Tap below to unlock Owner Mode. This one-time link expires in 15 minutes.";
  const ctaLabel = isLinkEmail
    ? "Confirm Payout Email →"
    : isSignup
    ? "Verify Email & Create Wall →"
    : "Open My Wall →";

  const idempotencyKey = `${isSignup ? "signup" : "magic"}-${traderId}-${crypto.randomUUID()}`;
  const res = await fetchWithRetry("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({
      from: SENDER,
      to: [rawEmail],
      subject,
      html: `<div style="font-family:-apple-system,Inter,sans-serif;max-width:420px;margin:32px auto;padding:28px;border:1px solid #e5e7eb;border-radius:16px;background:#ffffff;color:#0a0a0b;">
        <div style="font-weight:800;font-size:16px;margin-bottom:16px;"><span style="color:#10b981;">●</span> walloftrade</div>
        <div style="font-size:20px;font-weight:700;margin-bottom:8px;">${heading}</div>
        <p style="font-size:14px;color:#52525b;line-height:1.5;margin:0 0 20px;">${bodyCopy}</p>
        <a href="${url}" style="display:inline-block;background:#0a0a0b;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:10px;">${ctaLabel}</a>
        <p style="font-size:11px;color:#a1a1aa;margin-top:20px;">If you didn't request this, you can safely ignore this email.</p>
      </div>`,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Resend API error (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { id?: string };
  return { emailId: data.id };
}

export async function sendMcpApproveEmail(
  rawEmail: string,
  handle: string,
  requestId: string,
  userCode: string,
  clientName: string,
  isSignup: boolean,
  env: Env
): Promise<{ devLink?: string; emailId?: string }> {
  const token = await createSignedToken(
    { sub: requestId, handle, kind: "mcp_approve", nonce: userCode },
    FIFTEEN_MINS,
    env
  );
  const url = `${env.APP_URL.replace(/\/$/, "")}/auth/mcp-approve?token=${encodeURIComponent(token)}`;

  if (!env.RESEND_API_KEY) {
    return { devLink: url };
  }

  const escSimple = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const safeHandle = escSimple(handle);
  const safeClient = escSimple(clientName);
  const safeCode = escSimple(userCode);
  const subject = isSignup
    ? `Approve @${handle} & connect ${clientName} (${userCode})`
    : `Approve ${clientName} access for @${handle} (${userCode})`;
  const heading = isSignup
    ? `Create @${safeHandle} & connect ${safeClient}`
    : `Connect ${safeClient} to @${safeHandle}`;
  const bodyCopy = isSignup
    ? "Confirm this code matches what your AI client showed, then tap below to create your WallOfTrade account and issue a one-time MCP Sync Key. Expires in 15 minutes."
    : "Confirm this code matches what your AI client showed, then tap below to issue a new MCP Sync Key for your account. Expires in 15 minutes.";

  const res = await fetchWithRetry("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `mcp-approve-${requestId}`,
    },
    body: JSON.stringify({
      from: SENDER,
      to: [rawEmail],
      subject,
      html: `<div style="font-family:-apple-system,Inter,sans-serif;max-width:420px;margin:32px auto;padding:28px;border:1px solid #e5e7eb;border-radius:16px;background:#ffffff;color:#191919;">
        <div style="font-weight:800;font-size:16px;margin-bottom:16px;"><span style="color:#10b981;">●</span> walloftrade</div>
        <div style="font-size:19px;font-weight:700;margin-bottom:8px;">${heading}</div>
        <div style="font-family:ui-monospace,Menlo,monospace;font-size:20px;font-weight:700;letter-spacing:0.12em;padding:12px 16px;border-radius:10px;background:#f5f5f3;text-align:center;margin:14px 0;">${safeCode}</div>
        <p style="font-size:13.5px;color:#5c5c5c;line-height:1.5;margin:0 0 20px;">${bodyCopy}</p>
        <a href="${url}" style="display:inline-block;background:#191919;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:10px;">Review &amp; Approve →</a>
        <p style="font-size:11px;color:#a1a1aa;margin-top:20px;">If you didn't request this from an AI client, you can safely ignore this email.</p>
      </div>`,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Resend API error (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { id?: string };
  return { emailId: data.id };
}
