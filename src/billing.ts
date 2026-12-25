import { Env, TraderRow } from "./types";

const POLAR_API_VERSION = "2026-10";

function polarBaseUrl(env: Env): string {
  return env.POLAR_SANDBOX === "1" ? "https://sandbox-api.polar.sh" : "https://api.polar.sh";
}

export function isBillingEnabled(env: Env): boolean {
  return Boolean(env.POLAR_ACCESS_TOKEN && env.POLAR_PRO_PRODUCT_ID);
}

export async function createPolarCheckout(
  trader: TraderRow,
  env: Env
): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (!env.POLAR_ACCESS_TOKEN || !env.POLAR_PRO_PRODUCT_ID) {
    return { ok: false, error: "Billing is not configured yet." };
  }

  const res = await fetch(`${polarBaseUrl(env)}/v1/checkouts/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.POLAR_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      "Polar-Version": POLAR_API_VERSION,
    },
    body: JSON.stringify({
      products: [env.POLAR_PRO_PRODUCT_ID],
      external_customer_id: trader.id,
      metadata: {
        trader_id: trader.id,
        handle: trader.handle,
      },
      success_url: `${env.APP_URL.replace(/\/$/, "")}/@${trader.handle}?pro=1`,
    }),
  });

  if (!res.ok) {
    let detail = "";
    try {
      const txt = await res.text();
      detail = txt.slice(0, 180);
    } catch {
      // ignore
    }
    return { ok: false, error: `Polar error (${res.status}): ${detail || "Could not start checkout."}` };
  }
  const data = (await res.json()) as { url?: string };
  if (!data.url) return { ok: false, error: "Checkout URL missing from Polar response." };
  return { ok: true, url: data.url };
}

export async function createPolarPortal(
  traderId: string,
  env: Env
): Promise<{ ok: boolean; url?: string; error?: string }> {
  if (!env.POLAR_ACCESS_TOKEN) {
    return { ok: false, error: "Billing is not configured yet." };
  }

  const res = await fetch(`${polarBaseUrl(env)}/v1/customer-sessions/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.POLAR_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      "Polar-Version": POLAR_API_VERSION,
    },
    body: JSON.stringify({
      external_customer_id: traderId,
    }),
  });

  if (!res.ok) {
    return { ok: false, error: "Could not open billing portal. Make sure you have an active subscription." };
  }
  const data = (await res.json()) as { customer_portal_url?: string };
  if (!data.customer_portal_url) {
    return { ok: false, error: "Billing portal URL unavailable." };
  }
  return { ok: true, url: data.customer_portal_url };
}

function b64ToBytes(b64: string): Uint8Array | null {
  try {
    const bin = atob(b64.trim());
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function verifyStandardWebhookSignature(
  secret: string,
  webhookId: string,
  webhookTimestamp: string,
  webhookSignature: string,
  rawBody: string
): Promise<boolean> {
  const ts = Number(webhookTimestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > 300) return false;

  // Standard Webhooks (post Sept 8, 2026): whsec_<base64> -> decode base64 key.
  // Legacy fallback: raw UTF-8 bytes of secret.
  const keyBytes = secret.startsWith("whsec_")
    ? b64ToBytes(secret.slice("whsec_".length))
    : new TextEncoder().encode(secret);
  if (!keyBytes || keyBytes.length === 0) return false;

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signedPayload = new TextEncoder().encode(`${webhookId}.${webhookTimestamp}.${rawBody}`);
  const candidates = webhookSignature.split(/\s+/).filter(Boolean);

  for (const entry of candidates) {
    const [version, sigB64] = entry.split(",", 2);
    if (version !== "v1" || !sigB64) continue;
    const sigBytes = b64ToBytes(sigB64);
    if (!sigBytes) continue;
    const ok = await crypto.subtle.verify("HMAC", cryptoKey, sigBytes, signedPayload);
    if (ok) return true;
  }
  return false;
}

export interface PolarWebhookOutcome {
  verified: boolean;
  action?: "upgrade" | "downgrade" | "ignore";
  traderId?: string;
}

interface PolarEvent {
  type?: string;
  data?: {
    external_id?: string | null;
    active_subscriptions?: Array<{ status?: string }>;
    status?: string;
    metadata?: Record<string, unknown>;
    customer?: { external_id?: string | null };
  };
}

export async function verifyAndParsePolarWebhook(
  req: Request,
  rawBody: string,
  env: Env
): Promise<PolarWebhookOutcome> {
  if (!env.POLAR_WEBHOOK_SECRET) return { verified: false };

  const webhookId = req.headers.get("webhook-id") || "";
  const webhookTs = req.headers.get("webhook-timestamp") || "";
  const webhookSig = req.headers.get("webhook-signature") || "";
  if (!webhookId || !webhookTs || !webhookSig) return { verified: false };

  const valid = await verifyStandardWebhookSignature(
    env.POLAR_WEBHOOK_SECRET,
    webhookId,
    webhookTs,
    webhookSig,
    rawBody
  );
  if (!valid) return { verified: false };

  let event: PolarEvent;
  try {
    event = JSON.parse(rawBody) as PolarEvent;
  } catch {
    return { verified: true, action: "ignore" };
  }

  const type = event.type || "";
  const data = event.data || {};
  const metaTraderId = typeof data.metadata?.trader_id === "string" ? data.metadata.trader_id : undefined;

  if (type === "customer.state_changed") {
    const traderId = data.external_id || metaTraderId;
    if (!traderId) return { verified: true, action: "ignore" };
    const hasActive = Array.isArray(data.active_subscriptions) && data.active_subscriptions.length > 0;
    return { verified: true, action: hasActive ? "upgrade" : "downgrade", traderId };
  }

  if (type === "subscription.active" || type === "subscription.created") {
    const traderId = data.customer?.external_id || metaTraderId;
    if (!traderId) return { verified: true, action: "ignore" };
    if (data.status && data.status !== "active" && data.status !== "trialing") {
      return { verified: true, action: "ignore" };
    }
    return { verified: true, action: "upgrade", traderId };
  }

  if (type === "subscription.revoked") {
    const traderId = data.customer?.external_id || metaTraderId;
    if (!traderId) return { verified: true, action: "ignore" };
    return { verified: true, action: "downgrade", traderId };
  }

  return { verified: true, action: "ignore" };
}
