import { Env, InviteLinkRow, PayoutRow, PromoCodeRow, TraderRow } from "./types";
import { getFooterNatureWebp } from "./footer_art";
import { getFundedNextLogoPng } from "./promo_assets";
import {
  createSignedToken,
  getSession,
  hashEmail,
  hashXId,
  isAdminSession,
  isEmailLinked,
  sendMagicLinkEmail,
  sessionCookieHeader,
  verifySignedToken,
} from "./auth";
import {
  clearXOAuthCookie,
  completeXOAuthCallback,
  createXOAuthStart,
  isXOAuthEnabled,
} from "./x_oauth";
import {
  buildWalletSignMessage,
  verifyDkimEml,
  verifyOnChainTx,
  verifyWalletOwnership,
} from "./verify";

import {
  addJournalWindow,
  authenticateApiToken,
  createTraderApiToken,
  deleteJournalAccount,
  deleteJournalFill,
  deleteJournalWindow,
  ExtensionFillInput,
  getActiveJournalSession,
  getJournalBootstrap,
  getTraderActivityHeatmap,
  getTraderTopPublicRank,
  importJournalCsv,
  ingestExtensionFills,
  listTraderApiTokens,
  purgeJournalAccountRecords,
  revokeTraderApiToken,
  setJournalDayStage,
  startJournalSession,
  stopJournalSession,
  updateJournalFill,
  updateJournalSessionMoods,
  getOrCreatePnlShareConfig,
  getPublicPnlByShareId,
  rotatePnlShareId,
  updateJournalSettings,
  updatePnlShareConfig,
  upsertJournalAccount,
} from "./journal";
import { handleMcpRequest } from "./mcp";
import {
  handleMcpApproveAction,
  pollMcpRegistration,
  renderMcpApprovePage,
  startMcpRegistration,
} from "./mcp_auth";
import { renderAdminJournalHtml } from "./journal_ui";
import {
  renderPnlGateHtml,
  renderPnlPrivateHtml,
  renderPublicPnlHtml,
} from "./pnl_ui";
import {
  generateAndCacheCard,
  LiveLedgerItem,
  renderAuthPage,
  renderLandingHtml,
  renderMethodologyHtml,
  renderPrivateLockedHtml,
  renderProfileHtml,
  renderPromosHtml,
  renderRanksHtml,
  renderProofLiveHtml,
  renderProofPageHtml,
  renderVerifyPageHtml,
} from "./ui";

const MAX_EML_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_CSV_BYTES = 5 * 1024 * 1024; // 5 MB
const RESERVED_HANDLES = new Set([
  "admin",
  "support",
  "walloftrade",
  "root",
  "system",
  "api",
  "auth",
  "verify",
  "signin",
  "start",
  "og",
  "p",
  "methodology",
  "ranks",
  "promos",
  "promo",
  "deals",
  "codes",
  "trust",
  "tracker",
  "hl",
  "leaderboard",
  "journal",
  "pnl",
  "sitemap.xml",
  "robots.txt",
]);

const HTML_SECURITY_HEADERS: Record<string, string> = {
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      ...headers,
    },
  });
}

function html(body: string, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      ...HTML_SECURITY_HEADERS,
      ...headers,
    },
  });
}

function shortId(prefix = "wot", len = 10): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  const code = [...bytes].map((b) => chars[b % chars.length]).join("");
  return prefix ? `${prefix}-${code}` : code;
}

function isTrustedOrigin(req: Request, env: Env, url: URL): boolean {
  const fetchSite = (req.headers.get("Sec-Fetch-Site") || "").toLowerCase();
  if (fetchSite === "same-origin") return true;
  if (fetchSite === "cross-site") return false;

  const origin = req.headers.get("Origin");
  if (!origin) return true;
  try {
    const appOrigin = new URL(env.APP_URL).origin;
    return origin === appOrigin || origin === url.origin;
  } catch {
    return origin === url.origin;
  }
}

async function claimOrReclaimXHandle(
  desired: string,
  ownerId: string,
  env: Env
): Promise<string> {
  const clean = desired.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 24);
  if (clean.length < 2 || RESERVED_HANDLES.has(clean)) {
    return `x_${shortId("", 6)}`;
  }
  const holder = await env.DB.prepare("SELECT id, x_id_hash FROM traders WHERE handle = ?")
    .bind(clean)
    .first<{ id: string; x_id_hash: string | null }>();
  if (!holder || holder.id === ownerId) return clean;

  // Automatically reclaim handle if held by an unverified (non-X) account
  if (!holder.x_id_hash) {
    const moved = `${clean.slice(0, 19)}_${shortId("", 4)}`;
    await env.DB.prepare("UPDATE traders SET handle = ? WHERE id = ?").bind(moved, holder.id).run();
    return clean;
  }
  return `${clean.slice(0, 19)}_${shortId("", 4)}`;
}

async function checkInvitePass(
  traderId: string,
  key: string,
  env: Env,
  consumeView: boolean
): Promise<boolean> {
  if (!key) return false;
  const now = Math.floor(Date.now() / 1000);
  const invite = await env.DB.prepare(
    "SELECT * FROM invite_links WHERE trader_id = ? AND token = ? AND expires_at > ?"
  )
    .bind(traderId, key, now)
    .first<InviteLinkRow>();
  if (!invite) return false;

  if (consumeView) {
    if (invite.max_views !== null && invite.views >= invite.max_views) return false;
    await env.DB.prepare("UPDATE invite_links SET views = views + 1 WHERE id = ?").bind(invite.id).run();
    return true;
  }

  // Sub-resource view (/p/:id or /og/:id.svg) does not burn an extra view
  if (invite.max_views !== null && invite.views > invite.max_views) return false;
  return true;
}

async function getJournalAccess(
  req: Request,
  env: Env
): Promise<{ handle: string; trader: TraderRow; isAdmin: boolean } | null> {
  const session = await getSession(req, env);
  if (!session) return null;
  const trader = await env.DB.prepare("SELECT * FROM traders WHERE id = ?")
    .bind(session.sub)
    .first<TraderRow>();
  if (!trader) return null;
  const isAdmin = isAdminSession(session, env);
  return { handle: session.handle, trader, isAdmin };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;

    // 0a. Polar.sh Billing Webhook (disabled — all features are free)
    if (req.method === "POST" && path === "/api/billing/webhook") {
      return json({ ok: false, error: "Subscriptions are disabled — all WallOfTrade features are free." }, 410);
    }

    // 0b. Remote MCP Server (Streamable HTTP JSON-RPC + Device-Code Onboarding + CORS)
    if (path === "/mcp") {
      return handleMcpRequest(req, env);
    }
    if (path === "/api/mcp/register" || path === "/api/mcp/token") {
      const mcpCors = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      };
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: mcpCors });
      if (req.method !== "POST") {
        return new Response(JSON.stringify({ ok: false, error: "Method not allowed." }), { status: 405, headers: mcpCors });
      }
      const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      if (path === "/api/mcp/register") {
        const res = await startMcpRegistration(env, {
          email: typeof body.email === "string" ? body.email : undefined,
          handle: typeof body.handle === "string" ? body.handle : undefined,
          clientName: typeof body.clientName === "string" ? body.clientName : undefined,
        });
        return new Response(JSON.stringify(res), { status: res.ok ? 200 : res.status, headers: mcpCors });
      }
      const res = await pollMcpRegistration(env, typeof body.deviceCode === "string" ? body.deviceCode : "");
      const status = res.ok ? 200 : res.status === "expired" || res.status === "consumed" ? 410 : res.status === "denied" ? 403 : 400;
      return new Response(JSON.stringify(res), { status, headers: mcpCors });
    }

    // 0c. Chrome Extension Sync API (Bearer wot_... token auth + CORS; bypasses browser cookie CSRF check)
    if (path.startsWith("/api/ext/")) {
      const extHeaders = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      };
      const extJson = (data: unknown, status = 200) =>
        new Response(JSON.stringify(data), { status, headers: extHeaders });

      if (req.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: extHeaders });
      }

      const auth = await authenticateApiToken(env, req.headers.get("Authorization"));
      if (!auth) return extJson({ error: "Invalid or missing Sync Key." }, 401);

      if (req.method === "GET" && path === "/api/ext/accounts") {
        const rows = await env.DB.prepare(
          "SELECT id, firm, label, platform, stage FROM journal_accounts WHERE trader_id = ? ORDER BY created_at DESC"
        )
          .bind(auth.traderId)
          .all<{ id: string; firm: string; label: string; platform: string; stage: string }>();
        return extJson({ ok: true, handle: auth.handle, accounts: rows.results });
      }

      if (req.method === "POST" && path === "/api/ext/fills") {
        const body = (await req.json().catch(() => ({}))) as {
          accountId?: string;
          source?: string;
          stage?: string;
          tzOffsetMins?: number;
          fills?: ExtensionFillInput[];
        };
        const res = await ingestExtensionFills(env, auth.traderId, body);
        return extJson(res, res.ok ? 200 : 400);
      }

      if (req.method === "GET" && path === "/api/ext/session") {
        const session = await getActiveJournalSession(env, auth.traderId);
        return extJson({ ok: true, session });
      }

      if (req.method === "POST" && path === "/api/ext/session/start") {
        const body = (await req.json().catch(() => ({}))) as {
          startMood?: string;
          startBpm?: number;
          startUtc5?: string;
          tradeDate?: string;
        };
        const res = await startJournalSession(env, auth.traderId, body);
        return extJson(res, res.ok ? 200 : 400);
      }

      if (req.method === "POST" && path === "/api/ext/session/mood") {
        const body = (await req.json().catch(() => ({}))) as {
          sessionId?: string;
          moodLog?: unknown;
          telemetryLog?: unknown;
        };
        if (!body.sessionId) return extJson({ ok: false, error: "sessionId is required." }, 400);
        const res = await updateJournalSessionMoods(env, auth.traderId, body.sessionId, body.moodLog, body.telemetryLog);
        return extJson(res, res.ok ? 200 : 400);
      }

      if (req.method === "POST" && path === "/api/ext/session/stop") {
        const body = (await req.json().catch(() => ({}))) as {
          sessionId?: string;
          endMood?: string;
          endBpm?: number;
          moodLog?: unknown;
          telemetryLog?: unknown;
        };
        if (!body.sessionId) return extJson({ ok: false, error: "sessionId is required." }, 400);
        const res = await stopJournalSession(env, auth.traderId, body.sessionId, body);
        return extJson(res, res.ok ? 200 : 400);
      }

      return extJson({ error: "Not found." }, 404);
    }

    // CSRF Origin protection on all browser state-changing requests
    if ((req.method === "POST" || req.method === "DELETE") && !isTrustedOrigin(req, env, url)) {
      return json({ error: "Forbidden cross-origin request." }, 403);
    }

    // 0. Brand Icon Favicon (/favicon.svg & /favicon.ico)
    if (req.method === "GET" && (path === "/favicon.svg" || path === "/favicon.ico")) {
      const icon = [
        "<sv" + 'g xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
        '<rect width="64" height="64" rx="16" fill="#0a0a0b"/>',
        '<rect x="12" y="31" width="8" height="8" fill="#ffffff"/>',
        '<rect x="20" y="39" width="8" height="8" fill="#ffffff"/>',
        '<rect x="28" y="25" width="8" height="14" fill="#ffffff"/>',
        '<rect x="36" y="39" width="8" height="8" fill="#ffffff"/>',
        '<rect x="44" y="17" width="8" height="22" fill="#ffffff"/>',
        "</sv" + "g>",
      ].join("");
      return new Response(icon, {
        headers: {
          "Content-Type": "image/svg+xml",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }

    // 0a. Editorial Nature Footer Artwork (/assets/footer-nature.webp)
    if (req.method === "GET" && path === "/assets/footer-nature.webp") {
      return new Response(getFooterNatureWebp(), {
        headers: {
          "Content-Type": "image/webp",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    // 0a2. Partner Prop Firm Logos (/assets/fundednext-logo.png)
    if (req.method === "GET" && path === "/assets/fundednext-logo.png") {
      return new Response(getFundedNextLogoPng(), {
        headers: {
          "Content-Type": "image/png",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    // 0b. SEO: robots.txt & dynamic sitemap.txt
    if (req.method === "GET" && path === "/robots.txt") {
      const base = env.APP_URL.replace(/\/$/, "");
      return new Response(
        `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /auth/\nDisallow: /verify\nDisallow: /journal\nDisallow: /pnl/\nSitemap: ${base}/sitemap.txt\n`,
        { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } }
      );
    }

    if (req.method === "GET" && path === "/sitemap.txt") {
      const base = env.APP_URL.replace(/\/$/, "");
      const pubTraders = await env.DB.prepare(
        "SELECT handle FROM traders WHERE visibility = 'public' ORDER BY created_at DESC LIMIT 500"
      ).all<{ handle: string }>();
      const urls = [
        `${base}/`,
        `${base}/promos`,
        `${base}/ranks`,
        `${base}/methodology`,
        ...pubTraders.results.map((t) => `${base}/@${t.handle}`),
      ];
      return new Response(urls.join("\n") + "\n", {
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=1800" },
      });
    }

    // 1. Landing (Live Verified Ledger from D1 — anonymizes private walls) & Auth Pages
    if (req.method === "GET" && path === "/") {
      const [session, agg, recentRes] = await Promise.all([
        getSession(req, env),
        env.DB.prepare(
          "SELECT COALESCE(SUM(amount_cents), 0) AS total_cents, COUNT(*) AS cnt FROM payouts"
        ).first<{ total_cents: number; cnt: number }>(),
        env.DB.prepare(
          "SELECT p.id, CASE WHEN t.visibility = 'public' THEN t.handle ELSE NULL END AS handle, t.visibility, p.firm, p.amount_cents, p.tier, p.label, p.verified_at FROM payouts p JOIN traders t ON t.id = p.trader_id ORDER BY p.verified_at DESC LIMIT 5"
        ).all<LiveLedgerItem>(),
      ]);
      return html(
        renderLandingHtml(
          env.APP_URL,
          {
            totalCents: Number(agg?.total_cents || 0),
            totalCount: Number(agg?.cnt || 0),
            recent: recentRes.results,
          },
          session?.handle,
          true
        )
      );
    }
    if (req.method === "GET" && path === "/start") {
      const session = await getSession(req, env);
      if (session) return new Response(null, { status: 302, headers: { Location: "/verify" } });
      return html(renderAuthPage("start", isXOAuthEnabled(env)));
    }
    if (req.method === "GET" && path === "/signin") {
      const session = await getSession(req, env);
      if (session) return new Response(null, { status: 302, headers: { Location: `/@${session.handle}` } });
      return html(renderAuthPage("signin", isXOAuthEnabled(env)));
    }
    if (req.method === "GET" && path === "/trust") {
      return new Response(null, { status: 302, headers: { Location: "/methodology" } });
    }
    if (req.method === "GET" && path === "/methodology") {
      const session = await getSession(req, env);
      return html(renderMethodologyHtml(env.APP_URL, session?.handle));
    }
    if (req.method === "GET" && path === "/ranks") {
      const session = await getSession(req, env);
      return html(renderRanksHtml(env.APP_URL, session?.handle));
    }
    if (req.method === "GET" && (path === "/promo" || path === "/deals" || path === "/codes")) {
      return new Response(null, { status: 302, headers: { Location: "/promos" } });
    }
    if (req.method === "GET" && path === "/promos") {
      const session = await getSession(req, env);
      return html(renderPromosHtml(env.APP_URL, session?.handle));
    }


    // Trading Journal (/journal, /journal/:accountId & /api/admin/journal/*)
    if (req.method === "GET" && (path === "/journal" || path.startsWith("/journal/"))) {
      const session = await getSession(req, env);
      if (!session) return new Response(null, { status: 302, headers: { Location: "/signin" } });
      const trader = await env.DB.prepare("SELECT * FROM traders WHERE id = ?")
        .bind(session.sub)
        .first<TraderRow>();
      if (!trader) return new Response(null, { status: 302, headers: { Location: "/start" } });
      const isAdmin = isAdminSession(session, env);
      const initialData = await getJournalBootstrap(env, trader.id, isAdmin);
      return html(renderAdminJournalHtml(initialData, session.handle, isAdmin ? "ADMIN" : ""), 200, {
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "private, no-store",
      });
    }

    if (req.method === "GET" && path === "/api/admin/journal") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const data = await getJournalBootstrap(env, access.trader.id, access.isAdmin);
      return json(data, 200, { "Cache-Control": "private, no-store" });
    }

    if (req.method === "POST" && path === "/api/admin/journal/accounts") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const body = (await req.json().catch(() => ({}))) as {
        id?: string;
        firm?: string;
        label?: string;
        platform?: string;
        stage?: string;
        sizeUsd?: number;
        stageGoals?: { eval?: number; funded?: number; live?: number };
        stageConsistency?: { eval?: number | null; funded?: number | null; live?: number | null };
        stageMaxDrawdown?: { eval?: number | null; funded?: number | null; live?: number | null };
        dailyMaxLoss?: number;
      };
      const res = await upsertJournalAccount(env, access.trader.id, body);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "DELETE" && path.startsWith("/api/admin/journal/accounts/")) {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const id = decodeURIComponent(path.slice("/api/admin/journal/accounts/".length));
      const res = await deleteJournalAccount(env, access.trader.id, id);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "POST" && path.startsWith("/api/admin/journal/accounts/") && path.endsWith("/purge")) {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const id = decodeURIComponent(
        path.slice("/api/admin/journal/accounts/".length, -"/purge".length)
      );
      const body = (await req.json().catch(() => ({}))) as {
        scope?: string;
        stage?: string;
        tradeDate?: string;
      };
      const res = await purgeJournalAccountRecords(env, access.trader.id, id, body);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "POST" && path === "/api/admin/journal/windows") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const body = (await req.json().catch(() => ({}))) as {
        name?: string;
        startUtc5?: string;
        endUtc5?: string;
      };
      const res = await addJournalWindow(env, access.trader.id, body);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "DELETE" && path.startsWith("/api/admin/journal/windows/")) {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const id = decodeURIComponent(path.slice("/api/admin/journal/windows/".length));
      const res = await deleteJournalWindow(env, access.trader.id, id);
      return json(res, 200);
    }

    if (req.method === "POST" && path === "/api/admin/journal/sessions/start") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const body = (await req.json().catch(() => ({}))) as {
        startMood?: string;
        startMoodEm?: string;
        startMoodLb?: string;
        startBpm?: number;
        startUtc5?: string;
        tradeDate?: string;
      };
      const res = await startJournalSession(env, access.trader.id, body);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "POST" && path.startsWith("/api/admin/journal/sessions/") && path.endsWith("/moods")) {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const sessionId = decodeURIComponent(
        path.slice("/api/admin/journal/sessions/".length, -"/moods".length)
      );
      const body = (await req.json().catch(() => ({}))) as { moodLog?: unknown; telemetryLog?: unknown };
      const res = await updateJournalSessionMoods(env, access.trader.id, sessionId, body.moodLog, body.telemetryLog);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "POST" && path.startsWith("/api/admin/journal/sessions/") && path.endsWith("/stop")) {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const sessionId = decodeURIComponent(
        path.slice("/api/admin/journal/sessions/".length, -"/stop".length)
      );
      const body = (await req.json().catch(() => ({}))) as {
        startUtc5?: string;
        endUtc5?: string;
        endMood?: string;
        endMoodEm?: string;
        endMoodLb?: string;
        endBpm?: number;
        moodLog?: unknown;
        telemetryLog?: unknown;
      };
      const res = await stopJournalSession(env, access.trader.id, sessionId, body);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "POST" && path === "/api/admin/journal/day-stage") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const body = (await req.json().catch(() => ({}))) as {
        accountId?: string;
        tradeDate?: string;
        stage?: string;
      };
      const res = await setJournalDayStage(env, access.trader.id, body.accountId || "", body.tradeDate || "", body.stage || "funded");
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "PATCH" && path.startsWith("/api/admin/journal/fills/")) {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const fillId = decodeURIComponent(path.slice("/api/admin/journal/fills/".length));
      const body = (await req.json().catch(() => ({}))) as {
        symbol?: string | null;
        pnl?: number;
        tradeDate?: string;
        timeUtc5?: string;
        stage?: string;
      };
      const res = await updateJournalFill(env, access.trader.id, fillId, body);
      return json(res, res.ok ? 200 : (res.status || 400));
    }

    if (req.method === "DELETE" && path.startsWith("/api/admin/journal/fills/")) {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const fillId = decodeURIComponent(path.slice("/api/admin/journal/fills/".length));
      const res = await deleteJournalFill(env, access.trader.id, fillId);
      return json(res, res.ok ? 200 : (res.status || 400));
    }

    if (req.method === "POST" && path === "/api/admin/journal/settings") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const body = (await req.json().catch(() => ({}))) as {
        autoDeductFuturesFees?: boolean;
        futuresFees?: Record<string, unknown>;
      };
      const res = await updateJournalSettings(env, access.trader.id, body);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "POST" && path === "/api/admin/journal/import-csv") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const contentLen = Number(req.headers.get("Content-Length") || 0);
      if (contentLen > MAX_CSV_BYTES) {
        return json({ error: "CSV payload is too large (max 5 MB)." }, 413);
      }
      const body = (await req.json().catch(() => ({}))) as {
        accountId?: string;
        csvText?: string;
        stage?: string;
        csvTzOffsetMins?: number;
      };
      if (!body.accountId || !body.csvText) {
        return json({ error: "accountId and csvText are required." }, 400);
      }
      if (body.csvText.length > MAX_CSV_BYTES) {
        return json({ error: "CSV file is too large (max 5 MB)." }, 413);
      }
      const res = await importJournalCsv(
        env,
        access.trader.id,
        body.accountId,
        body.csvText,
        body.stage,
        body.csvTzOffsetMins
      );
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "GET" && path === "/api/admin/journal/tokens") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const tokens = await listTraderApiTokens(env, access.trader.id);
      return json({ ok: true, tokens });
    }

    if (req.method === "POST" && path === "/api/admin/journal/tokens") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const body = (await req.json().catch(() => ({}))) as { label?: string };
      const res = await createTraderApiToken(env, access.trader.id, body.label);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "DELETE" && path.startsWith("/api/admin/journal/tokens/")) {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const tokenId = decodeURIComponent(path.slice("/api/admin/journal/tokens/".length));
      const res = await revokeTraderApiToken(env, access.trader.id, tokenId);
      return json(res, res.ok ? 200 : 404);
    }

    if (req.method === "GET" && path === "/api/admin/journal/pnl-share") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const accountId = url.searchParams.get("accountId") || undefined;
      const config = await getOrCreatePnlShareConfig(env, access.trader.id, accountId);
      return json({ ok: true, config });
    }

    if (req.method === "POST" && path === "/api/admin/journal/pnl-share") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const body = (await req.json().catch(() => ({}))) as {
        accountId?: string;
        visibility?: string;
        title?: string | null;
        stageBadge?: string | null;
        displayUnit?: string;
        rUnitUsd?: number | null;
        showDiscipline?: boolean;
      };
      const res = await updatePnlShareConfig(env, access.trader.id, body);
      return json(res, res.ok ? 200 : 400);
    }

    if (req.method === "POST" && path === "/api/admin/journal/pnl-share/rotate") {
      const access = await getJournalAccess(req, env);
      if (!access) return json({ error: "Sign in required." }, 401);
      const body = (await req.json().catch(() => ({}))) as { accountId?: string };
      const res = await rotatePnlShareId(env, access.trader.id, body.accountId);
      return json(res, res.ok ? 200 : 500);
    }


    // 1b. Sign in / Link with X (OAuth 2.0 PKCE, users.read only — anti-squatting)
    if (req.method === "GET" && path === "/auth/x") {
      if (!isXOAuthEnabled(env)) {
        return html("X sign-in is not configured yet.", 503);
      }
      const mode = url.searchParams.get("mode");
      let linkTraderId: string | undefined;
      if (mode === "link") {
        const session = await getSession(req, env);
        if (!session) return new Response(null, { status: 302, headers: { Location: "/signin" } });
        linkTraderId = session.sub;
      }
      const { authorizeUrl, cookieHeader } = await createXOAuthStart(env, linkTraderId);
      return new Response(null, { status: 302, headers: { Location: authorizeUrl, "Set-Cookie": cookieHeader } });
    }

    if (req.method === "GET" && path === "/auth/x/callback") {
      const res = await completeXOAuthCallback(req, env);
      if (!res.ok || !res.xUserId || !res.username) {
        return html(res.error || "Could not sign in with X.", 400, { "Set-Cookie": clearXOAuthCookie() });
      }

      const xIdHash = await hashXId(res.xUserId, env);
      const existingByX = await env.DB.prepare("SELECT * FROM traders WHERE x_id_hash = ?")
        .bind(xIdHash)
        .first<TraderRow>();

      let traderId: string;
      let finalHandle: string;
      let redirectPath: string;

      if (res.linkTraderId) {
        if (existingByX && existingByX.id !== res.linkTraderId) {
          return html("This X account is already linked to another walloftrade wall.", 409, {
            "Set-Cookie": clearXOAuthCookie(),
          });
        }
        const current = await env.DB.prepare("SELECT * FROM traders WHERE id = ?")
          .bind(res.linkTraderId)
          .first<TraderRow>();
        if (!current) {
          return html("Account not found.", 404, { "Set-Cookie": clearXOAuthCookie() });
        }
        finalHandle = await claimOrReclaimXHandle(res.username, current.id, env);
        await env.DB.prepare("UPDATE traders SET x_id_hash = ?, handle = ? WHERE id = ?")
          .bind(xIdHash, finalHandle, current.id)
          .run();
        traderId = current.id;
        redirectPath = `/@${finalHandle}`;
      } else if (existingByX) {
        traderId = existingByX.id;
        finalHandle = existingByX.handle;
        if (existingByX.handle !== res.username) {
          finalHandle = await claimOrReclaimXHandle(res.username, existingByX.id, env);
          if (finalHandle !== existingByX.handle) {
            await env.DB.prepare("UPDATE traders SET handle = ? WHERE id = ?")
              .bind(finalHandle, existingByX.id)
              .run();
          }
        }
        redirectPath = `/@${finalHandle}`;
      } else {
        traderId = crypto.randomUUID();
        finalHandle = await claimOrReclaimXHandle(res.username, traderId, env);
        const now = Math.floor(Date.now() / 1000);
        await env.DB.prepare(
          "INSERT INTO traders (id, handle, email_hash, x_id_hash, plan, visibility, created_at) VALUES (?, ?, ?, ?, 'free', 'public', ?)"
        )
          .bind(traderId, finalHandle, `x:${xIdHash}`, xIdHash, now)
          .run();
        redirectPath = "/verify";
      }

      const sessionToken = await createSignedToken(
        { sub: traderId, handle: finalHandle, kind: "session" },
        60 * 60 * 24 * 30,
        env
      );
      const headers = new Headers({ Location: redirectPath });
      headers.append("Set-Cookie", clearXOAuthCookie());
      headers.append("Set-Cookie", sessionCookieHeader(sessionToken));
      return new Response(null, { status: 302, headers });
    }

    // 2. Guided 3-Step Verify Page (Owner-only)
    if (req.method === "GET" && path === "/verify") {
      const session = await getSession(req, env);
      if (!session) {
        return new Response(null, { status: 302, headers: { Location: "/signin" } });
      }
      const trader = await env.DB.prepare("SELECT * FROM traders WHERE id = ?").bind(session.sub).first<TraderRow>();
      if (!trader) {
        return new Response(null, { status: 302, headers: { Location: "/start" } });
      }
      return html(renderVerifyPageHtml(trader));
    }

    // 3. Register new trader — sends verification magic link first (prevents squatting / pre-hijacking)
    if (req.method === "POST" && path === "/api/traders") {
      const body = (await req.json()) as { handle?: string; email?: string };
      const handle = (body.handle || "").replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_]/g, "");
      const email = (body.email || "").trim().toLowerCase();
      if (handle.length < 2 || handle.length > 24 || !email.includes("@")) {
        return json({ error: "Enter a valid handle (2–24 chars) and email." }, 400);
      }
      if (RESERVED_HANDLES.has(handle)) {
        return json({ error: "That handle is reserved. Please pick another." }, 400);
      }

      const emailHash = await hashEmail(email, env);
      const existing = await env.DB.prepare(
        "SELECT id FROM traders WHERE handle = ? OR email_hash = ? LIMIT 1"
      )
        .bind(handle, emailHash)
        .first<{ id: string }>();
      if (existing) {
        return json({ error: "Handle or email already registered. Try Sign in." }, 409);
      }

      const id = crypto.randomUUID();
      const sent = await sendMagicLinkEmail(email, handle, id, env, { isSignup: true, emailHash });
      return json({ ok: true, ...sent }, 200);
    }

    // 4. Returning Trader Magic Link Auth
    if (req.method === "POST" && path === "/api/auth/magic") {
      const body = (await req.json()) as { email?: string };
      const email = (body.email || "").trim().toLowerCase();
      if (!email.includes("@")) return json({ error: "Invalid email." }, 400);

      const emailHash = await hashEmail(email, env);
      const trader = await env.DB.prepare("SELECT id, handle FROM traders WHERE email_hash = ?")
        .bind(emailHash)
        .first<{ id: string; handle: string }>();
      if (!trader) return json({ error: "No wall found for this email. Create a wall first." }, 404);

      const sent = await sendMagicLinkEmail(email, trader.handle, trader.id, env);
      return json({ ok: true, ...sent });
    }

    // 4b. Link Payout Email for X-signed-up traders (needed for DKIM .eml receipts)
    if (req.method === "POST" && path === "/api/auth/link-email") {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);
      const body = (await req.json()) as { email?: string };
      const email = (body.email || "").trim().toLowerCase();
      if (!email.includes("@")) return json({ error: "Enter a valid email address." }, 400);

      const emailHash = await hashEmail(email, env);
      const taken = await env.DB.prepare("SELECT id FROM traders WHERE email_hash = ? AND id != ?")
        .bind(emailHash, session.sub)
        .first<{ id: string }>();
      if (taken) return json({ error: "That email is already linked to another wall." }, 409);

      const sent = await sendMagicLinkEmail(email, session.handle, session.sub, env, {
        isLinkEmail: true,
        emailHash,
      });
      return json({ ok: true, ...sent });
    }

    if (req.method === "GET" && path === "/auth/mcp-approve") {
      return renderMcpApprovePage(env, url.searchParams.get("token") || "");
    }
    if (req.method === "POST" && path === "/auth/mcp-approve") {
      const form = await req.formData();
      const token = String(form.get("token") || "");
      const decision = String(form.get("decision") || "");
      return handleMcpApproveAction(env, token, decision);
    }

    if (req.method === "GET" && path === "/auth/verify") {
      const verified = await verifySignedToken(
        url.searchParams.get("token") || "",
        ["magic", "signup", "link_email"],
        env
      );
      if (!verified) return html("Magic link expired or invalid.", 401);

      let redirectPath = `/@${verified.handle}`;
      if (verified.kind === "signup") {
        if (!verified.emailHash) return html("Invalid signup link.", 400);
        const now = Math.floor(Date.now() / 1000);
        try {
          await env.DB.prepare(
            "INSERT INTO traders (id, handle, email_hash, plan, visibility, created_at) VALUES (?, ?, ?, 'free', 'public', ?)"
          )
            .bind(verified.sub, verified.handle, verified.emailHash, now)
            .run();
        } catch {
          const same = await env.DB.prepare("SELECT id FROM traders WHERE id = ? AND email_hash = ?")
            .bind(verified.sub, verified.emailHash)
            .first<{ id: string }>();
          if (!same) {
            return html("This handle or email was already registered. Please sign in.", 409);
          }
        }
        redirectPath = "/verify";
      } else if (verified.kind === "link_email") {
        if (!verified.emailHash) return html("Invalid email confirmation link.", 400);
        try {
          await env.DB.prepare("UPDATE traders SET email_hash = ? WHERE id = ?")
            .bind(verified.emailHash, verified.sub)
            .run();
        } catch {
          return html("That email is already linked to another wall.", 409);
        }
        redirectPath = "/verify";
      }

      const sessionToken = await createSignedToken(
        { sub: verified.sub, handle: verified.handle, kind: "session" },
        60 * 60 * 24 * 30,
        env
      );
      return new Response(null, {
        status: 302,
        headers: { Location: redirectPath, "Set-Cookie": sessionCookieHeader(sessionToken) },
      });
    }

    if (req.method === "POST" && path === "/auth/logout") {
      return new Response(null, {
        status: 303,
        headers: { Location: "/", "Set-Cookie": sessionCookieHeader("", true) },
      });
    }

    // 5. Zero-Storage Wallet Ownership Sign (stores only wallet_hash + redacted mask)
    if (req.method === "POST" && path === "/api/wallet/nonce") {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);

      const nonce = shortId("", 12);
      const nonceToken = await createSignedToken(
        { sub: session.sub, handle: session.handle, kind: "wallet_nonce", nonce },
        60 * 3,
        env
      );
      const message = buildWalletSignMessage(session.handle, nonce);
      return json({ ok: true, nonceToken, message });
    }

    if (req.method === "POST" && path === "/api/wallet/verify") {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);

      const { address, signature, nonceToken } = (await req.json()) as {
        address?: string;
        signature?: string;
        nonceToken?: string;
      };
      const verifiedNonce = await verifySignedToken(nonceToken || "", "wallet_nonce", env);
      if (!verifiedNonce || verifiedNonce.sub !== session.sub || !verifiedNonce.nonce) {
        return json({ error: "Signature challenge expired. Please try again." }, 400);
      }

      const check = await verifyWalletOwnership(
        address || "",
        signature || "",
        session.handle,
        verifiedNonce.nonce,
        env
      );
      if (!check.ok || !check.walletHash || !check.walletMask) {
        return json({ error: check.error || "Wallet verification failed." }, 400);
      }

      await env.DB.prepare("UPDATE traders SET wallet_hash = ?, wallet_mask = ? WHERE id = ?")
        .bind(check.walletHash, check.walletMask, session.sub)
        .run();

      return json({ ok: true, walletMask: check.walletMask });
    }

    // 5b. Billing endpoints (disabled — all features are free)
    if (req.method === "POST" && (path === "/api/billing/checkout" || path === "/api/billing/portal")) {
      return json({ ok: false, error: "Subscriptions are disabled — all WallOfTrade features are free." }, 410);
    }

    // 6. Public / Private Wall Visibility Toggle
    if (req.method === "POST" && path === "/api/visibility") {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);

      const { visibility } = (await req.json()) as { visibility?: "public" | "private" };
      if (visibility !== "public" && visibility !== "private") return json({ error: "Invalid visibility." }, 400);

      const trader = await env.DB.prepare("SELECT * FROM traders WHERE id = ?").bind(session.sub).first<TraderRow>();
      if (!trader) return json({ error: "Trader not found." }, 404);

      await env.DB.prepare("UPDATE traders SET visibility = ? WHERE id = ?").bind(visibility, trader.id).run();
      return json({ ok: true, visibility });
    }

    // 7. Create / Revoke Expiring Private Invite Links
    if (req.method === "POST" && path === "/api/invites") {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);

      const trader = await env.DB.prepare("SELECT * FROM traders WHERE id = ?").bind(session.sub).first<TraderRow>();
      if (!trader) return json({ error: "Trader not found." }, 404);

      const { preset } = (await req.json()) as { preset?: "24h" | "7d" | "1view" };
      const now = Math.floor(Date.now() / 1000);
      const config =
        preset === "7d"
          ? { label: "7d Pass", ttl: 60 * 60 * 24 * 7, maxViews: null }
          : preset === "1view"
          ? { label: "1-View Pass", ttl: 60 * 60 * 24 * 7, maxViews: 1 }
          : { label: "24h Pass", ttl: 60 * 60 * 24, maxViews: null };

      const id = crypto.randomUUID();
      const token = shortId("", 16);
      await env.DB.prepare(
        "INSERT INTO invite_links (id, trader_id, token, label, max_views, views, expires_at, created_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)"
      )
        .bind(id, session.sub, token, config.label, config.maxViews, now + config.ttl, now)
        .run();

      return json({ ok: true, id, token, url: `${env.APP_URL.replace(/\/$/, "")}/@${session.handle}?key=${token}` }, 201);
    }

    if (req.method === "DELETE" && path.startsWith("/api/invites/")) {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);
      const id = path.slice("/api/invites/".length);
      await env.DB.prepare("DELETE FROM invite_links WHERE id = ? AND trader_id = ?").bind(id, session.sub).run();
      return json({ ok: true });
    }

    // 7b. Prop-Firm Discount / Affiliate Promo Codes (Create / Delete)
    if (req.method === "POST" && path === "/api/promo-codes") {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);

      const body = (await req.json()) as { firm?: string; code?: string; discount?: string; url?: string };
      const firm = (body.firm || "").trim().slice(0, 32);
      const code = (body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 24);
      const discount = (body.discount || "").trim().slice(0, 28) || null;
      let promoUrl: string | null = (body.url || "").trim().slice(0, 256) || null;

      if (firm.length < 2) return json({ error: "Enter a prop firm name." }, 400);
      if (code.length < 2) return json({ error: "Enter a valid code (letters, numbers, _ or -)." }, 400);
      if (promoUrl) {
        try {
          const parsed = new URL(promoUrl);
          if (parsed.protocol !== "https:") {
            return json({ error: "Affiliate link must start with https://." }, 400);
          }
          promoUrl = parsed.toString();
        } catch {
          return json({ error: "Enter a valid https:// URL." }, 400);
        }
      }

      const countRow = await env.DB.prepare("SELECT COUNT(*) AS cnt FROM promo_codes WHERE trader_id = ?")
        .bind(session.sub)
        .first<{ cnt: number }>();
      if (Number(countRow?.cnt || 0) >= 6) {
        return json({ error: "You can add up to 6 discount codes." }, 400);
      }

      const id = crypto.randomUUID();
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare(
        "INSERT INTO promo_codes (id, trader_id, firm, code, discount, url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
        .bind(id, session.sub, firm, code, discount, promoUrl, now)
        .run();

      return json({ ok: true, id }, 201);
    }

    if (req.method === "DELETE" && path.startsWith("/api/promo-codes/")) {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);
      const id = path.slice("/api/promo-codes/".length);
      await env.DB.prepare("DELETE FROM promo_codes WHERE id = ? AND trader_id = ?").bind(id, session.sub).run();
      return json({ ok: true });
    }

    // 8. Preview Arbitrum / Base Tx (Step 2: Found Payout — read-only, saves nothing)
    if (req.method === "POST" && path === "/api/verify/tx/preview") {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);

      const trader = await env.DB.prepare("SELECT * FROM traders WHERE id = ?").bind(session.sub).first<TraderRow>();
      if (!trader) return json({ error: "Trader not found." }, 404);

      const { txHash, firm } = (await req.json()) as { txHash?: string; firm?: string };
      const result = await verifyOnChainTx(txHash || "", firm || "Tradeify", trader.wallet_hash, env);
      if (!result.ok) return json({ error: result.error || "Could not verify transaction." }, 400);

      return json({
        ok: true,
        firm: result.firm,
        amountCents: result.amountCents,
        label: result.label,
        network: result.network,
        tokenSymbol: result.tokenSymbol,
      });
    }

    // 9. Publish Verified DKIM .eml or On-Chain Arbitrum / Base Tx
    if (req.method === "POST" && (path === "/api/verify/eml" || path === "/api/verify/tx")) {
      const session = await getSession(req, env);
      if (!session) return json({ error: "Sign in required." }, 401);

      const trader = await env.DB.prepare("SELECT * FROM traders WHERE id = ?").bind(session.sub).first<TraderRow>();
      if (!trader) return json({ error: "Trader not found." }, 404);

      let result;
      if (path === "/api/verify/eml") {
        if (!isEmailLinked(trader)) {
          return json({ error: "Confirm your payout email first so we can verify the email recipient matches your wall." }, 400);
        }
        const contentLen = Number(req.headers.get("Content-Length") || 0);
        if (contentLen > MAX_EML_BYTES) {
          return json({ error: "Email file is too large (max 2 MB)." }, 413);
        }
        const rawEml = await req.text();
        if (rawEml.length > MAX_EML_BYTES) {
          return json({ error: "Email file is too large (max 2 MB)." }, 413);
        }
        const selectedFirm = url.searchParams.get("firm") || "";
        result = await verifyDkimEml(rawEml, trader.email_hash, selectedFirm, env);
      } else {
        const { txHash, firm } = (await req.json()) as { txHash?: string; firm?: string };
        result = await verifyOnChainTx(txHash || "", firm || "Tradeify", trader.wallet_hash, env);
      }

      if (!result.ok || !result.proofHash || !result.amountCents || !result.tier || !result.firm || !result.label) {
        return json({ error: result.error || "Verification failed." }, 400);
      }

      const payout: PayoutRow = {
        id: shortId("wot", 10),
        trader_id: trader.id,
        firm: result.firm,
        amount_cents: result.amountCents,
        tier: result.tier,
        label: result.label,
        proof_hash: result.proofHash,
        trail_json: JSON.stringify(result.trail || []),
        r2_card_key: null,
        verified_at: Math.floor(Date.now() / 1000),
      };

      payout.r2_card_key = await generateAndCacheCard(payout, trader.handle, 0, 0, env);

      try {
        await env.DB.prepare(
          `INSERT INTO payouts (id, trader_id, firm, amount_cents, tier, label, proof_hash, trail_json, r2_card_key, verified_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            payout.id, payout.trader_id, payout.firm, payout.amount_cents, payout.tier,
            payout.label, payout.proof_hash, payout.trail_json, payout.r2_card_key, payout.verified_at
          )
          .run();
      } catch {
        return json({ error: "This payout proof was already submitted (anti-replay)." }, 409);
      }

      return json({ ok: true, id: payout.id });
    }

    // 10. Serve cached OG Card from R2 (enforces private wall access control & regenerates if invalidated)
    if (req.method === "GET" && path.startsWith("/og/") && path.endsWith(".svg")) {
      const payoutId = path.slice(4, -4);
      const payout = await env.DB.prepare("SELECT * FROM payouts WHERE id = ?").bind(payoutId).first<PayoutRow>();
      if (!payout) return new Response("Not found", { status: 404 });

      const owner = await env.DB.prepare("SELECT id AS trader_id, handle, visibility FROM traders WHERE id = ?")
        .bind(payout.trader_id)
        .first<{ trader_id: string; handle: string; visibility: "public" | "private" }>();
      if (!owner) return new Response("Not found", { status: 404 });

      const isPrivate = owner.visibility === "private";
      if (isPrivate) {
        const session = await getSession(req, env);
        const isOwner = session?.sub === owner.trader_id;
        const key = url.searchParams.get("key") || "";
        const allowed = isOwner || (await checkInvitePass(owner.trader_id, key, env, false));
        if (!allowed) return new Response("Forbidden", { status: 403 });
      }

      if (!payout.r2_card_key) {
        const newKey = await generateAndCacheCard(payout, owner.handle, 0, 0, env);
        await env.DB.prepare("UPDATE payouts SET r2_card_key = ? WHERE id = ?").bind(newKey, payout.id).run();
      }

      const obj = await env.BUCKET.get(`cards/${payoutId}.svg`);
      if (!obj) return new Response("Not found", { status: 404 });
      return new Response(obj.body, {
        headers: {
          "Content-Type": "image/svg+xml",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": isPrivate ? "private, no-store" : "public, max-age=31536000, immutable",
        },
      });
    }

    // 11. Shareable Proof Page (/p/:id) + Post-Verify Celebration (/p/:id?new=1)
    if (req.method === "GET" && path.startsWith("/p/")) {
      const payout = await env.DB.prepare("SELECT * FROM payouts WHERE id = ?").bind(path.slice(3)).first<PayoutRow>();
      if (!payout) return html("Proof not found.", 404);

      const trader = await env.DB.prepare("SELECT id, handle, visibility, x_id_hash FROM traders WHERE id = ?")
        .bind(payout.trader_id)
        .first<{ id: string; handle: string; visibility: "public" | "private"; x_id_hash: string | null }>();
      if (!trader) return html("Proof not found.", 404);

      const isPrivate = trader.visibility === "private";
      const xVerified = Boolean(trader.x_id_hash);
      const key = url.searchParams.get("key") || "";
      if (isPrivate) {
        const session = await getSession(req, env);
        const isOwner = session?.sub === trader.id;
        const allowed = isOwner || (await checkInvitePass(trader.id, key, env, false));
        if (!allowed) {
          return html(renderPrivateLockedHtml(trader.handle), 403, { "X-Robots-Tag": "noindex, nofollow" });
        }
      }

      const promos = (
        await env.DB.prepare("SELECT * FROM promo_codes WHERE trader_id = ? ORDER BY created_at DESC")
          .bind(trader.id)
          .all<PromoCodeRow>()
      ).results;

      if (url.searchParams.get("new") === "1") {
        return html(
          renderProofLiveHtml(payout, trader.handle, xVerified, env.APP_URL, promos),
          200,
          isPrivate ? { "X-Robots-Tag": "noindex, nofollow" } : {}
        );
      }

      return html(
        renderProofPageHtml(payout, trader.handle, xVerified, env.APP_URL, isPrivate, key || undefined, promos),
        200,
        isPrivate ? { "X-Robots-Tag": "noindex, nofollow" } : {}
      );
    }

    // 11b. Read-Only PnL Calendar Viewer (/pnl/<share_id>)
    if (req.method === "GET" && path.startsWith("/pnl/") && path.length > 5) {
      let shareId = "";
      try {
        shareId = decodeURIComponent(path.slice(5)).trim().toLowerCase();
      } catch {
        return html("Not found", 404, { "X-Robots-Tag": "noindex, nofollow" });
      }
      if (!/^[a-z0-9]{6,32}$/.test(shareId)) {
        return html("Not found", 404, { "X-Robots-Tag": "noindex, nofollow" });
      }
      const data = await getPublicPnlByShareId(env, shareId);
      if (!data) {
        return html("Not found", 404, { "X-Robots-Tag": "noindex, nofollow" });
      }
      const session = await getSession(req, env);
      const isOwner = Boolean(session && session.sub === data.traderId);
      const pnlHeaders: Record<string, string> = {
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "private, no-store",
      };

      if (data.visibility === "private" && !isOwner) {
        return html(renderPnlPrivateHtml(), 403, pnlHeaders);
      }
      if (data.visibility === "members" && !session) {
        return html(renderPnlGateHtml(data.shareId, "members", data.title), 200, pnlHeaders);
      }

      const initialAccountId = url.searchParams.get("a") || undefined;
      const initialMonth = url.searchParams.get("m") || undefined;
      const initialStage = url.searchParams.get("s") || undefined;

      if (data.visibility === "view_once" && !session) {
        const cookieHeader = req.headers.get("Cookie") || "";
        const cookieName = `wot_pnl_seen_${data.shareId}`;
        const seen = cookieHeader
          .split(";")
          .some((part) => part.trim() === `${cookieName}=1`);
        if (seen) {
          return html(renderPnlGateHtml(data.shareId, "view_once", data.title), 200, pnlHeaders);
        }
        return html(
          renderPublicPnlHtml(data, {
            appUrl: env.APP_URL,
            isOwner: false,
            isSignedIn: false,
            viewOnceFirstVisit: true,
            initialAccountId,
            initialMonth,
            initialStage,
          }),
          200,
          {
            ...pnlHeaders,
            "Set-Cookie": `${cookieName}=1; Path=/pnl/${data.shareId}; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`,
          }
        );
      }

      return html(
        renderPublicPnlHtml(data, {
          appUrl: env.APP_URL,
          isOwner,
          isSignedIn: Boolean(session),
          initialAccountId,
          initialMonth,
          initialStage,
        }),
        200,
        pnlHeaders
      );
    }

    // 12. Public / Private Trader Wall (/@handle)
    if (req.method === "GET" && path.startsWith("/@")) {
      const handle = path.slice(2).toLowerCase();
      const trader = await env.DB.prepare("SELECT * FROM traders WHERE handle = ?").bind(handle).first<TraderRow>();
      if (!trader) return html("Trader wall not found.", 404);

      const session = await getSession(req, env);
      const isOwner = session?.sub === trader.id;
      let viaInvite = false;
      const key = url.searchParams.get("key") || "";

      if (trader.visibility === "private" && !isOwner) {
        const allowed = await checkInvitePass(trader.id, key, env, true);
        if (!allowed) {
          return html(renderPrivateLockedHtml(trader.handle), 403, { "X-Robots-Tag": "noindex, nofollow" });
        }
        viaInvite = true;
      }

      const [payoutsRes, promosRes, activity, topPublicRank] = await Promise.all([
        env.DB.prepare("SELECT * FROM payouts WHERE trader_id = ? ORDER BY verified_at DESC")
          .bind(trader.id)
          .all<PayoutRow>(),
        env.DB.prepare("SELECT * FROM promo_codes WHERE trader_id = ? ORDER BY created_at DESC")
          .bind(trader.id)
          .all<PromoCodeRow>(),
        getTraderActivityHeatmap(env, trader.id, isOwner),
        getTraderTopPublicRank(env, trader.id),
      ]);
      const payouts = payoutsRes.results;
      const promos = promosRes.results;
      const invites = isOwner
        ? (
            await env.DB.prepare(
              "SELECT * FROM invite_links WHERE trader_id = ? AND expires_at > ? ORDER BY created_at DESC"
            )
              .bind(trader.id, Math.floor(Date.now() / 1000))
              .all<InviteLinkRow>()
          ).results
        : [];

      const canUseJournal = isOwner;
      return html(
        renderProfileHtml(
          trader,
          payouts,
          isOwner,
          invites,
          env.APP_URL,
          viaInvite,
          viaInvite ? key : undefined,
          promos,
          canUseJournal,
          activity,
          topPublicRank
        ),
        200,
        trader.visibility === "private" ? { "X-Robots-Tag": "noindex, nofollow" } : {}
      );
    }

    return new Response("Not found", { status: 404 });
  },
};
