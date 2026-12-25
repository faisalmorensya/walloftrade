import { Env } from "./types";

const X_OAUTH_COOKIE = "wot_x_oauth";
const TEN_MINS = 60 * 10;

export function isXOAuthEnabled(env: Env): boolean {
  return Boolean(env.X_CLIENT_ID && env.X_CLIENT_SECRET);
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

function randomB64u(numBytes: number): string {
  return bytesToB64u(crypto.getRandomValues(new Uint8Array(numBytes)));
}

async function sha256B64u(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return bytesToB64u(new Uint8Array(buf));
}

async function signStatePayload(payload: string, env: Env): Promise<string> {
  const secret = env.SESSION_SECRET || "dev-local-session-secret";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return bytesToB64u(new Uint8Array(sig));
}

async function verifyStatePayload(payload: string, sigB64u: string, env: Env): Promise<boolean> {
  const sigBytes = b64uToBytes(sigB64u);
  if (!sigBytes) return false;
  const secret = env.SESSION_SECRET || "dev-local-session-secret";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );
  return crypto.subtle.verify("HMAC", key, sigBytes, new TextEncoder().encode(payload));
}

interface XOAuthStateCookie {
  state: string;
  verifier: string;
  linkTraderId?: string;
  exp: number;
}

export function clearXOAuthCookie(): string {
  return `${X_OAUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function createXOAuthStart(
  env: Env,
  linkTraderId?: string
): Promise<{ authorizeUrl: string; cookieHeader: string }> {
  const state = randomB64u(24);
  const verifier = randomB64u(48);
  const challenge = await sha256B64u(verifier);

  const cookieObj: XOAuthStateCookie = {
    state,
    verifier,
    ...(linkTraderId ? { linkTraderId } : {}),
    exp: Math.floor(Date.now() / 1000) + TEN_MINS,
  };
  const body = bytesToB64u(new TextEncoder().encode(JSON.stringify(cookieObj)));
  const sig = await signStatePayload(body, env);
  const cookieHeader = `${X_OAUTH_COOKIE}=${body}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${TEN_MINS}`;

  const redirectUri = `${env.APP_URL.replace(/\/$/, "")}/auth/x/callback`;
  const params = new URLSearchParams({
    response_type: "code",
    client_id: env.X_CLIENT_ID || "",
    redirect_uri: redirectUri,
    scope: "users.read tweet.read",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });

  return {
    authorizeUrl: `https://x.com/i/oauth2/authorize?${params.toString()}`,
    cookieHeader,
  };
}

export interface XOAuthResult {
  ok: boolean;
  xUserId?: string;
  username?: string;
  linkTraderId?: string;
  error?: string;
}

export async function completeXOAuthCallback(req: Request, env: Env): Promise<XOAuthResult> {
  if (!isXOAuthEnabled(env)) {
    return { ok: false, error: "X sign-in is not configured yet." };
  }

  const url = new URL(req.url);
  const oauthErr = url.searchParams.get("error");
  if (oauthErr) {
    return { ok: false, error: "X authorization was cancelled." };
  }

  const code = url.searchParams.get("code") || "";
  const state = url.searchParams.get("state") || "";
  if (!code || !state) {
    return { ok: false, error: "Missing OAuth code or state from X." };
  }

  const cookieHeader = req.headers.get("Cookie") || "";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${X_OAUTH_COOKIE}=([^;]+)`));
  if (!match) {
    return { ok: false, error: "X login session expired. Please try again." };
  }

  const [body, sig] = match[1].split(".");
  if (!body || !sig || !(await verifyStatePayload(body, sig, env))) {
    return { ok: false, error: "Invalid X login state. Please try again." };
  }

  const rawBytes = b64uToBytes(body);
  if (!rawBytes) return { ok: false, error: "Corrupted X login state." };

  let stored: XOAuthStateCookie;
  try {
    stored = JSON.parse(new TextDecoder().decode(rawBytes)) as XOAuthStateCookie;
  } catch {
    return { ok: false, error: "Corrupted X login state." };
  }

  if (stored.exp < Math.floor(Date.now() / 1000) || stored.state !== state) {
    return { ok: false, error: "X login session expired or mismatched. Please try again." };
  }

  const redirectUri = `${env.APP_URL.replace(/\/$/, "")}/auth/x/callback`;
  const basicAuth = btoa(`${env.X_CLIENT_ID}:${env.X_CLIENT_SECRET}`);

  const tokenRes = await fetch("https://api.x.com/2/oauth2/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      code_verifier: stored.verifier,
    }),
  });

  if (!tokenRes.ok) {
    return { ok: false, error: `Could not verify X token (${tokenRes.status}).` };
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return { ok: false, error: "X did not return an access token." };
  }

  // Read only immutable id + username, then discard access_token immediately
  const meRes = await fetch("https://api.x.com/2/users/me", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!meRes.ok) {
    let detail = "";
    try {
      const errBody = (await meRes.json()) as { detail?: string; title?: string; reason?: string };
      detail = errBody.detail || errBody.reason || errBody.title || "";
    } catch {
      // ignore non-JSON body
    }
    return {
      ok: false,
      error: `Could not fetch X profile (${meRes.status})${detail ? `: ${detail.slice(0, 180)}` : "."}`,
    };
  }

  const meData = (await meRes.json()) as { data?: { id?: string; username?: string } };
  const xUserId = meData.data?.id?.trim();
  const username = (meData.data?.username || "").toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (!xUserId || username.length < 1) {
    return { ok: false, error: "Could not read your X handle." };
  }

  return {
    ok: true,
    xUserId,
    username,
    linkTraderId: stored.linkTraderId,
  };
}
