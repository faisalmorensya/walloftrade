import { Env } from "./types";
import { AccountRankDto, assignUserAccountRanks, computeAccountRank } from "./ranks";

export type TradeStage = "eval" | "funded" | "live";

export function normalizeTradeStage(s: unknown, fallback: TradeStage = "funded"): TradeStage {
  if (s === "eval" || s === "funded" || s === "live") return s;
  return fallback;
}

export interface MoodCheckpoint {
  t: string; // "HH:MM" UTC-5
  m: string; // mood id (built-in or custom_*)
  bpm?: number; // live WHOOP/BLE heart rate BPM at checkpoint
  em?: string; // optional custom emoji
  lb?: string; // optional custom label
}

export interface TelemetryPoint {
  t: string; // "HH:MM" UTC-5
  bpm: number; // heart rate BPM
}

export interface JournalAccountRow {
  id: string;
  trader_id?: string | null;
  firm: string;
  label: string;
  platform: "tradovate" | "vest_markets" | "other";
  stage: "eval" | "funded" | "live" | "blown";
  size_usd: number;
  monthly_goal_cents: number;
  eval_goal_cents?: number;
  funded_goal_cents?: number;
  live_goal_cents?: number;
  eval_consistency_pct?: number | null;
  funded_consistency_pct?: number | null;
  live_consistency_pct?: number | null;
  eval_max_dd_cents?: number | null;
  funded_max_dd_cents?: number | null;
  live_max_dd_cents?: number | null;
  daily_max_loss_cents: number;
  is_public_pnl?: number;
  sort_order: number;
  created_at: number;
  updated_at: number;
}

export interface JournalWindowRow {
  id: string;
  trader_id?: string | null;
  name: string;
  start_utc5: string;
  end_utc5: string;
  sort_order: number;
  created_at: number;
}

export interface JournalSessionRow {
  id: string;
  trader_id?: string | null;
  account_id: string;
  trade_date: string;
  stage?: TradeStage;
  status: "live" | "closed";
  start_utc5: string;
  end_utc5: string | null;
  started_at: number;
  ended_at: number | null;
  total_hours: number;
  mood_log_json: string;
  telemetry_json?: string | null;
  created_at: number;
  updated_at: number;
}

export interface JournalFillRow {
  id: string;
  account_id: string;
  trade_date: string;
  stage?: TradeStage;
  fill_time_utc5: string;
  fill_ts: number;
  symbol: string | null;
  pnl_cents: number;
  source: string;
  fill_hash: string;
  created_at: number;
}

export interface JournalDaySessionDto {
  id: string;
  stage: TradeStage;
  start: string;
  end: string;
  hrs: number;
  moodLog: MoodCheckpoint[];
  bpmLog: TelemetryPoint[];
  pnl: number | null;
}

export interface JournalDayFillDto {
  id: string;
  stage: TradeStage;
  t: string;
  symbol: string | null;
  pnl: number;
  ok: boolean;
}

export interface JournalDayDto {
  pnl: number | null;
  stagePnl: Record<TradeStage, number | null>;
  sessions: JournalDaySessionDto[];
  fills: JournalDayFillDto[];
  breaches: Array<{ timeUtc5: string; pnl: number; symbol: string | null; stage: TradeStage }>;
}

export interface JournalAccountDto {
  id: string;
  firm: string;
  label: string;
  platform: "tradovate" | "vest_markets" | "other";
  stage: "eval" | "funded" | "live" | "blown";
  sizeUsd: number;
  stageGoals: Record<TradeStage, number>;
  stageTotals: Record<TradeStage, number>;
  stageConsistency: Record<TradeStage, number | null>;
  stageMaxDrawdown: Record<TradeStage, number | null>;
  stageBestDay: Record<TradeStage, number>;
  dailyMaxLoss: number;
  isPublicPnl?: boolean;
  days: Record<string, JournalDayDto>;
  rank?: AccountRankDto;
}

export interface JournalActiveSessionDto {
  id: string;
  tradeDate: string;
  startUtc5: string;
  startedTs: number;
  moodLog: MoodCheckpoint[];
  bpmLog: TelemetryPoint[];
}

export const DEFAULT_FUTURES_FEES_USD: Record<string, number> = {
  ES: 5.76,
  NQ: 5.76,
  MES: 1.82,
  MNQ: 1.82,
  CL: 5.98,
  GC: 6.20,
};

export interface JournalSettingsDto {
  autoDeductFuturesFees: boolean;
  futuresFees: Record<string, number>;
}

export function sanitizeFuturesFees(input: Record<string, unknown>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [rawKey, rawVal] of Object.entries(input || {})) {
    const key = rawKey.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (!key) continue;
    const n = Number(rawVal);
    if (!Number.isFinite(n) || n < 0 || n > 200) continue;
    out[key] = Math.round(n * 100) / 100;
  }
  return Object.keys(out).length ? out : { ...DEFAULT_FUTURES_FEES_USD };
}

export function extractFuturesRoot(
  symbol: string | null | undefined,
  feeMap: Record<string, number>
): string | null {
  if (!symbol) return null;
  const clean = symbol.trim().toUpperCase().replace(/^\/+/, "");
  if (!clean) return null;
  const roots = Object.keys(feeMap).sort((a, b) => b.length - a.length);
  for (const root of roots) {
    if (!clean.startsWith(root)) continue;
    const rest = clean.slice(root.length);
    if (
      rest === "" ||
      /^[FGHJKMNQUVXZ]\d{1,2}$/.test(rest) ||
      /^\d+!?$/.test(rest) ||
      /^[^A-Z]/.test(rest)
    ) {
      return root;
    }
  }
  return null;
}

export interface JournalBootstrapDto {
  todayUtc5: string;
  todaySessionHours: number;
  accounts: JournalAccountDto[];
  windows: Array<{ id: string; name: string; startUtc5: string; endUtc5: string }>;
  activeSession: JournalActiveSessionDto | null;
  settings: JournalSettingsDto;
}

const VALID_MOODS = new Set([
  "calm",
  "focused",
  "anxious",
  "tilted",
  "fomo",
  "tired",
  "disciplined",
  "greedy",
  "drained",
]);

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function isValidHhmm(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function isValidDateStr(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export function toMins(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function nowUtc5Parts(): { tradeDate: string; timeUtc5: string; nowMs: number } {
  const nowMs = Date.now();
  const d = new Date(nowMs - 5 * 3600 * 1000);
  const tradeDate = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
  const timeUtc5 = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
  return { tradeDate, timeUtc5, nowMs };
}

function normalizeBpm(v: unknown): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) return undefined;
  const rounded = Math.round(n);
  if (rounded < 30 || rounded > 240) return undefined;
  return rounded;
}

function isValidMoodId(m: string): boolean {
  return VALID_MOODS.has(m) || /^custom_[a-z0-9_]{1,28}$/.test(m);
}

function sanitizeMoodEmoji(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const s = raw.trim().slice(0, 8);
  return s || undefined;
}

function sanitizeMoodLabel(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const s = raw.trim().slice(0, 18);
  return s || undefined;
}

function buildMoodPt(t: string, m: string, bpm?: number, em?: string, lb?: string): MoodCheckpoint {
  const pt: MoodCheckpoint = { t, m };
  if (bpm !== undefined) pt.bpm = bpm;
  if (em) pt.em = em;
  if (lb) pt.lb = lb;
  return pt;
}

function parseMoodLog(raw: string | null | undefined): MoodCheckpoint[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    const out: MoodCheckpoint[] = [];
    for (const item of arr) {
      if (
        item &&
        typeof item === "object" &&
        typeof (item as MoodCheckpoint).t === "string" &&
        typeof (item as MoodCheckpoint).m === "string" &&
        isValidHhmm((item as MoodCheckpoint).t) &&
        isValidMoodId((item as MoodCheckpoint).m)
      ) {
        const bpm = normalizeBpm((item as MoodCheckpoint).bpm);
        const em = sanitizeMoodEmoji((item as MoodCheckpoint).em);
        const lb = sanitizeMoodLabel((item as MoodCheckpoint).lb);
        out.push(buildMoodPt((item as MoodCheckpoint).t, (item as MoodCheckpoint).m, bpm, em, lb));
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function sanitizeMoodLog(input: unknown): MoodCheckpoint[] {
  if (!Array.isArray(input)) return [];
  const out: MoodCheckpoint[] = [];
  for (const item of input.slice(0, 60)) {
    if (!item || typeof item !== "object") continue;
    const t = String((item as { t?: unknown }).t || "").trim();
    const m = String((item as { m?: unknown }).m || "").trim().toLowerCase();
    if (isValidHhmm(t) && isValidMoodId(m)) {
      const bpm = normalizeBpm((item as { bpm?: unknown }).bpm);
      const em = sanitizeMoodEmoji((item as { em?: unknown }).em);
      const lb = sanitizeMoodLabel((item as { lb?: unknown }).lb);
      out.push(buildMoodPt(t, m, bpm, em, lb));
    }
  }
  return out;
}

function parseTelemetryLog(raw: string | null | undefined): TelemetryPoint[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    return sanitizeTelemetryLog(arr);
  } catch {
    return [];
  }
}

export function sanitizeTelemetryLog(input: unknown): TelemetryPoint[] {
  if (!Array.isArray(input)) return [];
  const out: TelemetryPoint[] = [];
  for (const item of input.slice(0, 360)) {
    if (!item || typeof item !== "object") continue;
    const t = String((item as { t?: unknown }).t || "").trim();
    if (!isValidHhmm(t)) continue;
    const bpm = normalizeBpm((item as { bpm?: unknown }).bpm);
    if (bpm === undefined) continue;
    out.push({ t, bpm });
  }
  return out;
}

let journalSchemaEnsured = false;

async function ensureJournalSchema(env: Env): Promise<void> {
  if (journalSchemaEnsured) return;
  try {
    const [acctInfo, winInfo, sessInfo, traderInfo] = await Promise.all([
      env.DB.prepare("PRAGMA table_info(journal_accounts)").all<{ name: string }>(),
      env.DB.prepare("PRAGMA table_info(journal_windows)").all<{ name: string }>(),
      env.DB.prepare("PRAGMA table_info(journal_sessions)").all<{ name: string }>(),
      env.DB.prepare("PRAGMA table_info(traders)").all<{ name: string }>(),
    ]);
    const acctCols = new Set(acctInfo.results.map((r) => r.name));
    const winCols = new Set(winInfo.results.map((r) => r.name));
    const sessCols = new Set(sessInfo.results.map((r) => r.name));
    const traderCols = new Set(traderInfo.results.map((r) => r.name));
    const alters: string[] = [];
    if (!acctCols.has("trader_id")) alters.push("ALTER TABLE journal_accounts ADD COLUMN trader_id TEXT");
    if (!acctCols.has("eval_goal_cents")) alters.push("ALTER TABLE journal_accounts ADD COLUMN eval_goal_cents INTEGER NOT NULL DEFAULT 300000");
    if (!acctCols.has("funded_goal_cents")) alters.push("ALTER TABLE journal_accounts ADD COLUMN funded_goal_cents INTEGER NOT NULL DEFAULT 400000");
    if (!acctCols.has("live_goal_cents")) alters.push("ALTER TABLE journal_accounts ADD COLUMN live_goal_cents INTEGER NOT NULL DEFAULT 600000");
    if (!acctCols.has("eval_consistency_pct")) alters.push("ALTER TABLE journal_accounts ADD COLUMN eval_consistency_pct INTEGER DEFAULT NULL");
    if (!acctCols.has("funded_consistency_pct")) alters.push("ALTER TABLE journal_accounts ADD COLUMN funded_consistency_pct INTEGER DEFAULT NULL");
    if (!acctCols.has("live_consistency_pct")) alters.push("ALTER TABLE journal_accounts ADD COLUMN live_consistency_pct INTEGER DEFAULT NULL");
    if (!acctCols.has("eval_max_dd_cents")) alters.push("ALTER TABLE journal_accounts ADD COLUMN eval_max_dd_cents INTEGER DEFAULT NULL");
    if (!acctCols.has("funded_max_dd_cents")) alters.push("ALTER TABLE journal_accounts ADD COLUMN funded_max_dd_cents INTEGER DEFAULT NULL");
    if (!acctCols.has("live_max_dd_cents")) alters.push("ALTER TABLE journal_accounts ADD COLUMN live_max_dd_cents INTEGER DEFAULT NULL");
    if (!acctCols.has("is_public_pnl")) alters.push("ALTER TABLE journal_accounts ADD COLUMN is_public_pnl INTEGER NOT NULL DEFAULT 0");
    if (!acctCols.has("pnl_share_id")) alters.push("ALTER TABLE journal_accounts ADD COLUMN pnl_share_id TEXT");
    if (!acctCols.has("pnl_visibility")) alters.push("ALTER TABLE journal_accounts ADD COLUMN pnl_visibility TEXT NOT NULL DEFAULT 'public'");
    if (!acctCols.has("pnl_title")) alters.push("ALTER TABLE journal_accounts ADD COLUMN pnl_title TEXT");
    if (!acctCols.has("pnl_stage_label")) alters.push("ALTER TABLE journal_accounts ADD COLUMN pnl_stage_label TEXT");
    if (!acctCols.has("pnl_unit")) alters.push("ALTER TABLE journal_accounts ADD COLUMN pnl_unit TEXT NOT NULL DEFAULT 'usd'");
    if (!acctCols.has("pnl_r_cents")) alters.push("ALTER TABLE journal_accounts ADD COLUMN pnl_r_cents INTEGER DEFAULT NULL");
    if (!acctCols.has("pnl_show_discipline")) alters.push("ALTER TABLE journal_accounts ADD COLUMN pnl_show_discipline INTEGER NOT NULL DEFAULT 0");
    if (!winCols.has("trader_id")) alters.push("ALTER TABLE journal_windows ADD COLUMN trader_id TEXT");
    if (!sessCols.has("trader_id")) alters.push("ALTER TABLE journal_sessions ADD COLUMN trader_id TEXT");
    if (!sessCols.has("telemetry_json")) alters.push("ALTER TABLE journal_sessions ADD COLUMN telemetry_json TEXT NOT NULL DEFAULT '[]'");
    if (!traderCols.has("pnl_share_id")) alters.push("ALTER TABLE traders ADD COLUMN pnl_share_id TEXT");
    if (!traderCols.has("pnl_visibility")) alters.push("ALTER TABLE traders ADD COLUMN pnl_visibility TEXT NOT NULL DEFAULT 'public'");
    if (!traderCols.has("pnl_title")) alters.push("ALTER TABLE traders ADD COLUMN pnl_title TEXT");
    for (const sql of alters) {
      await env.DB.prepare(sql).run().catch(() => {});
    }
    await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_traders_pnl_share_id ON traders(pnl_share_id)")
      .run()
      .catch(() => {});
    await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_journal_accounts_pnl_share_id ON journal_accounts(pnl_share_id)")
      .run()
      .catch(() => {});
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS journal_settings (
        trader_id TEXT PRIMARY KEY,
        auto_deduct_fees INTEGER NOT NULL DEFAULT 1,
        futures_fees_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )`
    )
      .run()
      .catch(() => {});
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS trader_api_tokens (
        id TEXT PRIMARY KEY,
        trader_id TEXT NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        label TEXT NOT NULL DEFAULT 'Chrome Extension',
        created_at INTEGER NOT NULL,
        last_used_at INTEGER
      )`
    )
      .run()
      .catch(() => {});
    await env.DB.prepare(
      `CREATE INDEX IF NOT EXISTS idx_trader_api_tokens_trader ON trader_api_tokens(trader_id, created_at DESC)`
    )
      .run()
      .catch(() => {});
    journalSchemaEnsured = true;
  } catch {
    // Retry on next request if D1 transiently failed
  }
}

export async function getJournalSettings(env: Env, traderId: string): Promise<JournalSettingsDto> {
  await ensureJournalSchema(env);
  try {
    const row = await env.DB.prepare(
      "SELECT auto_deduct_fees, futures_fees_json FROM journal_settings WHERE trader_id = ?"
    )
      .bind(traderId)
      .first<{ auto_deduct_fees: number; futures_fees_json: string }>();
    if (!row) {
      return { autoDeductFuturesFees: true, futuresFees: { ...DEFAULT_FUTURES_FEES_USD } };
    }
    const parsed = JSON.parse(row.futures_fees_json || "{}") as Record<string, unknown>;
    return {
      autoDeductFuturesFees: Number(row.auto_deduct_fees) !== 0,
      futuresFees: sanitizeFuturesFees(parsed),
    };
  } catch {
    return { autoDeductFuturesFees: true, futuresFees: { ...DEFAULT_FUTURES_FEES_USD } };
  }
}

export async function updateJournalSettings(
  env: Env,
  traderId: string,
  body: { autoDeductFuturesFees?: boolean; futuresFees?: Record<string, unknown> }
): Promise<{ ok: boolean; settings?: JournalSettingsDto; error?: string }> {
  await ensureJournalSchema(env);
  const current = await getJournalSettings(env, traderId);
  const autoDeductFuturesFees =
    typeof body.autoDeductFuturesFees === "boolean"
      ? body.autoDeductFuturesFees
      : current.autoDeductFuturesFees;
  const futuresFees =
    body.futuresFees && typeof body.futuresFees === "object"
      ? sanitizeFuturesFees(body.futuresFees)
      : current.futuresFees;
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    `INSERT INTO journal_settings (trader_id, auto_deduct_fees, futures_fees_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(trader_id) DO UPDATE SET
       auto_deduct_fees = excluded.auto_deduct_fees,
       futures_fees_json = excluded.futures_fees_json,
       updated_at = excluded.updated_at`
  )
    .bind(traderId, autoDeductFuturesFees ? 1 : 0, JSON.stringify(futuresFees), now)
    .run();
  return { ok: true, settings: { autoDeductFuturesFees, futuresFees } };
}

async function ensureDefaults(env: Env, traderId: string, isAdmin = false): Promise<void> {
  await ensureJournalSchema(env);
  const now = Math.floor(Date.now() / 1000);
  if (isAdmin) {
    await env.DB.batch([
      env.DB.prepare("UPDATE journal_accounts SET trader_id = ? WHERE trader_id IS NULL").bind(traderId),
      env.DB.prepare("UPDATE journal_windows SET trader_id = ? WHERE trader_id IS NULL").bind(traderId),
    ]);
  }
  await env.DB.prepare(
    "UPDATE journal_sessions SET trader_id = (SELECT trader_id FROM journal_accounts WHERE journal_accounts.id = journal_sessions.account_id) WHERE trader_id IS NULL"
  )
    .run()
    .catch(() => {});

  const [winCount, acctCount] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS cnt FROM journal_windows WHERE trader_id = ?").bind(traderId).first<{ cnt: number }>(),
    env.DB.prepare("SELECT COUNT(*) AS cnt FROM journal_accounts WHERE trader_id = ?").bind(traderId).first<{ cnt: number }>(),
  ]);

  const suffix = traderId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "t";

  if (!winCount || Number(winCount.cnt) === 0) {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT OR IGNORE INTO journal_windows (id, trader_id, name, start_utc5, end_utc5, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(`win-ny-open-${suffix}`, traderId, "NY Open", "09:30", "11:30", 1, now),
      env.DB.prepare(
        "INSERT OR IGNORE INTO journal_windows (id, trader_id, name, start_utc5, end_utc5, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
      ).bind(`win-ny-pm-${suffix}`, traderId, "NY PM", "14:00", "15:30", 2, now),
    ]);
  }

  if (!acctCount || Number(acctCount.cnt) === 0) {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO journal_accounts
       (id, trader_id, firm, label, platform, stage, size_usd, monthly_goal_cents, eval_goal_cents, funded_goal_cents, live_goal_cents, daily_max_loss_cents, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(`acct-${suffix}-1`, traderId, "Tradeify", "50K #1", "tradovate", "eval", 50000, 400000, 300000, 400000, 600000, 30000, 1, now, now)
      .run();
  }
}

export async function getJournalBootstrap(
  env: Env,
  traderId: string,
  isAdmin = false
): Promise<JournalBootstrapDto> {
  await ensureDefaults(env, traderId, isAdmin);

  const [acctsRes, winsRes, sessionsRes, fillsRes] = await Promise.all([
    env.DB.prepare("SELECT * FROM journal_accounts WHERE trader_id = ? ORDER BY sort_order ASC, created_at ASC")
      .bind(traderId)
      .all<JournalAccountRow>(),
    env.DB.prepare("SELECT * FROM journal_windows WHERE trader_id = ? ORDER BY sort_order ASC, created_at ASC")
      .bind(traderId)
      .all<JournalWindowRow>(),
    env.DB.prepare(
      "SELECT s.* FROM journal_sessions s WHERE s.trader_id = ? OR s.account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?) ORDER BY s.trade_date ASC, s.start_utc5 ASC"
    )
      .bind(traderId, traderId)
      .all<JournalSessionRow>(),
    env.DB.prepare(
      "SELECT f.* FROM journal_fills f JOIN journal_accounts a ON a.id = f.account_id WHERE a.trader_id = ? ORDER BY f.trade_date ASC, f.fill_time_utc5 ASC"
    )
      .bind(traderId)
      .all<JournalFillRow>(),
  ]);

  const todayUtc5 = nowUtc5Parts().tradeDate;
  let activeSession: JournalActiveSessionDto | null = null;
  const closedByDate = new Map<string, JournalSessionRow[]>();
  let todaySessionHours = 0;
  for (const s of sessionsRes.results) {
    if (s.status === "live") {
      if (!activeSession || s.started_at > activeSession.startedTs) {
        activeSession = {
          id: s.id,
          tradeDate: s.trade_date,
          startUtc5: s.start_utc5,
          startedTs: s.started_at,
          moodLog: parseMoodLog(s.mood_log_json),
          bpmLog: parseTelemetryLog(s.telemetry_json),
        };
      }
      continue;
    }
    const list = closedByDate.get(s.trade_date) || [];
    list.push(s);
    closedByDate.set(s.trade_date, list);
    if (s.trade_date === todayUtc5) {
      todaySessionHours += Number(s.total_hours || 0);
    }
  }

  const fillsByAcctDate = new Map<string, JournalFillRow[]>();
  for (const f of fillsRes.results) {
    const key = `${f.account_id}::${f.trade_date}`;
    const list = fillsByAcctDate.get(key) || [];
    list.push(f);
    fillsByAcctDate.set(key, list);
  }

  const accounts: JournalAccountDto[] = acctsRes.results.map((a) => {
    const days: Record<string, JournalDayDto> = {};
    const dateSet = new Set<string>();
    const stageTotalsCents: Record<TradeStage, number> = { eval: 0, funded: 0, live: 0 };
    const stageBestDayCents: Record<TradeStage, number> = { eval: 0, funded: 0, live: 0 };

    for (const k of fillsByAcctDate.keys()) {
      if (k.startsWith(`${a.id}::`)) dateSet.add(k.slice(a.id.length + 2));
    }

    for (const dateStr of dateSet) {
      const key = `${a.id}::${dateStr}`;
      const globalSessions = closedByDate.get(dateStr) || [];
      const rawFills = fillsByAcctDate.get(key) || [];
      const hasFills = rawFills.length > 0;

      const fillDtos: JournalDayFillDto[] = [];
      const breaches: Array<{ timeUtc5: string; pnl: number; symbol: string | null; stage: TradeStage }> = [];
      let totalPnlCents = 0;
      const dayStageCents: Record<TradeStage, number> = { eval: 0, funded: 0, live: 0 };
      const dayStageHasFills: Record<TradeStage, boolean> = { eval: false, funded: false, live: false };
      const matchedSessionMap = new Map<string, { pnlUsd: number; stage: TradeStage }>();

      for (const f of rawFills) {
        const fStage = normalizeTradeStage(f.stage);
        totalPnlCents += f.pnl_cents;
        dayStageCents[fStage] += f.pnl_cents;
        dayStageHasFills[fStage] = true;
        stageTotalsCents[fStage] += f.pnl_cents;

        const fMin = toMins(f.fill_time_utc5);
        const matchedSess = globalSessions.find(
          (s) => fMin >= toMins(s.start_utc5) && fMin <= toMins(s.end_utc5 || s.start_utc5)
        );
        const ok = Boolean(matchedSess);
        const pnlUsd = Math.round(f.pnl_cents) / 100;
        fillDtos.push({ id: f.id, stage: fStage, t: f.fill_time_utc5, symbol: f.symbol, pnl: pnlUsd, ok });
        if (matchedSess) {
          const prev = matchedSessionMap.get(matchedSess.id);
          if (prev) {
            prev.pnlUsd = Number((prev.pnlUsd + pnlUsd).toFixed(2));
          } else {
            matchedSessionMap.set(matchedSess.id, { pnlUsd: Number(pnlUsd.toFixed(2)), stage: fStage });
          }
        } else {
          breaches.push({ timeUtc5: f.fill_time_utc5, pnl: pnlUsd, symbol: f.symbol, stage: fStage });
        }
      }

      // Only attach global sessions that have at least one fill for this account during start–end
      const sessionDtos: JournalDaySessionDto[] = globalSessions
        .filter((s) => matchedSessionMap.has(s.id))
        .map((s) => {
          const m = matchedSessionMap.get(s.id)!;
          return {
            id: s.id,
            stage: m.stage,
            start: s.start_utc5,
            end: s.end_utc5 || s.start_utc5,
            hrs: Number(Number(s.total_hours || 0).toFixed(1)),
            moodLog: parseMoodLog(s.mood_log_json),
            bpmLog: parseTelemetryLog(s.telemetry_json),
            pnl: m.pnlUsd,
          };
        });

      for (const st of ["eval", "funded", "live"] as TradeStage[]) {
        if (dayStageHasFills[st] && dayStageCents[st] > stageBestDayCents[st]) {
          stageBestDayCents[st] = dayStageCents[st];
        }
      }

      days[dateStr] = {
        pnl: hasFills ? Math.round(totalPnlCents) / 100 : null,
        stagePnl: {
          eval: dayStageHasFills.eval ? Math.round(dayStageCents.eval) / 100 : null,
          funded: dayStageHasFills.funded ? Math.round(dayStageCents.funded) / 100 : null,
          live: dayStageHasFills.live ? Math.round(dayStageCents.live) / 100 : null,
        },
        sessions: sessionDtos,
        fills: fillDtos,
        breaches,
      };
    }

    const evalGoalCents = Number(a.eval_goal_cents ?? 300000);
    const fundedGoalCents = Number(a.funded_goal_cents ?? a.monthly_goal_cents ?? 400000);
    const liveGoalCents = Number(a.live_goal_cents ?? 600000);
    const normCons = (v: unknown): number | null => {
      if (v === null || v === undefined || v === "") return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0 || n >= 100) return null;
      return Math.round(n);
    };
    const normMaxDd = (v: unknown): number | null => {
      if (v === null || v === undefined || v === "") return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0) return null;
      return Math.round(n / 100);
    };

    return {
      id: a.id,
      firm: a.firm,
      label: a.label,
      platform: a.platform,
      stage: a.stage,
      sizeUsd: a.size_usd,
      stageGoals: {
        eval: Math.round(evalGoalCents / 100),
        funded: Math.round(fundedGoalCents / 100),
        live: Math.round(liveGoalCents / 100),
      },
      stageTotals: {
        eval: Math.round(stageTotalsCents.eval) / 100,
        funded: Math.round(stageTotalsCents.funded) / 100,
        live: Math.round(stageTotalsCents.live) / 100,
      },
      stageConsistency: {
        eval: normCons(a.eval_consistency_pct),
        funded: normCons(a.funded_consistency_pct),
        live: normCons(a.live_consistency_pct),
      },
      stageMaxDrawdown: {
        eval: normMaxDd(a.eval_max_dd_cents),
        funded: normMaxDd(a.funded_max_dd_cents),
        live: normMaxDd(a.live_max_dd_cents),
      },
      stageBestDay: {
        eval: Math.round(stageBestDayCents.eval) / 100,
        funded: Math.round(stageBestDayCents.funded) / 100,
        live: Math.round(stageBestDayCents.live) / 100,
      },
      dailyMaxLoss: Math.round(a.daily_max_loss_cents / 100),
      isPublicPnl: Number(a.is_public_pnl || 0) === 1,
      days,
      rank: computeAccountRank({
        stage: a.stage,
        sizeUsd: a.size_usd,
        dailyMaxLoss: Math.round(a.daily_max_loss_cents / 100),
        days: Object.entries(days).map(([date, d]) => ({
          date,
          pnl: d.pnl,
          fills: d.fills.map((f) => ({ ok: f.ok })),
          breachesCount: d.breaches.length,
        })),
      }),
    };
  });

  assignUserAccountRanks(accounts);

  const settings = await getJournalSettings(env, traderId);
  return {
    todayUtc5,
    todaySessionHours: Number(todaySessionHours.toFixed(1)),
    accounts,
    windows: winsRes.results.map((w) => ({
      id: w.id,
      name: w.name,
      startUtc5: w.start_utc5,
      endUtc5: w.end_utc5,
    })),
    activeSession,
    settings,
  };
}

export async function upsertJournalAccount(
  env: Env,
  traderId: string,
  body: {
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
  }
): Promise<{ ok: boolean; id?: string; error?: string }> {
  await ensureJournalSchema(env);
  const firm = (body.firm || "").trim().slice(0, 40);
  const label = (body.label || "").trim().slice(0, 48);
  if (firm.length < 1 || label.length < 1) {
    return { ok: false, error: "Prop firm and account label are required." };
  }
  const platform: "tradovate" | "vest_markets" | "other" =
    body.platform === "vest_markets" ? "vest_markets" : body.platform === "other" ? "other" : "tradovate";
  const stage: "eval" | "funded" | "live" | "blown" =
    body.stage === "eval" ? "eval" : body.stage === "live" ? "live" : body.stage === "blown" ? "blown" : "funded";
  const parsedSizeUsd = body.sizeUsd !== undefined && body.sizeUsd !== null ? Number(body.sizeUsd) : NaN;
  const hasExplicitSizeUsd = Number.isFinite(parsedSizeUsd) && parsedSizeUsd > 0;
  const sizeUsd = Math.max(100, Math.min(10_000_000, Math.round(hasExplicitSizeUsd ? parsedSizeUsd : 50000)));
  const clampGoalCents = (val: unknown, def: number) =>
    Math.max(100, Math.min(100_000_000, Math.round((Number(val || def) || def) * 100)));
  const clampCons = (val: unknown): number | null => {
    if (val === null || val === undefined || val === "") return null;
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.max(1, Math.min(99, Math.round(n)));
  };
  const clampMaxDdCents = (val: unknown): number | null => {
    if (val === null || val === undefined || val === "") return null;
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return null;
    return Math.max(100, Math.min(100_000_000, Math.round(n * 100)));
  };
  const evalGoalCents = clampGoalCents(body.stageGoals?.eval, 3000);
  const fundedGoalCents = clampGoalCents(body.stageGoals?.funded, 4000);
  const liveGoalCents = clampGoalCents(body.stageGoals?.live, 6000);
  const evalConsPct = clampCons(body.stageConsistency?.eval);
  const fundedConsPct = clampCons(body.stageConsistency?.funded);
  const liveConsPct = clampCons(body.stageConsistency?.live);
  const evalMaxDdCents = clampMaxDdCents(body.stageMaxDrawdown?.eval);
  const fundedMaxDdCents = clampMaxDdCents(body.stageMaxDrawdown?.funded);
  const liveMaxDdCents = clampMaxDdCents(body.stageMaxDrawdown?.live);
  const dailyMaxLossCents = Math.max(100, Math.min(100_000_000, Math.round((Number(body.dailyMaxLoss || 300) || 300) * 100)));
  const now = Math.floor(Date.now() / 1000);

  const id = (body.id || "").trim();
  try {
    if (id) {
      const owned = await env.DB.prepare("SELECT id, size_usd, stage, pnl_stage_label FROM journal_accounts WHERE id = ? AND trader_id = ?")
        .bind(id, traderId)
        .first<{ id: string; size_usd: number; stage: string | null; pnl_stage_label: string | null }>();
      if (!owned) return { ok: false, error: "Account not found." };
      const finalSizeUsd = hasExplicitSizeUsd ? sizeUsd : owned.size_usd;
      const prevBadge = normalizePnlStageBadge(owned.pnl_stage_label);
      const isBaseStageBadge =
        prevBadge === "eval" || prevBadge === "funded" || prevBadge === "live" || prevBadge === "blown";
      const nextPnlStageLabel = isBaseStageBadge && prevBadge !== stage ? null : owned.pnl_stage_label;
      await env.DB.prepare(
        `UPDATE journal_accounts
         SET firm = ?, label = ?, platform = ?, stage = ?, size_usd = ?, monthly_goal_cents = ?, eval_goal_cents = ?, funded_goal_cents = ?, live_goal_cents = ?, eval_consistency_pct = ?, funded_consistency_pct = ?, live_consistency_pct = ?, eval_max_dd_cents = ?, funded_max_dd_cents = ?, live_max_dd_cents = ?, daily_max_loss_cents = ?, pnl_stage_label = ?, updated_at = ?
         WHERE id = ? AND trader_id = ?`
      )
        .bind(firm, label, platform, stage, finalSizeUsd, fundedGoalCents, evalGoalCents, fundedGoalCents, liveGoalCents, evalConsPct, fundedConsPct, liveConsPct, evalMaxDdCents, fundedMaxDdCents, liveMaxDdCents, dailyMaxLossCents, nextPnlStageLabel, now, id, traderId)
        .run();
      return { ok: true, id };
    }

    const newId = `acct-${crypto.randomUUID().slice(0, 12)}`;
    await env.DB.prepare(
      `INSERT INTO journal_accounts
       (id, trader_id, firm, label, platform, stage, size_usd, monthly_goal_cents, eval_goal_cents, funded_goal_cents, live_goal_cents, eval_consistency_pct, funded_consistency_pct, live_consistency_pct, eval_max_dd_cents, funded_max_dd_cents, live_max_dd_cents, daily_max_loss_cents, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(newId, traderId, firm, label, platform, stage, sizeUsd, fundedGoalCents, evalGoalCents, fundedGoalCents, liveGoalCents, evalConsPct, fundedConsPct, liveConsPct, evalMaxDdCents, fundedMaxDdCents, liveMaxDdCents, dailyMaxLossCents, now, now, now)
      .run();
    return { ok: true, id: newId };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Database error while saving goals.";
    return { ok: false, error: msg };
  }
}

export async function deleteJournalAccount(
  env: Env,
  traderId: string,
  id: string
): Promise<{ ok: boolean; error?: string }> {
  const countRow = await env.DB.prepare("SELECT COUNT(*) AS cnt FROM journal_accounts WHERE trader_id = ?")
    .bind(traderId)
    .first<{ cnt: number }>();
  if (!countRow || Number(countRow.cnt) <= 1) {
    return { ok: false, error: "Keep at least one account." };
  }
  // Reassign any global sessions referencing this account so ON DELETE CASCADE preserves session history
  const fallback = await env.DB.prepare(
    "SELECT id FROM journal_accounts WHERE trader_id = ? AND id != ? ORDER BY sort_order ASC, created_at ASC LIMIT 1"
  )
    .bind(traderId, id)
    .first<{ id: string }>();
  if (fallback) {
    await env.DB.prepare("UPDATE journal_sessions SET account_id = ?, trader_id = COALESCE(trader_id, ?) WHERE account_id = ?")
      .bind(fallback.id, traderId, id)
      .run();
  }
  await env.DB.prepare("DELETE FROM journal_accounts WHERE id = ? AND trader_id = ?")
    .bind(id, traderId)
    .run();
  return { ok: true };
}

export async function addJournalWindow(
  env: Env,
  traderId: string,
  body: { name?: string; startUtc5?: string; endUtc5?: string }
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const name = (body.name || "").trim().slice(0, 32) || "Window";
  const startUtc5 = (body.startUtc5 || "").trim();
  const endUtc5 = (body.endUtc5 || "").trim();
  if (!isValidHhmm(startUtc5) || !isValidHhmm(endUtc5)) {
    return { ok: false, error: "Use HH:MM (24h UTC-5) format." };
  }
  if (toMins(endUtc5) === toMins(startUtc5)) {
    return { ok: false, error: "End time must differ from start time." };
  }
  const now = Math.floor(Date.now() / 1000);
  const id = `win-${crypto.randomUUID().slice(0, 10)}`;
  const sortOrder = ((toMins(startUtc5) - 18 * 60) % 1440 + 1440) % 1440;
  await env.DB.prepare(
    "INSERT INTO journal_windows (id, trader_id, name, start_utc5, end_utc5, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(id, traderId, name, startUtc5, endUtc5, sortOrder, now)
    .run();
  return { ok: true, id };
}

export async function deleteJournalWindow(env: Env, traderId: string, id: string): Promise<{ ok: boolean }> {
  await env.DB.prepare("DELETE FROM journal_windows WHERE id = ? AND trader_id = ?")
    .bind(id, traderId)
    .run();
  return { ok: true };
}

export async function startJournalSession(
  env: Env,
  traderId: string,
  body: { startMood?: string; startMoodEm?: string; startMoodLb?: string; startBpm?: number; startUtc5?: string; tradeDate?: string }
): Promise<{ ok: boolean; session?: JournalActiveSessionDto; error?: string }> {
  await ensureDefaults(env, traderId);

  // Use any existing account ID to satisfy legacy FK constraint while storing trader_id for global ownership
  const anyAcct = await env.DB.prepare(
    "SELECT id FROM journal_accounts WHERE trader_id = ? ORDER BY sort_order ASC, created_at ASC LIMIT 1"
  )
    .bind(traderId)
    .first<{ id: string }>();
  if (!anyAcct) return { ok: false, error: "No account found." };

  const parts = nowUtc5Parts();
  const tradeDate = body.tradeDate && isValidDateStr(body.tradeDate) ? body.tradeDate : parts.tradeDate;
  const startUtc5 = body.startUtc5 && isValidHhmm(body.startUtc5) ? body.startUtc5 : parts.timeUtc5;
  const startMood = body.startMood && isValidMoodId(body.startMood) ? body.startMood : "focused";
  const startMoodEm = startMood.startsWith("custom_") ? sanitizeMoodEmoji(body.startMoodEm) : undefined;
  const startMoodLb = startMood.startsWith("custom_") ? sanitizeMoodLabel(body.startMoodLb) : undefined;
  const startBpm = normalizeBpm(body.startBpm);

  // Close any stale live session for this trader cleanly before starting a new one
  const nowSec = Math.floor(parts.nowMs / 1000);
  await env.DB.prepare(
    "UPDATE journal_sessions SET status = 'closed', end_utc5 = COALESCE(end_utc5, ?), ended_at = COALESCE(ended_at, ?), updated_at = ? WHERE status = 'live' AND (trader_id = ? OR account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))"
  )
    .bind(parts.timeUtc5, parts.nowMs, nowSec, traderId, traderId)
    .run();

  const id = `sess-${crypto.randomUUID().slice(0, 12)}`;
  const moodLog: MoodCheckpoint[] = [buildMoodPt(startUtc5, startMood, startBpm, startMoodEm, startMoodLb)];
  const bpmLog: TelemetryPoint[] = [];
  if (startBpm !== undefined) {
    bpmLog.push({ t: startUtc5, bpm: startBpm });
  }
  await env.DB.prepare(
    `INSERT INTO journal_sessions
     (id, trader_id, account_id, trade_date, stage, status, start_utc5, end_utc5, started_at, ended_at, total_hours, mood_log_json, telemetry_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'funded', 'live', ?, NULL, ?, NULL, 0, ?, ?, ?, ?)`
  )
    .bind(id, traderId, anyAcct.id, tradeDate, startUtc5, parts.nowMs, JSON.stringify(moodLog), JSON.stringify(bpmLog), nowSec, nowSec)
    .run();

  return {
    ok: true,
    session: {
      id,
      tradeDate,
      startUtc5,
      startedTs: parts.nowMs,
      moodLog,
      bpmLog,
    },
  };
}

export async function setJournalDayStage(
  env: Env,
  traderId: string,
  accountId: string,
  tradeDate: string,
  stageInput: string
): Promise<{ ok: boolean; stage?: TradeStage; error?: string }> {
  if (!accountId || !isValidDateStr(tradeDate)) {
    return { ok: false, error: "Invalid accountId or tradeDate." };
  }
  const acct = await env.DB.prepare("SELECT id FROM journal_accounts WHERE id = ? AND trader_id = ?")
    .bind(accountId, traderId)
    .first<{ id: string }>();
  if (!acct) return { ok: false, error: "Account not found." };

  const stage = normalizeTradeStage(stageInput);
  await env.DB.prepare("UPDATE journal_fills SET stage = ? WHERE account_id = ? AND trade_date = ?")
    .bind(stage, accountId, tradeDate)
    .run();
  return { ok: true, stage };
}

export async function updateJournalFill(
  env: Env,
  traderId: string,
  fillId: string,
  body: {
    symbol?: string | null;
    pnl?: number;
    tradeDate?: string;
    timeUtc5?: string;
    stage?: string;
  }
): Promise<{
  ok: boolean;
  status?: number;
  fill?: {
    id: string;
    accountId: string;
    tradeDate: string;
    timeUtc5: string;
    stage: TradeStage;
    symbol: string | null;
    pnl: number;
  };
  error?: string;
}> {
  await ensureJournalSchema(env);
  const cleanId = (fillId || "").trim();
  if (!cleanId) return { ok: false, status: 400, error: "Invalid trade ID." };

  const existing = await env.DB.prepare(
    `SELECT f.id, f.account_id, f.trade_date, f.stage, f.fill_time_utc5, f.fill_ts, f.symbol, f.pnl_cents
     FROM journal_fills f
     JOIN journal_accounts a ON a.id = f.account_id
     WHERE f.id = ? AND a.trader_id = ?`
  )
    .bind(cleanId, traderId)
    .first<{
      id: string;
      account_id: string;
      trade_date: string;
      stage: string | null;
      fill_time_utc5: string;
      fill_ts: number;
      symbol: string | null;
      pnl_cents: number;
    }>();
  if (!existing) return { ok: false, status: 404, error: "Trade not found." };

  let nextTradeDate = existing.trade_date;
  if (body.tradeDate !== undefined) {
    const d = String(body.tradeDate || "").trim();
    if (!isValidDateStr(d)) {
      return { ok: false, status: 400, error: "Use YYYY-MM-DD format for trade date." };
    }
    const [yr, mo, da] = d.split("-").map(Number);
    const check = new Date(Date.UTC(yr, mo - 1, da));
    if (
      check.getUTCFullYear() !== yr ||
      check.getUTCMonth() + 1 !== mo ||
      check.getUTCDate() !== da
    ) {
      return { ok: false, status: 400, error: "Invalid calendar date." };
    }
    nextTradeDate = d;
  }

  let nextTimeUtc5 = existing.fill_time_utc5;
  if (body.timeUtc5 !== undefined) {
    const t = String(body.timeUtc5 || "").trim();
    if (!isValidHhmm(t)) {
      return { ok: false, status: 400, error: "Use HH:MM (24h UTC-5) format for trade time." };
    }
    nextTimeUtc5 = t;
  }

  let nextPnlCents = existing.pnl_cents;
  if (body.pnl !== undefined) {
    const pnlNum = Number(body.pnl);
    if (!Number.isFinite(pnlNum) || Math.abs(pnlNum) > 10_000_000) {
      return { ok: false, status: 400, error: "Enter a valid net PnL amount." };
    }
    nextPnlCents = Math.round(pnlNum * 100);
  }

  let nextSymbol = existing.symbol;
  if (body.symbol !== undefined) {
    if (body.symbol === null) {
      nextSymbol = null;
    } else {
      const cleaned = String(body.symbol).trim().slice(0, 32);
      nextSymbol = cleaned || null;
    }
  }

  let nextStage = normalizeTradeStage(existing.stage);
  if (body.stage !== undefined) {
    if (body.stage !== "eval" && body.stage !== "funded" && body.stage !== "live") {
      return { ok: false, status: 400, error: "Stage must be eval, funded, or live." };
    }
    nextStage = body.stage;
  }

  let nextFillTs = existing.fill_ts;
  if (nextTradeDate !== existing.trade_date || nextTimeUtc5 !== existing.fill_time_utc5) {
    const [yr, mo, da] = nextTradeDate.split("-").map(Number);
    const [hr, mn] = nextTimeUtc5.split(":").map(Number);
    nextFillTs = Date.UTC(yr, mo - 1, da, hr, mn, 0) + 5 * 3600 * 1000;
  }

  await env.DB.prepare(
    `UPDATE journal_fills
     SET trade_date = ?, stage = ?, fill_time_utc5 = ?, fill_ts = ?, symbol = ?, pnl_cents = ?
     WHERE id = ? AND account_id = ?`
  )
    .bind(
      nextTradeDate,
      nextStage,
      nextTimeUtc5,
      nextFillTs,
      nextSymbol,
      nextPnlCents,
      existing.id,
      existing.account_id
    )
    .run();

  return {
    ok: true,
    fill: {
      id: existing.id,
      accountId: existing.account_id,
      tradeDate: nextTradeDate,
      timeUtc5: nextTimeUtc5,
      stage: nextStage,
      symbol: nextSymbol,
      pnl: Math.round(nextPnlCents) / 100,
    },
  };
}

export async function deleteJournalFill(
  env: Env,
  traderId: string,
  fillId: string
): Promise<{ ok: boolean; status?: number; id?: string; accountId?: string; tradeDate?: string; error?: string }> {
  await ensureJournalSchema(env);
  const cleanId = (fillId || "").trim();
  if (!cleanId) return { ok: false, status: 400, error: "Invalid trade ID." };

  const existing = await env.DB.prepare(
    `SELECT f.id, f.account_id, f.trade_date
     FROM journal_fills f
     JOIN journal_accounts a ON a.id = f.account_id
     WHERE f.id = ? AND a.trader_id = ?`
  )
    .bind(cleanId, traderId)
    .first<{ id: string; account_id: string; trade_date: string }>();
  if (!existing) return { ok: false, status: 404, error: "Trade not found." };

  await env.DB.prepare("DELETE FROM journal_fills WHERE id = ? AND account_id = ?")
    .bind(existing.id, existing.account_id)
    .run();

  return {
    ok: true,
    id: existing.id,
    accountId: existing.account_id,
    tradeDate: existing.trade_date,
  };
}

export async function updateJournalSessionMoods(
  env: Env,
  traderId: string,
  sessionId: string,
  moodLogInput: unknown,
  telemetryLogInput?: unknown
): Promise<{ ok: boolean; moodLog?: MoodCheckpoint[]; bpmLog?: TelemetryPoint[]; error?: string }> {
  await ensureJournalSchema(env);
  const existing = await env.DB.prepare(
    "SELECT s.id FROM journal_sessions s WHERE s.id = ? AND (s.trader_id = ? OR s.account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))"
  )
    .bind(sessionId, traderId, traderId)
    .first<{ id: string }>();
  if (!existing) return { ok: false, error: "Session not found." };

  const moodLog = sanitizeMoodLog(moodLogInput);
  const nowSec = Math.floor(Date.now() / 1000);
  if (telemetryLogInput !== undefined) {
    const bpmLog = sanitizeTelemetryLog(telemetryLogInput);
    await env.DB.prepare("UPDATE journal_sessions SET mood_log_json = ?, telemetry_json = ?, updated_at = ? WHERE id = ?")
      .bind(JSON.stringify(moodLog), JSON.stringify(bpmLog), nowSec, sessionId)
      .run();
    return { ok: true, moodLog, bpmLog };
  }
  await env.DB.prepare("UPDATE journal_sessions SET mood_log_json = ?, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify(moodLog), nowSec, sessionId)
    .run();
  return { ok: true, moodLog };
}

export async function stopJournalSession(
  env: Env,
  traderId: string,
  sessionId: string,
  body: { startUtc5?: string; endUtc5?: string; endMood?: string; endMoodEm?: string; endMoodLb?: string; endBpm?: number; moodLog?: unknown; telemetryLog?: unknown }
): Promise<{ ok: boolean; tradeDate?: string; error?: string }> {
  await ensureJournalSchema(env);
  const sess = await env.DB.prepare(
    "SELECT s.* FROM journal_sessions s WHERE s.id = ? AND (s.trader_id = ? OR s.account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))"
  )
    .bind(sessionId, traderId, traderId)
    .first<JournalSessionRow>();
  if (!sess) return { ok: false, error: "Session not found." };

  const parts = nowUtc5Parts();
  const startUtc5 = body.startUtc5 && isValidHhmm(body.startUtc5) ? body.startUtc5 : sess.start_utc5;
  const endUtc5 = body.endUtc5 && isValidHhmm(body.endUtc5) ? body.endUtc5 : parts.timeUtc5;
  const diffMins = Math.max(6, toMins(endUtc5) - toMins(startUtc5));
  const totalHours = Number((diffMins / 60).toFixed(2));

  const baseLog = body.moodLog ? sanitizeMoodLog(body.moodLog) : parseMoodLog(sess.mood_log_json);
  const endMood = body.endMood && isValidMoodId(body.endMood) ? body.endMood : null;
  const endMoodEm = endMood && endMood.startsWith("custom_") ? sanitizeMoodEmoji(body.endMoodEm) : undefined;
  const endMoodLb = endMood && endMood.startsWith("custom_") ? sanitizeMoodLabel(body.endMoodLb) : undefined;
  const endBpm = normalizeBpm(body.endBpm);
  if (endMood) {
    baseLog.push(buildMoodPt(endUtc5, endMood, endBpm, endMoodEm, endMoodLb));
  }

  const bpmLog = body.telemetryLog !== undefined
    ? sanitizeTelemetryLog(body.telemetryLog)
    : parseTelemetryLog(sess.telemetry_json);
  if (endBpm !== undefined) {
    const last = bpmLog[bpmLog.length - 1];
    if (!last || last.t !== endUtc5) {
      bpmLog.push({ t: endUtc5, bpm: endBpm });
    }
  }

  const nowSec = Math.floor(parts.nowMs / 1000);
  await env.DB.prepare(
    `UPDATE journal_sessions
     SET status = 'closed', start_utc5 = ?, end_utc5 = ?, ended_at = ?, total_hours = ?, mood_log_json = ?, telemetry_json = ?, updated_at = ?
     WHERE id = ?`
  )
    .bind(startUtc5, endUtc5, parts.nowMs, totalHours, JSON.stringify(baseLog), JSON.stringify(bpmLog), nowSec, sessionId)
    .run();

  return { ok: true, tradeDate: sess.trade_date };
}

// --- Bulk CSV Parsing (Tradovate Performance.csv, Vest Markets CSV, Generic CSV) ---

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function parseMoneyToCents(raw: string): number | null {
  let s = raw.trim();
  if (!s) return null;
  let neg = false;
  if (s.startsWith("(") && s.endsWith(")")) {
    neg = true;
    s = s.slice(1, -1);
  }
  if (s.includes("$(") && s.endsWith(")")) {
    neg = true;
    s = s.replace("$(", "").slice(0, -1);
  }
  s = s.replace(/[$,\s]/g, "");
  if (s.startsWith("-")) {
    neg = true;
    s = s.slice(1);
  } else if (s.startsWith("+")) {
    s = s.slice(1);
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  const cents = Math.round(n * 100);
  return neg ? -Math.abs(cents) : cents;
}

function formatIsoOffset(offsetMins: number): string {
  const sign = offsetMins >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMins);
  return `${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`;
}

function toUtc5TradeParts(
  tsMs: number,
  applyCmeRollover: boolean
): { tradeDate: string; timeUtc5: string; tsMs: number } {
  const d = new Date(tsMs - 5 * 3600 * 1000);
  const timeUtc5 = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
  // CME futures trading day starts at 18:00 UTC-5 (6:00 PM ET): fills at 18:00–23:59 belong to next day.
  const dayRef = applyCmeRollover && d.getUTCHours() >= 18
    ? new Date(d.getTime() + 24 * 3600 * 1000)
    : d;
  const tradeDate = `${dayRef.getUTCFullYear()}-${pad2(dayRef.getUTCMonth() + 1)}-${pad2(dayRef.getUTCDate())}`;
  return { tradeDate, timeUtc5, tsMs };
}

function parseTimestampToUtc5(
  raw: string,
  assumeAlreadyUtc5: boolean,
  csvTzOffsetMins?: number | null,
  applyCmeRollover = false
): { tradeDate: string; timeUtc5: string; tsMs: number } | null {
  const s = raw.trim();
  if (!s) return null;

  const tzOffsetMins =
    typeof csvTzOffsetMins === "number" && Number.isFinite(csvTzOffsetMins)
      ? Math.max(-720, Math.min(840, Math.round(csvTzOffsetMins)))
      : assumeAlreadyUtc5
      ? -300
      : 0;

  // 1. Numeric unix timestamp (ms or s)
  if (/^\d{10,13}$/.test(s)) {
    const num = Number(s);
    const tsMs = s.length === 10 ? num * 1000 : num;
    return toUtc5TradeParts(tsMs, applyCmeRollover);
  }

  // 2. Tradovate MM/DD/YYYY HH:MM:SS (interpreted in csvTzOffsetMins, then converted to UTC-5)
  const usMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?$/i);
  if (usMatch) {
    const mo = Number(usMatch[1]);
    const da = Number(usMatch[2]);
    const yr = Number(usMatch[3]);
    let hr = Number(usMatch[4]);
    const mn = Number(usMatch[5]);
    const sc = Number(usMatch[6] || 0);
    const ampm = (usMatch[7] || "").toUpperCase();
    if (ampm === "PM" && hr < 12) hr += 12;
    if (ampm === "AM" && hr === 12) hr = 0;
    const tsMs = Date.UTC(yr, mo - 1, da, hr, mn, sc) - tzOffsetMins * 60_000;
    return toUtc5TradeParts(tsMs, applyCmeRollover);
  }

  // 3. ISO 8601 or YYYY-MM-DD HH:MM:SS
  const hasExplicitTz = /Z$/i.test(s) || /[+-]\d{2}:?\d{2}$/.test(s);
  const isoInput = hasExplicitTz ? s : s.replace(" ", "T") + formatIsoOffset(tzOffsetMins);
  const isoDate = Date.parse(isoInput);
  if (Number.isFinite(isoDate)) {
    return toUtc5TradeParts(isoDate, applyCmeRollover);
  }

  return null;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export async function importJournalCsv(
  env: Env,
  traderId: string,
  accountId: string,
  csvText: string,
  stageInput?: string,
  csvTzOffsetMins?: number | null
): Promise<{
  ok: boolean;
  source?: string;
  stage?: TradeStage;
  inserted?: number;
  skipped?: number;
  breaches?: number;
  totalPnlUsd?: number;
  totalFeesUsd?: number;
  latestDate?: string | null;
  error?: string;
}> {
  const acct = await env.DB.prepare("SELECT id, platform, stage FROM journal_accounts WHERE id = ? AND trader_id = ?")
    .bind(accountId, traderId)
    .first<{ id: string; platform: string; stage: string }>();
  if (!acct) return { ok: false, error: "Account not found." };
  const stage = normalizeTradeStage(stageInput, normalizeTradeStage(acct.stage));

  const cleanText = csvText.replace(/^\uFEFF/, "");
  const rows = parseCsvRows(cleanText);
  if (rows.length < 2) {
    return { ok: false, error: "CSV has no data rows." };
  }

  const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const findCol = (candidates: string[]): number => {
    for (const c of candidates) {
      const idx = headers.indexOf(c);
      if (idx >= 0) return idx;
    }
    for (const c of candidates) {
      const idx = headers.findIndex((h) => h.includes(c));
      if (idx >= 0) return idx;
    }
    return -1;
  };

  const settings = await getJournalSettings(env, traderId);
  const isTradovate = headers.includes("boughttimestamp") || headers.includes("soldtimestamp") || headers.includes("buyfillid");
  const isVestHeaders = !isTradovate && (headers.includes("realizedpnl") || headers.includes("market"));
  if (isVestHeaders && acct.platform === "tradovate") {
    return {
      ok: false,
      error: "This looks like a Vest Markets CSV, but the selected account is Tradovate. Switch to a Vest Markets account first.",
    };
  }
  if (isTradovate && acct.platform === "vest_markets") {
    return {
      ok: false,
      error: "This looks like a Tradovate CSV, but the selected account is Vest Markets. Switch to a Tradovate account first.",
    };
  }
  const isVest = isVestHeaders || acct.platform === "vest_markets";
  const source = isTradovate ? "tradovate" : isVest ? "vest_markets" : "generic";

  const pnlCol = findCol(["pnl", "realizedpnl", "netpnl", "profit", "profitloss", "closedpnl"]);
  const feeCol = findCol(["fee", "commission", "fees"]);
  const qtyCol = findCol(["qty", "quantity", "contracts", "contract", "size", "volume"]);
  const symCol = findCol(["symbol", "market", "contract", "instrument", "ticker", "pair"]);
  const soldTimeCol = isTradovate ? findCol(["soldtimestamp", "selltimestamp"]) : -1;
  const boughtTimeCol = isTradovate ? findCol(["boughttimestamp", "buytimestamp"]) : -1;
  const timeCol = isTradovate
    ? (soldTimeCol >= 0 ? soldTimeCol : boughtTimeCol >= 0 ? boughtTimeCol : findCol(["timestamp", "time"]))
    : findCol(["timestamp", "time", "createdat", "closedat", "exittime", "date"]);
  const applyCmeRollover = isTradovate || acct.platform === "tradovate";

  if (pnlCol < 0 || timeCol < 0) {
    return {
      ok: false,
      error: `Could not detect timestamp or PnL columns (found: ${rows[0].slice(0, 8).join(", ")}).`,
    };
  }

  const rawParsed: Array<{
    tradeDate: string;
    timeUtc5: string;
    tsMs: number;
    openTsMs: number | null;
    side: string;
    symbol: string | null;
    pnlCents: number;
    feeCents: number;
    rowSig: string;
  }> = [];

  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    if (!cols || cols.length <= Math.max(pnlCol, timeCol)) continue;
    const pnlCentsRaw = parseMoneyToCents(cols[pnlCol] || "");
    if (pnlCentsRaw === null) continue;
    const csvFeeCents = feeCol >= 0 ? Math.abs(parseMoneyToCents(cols[feeCol] || "") || 0) : 0;
    const symbol = symCol >= 0 ? (cols[symCol] || "").slice(0, 24) || null : null;

    let appliedFeeCents = 0;
    if (csvFeeCents > 0 && !isTradovate) {
      appliedFeeCents = csvFeeCents;
    } else if (settings.autoDeductFuturesFees && csvFeeCents === 0) {
      const root = extractFuturesRoot(symbol, settings.futuresFees);
      if (root && settings.futuresFees[root] > 0) {
        const rawQty = qtyCol >= 0 ? Math.abs(Number(String(cols[qtyCol] || "").replace(/[^0-9.]/g, ""))) : 1;
        const qty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;
        appliedFeeCents = Math.round(settings.futuresFees[root] * 100 * qty);
      }
    }

    const pnlCents = pnlCentsRaw - appliedFeeCents;
    if (pnlCents === 0 && !isTradovate) continue;

    let ts: { tradeDate: string; timeUtc5: string; tsMs: number } | null = null;
    let openTsMs: number | null = null;
    let side = "";
    if (isTradovate && soldTimeCol >= 0 && boughtTimeCol >= 0) {
      const soldTs = parseTimestampToUtc5(cols[soldTimeCol] || "", true, csvTzOffsetMins, applyCmeRollover);
      const boughtTs = parseTimestampToUtc5(cols[boughtTimeCol] || "", true, csvTzOffsetMins, applyCmeRollover);
      if (soldTs && boughtTs) {
        const isShort = boughtTs.tsMs > soldTs.tsMs;
        ts = isShort ? boughtTs : soldTs;
        openTsMs = isShort ? soldTs.tsMs : boughtTs.tsMs;
        side = isShort ? "S" : "L";
      } else {
        ts = soldTs || boughtTs;
      }
    } else {
      ts = parseTimestampToUtc5(cols[timeCol] || "", isTradovate, csvTzOffsetMins, applyCmeRollover);
    }
    if (!ts) continue;

    rawParsed.push({
      tradeDate: ts.tradeDate,
      timeUtc5: ts.timeUtc5,
      tsMs: ts.tsMs,
      openTsMs,
      side,
      symbol,
      pnlCents,
      feeCents: appliedFeeCents,
      rowSig: `${ts.tsMs}|${symbol || ""}|${pnlCentsRaw}|${cols.join("|")}`,
    });
  }

  if (!rawParsed.length) {
    return { ok: false, error: "No valid fills with timestamps and PnL were found in that CSV." };
  }

  // Merge multi-contract partial fills belonging to the same trade:
  // same symbol + same side + (same open time within 2s OR same close time within 2s).
  const groups: Array<typeof rawParsed> = [];
  for (const item of rawParsed) {
    const symKey = (item.symbol || "").trim().toUpperCase();
    const match = groups.find((g) => {
      const head = g[0];
      if ((head.symbol || "").trim().toUpperCase() !== symKey) return false;
      if (head.side !== item.side) return false;
      return g.some(
        (m) =>
          (m.openTsMs !== null && item.openTsMs !== null && Math.abs(m.openTsMs - item.openTsMs) <= 2000) ||
          Math.abs(m.tsMs - item.tsMs) <= 2000
      );
    });
    if (match) match.push(item);
    else groups.push([item]);
  }

  const parsed: Array<{
    tradeDate: string;
    timeUtc5: string;
    tsMs: number;
    symbol: string | null;
    pnlCents: number;
    feeCents: number;
    hash: string;
  }> = [];

  for (const g of groups) {
    if (g.length === 1) {
      const f = g[0];
      const hash = await sha256Hex(`${accountId}|${source}|${f.rowSig}`);
      parsed.push({
        tradeDate: f.tradeDate,
        timeUtc5: f.timeUtc5,
        tsMs: f.tsMs,
        symbol: f.symbol,
        pnlCents: f.pnlCents,
        feeCents: f.feeCents,
        hash,
      });
    } else {
      const maxTsMs = g.reduce((mx, f) => (f.tsMs > mx ? f.tsMs : mx), g[0].tsMs);
      const finalParts = toUtc5TradeParts(maxTsMs, applyCmeRollover);
      const sumPnlCents = g.reduce((acc, f) => acc + f.pnlCents, 0);
      const sumFeeCents = g.reduce((acc, f) => acc + f.feeCents, 0);
      const sigs = g.map((f) => f.rowSig).sort().join("||");
      const hash = await sha256Hex(`${accountId}|${source}|merged|${sigs}`);
      parsed.push({
        tradeDate: finalParts.tradeDate,
        timeUtc5: finalParts.timeUtc5,
        tsMs: maxTsMs,
        symbol: g[0].symbol,
        pnlCents: sumPnlCents,
        feeCents: sumFeeCents,
        hash,
      });
    }
  }

  const existingCsvByDate = await loadExistingFillsByDate(
    env,
    accountId,
    parsed.map((item) => item.tradeDate)
  );
  const csvToInsert: typeof parsed = [];
  let skipped = 0;
  for (const item of parsed) {
    const dayRows = existingCsvByDate.get(item.tradeDate);
    if (
      isNearDuplicateFill(dayRows, {
        hash: item.hash,
        tsMs: item.tsMs,
        symbol: item.symbol,
        pnlCents: item.pnlCents,
        pnlCentsRaw: item.pnlCents + item.feeCents,
        source,
        allowSameSourceFuzzy: false,
      })
    ) {
      skipped++;
      continue;
    }
    csvToInsert.push(item);
  }

  const nowSec = Math.floor(Date.now() / 1000);
  let inserted = 0;
  let totalPnlCents = 0;
  let totalFeeCents = 0;
  let latestDate: string | null = null;

  // Batch insert in chunks of 40 (D1 batch limit friendly)
  for (let i = 0; i < csvToInsert.length; i += 40) {
    const chunk = csvToInsert.slice(i, i + 40);
    const stmts = chunk.map((f) =>
      env.DB.prepare(
        `INSERT OR IGNORE INTO journal_fills
         (id, account_id, trade_date, stage, fill_time_utc5, fill_ts, symbol, pnl_cents, source, fill_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        `fill-${crypto.randomUUID().slice(0, 12)}`,
        accountId,
        f.tradeDate,
        stage,
        f.timeUtc5,
        f.tsMs,
        f.symbol,
        f.pnlCents,
        source,
        f.hash,
        nowSec
      )
    );
    const results = await env.DB.batch(stmts);
    for (let j = 0; j < results.length; j++) {
      const changes = Number(results[j].meta?.changes || 0);
      if (changes > 0) {
        inserted++;
        totalPnlCents += chunk[j].pnlCents;
        totalFeeCents += chunk[j].feeCents;
        if (!latestDate || chunk[j].tradeDate > latestDate) latestDate = chunk[j].tradeDate;
      } else {
        skipped++;
      }
    }
  }

  // Count how many of the parsed fills fall outside recorded global Start-Stop sessions
  const dates = [...new Set(parsed.map((p) => p.tradeDate))];
  const sessRes = await env.DB.prepare(
    `SELECT trade_date, start_utc5, end_utc5 FROM journal_sessions WHERE status = 'closed' AND (trader_id = ? OR account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))`
  )
    .bind(traderId, traderId)
    .all<{ trade_date: string; start_utc5: string; end_utc5: string | null }>();
  const sessByDate = new Map<string, Array<{ s: number; e: number }>>();
  for (const s of sessRes.results) {
    if (!dates.includes(s.trade_date)) continue;
    const arr = sessByDate.get(s.trade_date) || [];
    arr.push({ s: toMins(s.start_utc5), e: toMins(s.end_utc5 || s.start_utc5) });
    sessByDate.set(s.trade_date, arr);
  }
  let breaches = 0;
  for (const f of parsed) {
    const m = toMins(f.timeUtc5);
    const windows = sessByDate.get(f.tradeDate) || [];
    if (!windows.some((w) => m >= w.s && m <= w.e)) breaches++;
  }

  return {
    ok: true,
    source,
    stage,
    inserted,
    skipped,
    breaches,
    totalPnlUsd: Math.round(totalPnlCents) / 100,
    totalFeesUsd: Math.round(totalFeeCents) / 100,
    latestDate,
  };
}

export async function purgeJournalAccountRecords(
  env: Env,
  traderId: string,
  accountId: string,
  body: { scope?: string; stage?: string; tradeDate?: string }
): Promise<{ ok: boolean; deletedSessions?: number; deletedFills?: number; error?: string }> {
  const cleanId = (accountId || "").trim();
  if (!cleanId) return { ok: false, error: "Missing accountId." };

  const acct = await env.DB.prepare("SELECT id FROM journal_accounts WHERE id = ? AND trader_id = ?")
    .bind(cleanId, traderId)
    .first<{ id: string }>();
  if (!acct) return { ok: false, error: "Account not found." };

  const scope = body.scope === "fills" || body.scope === "sessions" ? body.scope : "all";
  const stage =
    body.stage === "eval" || body.stage === "funded" || body.stage === "live" ? body.stage : "all";
  const tradeDate = body.tradeDate ? body.tradeDate.trim() : "";
  if (tradeDate && !isValidDateStr(tradeDate)) {
    return { ok: false, error: "Invalid tradeDate." };
  }

  const fillWhereParts = ["account_id = ?"];
  const fillBinds: string[] = [cleanId];
  if (stage !== "all") {
    fillWhereParts.push("stage = ?");
    fillBinds.push(stage);
  }
  if (tradeDate) {
    fillWhereParts.push("trade_date = ?");
    fillBinds.push(tradeDate);
  }

  let deletedSessions = 0;
  let deletedFills = 0;

  if (scope === "sessions") {
    const sessWhereParts = ["(trader_id = ? OR account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))"];
    const sessBinds: string[] = [traderId, traderId];
    if (tradeDate) {
      sessWhereParts.push("trade_date = ?");
      sessBinds.push(tradeDate);
    }
    const res = await env.DB.prepare(`DELETE FROM journal_sessions WHERE ${sessWhereParts.join(" AND ")}`)
      .bind(...sessBinds)
      .run();
    deletedSessions = Number(res.meta?.changes || 0);
  }
  if (scope === "all" || scope === "fills") {
    const res = await env.DB.prepare(`DELETE FROM journal_fills WHERE ${fillWhereParts.join(" AND ")}`)
      .bind(...fillBinds)
      .run();
    deletedFills = Number(res.meta?.changes || 0);
  }

  return { ok: true, deletedSessions, deletedFills };
}

export interface TraderActivityDayDto {
  date: string;
  sessions: number;
  hrs: number;
  trades: number;
  wins: number;
  losses: number;
  breaches: number;
  outcome: "win" | "loss" | "session";
  level: 1 | 2 | 3;
  pnl?: number;
}

export interface TraderActivityHeatmapDto {
  todayUtc5: string;
  includePnl: boolean;
  days: Record<string, TraderActivityDayDto>;
}

export async function getTraderActivityHeatmap(
  env: Env,
  traderId: string,
  includePnl: boolean
): Promise<TraderActivityHeatmapDto> {
  const todayUtc5 = nowUtc5Parts().tradeDate;
  const cutoffDate = new Date(Date.parse(todayUtc5 + "T00:00:00Z") - 370 * 86400000)
    .toISOString()
    .slice(0, 10);

  await ensureJournalSchema(env);

  try {
    const [sessRes, fillRes] = await Promise.all([
      env.DB.prepare(
        `SELECT trade_date, status, start_utc5, end_utc5, total_hours
         FROM journal_sessions
         WHERE trade_date >= ?
           AND (trader_id = ? OR account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))`
      )
        .bind(cutoffDate, traderId, traderId)
        .all<{
          trade_date: string;
          status: string;
          start_utc5: string;
          end_utc5: string | null;
          total_hours: number;
        }>(),
      env.DB.prepare(
        `SELECT f.trade_date, f.fill_time_utc5, f.pnl_cents
         FROM journal_fills f
         JOIN journal_accounts a ON a.id = f.account_id
         WHERE a.trader_id = ? AND f.trade_date >= ?`
      )
        .bind(traderId, cutoffDate)
        .all<{
          trade_date: string;
          fill_time_utc5: string;
          pnl_cents: number;
        }>(),
    ]);

    const agg = new Map<
      string,
      {
        sessions: number;
        hrs: number;
        windows: Array<{ s: number; e: number }>;
        trades: number;
        wins: number;
        losses: number;
        pnlCents: number;
        breaches: number;
      }
    >();

    const getBucket = (dateStr: string) => {
      let b = agg.get(dateStr);
      if (!b) {
        b = {
          sessions: 0,
          hrs: 0,
          windows: [],
          trades: 0,
          wins: 0,
          losses: 0,
          pnlCents: 0,
          breaches: 0,
        };
        agg.set(dateStr, b);
      }
      return b;
    };

    for (const s of sessRes.results) {
      if (!s.trade_date || s.trade_date > todayUtc5) continue;
      const b = getBucket(s.trade_date);
      b.sessions += 1;
      if (s.status === "closed") {
        b.hrs += Number(s.total_hours || 0);
        b.windows.push({
          s: toMins(s.start_utc5),
          e: toMins(s.end_utc5 || s.start_utc5),
        });
      }
    }

    for (const f of fillRes.results) {
      if (!f.trade_date || f.trade_date > todayUtc5) continue;
      const b = getBucket(f.trade_date);
      b.trades += 1;
      const cents = Number(f.pnl_cents || 0);
      b.pnlCents += cents;
      if (cents > 0) b.wins += 1;
      else if (cents < 0) b.losses += 1;

      const fMin = toMins(f.fill_time_utc5);
      const ok = b.windows.some((w) => fMin >= w.s && fMin <= w.e);
      if (!ok) b.breaches += 1;
    }

    const days: Record<string, TraderActivityDayDto> = {};
    for (const [dateStr, b] of agg.entries()) {
      if (b.sessions === 0 && b.trades === 0) continue;

      let outcome: "win" | "loss" | "session" = "session";
      if (b.trades > 0) {
        if (b.pnlCents === 0 && b.wins === 0 && b.losses === 0) {
          outcome = "session";
        } else {
          outcome = b.pnlCents >= 0 ? "win" : "loss";
        }
      }

      let level: 1 | 2 | 3 = 1;
      if (outcome !== "session") {
        const absCents = Math.abs(b.pnlCents);
        level = absCents >= 60000 ? 3 : absCents >= 20000 ? 2 : 1;
      }

      const dto: TraderActivityDayDto = {
        date: dateStr,
        sessions: b.sessions,
        hrs: Number(b.hrs.toFixed(1)),
        trades: b.trades,
        wins: b.wins,
        losses: b.losses,
        breaches: b.breaches,
        outcome,
        level,
      };
      if (includePnl && b.trades > 0) {
        dto.pnl = Math.round(b.pnlCents) / 100;
      }
      days[dateStr] = dto;
    }

    return { todayUtc5, includePnl, days };
  } catch {
    return { todayUtc5, includePnl, days: {} };
  }
}

export interface TraderApiTokenDto {
  id: string;
  label: string;
  createdAt: number;
  lastUsedAt: number | null;
}

export async function listTraderApiTokens(env: Env, traderId: string): Promise<TraderApiTokenDto[]> {
  await ensureJournalSchema(env);
  const rows = await env.DB.prepare(
    "SELECT id, label, created_at, last_used_at FROM trader_api_tokens WHERE trader_id = ? ORDER BY created_at DESC LIMIT 20"
  )
    .bind(traderId)
    .all<{ id: string; label: string; created_at: number; last_used_at: number | null }>();
  return rows.results.map((r) => ({
    id: r.id,
    label: r.label,
    createdAt: r.created_at,
    lastUsedAt: r.last_used_at ?? null,
  }));
}

export async function createTraderApiToken(
  env: Env,
  traderId: string,
  rawLabel?: string
): Promise<{ ok: true; token: string; item: TraderApiTokenDto } | { ok: false; error: string }> {
  await ensureJournalSchema(env);
  const existing = await env.DB.prepare("SELECT COUNT(*) AS cnt FROM trader_api_tokens WHERE trader_id = ?")
    .bind(traderId)
    .first<{ cnt: number }>();
  if ((existing?.cnt || 0) >= 10) {
    return { ok: false, error: "Maximum of 10 active sync keys reached. Revoke an old key first." };
  }
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const token = `wot_${hex}`;
  const tokenHash = await sha256Hex(token);
  const id = `tok-${crypto.randomUUID().slice(0, 12)}`;
  const label = String(rawLabel || "Chrome Extension").trim().slice(0, 40) || "Chrome Extension";
  const nowSec = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    "INSERT INTO trader_api_tokens (id, trader_id, token_hash, label, created_at, last_used_at) VALUES (?, ?, ?, ?, ?, NULL)"
  )
    .bind(id, traderId, tokenHash, label, nowSec)
    .run();
  return {
    ok: true,
    token,
    item: { id, label, createdAt: nowSec, lastUsedAt: null },
  };
}

export async function revokeTraderApiToken(
  env: Env,
  traderId: string,
  tokenId: string
): Promise<{ ok: boolean }> {
  await ensureJournalSchema(env);
  const res = await env.DB.prepare("DELETE FROM trader_api_tokens WHERE id = ? AND trader_id = ?")
    .bind(tokenId, traderId)
    .run();
  return { ok: Number(res.meta?.changes || 0) > 0 };
}

export async function authenticateApiToken(
  env: Env,
  authHeader: string | null
): Promise<{ traderId: string; handle: string; plan: string } | null> {
  if (!authHeader) return null;
  const m = authHeader.match(/^Bearer\s+(wot_[a-f0-9]{32,128})$/i);
  if (!m) return null;
  await ensureJournalSchema(env);
  const tokenHash = await sha256Hex(m[1]);
  const row = await env.DB.prepare(
    "SELECT k.id AS token_id, t.id AS trader_id, t.handle, t.plan FROM trader_api_tokens k JOIN traders t ON t.id = k.trader_id WHERE k.token_hash = ?"
  )
    .bind(tokenHash)
    .first<{ token_id: string; trader_id: string; handle: string; plan: string }>();
  if (!row) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  await env.DB.prepare("UPDATE trader_api_tokens SET last_used_at = ? WHERE id = ?")
    .bind(nowSec, row.token_id)
    .run()
    .catch(() => {});
  return { traderId: row.trader_id, handle: row.handle, plan: row.plan };
}

export interface ExtensionFillInput {
  externalId?: string;
  symbol?: string;
  pnl?: number | string;
  fee?: number | string;
  qty?: number | string;
  closedAt?: string | number;
  side?: string;
  captureMode?: string;
  raw?: string;
}

interface ExistingDayFill {
  trade_date: string;
  fill_ts: number;
  symbol: string | null;
  pnl_cents: number;
  source: string;
  fill_hash: string;
}

function normFillSymbol(sym: string | null | undefined): string {
  return String(sym || "").trim().toUpperCase().replace(/[^A-Z0-9._/-]/g, "");
}

async function loadExistingFillsByDate(
  env: Env,
  accountId: string,
  tradeDates: string[]
): Promise<Map<string, ExistingDayFill[]>> {
  const byDate = new Map<string, ExistingDayFill[]>();
  const uniqueDates = Array.from(new Set(tradeDates.filter(Boolean)));
  for (let i = 0; i < uniqueDates.length; i += 30) {
    const chunk = uniqueDates.slice(i, i + 30);
    const placeholders = chunk.map(() => "?").join(",");
    const res = await env.DB.prepare(
      `SELECT trade_date, fill_ts, symbol, pnl_cents, source, fill_hash
       FROM journal_fills
       WHERE account_id = ? AND trade_date IN (${placeholders})`
    )
      .bind(accountId, ...chunk)
      .all<ExistingDayFill>();
    for (const row of res.results) {
      let arr = byDate.get(row.trade_date);
      if (!arr) {
        arr = [];
        byDate.set(row.trade_date, arr);
      }
      arr.push(row);
    }
  }
  return byDate;
}

function isNearDuplicateFill(
  existingRows: ExistingDayFill[] | undefined,
  candidate: {
    hash: string;
    tsMs: number;
    symbol: string | null;
    pnlCents: number;
    pnlCentsRaw?: number;
    source: string;
    allowSameSourceFuzzy?: boolean;
  }
): boolean {
  if (!existingRows || !existingRows.length) return false;
  const candSym = normFillSymbol(candidate.symbol);
  for (const row of existingRows) {
    if (row.fill_hash === candidate.hash) return true;
    const differentSource = row.source !== candidate.source;
    if (!differentSource && !candidate.allowSameSourceFuzzy) continue;
    if (Math.abs(Number(row.fill_ts) - candidate.tsMs) > 5000) continue;
    const rowSym = normFillSymbol(row.symbol);
    if (candSym && rowSym && candSym !== rowSym) continue;
    if (
      row.pnl_cents === candidate.pnlCents ||
      (candidate.pnlCentsRaw !== undefined && row.pnl_cents === candidate.pnlCentsRaw)
    ) {
      return true;
    }
  }
  return false;
}

export async function ingestExtensionFills(
  env: Env,
  traderId: string,
  payload: {
    accountId?: string;
    source?: string;
    stage?: string;
    tzOffsetMins?: number;
    fills?: ExtensionFillInput[];
  }
): Promise<{
  ok: boolean;
  inserted?: number;
  skipped?: number;
  totalPnlCents?: number;
  totalFeeCents?: number;
  latestDate?: string | null;
  error?: string;
}> {
  await ensureJournalSchema(env);
  const accountId = String(payload.accountId || "").trim();
  if (!accountId) return { ok: false, error: "accountId is required." };

  const acct = await env.DB.prepare("SELECT id, stage, platform FROM journal_accounts WHERE id = ? AND trader_id = ?")
    .bind(accountId, traderId)
    .first<{ id: string; stage: string; platform: string }>();
  if (!acct) return { ok: false, error: "Journal account not found." };

  const rawSource = String(payload.source || "").trim().toLowerCase();
  const cleanSource = rawSource.replace(/[^a-z0-9_-]/g, "").slice(0, 32);
  const source =
    cleanSource === "myfundedperpetuals" || cleanSource === "mfp"
      ? "myfundedperps"
      : cleanSource === "vest"
      ? "vest_markets"
      : cleanSource || (acct.platform === "vest_markets" ? "vest_markets" : "mcp");

  if (source === "vest_markets" && acct.platform === "tradovate") {
    return {
      ok: false,
      error: "Vest Markets fills cannot be logged to a Tradovate account. Select a Vest Markets account instead.",
    };
  }
  if ((source === "tradingview" || source === "tradovate") && acct.platform === "vest_markets") {
    return {
      ok: false,
      error: "TradingView/Tradovate fills cannot be logged to a Vest Markets account. Select a Tradovate account instead.",
    };
  }

  const fills = Array.isArray(payload.fills) ? payload.fills.slice(0, 200) : [];
  if (!fills.length) return { ok: false, error: "No fills provided." };

  const stage = normalizeTradeStage(payload.stage, normalizeTradeStage(acct.stage, "funded"));
  const settings = await getJournalSettings(env, traderId);
  const tzOffsetMins = typeof payload.tzOffsetMins === "number" && Number.isFinite(payload.tzOffsetMins) ? payload.tzOffsetMins : null;

  const parsed: Array<{
    tradeDate: string;
    timeUtc5: string;
    tsMs: number;
    symbol: string | null;
    pnlCents: number;
    pnlCentsRaw: number;
    feeCents: number;
    hash: string;
    captureMode: string;
  }> = [];

  for (const f of fills) {
    if (!f || typeof f !== "object") continue;
    let pnlCentsRaw: number | null = null;
    if (typeof f.pnl === "number" && Number.isFinite(f.pnl)) {
      pnlCentsRaw = Math.round(f.pnl * 100);
    } else if (f.pnl !== undefined && f.pnl !== null) {
      pnlCentsRaw = parseMoneyToCents(String(f.pnl));
    }
    if (pnlCentsRaw === null) continue;

    const symbol = f.symbol ? String(f.symbol).trim().slice(0, 24) || null : null;
    let explicitFeeCents = 0;
    if (typeof f.fee === "number" && Number.isFinite(f.fee)) {
      explicitFeeCents = Math.abs(Math.round(f.fee * 100));
    } else if (f.fee !== undefined && f.fee !== null && String(f.fee).trim() !== "") {
      explicitFeeCents = Math.abs(parseMoneyToCents(String(f.fee)) || 0);
    }

    let appliedFeeCents = 0;
    if (explicitFeeCents > 0) {
      appliedFeeCents = explicitFeeCents;
    } else if (settings.autoDeductFuturesFees && source === "tradingview") {
      const root = extractFuturesRoot(symbol, settings.futuresFees);
      if (root && settings.futuresFees[root] > 0) {
        const rawQty = f.qty !== undefined ? Math.abs(Number(String(f.qty).replace(/[^0-9.]/g, ""))) : 1;
        const qty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;
        appliedFeeCents = Math.round(settings.futuresFees[root] * 100 * qty);
      }
    }

    const pnlCents = pnlCentsRaw - appliedFeeCents;

    const applyCmeRollover = source === "tradingview" || acct.platform === "tradovate";
    let ts: { tradeDate: string; timeUtc5: string; tsMs: number } | null = null;
    if (typeof f.closedAt === "number" && Number.isFinite(f.closedAt)) {
      const tsMs = f.closedAt < 1e12 ? Math.round(f.closedAt * 1000) : Math.round(f.closedAt);
      ts = toUtc5TradeParts(tsMs, applyCmeRollover);
    } else if (typeof f.closedAt === "string" && f.closedAt.trim()) {
      ts = parseTimestampToUtc5(f.closedAt, false, tzOffsetMins, applyCmeRollover);
      if (!ts) {
        const parsedMs = Date.parse(f.closedAt);
        if (Number.isFinite(parsedMs)) {
          ts = toUtc5TradeParts(parsedMs, applyCmeRollover);
        }
      }
    }
    // Never synthesize Date.now() — missing timestamps break idempotency and create duplicates
    if (!ts) {
      continue;
    }

    const normSym = normFillSymbol(symbol);
    const normSide = String(f.side || "").trim().toLowerCase();
    const extId = String(f.externalId || "").trim();
    const tsSec = Math.floor(ts.tsMs / 1000);
    const hashInput = extId.startsWith("net:")
      ? `${accountId}|${source}|${extId}`
      : `${accountId}|${source}|${extId}|${tsSec}|${normSym}|${pnlCentsRaw}|${normSide}`;
    const hash = await sha256Hex(hashInput);
    parsed.push({
      tradeDate: ts.tradeDate,
      timeUtc5: ts.timeUtc5,
      tsMs: ts.tsMs,
      symbol,
      pnlCents,
      pnlCentsRaw,
      feeCents: appliedFeeCents,
      hash,
      captureMode: f.captureMode || "",
    });
  }

  if (!parsed.length) return { ok: false, error: "No valid fills with timestamps could be parsed." };

  const existingByDate = await loadExistingFillsByDate(
    env,
    accountId,
    parsed.map((item) => item.tradeDate)
  );

  const toInsert: typeof parsed = [];
  const batchHashes = new Set<string>();
  let skipped = 0;

  for (const item of parsed) {
    if (batchHashes.has(item.hash)) {
      skipped++;
      continue;
    }
    const dayRows = existingByDate.get(item.tradeDate);
    // Allow fuzzy match within tradingview ONLY when captureMode is DOM/fallback (protects net vs DOM overlap),
    // while never false-positiving distinct network execution IDs on rapid identical scalps.
    const allowSameSourceFuzzy = item.captureMode === "dom";
    if (
      isNearDuplicateFill(dayRows, {
        hash: item.hash,
        tsMs: item.tsMs,
        symbol: item.symbol,
        pnlCents: item.pnlCents,
        pnlCentsRaw: item.pnlCentsRaw,
        source,
        allowSameSourceFuzzy,
      })
    ) {
      skipped++;
      continue;
    }
    batchHashes.add(item.hash);
    toInsert.push(item);
  }

  const nowSec = Math.floor(Date.now() / 1000);
  let inserted = 0;
  let totalPnlCents = 0;
  let totalFeeCents = 0;
  let latestDate: string | null = null;

  for (let i = 0; i < toInsert.length; i += 40) {
    const chunk = toInsert.slice(i, i + 40);
    const stmts = chunk.map((f) =>
      env.DB.prepare(
        `INSERT OR IGNORE INTO journal_fills
         (id, account_id, trade_date, stage, fill_time_utc5, fill_ts, symbol, pnl_cents, source, fill_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        `fill-${crypto.randomUUID().slice(0, 12)}`,
        accountId,
        f.tradeDate,
        stage,
        f.timeUtc5,
        f.tsMs,
        f.symbol,
        f.pnlCents,
        source,
        f.hash,
        nowSec
      )
    );
    const results = await env.DB.batch(stmts);
    for (let j = 0; j < results.length; j++) {
      const changes = Number(results[j].meta?.changes || 0);
      if (changes > 0) {
        inserted++;
        totalPnlCents += chunk[j].pnlCents;
        totalFeeCents += chunk[j].feeCents;
        if (!latestDate || chunk[j].tradeDate > latestDate) latestDate = chunk[j].tradeDate;
      } else {
        skipped++;
      }
    }
  }

  return { ok: true, inserted, skipped, totalPnlCents, totalFeeCents, latestDate };
}

export async function getActiveJournalSession(
  env: Env,
  traderId: string
): Promise<JournalActiveSessionDto | null> {
  await ensureJournalSchema(env);
  const row = await env.DB.prepare(
    `SELECT * FROM journal_sessions
     WHERE status = 'live'
       AND (trader_id = ? OR account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))
     ORDER BY started_at DESC
     LIMIT 1`
  )
    .bind(traderId, traderId)
    .first<JournalSessionRow>();
  if (!row) return null;
  return {
    id: row.id,
    tradeDate: row.trade_date,
    startUtc5: row.start_utc5,
    startedTs: row.started_at,
    moodLog: parseMoodLog(row.mood_log_json),
    bpmLog: parseTelemetryLog(row.telemetry_json),
  };
}

export type PnlVisibility = "public" | "view_once" | "members" | "private";
export type PnlDisplayUnit = "usd" | "rr";

export interface PublicPnlFillDto {
  symbol: string;
  pnl: number;
  timeUtc5?: string | null;
  stage?: TradeStage;
  inHours?: boolean;
}

export interface PublicPnlSessionDto {
  startUtc5: string;
  endUtc5: string | null;
  hours: number;
  stage?: TradeStage;
  moods: MoodCheckpoint[];
}

export interface PublicPnlDayDto {
  pnl: number;
  grossProfit: number;
  grossLoss: number;
  trades: number;
  wins: number;
  losses: number;
  symbols: Record<string, { pnl: number; trades: number }>;
  fills: PublicPnlFillDto[];
  stagePnl?: Partial<Record<TradeStage, number>>;
  inHoursCount?: number;
  outOfHoursCount?: number;
  maxLossBreach?: boolean;
  sessions?: PublicPnlSessionDto[];
}

export interface PublicPnlStageSummaryDto {
  pnl: number;
  days: number;
  trades: number;
}

export interface PublicPnlAccountDto {
  id: string;
  firm: string;
  label: string;
  platform: "tradovate" | "vest_markets" | "other";
  stage: "eval" | "funded" | "live" | "blown";
  days: Record<string, PublicPnlDayDto>;
  stageSummary?: Record<TradeStage, PublicPnlStageSummaryDto>;
  rank?: AccountRankDto;
}

export type PnlStageBadge = "eval" | "funded" | "payout_generated" | "live" | "blown" | "hidden";

export interface PublicPnlSiblingDto {
  shareId: string;
  title: string;
  stageBadge: Exclude<PnlStageBadge, "hidden"> | null;
  current: boolean;
}

export interface PublicPnlCalendarDto {
  traderId: string;
  shareId: string;
  visibility: PnlVisibility;
  title: string | null;
  accountName?: string | null;
  stageBadge?: Exclude<PnlStageBadge, "hidden"> | null;
  displayUnit?: PnlDisplayUnit;
  showDiscipline?: boolean;
  tradingWindows?: Array<{ name: string; startUtc5: string; endUtc5: string }>;
  activeSession?: { startUtc5: string; startedTs: number } | null;
  todayUtc5: string;
  accounts: PublicPnlAccountDto[];
  siblingAccounts?: PublicPnlSiblingDto[];
}

export interface PnlShareConfigDto {
  activeAccountId: string | null;
  shareId: string;
  visibility: PnlVisibility;
  title: string | null;
  stageBadge: PnlStageBadge | null;
  displayUnit: PnlDisplayUnit;
  rUnitUsd: number | null;
  dailyMaxLossUsd: number;
  showDiscipline: boolean;
  accounts: Array<{
    id: string;
    firm: string;
    label: string;
    stage: string;
    platform: string;
    shareId: string | null;
    visibility: PnlVisibility;
    title: string | null;
    stageBadge: PnlStageBadge | null;
    displayUnit: PnlDisplayUnit;
    rUnitUsd: number | null;
    dailyMaxLossUsd: number;
    showDiscipline: boolean;
  }>;
}

const PNL_SHARE_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

function generatePnlShareId(len = 10): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += PNL_SHARE_ALPHABET[bytes[i] % PNL_SHARE_ALPHABET.length];
  }
  return out;
}

function normalizePnlVisibility(v: unknown): PnlVisibility {
  if (v === "public" || v === "view_once" || v === "members" || v === "private") return v;
  return "public";
}

function sanitizePnlTitle(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const clean = v.trim().replace(/[\r\n\t]+/g, " ").slice(0, 60).trim();
  return clean.length > 0 ? clean : null;
}

function normalizePnlStageBadge(v: unknown): PnlStageBadge | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  if (
    s === "eval" ||
    s === "funded" ||
    s === "payout_generated" ||
    s === "live" ||
    s === "blown" ||
    s === "hidden"
  ) {
    return s;
  }
  return null;
}

const STAGE_PROGRESSION_ORDER: Record<string, number> = { eval: 1, funded: 2, live: 3 };

function effectivePnlStageOverride(
  accountStage: string | null | undefined,
  rawOverride: string | null | undefined
): PnlStageBadge | null {
  const override = normalizePnlStageBadge(rawOverride);
  if (!override) return null;
  if (override === "hidden" || override === "payout_generated") return override;
  const acct = (accountStage || "").trim().toLowerCase();
  if (override === acct) return null;
  if (
    STAGE_PROGRESSION_ORDER[override] !== undefined &&
    STAGE_PROGRESSION_ORDER[acct] !== undefined &&
    STAGE_PROGRESSION_ORDER[acct] > STAGE_PROGRESSION_ORDER[override]
  ) {
    return null;
  }
  return override;
}

function resolvePublicStageBadge(
  accountStage: string | null | undefined,
  rawOverride: string | null | undefined
): Exclude<PnlStageBadge, "hidden"> | null {
  const acctStage: Exclude<PnlStageBadge, "hidden"> =
    accountStage === "eval" || accountStage === "funded" || accountStage === "live" || accountStage === "blown"
      ? accountStage
      : "funded";
  const override = effectivePnlStageOverride(acctStage, rawOverride);
  if (override === "hidden") return null;
  return override || acctStage;
}

function normalizePnlDisplayUnit(v: unknown): PnlDisplayUnit {
  return v === "rr" ? "rr" : "usd";
}

function sanitizePnlRCents(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.max(100, Math.min(100_000_000, Math.round(n * 100)));
}

async function isShareIdTaken(env: Env, candidate: string): Promise<boolean> {
  const [aHit, tHit] = await Promise.all([
    env.DB.prepare("SELECT 1 AS x FROM journal_accounts WHERE pnl_share_id = ? LIMIT 1").bind(candidate).first(),
    env.DB.prepare("SELECT 1 AS x FROM traders WHERE pnl_share_id = ? LIMIT 1").bind(candidate).first(),
  ]);
  return Boolean(aHit || tHit);
}

async function ensureAccountPnlShareId(env: Env, traderId: string, accountId: string): Promise<string> {
  let row = await env.DB.prepare(
    "SELECT pnl_share_id FROM journal_accounts WHERE id = ? AND trader_id = ?"
  )
    .bind(accountId, traderId)
    .first<{ pnl_share_id: string | null }>();
  let shareId = row?.pnl_share_id?.trim().toLowerCase() || "";
  if (shareId) return shareId;
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = generatePnlShareId(10);
    if (await isShareIdTaken(env, candidate)) continue;
    try {
      await env.DB.prepare(
        "UPDATE journal_accounts SET pnl_share_id = ? WHERE id = ? AND trader_id = ? AND (pnl_share_id IS NULL OR pnl_share_id = '')"
      )
        .bind(candidate, accountId, traderId)
        .run();
      row = await env.DB.prepare(
        "SELECT pnl_share_id FROM journal_accounts WHERE id = ? AND trader_id = ?"
      )
        .bind(accountId, traderId)
        .first<{ pnl_share_id: string | null }>();
      shareId = row?.pnl_share_id?.trim().toLowerCase() || "";
      if (shareId) return shareId;
    } catch {
      // Unique constraint collision — retry
    }
  }
  return "";
}

export async function getOrCreatePnlShareConfig(
  env: Env,
  traderId: string,
  requestedAccountId?: string
): Promise<PnlShareConfigDto> {
  await ensureJournalSchema(env);
  const acctsRes = await env.DB.prepare(
    `SELECT id, firm, label, stage, platform, daily_max_loss_cents, pnl_share_id, pnl_visibility, pnl_title, pnl_stage_label, pnl_unit, pnl_r_cents, pnl_show_discipline
     FROM journal_accounts
     WHERE trader_id = ?
     ORDER BY sort_order ASC, created_at ASC`
  )
    .bind(traderId)
    .all<{
      id: string;
      firm: string;
      label: string;
      stage: string;
      platform: string;
      daily_max_loss_cents: number;
      pnl_share_id: string | null;
      pnl_visibility: string | null;
      pnl_title: string | null;
      pnl_stage_label: string | null;
      pnl_unit: string | null;
      pnl_r_cents: number | null;
      pnl_show_discipline: number | null;
    }>();

  const rows = acctsRes.results;
  const target =
    (requestedAccountId ? rows.find((a) => a.id === requestedAccountId) : null) ||
    rows[0] ||
    null;

  let activeShareId = "";
  if (target) {
    activeShareId = target.pnl_share_id?.trim().toLowerCase() || "";
    if (!activeShareId) {
      activeShareId = await ensureAccountPnlShareId(env, traderId, target.id);
      target.pnl_share_id = activeShareId;
    }
  }

  return {
    activeAccountId: target ? target.id : null,
    shareId: activeShareId,
    visibility: normalizePnlVisibility(target?.pnl_visibility),
    title: target?.pnl_title || null,
    stageBadge: effectivePnlStageOverride(target?.stage, target?.pnl_stage_label),
    displayUnit: normalizePnlDisplayUnit(target?.pnl_unit),
    rUnitUsd: target?.pnl_r_cents && target.pnl_r_cents > 0 ? Math.round(target.pnl_r_cents) / 100 : null,
    dailyMaxLossUsd: Math.round((target?.daily_max_loss_cents || 0) / 100),
    showDiscipline: Boolean(target?.pnl_show_discipline),
    accounts: rows.map((a) => ({
      id: a.id,
      firm: a.firm,
      label: a.label,
      stage: a.stage,
      platform: a.platform,
      shareId: a.pnl_share_id?.trim().toLowerCase() || null,
      visibility: normalizePnlVisibility(a.pnl_visibility),
      title: a.pnl_title || null,
      stageBadge: effectivePnlStageOverride(a.stage, a.pnl_stage_label),
      displayUnit: normalizePnlDisplayUnit(a.pnl_unit),
      rUnitUsd: a.pnl_r_cents && a.pnl_r_cents > 0 ? Math.round(a.pnl_r_cents) / 100 : null,
      dailyMaxLossUsd: Math.round((a.daily_max_loss_cents || 0) / 100),
      showDiscipline: Boolean(a.pnl_show_discipline),
    })),
  };
}

export async function updatePnlShareConfig(
  env: Env,
  traderId: string,
  body: {
    accountId?: string;
    visibility?: string;
    title?: string | null;
    stageBadge?: string | null;
    displayUnit?: string;
    rUnitUsd?: number | null;
    showDiscipline?: boolean;
  }
): Promise<{ ok: boolean; config?: PnlShareConfigDto; error?: string }> {
  await ensureJournalSchema(env);
  const current = await getOrCreatePnlShareConfig(env, traderId, body.accountId);
  if (!current.activeAccountId) {
    return { ok: false, error: "No account found." };
  }

  let nextVis: PnlVisibility = current.visibility;
  if (body.visibility !== undefined) {
    if (
      body.visibility !== "public" &&
      body.visibility !== "view_once" &&
      body.visibility !== "members" &&
      body.visibility !== "private"
    ) {
      return { ok: false, error: "Invalid visibility mode." };
    }
    nextVis = body.visibility;
  }

  const activeAcctRow = current.accounts.find((a) => a.id === current.activeAccountId) || null;
  const nextTitle = body.title !== undefined ? sanitizePnlTitle(body.title) : current.title;
  const rawStageBadge =
    body.stageBadge !== undefined
      ? (body.stageBadge === null || body.stageBadge === "" || body.stageBadge === "auto"
          ? null
          : normalizePnlStageBadge(body.stageBadge))
      : current.stageBadge;
  const nextStageBadge =
    rawStageBadge && activeAcctRow && rawStageBadge === activeAcctRow.stage ? null : rawStageBadge;
  const nextDisplayUnit: PnlDisplayUnit =
    body.displayUnit !== undefined ? normalizePnlDisplayUnit(body.displayUnit) : current.displayUnit;
  const nextRCents: number | null =
    body.rUnitUsd !== undefined
      ? sanitizePnlRCents(body.rUnitUsd)
      : current.rUnitUsd !== null
      ? Math.round(current.rUnitUsd * 100)
      : null;
  const nextShowDiscipline: number =
    body.showDiscipline !== undefined ? (body.showDiscipline ? 1 : 0) : current.showDiscipline ? 1 : 0;

  await env.DB.prepare(
    "UPDATE journal_accounts SET pnl_visibility = ?, pnl_title = ?, pnl_stage_label = ?, pnl_unit = ?, pnl_r_cents = ?, pnl_show_discipline = ? WHERE id = ? AND trader_id = ?"
  )
    .bind(
      nextVis,
      nextTitle,
      nextStageBadge,
      nextDisplayUnit,
      nextRCents,
      nextShowDiscipline,
      current.activeAccountId,
      traderId
    )
    .run();

  const config = await getOrCreatePnlShareConfig(env, traderId, current.activeAccountId);
  return { ok: true, config };
}

export async function rotatePnlShareId(
  env: Env,
  traderId: string,
  accountId?: string
): Promise<{ ok: boolean; shareId?: string; accountId?: string; error?: string }> {
  await ensureJournalSchema(env);
  const current = await getOrCreatePnlShareConfig(env, traderId, accountId);
  if (!current.activeAccountId) {
    return { ok: false, error: "No account found." };
  }
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = generatePnlShareId(10);
    if (await isShareIdTaken(env, candidate)) continue;
    try {
      await env.DB.prepare(
        "UPDATE journal_accounts SET pnl_share_id = ? WHERE id = ? AND trader_id = ?"
      )
        .bind(candidate, current.activeAccountId, traderId)
        .run();
      return { ok: true, shareId: candidate, accountId: current.activeAccountId };
    } catch {
      // Unique constraint collision — retry
    }
  }
  return { ok: false, error: "Could not rotate link. Please try again." };
}

function aggregatePublicFills(
  fills: Array<{ trade_date: string; symbol: string | null; pnl_cents: number; fill_time_utc5?: string | null; stage?: string | null }>,
  opts?: {
    fallbackStage?: TradeStage;
    rCents?: number | null;
    showDiscipline?: boolean;
    dailyMaxLossCents?: number;
    closedSessions?: Array<{
      trade_date: string;
      stage?: string | null;
      start_utc5: string;
      end_utc5: string | null;
      total_hours: number;
      mood_log_json: string | null;
    }>;
  }
): {
  days: Record<string, PublicPnlDayDto>;
  stageSummary: Record<TradeStage, PublicPnlStageSummaryDto>;
} {
  const fallbackStage: TradeStage = opts?.fallbackStage || "funded";
  const rCents = opts?.rCents && opts.rCents > 0 ? opts.rCents : null;
  const scaleVal = (cents: number): number =>
    rCents ? Math.round((cents / rCents) * 100) / 100 : Math.round(cents) / 100;

  const showDisc = Boolean(opts?.showDiscipline);
  const maxLossCents = Number(opts?.dailyMaxLossCents || 0);
  const sessByDate = new Map<
    string,
    Array<{ s: number; e: number; dto: PublicPnlSessionDto }>
  >();
  if (showDisc && Array.isArray(opts?.closedSessions)) {
    for (const s of opts.closedSessions) {
      const arr = sessByDate.get(s.trade_date) || [];
      arr.push({
        s: toMins(s.start_utc5),
        e: toMins(s.end_utc5 || s.start_utc5),
        dto: {
          startUtc5: s.start_utc5,
          endUtc5: s.end_utc5 || null,
          hours: Math.round(Number(s.total_hours || 0) * 10) / 10,
          stage: normalizeTradeStage(s.stage, fallbackStage),
          moods: parseMoodLog(s.mood_log_json),
        },
      });
      sessByDate.set(s.trade_date, arr);
    }
  }

  const stageTotalsCents: Record<TradeStage, number> = { eval: 0, funded: 0, live: 0 };
  const stageTrades: Record<TradeStage, number> = { eval: 0, funded: 0, live: 0 };
  const stageDates: Record<TradeStage, Set<string>> = {
    eval: new Set(),
    funded: new Set(),
    live: new Set(),
  };

  const dayAcc = new Map<
    string,
    {
      pnlCents: number;
      grossProfitCents: number;
      grossLossCents: number;
      trades: number;
      wins: number;
      losses: number;
      inHoursCount: number;
      outOfHoursCount: number;
      symCents: Record<string, { pnlCents: number; trades: number }>;
      stageCents: Partial<Record<TradeStage, number>>;
      fills: PublicPnlFillDto[];
    }
  >();
  for (const f of fills) {
    let d = dayAcc.get(f.trade_date);
    if (!d) {
      d = {
        pnlCents: 0,
        grossProfitCents: 0,
        grossLossCents: 0,
        trades: 0,
        wins: 0,
        losses: 0,
        inHoursCount: 0,
        outOfHoursCount: 0,
        symCents: {},
        stageCents: {},
        fills: [],
      };
      dayAcc.set(f.trade_date, d);
    }
    const c = Number(f.pnl_cents || 0);
    const st = normalizeTradeStage(f.stage, fallbackStage);
    stageTotalsCents[st] += c;
    stageTrades[st] += 1;
    stageDates[st].add(f.trade_date);
    d.stageCents[st] = (d.stageCents[st] || 0) + c;

    d.pnlCents += c;
    d.trades += 1;
    if (c > 0) {
      d.wins += 1;
      d.grossProfitCents += c;
    } else if (c < 0) {
      d.losses += 1;
      d.grossLossCents += Math.abs(c);
    }
    const sym = (f.symbol || "OTHER").trim().toUpperCase() || "OTHER";
    if (!d.symCents[sym]) d.symCents[sym] = { pnlCents: 0, trades: 0 };
    d.symCents[sym].pnlCents += c;
    d.symCents[sym].trades += 1;

    const timeStr = (f.fill_time_utc5 || "").trim() || null;
    const fillDto: PublicPnlFillDto = {
      symbol: sym,
      pnl: scaleVal(c),
      timeUtc5: timeStr,
      stage: st,
    };
    if (showDisc && timeStr) {
      const fm = toMins(timeStr);
      const dSess = sessByDate.get(f.trade_date) || [];
      const ok = dSess.length > 0 ? dSess.some((s) => fm >= s.s && fm <= s.e) : false;
      fillDto.inHours = ok;
      if (ok) d.inHoursCount += 1;
      else d.outOfHoursCount += 1;
    }
    d.fills.push(fillDto);
  }

  const days: Record<string, PublicPnlDayDto> = {};
  for (const [dateStr, d] of dayAcc.entries()) {
    const symbols: Record<string, { pnl: number; trades: number }> = {};
    for (const [sym, sv] of Object.entries(d.symCents)) {
      symbols[sym] = { pnl: scaleVal(sv.pnlCents), trades: sv.trades };
    }
    const stagePnl: Partial<Record<TradeStage, number>> = {};
    for (const st of ["eval", "funded", "live"] as TradeStage[]) {
      if (d.stageCents[st] !== undefined) {
        stagePnl[st] = scaleVal(d.stageCents[st] || 0);
      }
    }
    const dayDto: PublicPnlDayDto = {
      pnl: scaleVal(d.pnlCents),
      grossProfit: scaleVal(d.grossProfitCents),
      grossLoss: scaleVal(d.grossLossCents),
      trades: d.trades,
      wins: d.wins,
      losses: d.losses,
      symbols,
      fills: d.fills,
      stagePnl,
    };
    if (showDisc) {
      dayDto.inHoursCount = d.inHoursCount;
      dayDto.outOfHoursCount = d.outOfHoursCount;
      dayDto.maxLossBreach = maxLossCents > 0 && d.pnlCents < -maxLossCents;
      const dSess = sessByDate.get(dateStr);
      if (dSess && dSess.length > 0) {
        dayDto.sessions = dSess.map((s) => s.dto);
      }
    }
    days[dateStr] = dayDto;
  }
  const stageSummary: Record<TradeStage, PublicPnlStageSummaryDto> = {
    eval: { pnl: scaleVal(stageTotalsCents.eval), days: stageDates.eval.size, trades: stageTrades.eval },
    funded: { pnl: scaleVal(stageTotalsCents.funded), days: stageDates.funded.size, trades: stageTrades.funded },
    live: { pnl: scaleVal(stageTotalsCents.live), days: stageDates.live.size, trades: stageTrades.live },
  };
  return { days, stageSummary };
}

export async function getPublicPnlByShareId(
  env: Env,
  rawShareId: string
): Promise<PublicPnlCalendarDto | null> {
  await ensureJournalSchema(env);
  const shareId = rawShareId.trim().toLowerCase();
  if (!/^[a-z0-9]{6,32}$/.test(shareId)) return null;

  // 1. Primary: per-account share link
  const acct = await env.DB.prepare(
    `SELECT id, trader_id, firm, label, platform, stage, size_usd, daily_max_loss_cents, pnl_share_id, pnl_visibility, pnl_title, pnl_stage_label, pnl_unit, pnl_r_cents, pnl_show_discipline
     FROM journal_accounts
     WHERE pnl_share_id = ?
     LIMIT 1`
  )
    .bind(shareId)
    .first<{
      id: string;
      trader_id: string | null;
      firm: string;
      label: string;
      platform: "tradovate" | "vest_markets" | "other";
      stage: "eval" | "funded" | "live" | "blown";
      size_usd: number;
      daily_max_loss_cents: number;
      pnl_share_id: string;
      pnl_visibility: string | null;
      pnl_title: string | null;
      pnl_stage_label: string | null;
      pnl_unit: string | null;
      pnl_r_cents: number | null;
      pnl_show_discipline: number | null;
    }>();

  const buildRankDaysFromRaw = (
    rawFills: Array<{ trade_date: string; pnl_cents: number; fill_time_utc5: string | null }>,
    closedSessions: Array<{ trade_date: string; start_utc5: string; end_utc5: string | null }>
  ) => {
    const sessByDate = new Map<string, Array<{ s: number; e: number }>>();
    for (const s of closedSessions) {
      const arr = sessByDate.get(s.trade_date) || [];
      arr.push({ s: toMins(s.start_utc5), e: toMins(s.end_utc5 || s.start_utc5) });
      sessByDate.set(s.trade_date, arr);
    }
    const byDate = new Map<string, { pnlCents: number; fills: Array<{ ok?: boolean }> }>();
    for (const f of rawFills) {
      const cur = byDate.get(f.trade_date) || { pnlCents: 0, fills: [] };
      cur.pnlCents += f.pnl_cents;
      if (f.fill_time_utc5) {
        const fm = toMins(f.fill_time_utc5);
        const dSess = sessByDate.get(f.trade_date) || [];
        cur.fills.push({ ok: dSess.some((s) => fm >= s.s && fm <= s.e) });
      }
      byDate.set(f.trade_date, cur);
    }
    return Array.from(byDate.entries()).map(([date, v]) => ({
      date,
      pnl: Math.round(v.pnlCents) / 100,
      fills: v.fills,
    }));
  };

  if (acct) {
    const acctVisibility = normalizePnlVisibility(acct.pnl_visibility);
    const showDiscipline = Boolean(acct.pnl_show_discipline);
    const displayUnit = normalizePnlDisplayUnit(acct.pnl_unit);
    const resolvedRCents =
      displayUnit === "rr"
        ? (acct.pnl_r_cents && acct.pnl_r_cents > 0
            ? acct.pnl_r_cents
            : acct.daily_max_loss_cents > 0
            ? acct.daily_max_loss_cents
            : 10000)
        : null;

    const [fillsRes, liveSess, closedSessRes, windowsRes, siblingsRes] = await Promise.all([
      env.DB.prepare(
        `SELECT trade_date, symbol, pnl_cents, fill_time_utc5, stage
         FROM journal_fills
         WHERE account_id = ?
         ORDER BY trade_date ASC, fill_time_utc5 ASC`
      )
        .bind(acct.id)
        .all<{ trade_date: string; symbol: string | null; pnl_cents: number; fill_time_utc5: string | null; stage: string | null }>(),
      env.DB.prepare(
        `SELECT start_utc5, started_at
         FROM journal_sessions
         WHERE status = 'live'
           AND (account_id = ? OR (trader_id IS NOT NULL AND trader_id = ?))
         ORDER BY started_at DESC
         LIMIT 1`
      )
        .bind(acct.id, acct.trader_id || "")
        .first<{ start_utc5: string; started_at: number }>(),
      env.DB.prepare(
        `SELECT trade_date, stage, start_utc5, end_utc5, total_hours, mood_log_json
         FROM journal_sessions
         WHERE status = 'closed'
           AND (account_id = ? OR (trader_id IS NOT NULL AND trader_id = ?))
         ORDER BY trade_date ASC, start_utc5 ASC`
      )
        .bind(acct.id, acct.trader_id || "")
        .all<{
          trade_date: string;
          stage: string | null;
          start_utc5: string;
          end_utc5: string | null;
          total_hours: number;
          mood_log_json: string | null;
        }>(),
      showDiscipline && acct.trader_id
        ? env.DB.prepare(
            `SELECT name, start_utc5, end_utc5
             FROM journal_windows
             WHERE trader_id = ?
             ORDER BY sort_order ASC, created_at ASC`
          )
            .bind(acct.trader_id)
            .all<{ name: string; start_utc5: string; end_utc5: string }>()
        : Promise.resolve({ results: [] as Array<{ name: string; start_utc5: string; end_utc5: string }> }),
      acctVisibility === "public" && acct.trader_id
        ? env.DB.prepare(
            `SELECT id, firm, label, stage, pnl_share_id, pnl_title, pnl_stage_label
             FROM journal_accounts
             WHERE trader_id = ?
               AND pnl_share_id IS NOT NULL
               AND TRIM(pnl_share_id) != ''
               AND COALESCE(pnl_visibility, 'public') = 'public'
             ORDER BY sort_order ASC, created_at ASC`
          )
            .bind(acct.trader_id)
            .all<{
              id: string;
              firm: string;
              label: string;
              stage: string;
              pnl_share_id: string;
              pnl_title: string | null;
              pnl_stage_label: string | null;
            }>()
        : Promise.resolve({
            results: [] as Array<{
              id: string;
              firm: string;
              label: string;
              stage: string;
              pnl_share_id: string;
              pnl_title: string | null;
              pnl_stage_label: string | null;
            }>,
          }),
    ]);

    const resolvedStageBadge = resolvePublicStageBadge(acct.stage, acct.pnl_stage_label);

    const siblingAccounts: PublicPnlSiblingDto[] | undefined =
      siblingsRes.results.length > 1
        ? siblingsRes.results.map((row) => {
            const custom = (row.pnl_title || "").trim();
            const fallbackName = [row.firm, row.label]
              .map((s) => (s || "").trim())
              .filter(Boolean)
              .join(" · ");
            return {
              shareId: row.pnl_share_id.trim().toLowerCase(),
              title: custom || fallbackName || "PnL Calendar",
              stageBadge: resolvePublicStageBadge(row.stage, row.pnl_stage_label),
              current: row.id === acct.id,
            };
          })
        : undefined;

    const accountName = [acct.firm, acct.label].map((s) => (s || "").trim()).filter(Boolean).join(" · ") || null;
    const acctRank = computeAccountRank({
      stage: acct.stage,
      sizeUsd: acct.size_usd,
      dailyMaxLoss: Math.round((acct.daily_max_loss_cents || 0) / 100),
      days: buildRankDaysFromRaw(fillsRes.results, closedSessRes.results),
    });
    const aggregated = aggregatePublicFills(fillsRes.results, {
      fallbackStage: normalizeTradeStage(acct.stage),
      rCents: resolvedRCents,
      showDiscipline,
      dailyMaxLossCents: acct.daily_max_loss_cents,
      closedSessions: closedSessRes.results,
    });

    return {
      traderId: acct.trader_id || "",
      shareId: acct.pnl_share_id,
      visibility: acctVisibility,
      title: acct.pnl_title || null,
      accountName,
      stageBadge: resolvedStageBadge,
      displayUnit,
      showDiscipline,
      tradingWindows: showDiscipline
        ? windowsRes.results.map((w) => ({ name: w.name, startUtc5: w.start_utc5, endUtc5: w.end_utc5 }))
        : undefined,
      activeSession: liveSess
        ? { startUtc5: liveSess.start_utc5, startedTs: Number(liveSess.started_at || 0) }
        : null,
      todayUtc5: nowUtc5Parts().tradeDate,
      accounts: [
        {
          id: "acct_1",
          firm: "",
          label: "",
          platform: acct.platform,
          stage: acct.stage,
          days: aggregated.days,
          stageSummary: aggregated.stageSummary,
          rank: acctRank,
        },
      ],
      siblingAccounts,
    };
  }

  // 2. Legacy fallback: trader-level share link (still strictly anonymized — no firm/label/stage)
  const trader = await env.DB.prepare(
    "SELECT id, pnl_share_id, pnl_visibility, pnl_title FROM traders WHERE pnl_share_id = ?"
  )
    .bind(shareId)
    .first<{
      id: string;
      pnl_share_id: string;
      pnl_visibility: string | null;
      pnl_title: string | null;
    }>();
  if (!trader) return null;

  const [acctsRes, closedSessRes] = await Promise.all([
    env.DB.prepare(
      `SELECT id, platform, stage, size_usd, daily_max_loss_cents
       FROM journal_accounts
       WHERE trader_id = ? AND is_public_pnl = 1
       ORDER BY sort_order ASC, created_at ASC`
    )
      .bind(trader.id)
      .all<{ id: string; platform: "tradovate" | "vest_markets" | "other"; stage: "eval" | "funded" | "live" | "blown"; size_usd: number; daily_max_loss_cents: number }>(),
    env.DB.prepare(
      `SELECT trade_date, start_utc5, end_utc5
       FROM journal_sessions
       WHERE status = 'closed'
         AND (trader_id = ? OR account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))`
    )
      .bind(trader.id, trader.id)
      .all<{ trade_date: string; start_utc5: string; end_utc5: string | null }>(),
  ]);

  const fillsByAccount = new Map<string, Array<{ trade_date: string; symbol: string | null; pnl_cents: number; fill_time_utc5: string | null; stage: string | null }>>();
  if (acctsRes.results.length > 0) {
    const ids = acctsRes.results.map((a) => a.id);
    const placeholders = ids.map(() => "?").join(",");
    const fillsRes = await env.DB.prepare(
      `SELECT account_id, trade_date, symbol, pnl_cents, fill_time_utc5, stage
       FROM journal_fills
       WHERE account_id IN (${placeholders})
       ORDER BY trade_date ASC, fill_time_utc5 ASC`
    )
      .bind(...ids)
      .all<{ account_id: string; trade_date: string; symbol: string | null; pnl_cents: number; fill_time_utc5: string | null; stage: string | null }>();
    for (const f of fillsRes.results) {
      const arr = fillsByAccount.get(f.account_id) || [];
      arr.push(f);
      fillsByAccount.set(f.account_id, arr);
    }
  }

  const accounts: PublicPnlAccountDto[] = acctsRes.results.map((a, idx) => {
    const rawFills = fillsByAccount.get(a.id) || [];
    const aggregated = aggregatePublicFills(rawFills, { fallbackStage: normalizeTradeStage(a.stage) });
    return {
      id: `acct_${idx + 1}`,
      firm: "",
      label: acctsRes.results.length > 1 ? `Account ${idx + 1}` : "",
      platform: a.platform,
      stage: a.stage,
      days: aggregated.days,
      stageSummary: aggregated.stageSummary,
      rank: computeAccountRank({
        stage: a.stage,
        sizeUsd: a.size_usd,
        dailyMaxLoss: Math.round((a.daily_max_loss_cents || 0) / 100),
        days: buildRankDaysFromRaw(rawFills, closedSessRes.results),
      }),
    };
  });
  assignUserAccountRanks(accounts);

  const liveSess = await env.DB.prepare(
    `SELECT start_utc5, started_at
     FROM journal_sessions
     WHERE status = 'live'
       AND (trader_id = ? OR account_id IN (SELECT id FROM journal_accounts WHERE trader_id = ?))
     ORDER BY started_at DESC
     LIMIT 1`
  )
    .bind(trader.id, trader.id)
    .first<{ start_utc5: string; started_at: number }>();

  return {
    traderId: trader.id,
    shareId: trader.pnl_share_id,
    visibility: normalizePnlVisibility(trader.pnl_visibility),
    title: trader.pnl_title || null,
    activeSession: liveSess
      ? { startUtc5: liveSess.start_utc5, startedTs: Number(liveSess.started_at || 0) }
      : null,
    todayUtc5: nowUtc5Parts().tradeDate,
    accounts,
  };
}

export async function getTraderTopPublicRank(
  env: Env,
  traderId: string
): Promise<{ rank: AccountRankDto; shareId: string } | null> {
  await ensureJournalSchema(env);
  const acctsRes = await env.DB.prepare(
    `SELECT id, stage, size_usd, daily_max_loss_cents, pnl_share_id
     FROM journal_accounts
     WHERE trader_id = ? AND pnl_share_id IS NOT NULL AND (pnl_visibility IS NULL OR pnl_visibility != 'private')`
  )
    .bind(traderId)
    .all<{ id: string; stage: "eval" | "funded" | "live" | "blown"; size_usd: number; daily_max_loss_cents: number; pnl_share_id: string }>();
  if (!acctsRes.results.length) return null;

  const ids = acctsRes.results.map((a) => a.id);
  const placeholders = ids.map(() => "?").join(",");
  const [fillsRes, closedSessRes] = await Promise.all([
    env.DB.prepare(
      `SELECT account_id, trade_date, pnl_cents, fill_time_utc5
       FROM journal_fills
       WHERE account_id IN (${placeholders})
       ORDER BY trade_date ASC`
    )
      .bind(...ids)
      .all<{ account_id: string; trade_date: string; pnl_cents: number; fill_time_utc5: string | null }>(),
    env.DB.prepare(
      `SELECT trade_date, start_utc5, end_utc5
       FROM journal_sessions
       WHERE status = 'closed'
         AND (trader_id = ? OR account_id IN (${placeholders}))`
    )
      .bind(traderId, ...ids)
      .all<{ trade_date: string; start_utc5: string; end_utc5: string | null }>(),
  ]);

  const sessByDate = new Map<string, Array<{ s: number; e: number }>>();
  for (const s of closedSessRes.results) {
    const arr = sessByDate.get(s.trade_date) || [];
    arr.push({ s: toMins(s.start_utc5), e: toMins(s.end_utc5 || s.start_utc5) });
    sessByDate.set(s.trade_date, arr);
  }
  const fillsByAcct = new Map<string, Array<{ trade_date: string; pnl_cents: number; fill_time_utc5: string | null }>>();
  for (const f of fillsRes.results) {
    const arr = fillsByAcct.get(f.account_id) || [];
    arr.push(f);
    fillsByAcct.set(f.account_id, arr);
  }

  let best: { rank: AccountRankDto; shareId: string } | null = null;
  for (const a of acctsRes.results) {
    const raw = fillsByAcct.get(a.id) || [];
    const byDate = new Map<string, { pnlCents: number; fills: Array<{ ok?: boolean }> }>();
    for (const f of raw) {
      const cur = byDate.get(f.trade_date) || { pnlCents: 0, fills: [] };
      cur.pnlCents += f.pnl_cents;
      if (f.fill_time_utc5) {
        const fm = toMins(f.fill_time_utc5);
        const dSess = sessByDate.get(f.trade_date) || [];
        cur.fills.push({ ok: dSess.some((s) => fm >= s.s && fm <= s.e) });
      }
      byDate.set(f.trade_date, cur);
    }
    const rank = computeAccountRank({
      stage: a.stage,
      sizeUsd: a.size_usd,
      dailyMaxLoss: Math.round((a.daily_max_loss_cents || 0) / 100),
      days: Array.from(byDate.entries()).map(([date, v]) => ({
        date,
        pnl: Math.round(v.pnlCents) / 100,
        fills: v.fills,
      })),
    });
    if (!best) {
      best = { rank, shareId: a.pnl_share_id };
    } else {
      const curScore = rank.score ?? -1;
      const bestScore = best.rank.score ?? -1;
      if (curScore > bestScore) best = { rank, shareId: a.pnl_share_id };
    }
  }
  return best;
}

