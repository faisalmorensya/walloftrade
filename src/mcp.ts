import { Env, PayoutRow, TraderRow } from "./types";
import { isEmailLinked } from "./auth";
import {
  authenticateApiToken,
  ExtensionFillInput,
  getActiveJournalSession,
  getJournalBootstrap,
  ingestExtensionFills,
  startJournalSession,
  stopJournalSession,
  TradeStage,
  upsertJournalAccount,
} from "./journal";
import { pollMcpRegistration, startMcpRegistration } from "./mcp_auth";
import { generateAndCacheCard } from "./ui";
import { verifyDkimEml, verifyOnChainTx } from "./verify";

const MCP_PROTOCOL_VERSION = "2025-03-26";
const MAX_EML_BYTES = 2 * 1024 * 1024;

function shortPayoutId(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return "wot-" + [...bytes].map((b) => chars[b % chars.length]).join("");
}

const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const TOOLS = [
  {
    name: "wot_list_accounts",
    description:
      "List the trader's WallOfTrade journal accounts (id, firm, label, platform, stage). Call this first to find the target accountId for logging fills.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "wot_get_account_summary",
    description:
      "Read full performance metrics, goals, drawdown limits, and rank + coaching breakdown (why this rank and how to reach the next tier) for one account or all accounts. Supports optional month (YYYY-MM), fromDate/toDate (YYYY-MM-DD), and stage filters.",
    inputSchema: {
      type: "object",
      properties: {
        accountId: { type: "string", description: "Optional account ID from wot_list_accounts; omit to return summaries for all accounts." },
        month: { type: "string", description: "Optional YYYY-MM month filter (e.g. 2026-12)." },
        fromDate: { type: "string", description: "Optional inclusive start date (YYYY-MM-DD, UTC-5)." },
        toDate: { type: "string", description: "Optional inclusive end date (YYYY-MM-DD, UTC-5)." },
        stage: { type: "string", enum: ["eval", "funded", "live"], description: "Optional stage filter." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "wot_get_daily_entries",
    description:
      "Read daily trading journal entries (UTC-5 tradeDate, net PnL, stage PnL, fill counts, hours, breaches, moods, and BPM logs) newest first.",
    inputSchema: {
      type: "object",
      properties: {
        accountId: { type: "string", description: "Optional account ID; omit to include entries across all accounts." },
        month: { type: "string", description: "Optional YYYY-MM month filter." },
        fromDate: { type: "string", description: "Optional inclusive start date (YYYY-MM-DD)." },
        toDate: { type: "string", description: "Optional inclusive end date (YYYY-MM-DD)." },
        stage: { type: "string", enum: ["eval", "funded", "live"], description: "Optional stage filter." },
        limit: { type: "number", description: "Max daily entries to return (default 60, max 365)." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "wot_get_fills",
    description:
      "Read individual closed trade fills (tradeDate, fillTimeUtc5, symbol, pnl in USD, stage, source) newest first.",
    inputSchema: {
      type: "object",
      properties: {
        accountId: { type: "string", description: "Optional account ID." },
        month: { type: "string", description: "Optional YYYY-MM month filter." },
        fromDate: { type: "string", description: "Optional inclusive start date (YYYY-MM-DD)." },
        toDate: { type: "string", description: "Optional inclusive end date (YYYY-MM-DD)." },
        symbol: { type: "string", description: "Optional exact or prefix symbol filter (e.g. MNQ, BTC-PERP)." },
        stage: { type: "string", enum: ["eval", "funded", "live"], description: "Optional stage filter." },
        limit: { type: "number", description: "Max fills to return (default 100, max 500)." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "wot_get_sessions",
    description:
      "Read historical trading sessions (start/end UTC-5, hours, status, mood logs, and heart-rate BPM logs) newest first.",
    inputSchema: {
      type: "object",
      properties: {
        fromDate: { type: "string", description: "Optional inclusive start date (YYYY-MM-DD)." },
        toDate: { type: "string", description: "Optional inclusive end date (YYYY-MM-DD)." },
        limit: { type: "number", description: "Max sessions to return (default 50, max 200)." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "wot_upsert_account",
    description:
      "Create a new WallOfTrade journal account (omit id) or update an existing one (pass id). Use platform 'other' for MyFundedPerps or any broker other than tradovate/vest_markets.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Optional existing account ID to update; omit to create a new account." },
        firm: { type: "string", description: "Prop firm or broker name (e.g. MyFundedPerps, MFFU, Tradeify)." },
        label: { type: "string", description: "Account label (e.g. Select 2.5K, 50K Perps)." },
        platform: {
          type: "string",
          enum: ["tradovate", "vest_markets", "other"],
          description: "Platform type. Use 'other' for MyFundedPerps.",
        },
        stage: {
          type: "string",
          enum: ["eval", "funded", "live", "blown"],
          description: "Account stage (default: eval).",
        },
        sizeUsd: { type: "number", description: "Account size in USD (e.g. 5000, 10000, 25000, 50000, 100000, 150000)." },
        dailyMaxLoss: { type: "number", description: "Daily max loss limit in USD (e.g. 125, 300, 600)." },
        stageGoals: {
          type: "object",
          description: "Optional profit goals in USD per stage.",
          properties: {
            eval: { type: "number" },
            funded: { type: "number" },
            live: { type: "number" },
          },
          additionalProperties: false,
        },
        stageConsistency: {
          type: "object",
          description: "Optional consistency rule % (1-99, or null to clear) per stage.",
          properties: {
            eval: { type: ["number", "null"] },
            funded: { type: ["number", "null"] },
            live: { type: ["number", "null"] },
          },
          additionalProperties: false,
        },
        stageMaxDrawdown: {
          type: "object",
          description: "Optional max drawdown limit in USD (or null to clear) per stage.",
          properties: {
            eval: { type: ["number", "null"] },
            funded: { type: ["number", "null"] },
            live: { type: ["number", "null"] },
          },
          additionalProperties: false,
        },
      },
      required: ["firm", "label"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, idempotentHint: false },
  },
  {
    name: "wot_get_session",
    description: "Check whether the trader currently has a live trading session on WallOfTrade.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "wot_start_session",
    description: "Start a live trading session on WallOfTrade (syncs immediately to /journal).",
    inputSchema: {
      type: "object",
      properties: {
        startMood: {
          type: "string",
          description: "Optional mood ID (focused, calm, anxious, tilted). Defaults to focused.",
        },
        startBpm: {
          type: "number",
          description: "Optional starting heart rate BPM (30-240).",
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, idempotentHint: false },
  },
  {
    name: "wot_log_fills",
    description:
      "Insert closed/realized trade fills into a WallOfTrade journal account. Deduplicated safely via UNIQUE(account_id, fill_hash). Always pass externalId and exact fee when available.",
    inputSchema: {
      type: "object",
      properties: {
        accountId: {
          type: "string",
          description: "Target WallOfTrade journal account ID from wot_list_accounts.",
        },
        source: {
          type: "string",
          description: "Source broker/exchange/platform slug (e.g. myfundedperps, hyperliquid, binance, tradingview, vest_markets, mcp).",
        },
        stage: {
          type: "string",
          enum: ["eval", "funded", "live"],
          description: "Optional override for account stage.",
        },
        fills: {
          type: "array",
          minItems: 1,
          maxItems: 200,
          items: {
            type: "object",
            properties: {
              externalId: { type: "string", description: "Unique fill ID from source platform." },
              symbol: { type: "string", description: "Ticker/contract (e.g. BTC-PERP, MNQH7)." },
              pnl: { type: "number", description: "Realized gross PnL in USD (negative for loss)." },
              fee: { type: "number", description: "Exact commission/fee in USD (positive number)." },
              qty: { type: "number", description: "Closed contract/position quantity." },
              side: { type: "string", description: "Trade side (Long or Short)." },
              closedAt: {
                type: ["string", "number"],
                description: "ISO 8601 UTC timestamp string or Unix ms/s timestamp.",
              },
            },
            required: ["pnl"],
          },
        },
      },
      required: ["accountId", "fills"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, idempotentHint: true },
  },
  {
    name: "wot_stop_session",
    description: "Stop the trader's active live WallOfTrade session and finalize the UTC-5 trading day.",
    inputSchema: {
      type: "object",
      properties: {
        sessionId: {
          type: "string",
          description: "Active session ID from wot_start_session or wot_get_session.",
        },
        endMood: {
          type: "string",
          description: "Optional closing mood ID (focused, calm, anxious, tilted).",
        },
        endBpm: {
          type: "number",
          description: "Optional closing heart rate BPM (30-240).",
        },
      },
      required: ["sessionId"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, idempotentHint: false },
  },
  {
    name: "wot_register_start",
    description:
      "Unauthenticated onboarding: start registering a new WallOfTrade user account (or authorize a new MCP Sync Key for an existing email). Sends an email approval link with a human-readable userCode and returns a deviceCode to poll with wot_register_poll.",
    inputSchema: {
      type: "object",
      properties: {
        email: { type: "string", description: "User's email address to verify." },
        handle: {
          type: "string",
          description: "Desired WallOfTrade handle (2-24 chars, letters/numbers/_). Required for new accounts; ignored if email is already registered.",
        },
        clientName: {
          type: "string",
          description: "Friendly label for the Sync Key (e.g. Claude Desktop, Cursor).",
        },
      },
      required: ["email"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, idempotentHint: false },
  },
  {
    name: "wot_list_payouts",
    description:
      "List the trader's cryptographically verified payouts on WallOfTrade (id, firm, amountUsd, tier, label, verifiedAt, proofUrl) newest first.",
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "number", description: "Max payouts to return (default 50, max 200)." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true },
  },
  {
    name: "wot_verify_payout_tx",
    description:
      "Tier 1 payout verification: verify an Arbitrum One or Base USDC/USDT payout transaction on-chain against the trader's verified wallet and publish it to WallOfTrade (anti-replay protected). Set previewOnly=true to verify without saving.",
    inputSchema: {
      type: "object",
      properties: {
        txHash: { type: "string", description: "On-chain transaction hash (0x...) on Arbitrum One or Base." },
        firm: { type: "string", description: "Prop firm or payout source name (e.g. Tradeify, FTMO, Topstep, MyFundedFutures, Riseworks)." },
        previewOnly: { type: "boolean", description: "Optional: if true, verifies on-chain and returns detected amount/network without publishing." },
      },
      required: ["txHash", "firm"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, idempotentHint: true },
  },
  {
    name: "wot_verify_payout_eml",
    description:
      "Tier 2 payout verification: verify a raw DKIM-signed payout confirmation email (.eml) against the trader's linked email and publish it to WallOfTrade (anti-replay protected; raw email is discarded immediately after verification).",
    inputSchema: {
      type: "object",
      properties: {
        rawEml: { type: "string", description: "Raw RFC-5322 .eml email source (including DKIM-Signature headers, max 2 MB)." },
        firm: { type: "string", description: "Optional prop firm name hint (e.g. FTMO, Tradeify, Riseworks)." },
      },
      required: ["rawEml"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, idempotentHint: true },
  },
  {
    name: "wot_register_poll",
    description:
      "Unauthenticated onboarding: poll with the deviceCode returned by wot_register_start. Once the user clicks Approve in their email, returns the one-time Bearer Sync Key (wot_...) exactly once.",
    inputSchema: {
      type: "object",
      properties: {
        deviceCode: { type: "string", description: "The deviceCode returned by wot_register_start." },
      },
      required: ["deviceCode"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, idempotentHint: false },
  },
];

function mcpJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });
}

function rpcResult(id: string | number | null, result: unknown): Response {
  return mcpJson({ jsonrpc: "2.0", id, result });
}

function rpcError(id: string | number | null, code: number, message: string, status = 200): Response {
  return mcpJson({ jsonrpc: "2.0", id, error: { code, message } }, status);
}

function toolOk(data: unknown) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
    isError: false,
  };
}

function toolErr(message: string) {
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

export async function handleMcpRequest(req: Request, env: Env): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method === "GET") {
    return mcpJson({
      name: "walloftrade-mcp",
      version: "1.0.0",
      protocolVersion: MCP_PROTOCOL_VERSION,
      transport: "streamable-http",
      auth: "Authorization: Bearer wot_... (or onboard via wot_register_start + wot_register_poll / POST /api/mcp/register + POST /api/mcp/token)",
      tools: TOOLS.map((t) => t.name),
    });
  }

  if (req.method !== "POST") {
    return mcpJson({ error: "Method not allowed." }, 405);
  }

  let body: JsonRpcRequest;
  try {
    body = (await req.json()) as JsonRpcRequest;
  } catch {
    return rpcError(null, -32700, "Invalid JSON payload.", 400);
  }

  const id = body.id ?? null;
  const method = body.method || "";
  const params = (body.params && typeof body.params === "object" ? body.params : {}) as Record<string, unknown>;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (method === "initialize") {
    return rpcResult(id, {
      protocolVersion:
        typeof params.protocolVersion === "string" && params.protocolVersion
          ? params.protocolVersion
          : MCP_PROTOCOL_VERSION,
      capabilities: {
        tools: { listChanged: false },
      },
      serverInfo: {
        name: "walloftrade-mcp",
        version: "1.0.0",
      },
    });
  }

  if (method === "ping") {
    return rpcResult(id, {});
  }

  if (method === "tools/list") {
    return rpcResult(id, { tools: TOOLS });
  }

  if (method === "tools/call") {
    const toolName = String(params.name || "");
    const args = (params.arguments && typeof params.arguments === "object"
      ? params.arguments
      : {}) as Record<string, unknown>;

    try {
      // Unauthenticated device-code onboarding tools
      if (toolName === "wot_register_start") {
        const res = await startMcpRegistration(env, {
          email: typeof args.email === "string" ? args.email : undefined,
          handle: typeof args.handle === "string" ? args.handle : undefined,
          clientName: typeof args.clientName === "string" ? args.clientName : undefined,
        });
        return rpcResult(id, res.ok ? toolOk(res) : toolErr(res.error));
      }

      if (toolName === "wot_register_poll") {
        const res = await pollMcpRegistration(env, typeof args.deviceCode === "string" ? args.deviceCode : "");
        return rpcResult(id, res.ok ? toolOk(res) : toolErr(res.error));
      }

      const auth = await authenticateApiToken(env, req.headers.get("Authorization"));
      if (!auth) {
        return rpcError(
          id,
          -32001,
          "Invalid or missing Sync Key. Pass Authorization: Bearer wot_... or call wot_register_start to onboard.",
          401
        );
      }

      if (toolName === "wot_list_accounts") {
        const rows = await env.DB.prepare(
          "SELECT id, firm, label, platform, stage FROM journal_accounts WHERE trader_id = ? ORDER BY created_at DESC"
        )
          .bind(auth.traderId)
          .all<{ id: string; firm: string; label: string; platform: string; stage: string }>();
        return rpcResult(id, toolOk({ ok: true, handle: auth.handle, accounts: rows.results }));
      }

      if (toolName === "wot_get_account_summary") {
        const accountId = typeof args.accountId === "string" ? args.accountId.trim() : "";
        const month = typeof args.month === "string" && /^\d{4}-\d{2}$/.test(args.month.trim()) ? args.month.trim() : "";
        const fromDate = typeof args.fromDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.fromDate.trim()) ? args.fromDate.trim() : "";
        const toDate = typeof args.toDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.toDate.trim()) ? args.toDate.trim() : "";
        const stageFilter = typeof args.stage === "string" && (args.stage === "eval" || args.stage === "funded" || args.stage === "live")
          ? (args.stage as TradeStage)
          : null;

        const boot = await getJournalBootstrap(env, auth.traderId, false);
        const targetAccounts = accountId ? boot.accounts.filter((a) => a.id === accountId) : boot.accounts;
        if (accountId && targetAccounts.length === 0) {
          return rpcResult(id, toolErr(`Account not found: ${accountId}`));
        }

        const summaries = targetAccounts.map((a) => {
          let netPnl = 0;
          let grossDayWin = 0;
          let grossDayLoss = 0;
          let winDays = 0;
          let lossDays = 0;
          let breakevenDays = 0;
          let breachDays = 0;
          let grossFillWin = 0;
          let grossFillLoss = 0;
          let totalFills = 0;
          let winFills = 0;
          let lossFills = 0;
          let bestDay: { date: string; pnl: number } | null = null;
          let worstDay: { date: string; pnl: number } | null = null;

          for (const [dateStr, day] of Object.entries(a.days)) {
            if (month && !dateStr.startsWith(month + "-")) continue;
            if (fromDate && dateStr < fromDate) continue;
            if (toDate && dateStr > toDate) continue;

            const dayPnl = stageFilter ? day.stagePnl[stageFilter] : day.pnl;
            const dayFills = stageFilter ? day.fills.filter((f) => f.stage === stageFilter) : day.fills;
            if (dayPnl === null && dayFills.length === 0) continue;

            if (dayPnl !== null) {
              netPnl += dayPnl;
              if (dayPnl > 0) {
                winDays += 1;
                grossDayWin += dayPnl;
              } else if (dayPnl < 0) {
                lossDays += 1;
                grossDayLoss += Math.abs(dayPnl);
              } else {
                breakevenDays += 1;
              }
              if (!bestDay || dayPnl > bestDay.pnl) bestDay = { date: dateStr, pnl: Number(dayPnl.toFixed(2)) };
              if (!worstDay || dayPnl < worstDay.pnl) worstDay = { date: dateStr, pnl: Number(dayPnl.toFixed(2)) };
            }
            if (day.breaches.length > 0) breachDays += 1;
            for (const f of dayFills) {
              totalFills += 1;
              if (f.pnl > 0) {
                winFills += 1;
                grossFillWin += f.pnl;
              } else if (f.pnl < 0) {
                lossFills += 1;
                grossFillLoss += Math.abs(f.pnl);
              }
            }
          }

          const tradedDays = winDays + lossDays + breakevenDays;
          const winRatePct = winDays + lossDays > 0 ? Math.round((winDays / (winDays + lossDays)) * 100) : null;
          const dailyProfitFactor = grossDayLoss > 0 ? Number((grossDayWin / grossDayLoss).toFixed(2)) : grossDayWin > 0 ? 99 : null;
          const tradeProfitFactor = grossFillLoss > 0 ? Number((grossFillWin / grossFillLoss).toFixed(2)) : grossFillWin > 0 ? 99 : null;

          return {
            id: a.id,
            firm: a.firm,
            label: a.label,
            platform: a.platform,
            stage: a.stage,
            sizeUsd: a.sizeUsd,
            dailyMaxLoss: a.dailyMaxLoss,
            stageGoals: a.stageGoals,
            stageMaxDrawdown: a.stageMaxDrawdown,
            periodStats: {
              month: month || null,
              fromDate: fromDate || null,
              toDate: toDate || null,
              stage: stageFilter,
              netPnl: Number(netPnl.toFixed(2)),
              tradedDays,
              winDays,
              lossDays,
              breakevenDays,
              winRatePct,
              dailyProfitFactor,
              tradeProfitFactor,
              totalFills,
              winFills,
              lossFills,
              breachDays,
              bestDay,
              worstDay,
            },
            rank: a.rank,
          };
        });

        return rpcResult(id, toolOk({ ok: true, handle: auth.handle, todayUtc5: boot.todayUtc5, accounts: summaries }));
      }

      if (toolName === "wot_get_daily_entries") {
        const accountId = typeof args.accountId === "string" ? args.accountId.trim() : "";
        const month = typeof args.month === "string" && /^\d{4}-\d{2}$/.test(args.month.trim()) ? args.month.trim() : "";
        const fromDate = typeof args.fromDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.fromDate.trim()) ? args.fromDate.trim() : "";
        const toDate = typeof args.toDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.toDate.trim()) ? args.toDate.trim() : "";
        const stageFilter = typeof args.stage === "string" && (args.stage === "eval" || args.stage === "funded" || args.stage === "live")
          ? (args.stage as TradeStage)
          : null;
        const limit = Math.max(1, Math.min(365, Math.round(Number(args.limit) || 60)));

        const boot = await getJournalBootstrap(env, auth.traderId, false);
        const targetAccounts = accountId ? boot.accounts.filter((a) => a.id === accountId) : boot.accounts;
        if (accountId && targetAccounts.length === 0) {
          return rpcResult(id, toolErr(`Account not found: ${accountId}`));
        }

        const entries: Array<Record<string, unknown>> = [];
        for (const a of targetAccounts) {
          for (const [dateStr, day] of Object.entries(a.days)) {
            if (month && !dateStr.startsWith(month + "-")) continue;
            if (fromDate && dateStr < fromDate) continue;
            if (toDate && dateStr > toDate) continue;

            const dayPnl = stageFilter ? day.stagePnl[stageFilter] : day.pnl;
            const dayFills = stageFilter ? day.fills.filter((f) => f.stage === stageFilter) : day.fills;
            const daySessions = stageFilter ? day.sessions.filter((s) => s.stage === stageFilter) : day.sessions;
            if (dayPnl === null && dayFills.length === 0 && daySessions.length === 0) continue;

            const hours = Number(daySessions.reduce((acc, s) => acc + (Number(s.hrs) || 0), 0).toFixed(1));
            entries.push({
              accountId: a.id,
              accountLabel: `${a.firm} · ${a.label}`,
              tradeDate: dateStr,
              pnl: dayPnl,
              stagePnl: day.stagePnl,
              fillsCount: dayFills.length,
              winsCount: dayFills.filter((f) => f.pnl > 0).length,
              lossesCount: dayFills.filter((f) => f.pnl < 0).length,
              hours,
              breaches: day.breaches,
              sessions: daySessions.map((s) => ({
                id: s.id,
                stage: s.stage,
                startUtc5: s.start,
                endUtc5: s.end,
                hours: s.hrs,
                moodLog: s.moodLog,
                bpmLog: s.bpmLog,
              })),
            });
          }
        }

        entries.sort((x, y) => String(y.tradeDate).localeCompare(String(x.tradeDate)));
        return rpcResult(id, toolOk({
          ok: true,
          handle: auth.handle,
          total: entries.length,
          entries: entries.slice(0, limit),
        }));
      }

      if (toolName === "wot_get_fills") {
        const accountId = typeof args.accountId === "string" ? args.accountId.trim() : "";
        const month = typeof args.month === "string" && /^\d{4}-\d{2}$/.test(args.month.trim()) ? args.month.trim() : "";
        const fromDate = typeof args.fromDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.fromDate.trim()) ? args.fromDate.trim() : "";
        const toDate = typeof args.toDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.toDate.trim()) ? args.toDate.trim() : "";
        const symbol = typeof args.symbol === "string" ? args.symbol.trim().toUpperCase() : "";
        const stage = typeof args.stage === "string" && (args.stage === "eval" || args.stage === "funded" || args.stage === "live")
          ? args.stage
          : "";
        const limit = Math.max(1, Math.min(500, Math.round(Number(args.limit) || 100)));

        const whereParts = ["a.trader_id = ?"];
        const binds: unknown[] = [auth.traderId];
        if (accountId) { whereParts.push("f.account_id = ?"); binds.push(accountId); }
        if (month) { whereParts.push("f.trade_date LIKE ?"); binds.push(month + "-%"); }
        if (fromDate) { whereParts.push("f.trade_date >= ?"); binds.push(fromDate); }
        if (toDate) { whereParts.push("f.trade_date <= ?"); binds.push(toDate); }
        if (stage) { whereParts.push("f.stage = ?"); binds.push(stage); }
        if (symbol) { whereParts.push("UPPER(COALESCE(f.symbol, '')) LIKE ?"); binds.push(symbol + "%"); }
        binds.push(limit);

        const rows = await env.DB.prepare(
          `SELECT f.id, f.account_id, a.firm, a.label, f.trade_date, f.fill_time_utc5, f.fill_ts, f.stage, f.symbol, f.pnl_cents, f.source
           FROM journal_fills f
           JOIN journal_accounts a ON a.id = f.account_id
           WHERE ${whereParts.join(" AND ")}
           ORDER BY f.trade_date DESC, f.fill_ts DESC
           LIMIT ?`
        )
          .bind(...binds)
          .all<{
            id: string;
            account_id: string;
            firm: string;
            label: string;
            trade_date: string;
            fill_time_utc5: string;
            fill_ts: number;
            stage: string;
            symbol: string | null;
            pnl_cents: number;
            source: string;
          }>();

        const fills = rows.results.map((r) => ({
          id: r.id,
          accountId: r.account_id,
          accountLabel: `${r.firm} · ${r.label}`,
          tradeDate: r.trade_date,
          fillTimeUtc5: r.fill_time_utc5,
          fillTs: r.fill_ts,
          stage: r.stage,
          symbol: r.symbol,
          pnl: Number((r.pnl_cents / 100).toFixed(2)),
          source: r.source,
        }));
        return rpcResult(id, toolOk({ ok: true, handle: auth.handle, count: fills.length, fills }));
      }

      if (toolName === "wot_get_sessions") {
        const fromDate = typeof args.fromDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.fromDate.trim()) ? args.fromDate.trim() : "";
        const toDate = typeof args.toDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(args.toDate.trim()) ? args.toDate.trim() : "";
        const limit = Math.max(1, Math.min(200, Math.round(Number(args.limit) || 50)));

        const whereParts = ["(s.trader_id = ? OR s.account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))"];
        const binds: unknown[] = [auth.traderId, auth.traderId];
        if (fromDate) { whereParts.push("s.trade_date >= ?"); binds.push(fromDate); }
        if (toDate) { whereParts.push("s.trade_date <= ?"); binds.push(toDate); }
        binds.push(limit);

        const rows = await env.DB.prepare(
          `SELECT s.id, s.account_id, s.trade_date, s.stage, s.status, s.start_utc5, s.end_utc5, s.total_hours, s.mood_log_json, s.telemetry_json
           FROM journal_sessions s
           WHERE ${whereParts.join(" AND ")}
           ORDER BY s.trade_date DESC, s.started_at DESC
           LIMIT ?`
        )
          .bind(...binds)
          .all<{
            id: string;
            account_id: string;
            trade_date: string;
            stage: string;
            status: string;
            start_utc5: string;
            end_utc5: string | null;
            total_hours: number;
            mood_log_json: string;
            telemetry_json?: string | null;
          }>();

        const safeParse = (raw?: string | null) => {
          if (!raw) return [];
          try { return JSON.parse(raw); } catch { return []; }
        };
        const sessions = rows.results.map((s) => ({
          id: s.id,
          accountId: s.account_id,
          tradeDate: s.trade_date,
          stage: s.stage,
          status: s.status,
          startUtc5: s.start_utc5,
          endUtc5: s.end_utc5,
          totalHours: Number(Number(s.total_hours || 0).toFixed(1)),
          moodLog: safeParse(s.mood_log_json),
          bpmLog: safeParse(s.telemetry_json),
        }));
        return rpcResult(id, toolOk({ ok: true, handle: auth.handle, count: sessions.length, sessions }));
      }

      if (toolName === "wot_upsert_account") {
        const stageGoals =
          args.stageGoals && typeof args.stageGoals === "object"
            ? (args.stageGoals as { eval?: number; funded?: number; live?: number })
            : undefined;
        const stageConsistency =
          args.stageConsistency && typeof args.stageConsistency === "object"
            ? (args.stageConsistency as { eval?: number | null; funded?: number | null; live?: number | null })
            : undefined;
        const stageMaxDrawdown =
          args.stageMaxDrawdown && typeof args.stageMaxDrawdown === "object"
            ? (args.stageMaxDrawdown as { eval?: number | null; funded?: number | null; live?: number | null })
            : undefined;
        const res = await upsertJournalAccount(env, auth.traderId, {
          id: typeof args.id === "string" ? args.id : undefined,
          firm: typeof args.firm === "string" ? args.firm : undefined,
          label: typeof args.label === "string" ? args.label : undefined,
          platform: typeof args.platform === "string" ? args.platform : "other",
          stage: typeof args.stage === "string" ? args.stage : "eval",
          sizeUsd: typeof args.sizeUsd === "number" ? args.sizeUsd : undefined,
          dailyMaxLoss: typeof args.dailyMaxLoss === "number" ? args.dailyMaxLoss : undefined,
          stageGoals,
          stageConsistency,
          stageMaxDrawdown,
        });
        return rpcResult(id, res.ok ? toolOk(res) : toolErr(res.error || "Failed to save account."));
      }

      if (toolName === "wot_get_session") {
        const session = await getActiveJournalSession(env, auth.traderId);
        return rpcResult(id, toolOk({ ok: true, session }));
      }

      if (toolName === "wot_start_session") {
        const res = await startJournalSession(env, auth.traderId, {
          startMood: typeof args.startMood === "string" ? args.startMood : undefined,
          startBpm: typeof args.startBpm === "number" ? args.startBpm : undefined,
        });
        return rpcResult(id, res.ok ? toolOk(res) : toolErr(res.error || "Failed to start session."));
      }

      if (toolName === "wot_log_fills") {
        const res = await ingestExtensionFills(env, auth.traderId, {
          accountId: typeof args.accountId === "string" ? args.accountId : undefined,
          source: typeof args.source === "string" && args.source.trim() ? args.source : "mcp",
          stage: typeof args.stage === "string" ? args.stage : undefined,
          fills: Array.isArray(args.fills) ? (args.fills as ExtensionFillInput[]) : [],
        });
        return rpcResult(id, res.ok ? toolOk(res) : toolErr(res.error || "Failed to log fills."));
      }

      if (toolName === "wot_stop_session") {
        const sessionId = typeof args.sessionId === "string" ? args.sessionId.trim() : "";
        if (!sessionId) {
          return rpcResult(id, toolErr("sessionId is required."));
        }
        const res = await stopJournalSession(env, auth.traderId, sessionId, {
          endMood: typeof args.endMood === "string" ? args.endMood : undefined,
          endBpm: typeof args.endBpm === "number" ? args.endBpm : undefined,
        });
        return rpcResult(id, res.ok ? toolOk(res) : toolErr(res.error || "Failed to stop session."));
      }

      if (toolName === "wot_list_payouts") {
        const limit = Math.max(1, Math.min(200, Math.round(Number(args.limit) || 50)));
        const baseUrl = env.APP_URL.replace(/\/$/, "");
        const rows = await env.DB.prepare(
          `SELECT id, firm, amount_cents, tier, label, verified_at
           FROM payouts
           WHERE trader_id = ?
           ORDER BY verified_at DESC
           LIMIT ?`
        )
          .bind(auth.traderId, limit)
          .all<{ id: string; firm: string; amount_cents: number; tier: number; label: string; verified_at: number }>();
        const payouts = rows.results.map((r) => ({
          id: r.id,
          firm: r.firm,
          amountUsd: Number((r.amount_cents / 100).toFixed(2)),
          tier: r.tier,
          label: r.label,
          verifiedAt: r.verified_at,
          proofUrl: `${baseUrl}/p/${r.id}`,
        }));
        const totalUsd = Number(
          (rows.results.reduce((acc, r) => acc + Number(r.amount_cents || 0), 0) / 100).toFixed(2)
        );
        return rpcResult(id, toolOk({ ok: true, handle: auth.handle, count: payouts.length, totalUsd, payouts }));
      }

      if (toolName === "wot_verify_payout_tx" || toolName === "wot_verify_payout_eml") {
        const trader = await env.DB.prepare("SELECT * FROM traders WHERE id = ?")
          .bind(auth.traderId)
          .first<TraderRow>();
        if (!trader) {
          return rpcResult(id, toolErr("Trader account not found."));
        }

        const baseUrl = env.APP_URL.replace(/\/$/, "");
        let result;
        if (toolName === "wot_verify_payout_tx") {
          const txHash = typeof args.txHash === "string" ? args.txHash.trim() : "";
          const firm = typeof args.firm === "string" && args.firm.trim() ? args.firm.trim() : "Tradeify";
          if (!txHash) return rpcResult(id, toolErr("txHash is required."));
          result = await verifyOnChainTx(txHash, firm, trader.wallet_hash, env);
          if (!result.ok) {
            return rpcResult(id, toolErr(result.error || "Could not verify transaction."));
          }
          if (args.previewOnly === true) {
            return rpcResult(id, toolOk({
              ok: true,
              preview: true,
              firm: result.firm,
              amountUsd: Number(((result.amountCents || 0) / 100).toFixed(2)),
              label: result.label,
              network: result.network,
              tokenSymbol: result.tokenSymbol,
              trail: result.trail || [],
            }));
          }
        } else {
          if (!isEmailLinked(trader)) {
            return rpcResult(
              id,
              toolErr("Confirm your payout email on /verify first so we can verify the email recipient matches your wall.")
            );
          }
          const rawEml = typeof args.rawEml === "string" ? args.rawEml : "";
          if (!rawEml.trim()) return rpcResult(id, toolErr("rawEml is required."));
          if (rawEml.length > MAX_EML_BYTES) {
            return rpcResult(id, toolErr("Email file is too large (max 2 MB)."));
          }
          const firm = typeof args.firm === "string" ? args.firm.trim() : "";
          result = await verifyDkimEml(rawEml, trader.email_hash, firm, env);
        }

        if (!result.ok || !result.proofHash || !result.amountCents || !result.tier || !result.firm || !result.label) {
          return rpcResult(id, toolErr(result.error || "Verification failed."));
        }

        const payout: PayoutRow = {
          id: shortPayoutId(),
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
              payout.id,
              payout.trader_id,
              payout.firm,
              payout.amount_cents,
              payout.tier,
              payout.label,
              payout.proof_hash,
              payout.trail_json,
              payout.r2_card_key,
              payout.verified_at
            )
            .run();
        } catch {
          return rpcResult(id, toolErr("This payout proof was already submitted (anti-replay)."));
        }

        return rpcResult(id, toolOk({
          ok: true,
          id: payout.id,
          firm: payout.firm,
          amountUsd: Number((payout.amount_cents / 100).toFixed(2)),
          tier: payout.tier,
          label: payout.label,
          verifiedAt: payout.verified_at,
          proofUrl: `${baseUrl}/p/${payout.id}`,
          wallUrl: `${baseUrl}/@${trader.handle}`,
          trail: result.trail || [],
        }));
      }

      return rpcError(id, -32601, `Unknown tool: ${toolName}`);
    } catch (e) {
      return rpcResult(id, toolErr(e instanceof Error ? e.message : "Tool execution failed."));
    }
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
}
