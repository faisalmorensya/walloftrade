export type RankTierId =
  | "legend"
  | "master"
  | "diamond"
  | "platinum"
  | "gold"
  | "silver"
  | "bronze"
  | "unranked"
  | "blown";

export interface RankTierMeta {
  id: RankTierId;
  name: string;
  minScore: number;
  maxScore: number;
  tagline: string;
  fg: string;
  bg: string;
  border: string;
  iconColor: string;
  svg: string;
}

export interface RankCoachSignals {
  totalFills: number;
  avgFillsPerDay: number;
  maxFillsInDay: number;
  overtradeDays: number;
  overtrading: boolean;
  offHoursBreaches: number;
  maxLossBreaches: number;
  winDays: number;
  lossDays: number;
  winRatePct: number;
}

export interface RankCoachComment {
  source: "heuristic" | "api" | "mcp";
  headline: string;
  reasons: string[];
  improvements: string[];
  signals: RankCoachSignals;
}

export interface AccountRankBreakdown {
  edge: number; // 0..45
  edgeMax: 45;
  discipline: number; // 0..35
  disciplineMax: 35;
  survival: number; // 0..20
  survivalMax: 20;
  profitFactor: number | null;
  returnPct: number;
  inHoursPct: number | null;
  cleanDaysPct: number;
  maxDrawdownPct: number;
  tradingDays: number;
  breaches: number;
  maxLossBreaches: number;
}

export interface AccountRankDto {
  tier: RankTierId;
  label: string;
  score: number | null; // null when unranked
  daysLogged: number;
  daysRequired: number;
  nextTier: RankTierId | null;
  nextTierLabel: string | null;
  pointsToNext: number | null;
  userRank?: number | null; // #1, #2, #3 within this user's active accounts
  userAccountCount?: number;
  breakdown: AccountRankBreakdown;
  coach: RankCoachComment;
}

/**
 * Normalized, PII-free payload for swapping the built-in heuristic coach
 * to an external LLM API or MCP tool without changing any UI code.
 */
export interface RankCoachPayload {
  tier: RankTierId;
  label: string;
  score: number | null;
  nextTier: RankTierId | null;
  nextTierLabel: string | null;
  pointsToNext: number | null;
  daysLogged: number;
  daysRequired: number;
  stage?: string;
  breakdown: AccountRankBreakdown;
  signals: RankCoachSignals;
}

export interface RankCoachProvider {
  readonly source: "heuristic" | "api" | "mcp";
  generate(payload: RankCoachPayload): Promise<RankCoachComment>;
}

const SVG_ATTRS =
  'viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const RANK_TIERS: Record<RankTierId, RankTierMeta> = {
  legend: {
    id: "legend",
    name: "Legend",
    minScore: 92,
    maxScore: 100,
    tagline: "Elite edge, iron discipline, minimal drawdown.",
    fg: "#854d0e",
    bg: "#fefce8",
    border: "#fde047",
    iconColor: "#ca8a04",
    svg: `<svg ${SVG_ATTRS}><path vector-effect="non-scaling-stroke" d="M2.5 11.25L3.5 5.25L6.25 7.75L8 3.25L9.75 7.75L12.5 5.25L13.5 11.25Z"/><path vector-effect="non-scaling-stroke" d="M3 13.5h10"/></svg>`,
  },
  master: {
    id: "master",
    name: "Master",
    minScore: 82,
    maxScore: 91,
    tagline: "Sustained profitability with near-zero rule breaks.",
    fg: "#4338ca",
    bg: "#eef2ff",
    border: "#c7d2fe",
    iconColor: "#4f46e5",
    svg: `<svg ${SVG_ATTRS}><path vector-effect="non-scaling-stroke" d="M8 1.75L9.65 6.35L14.25 8L9.65 9.65L8 14.25L6.35 9.65L1.75 8L6.35 6.35Z"/></svg>`,
  },
  diamond: {
    id: "diamond",
    name: "Diamond",
    minScore: 72,
    maxScore: 81,
    tagline: "Sharp expectancy and strong session discipline.",
    fg: "#0369a1",
    bg: "#f0f9ff",
    border: "#bae6fd",
    iconColor: "#0284c7",
    svg: `<svg ${SVG_ATTRS}><path vector-effect="non-scaling-stroke" d="M4.5 2.75h7l2.75 3.75L8 13.75L1.75 6.5Z"/><path vector-effect="non-scaling-stroke" d="M2.25 6.5h11.5"/></svg>`,
  },
  platinum: {
    id: "platinum",
    name: "Platinum",
    minScore: 60,
    maxScore: 71,
    tagline: "Positive edge backed by controlled risk.",
    fg: "#0f766e",
    bg: "#f0fdfa",
    border: "#99f6e4",
    iconColor: "#0d9488",
    svg: `<svg ${SVG_ATTRS}><path vector-effect="non-scaling-stroke" d="M8 1.75L13.25 4.25v4.2c0 2.85-2.15 4.75-5.25 5.8-3.1-1.05-5.25-2.95-5.25-5.8v-4.2Z"/><path vector-effect="non-scaling-stroke" d="M5.75 8.5L8 6.5l2.25 2"/></svg>`,
  },
  gold: {
    id: "gold",
    name: "Gold",
    minScore: 48,
    maxScore: 59,
    tagline: "Developing edge; tightening rules lifts you fast.",
    fg: "#92400e",
    bg: "#fffbeb",
    border: "#fde68a",
    iconColor: "#d97706",
    svg: `<svg ${SVG_ATTRS}><path vector-effect="non-scaling-stroke" d="M3.5 7.5L8 3.5l4.5 4"/><path vector-effect="non-scaling-stroke" d="M3.5 12L8 8l4.5 4"/></svg>`,
  },
  silver: {
    id: "silver",
    name: "Silver",
    minScore: 35,
    maxScore: 47,
    tagline: "In the arena; focus on cutting off-hours leaks.",
    fg: "#334155",
    bg: "#f8fafc",
    border: "#cbd5e1",
    iconColor: "#64748b",
    svg: `<svg ${SVG_ATTRS}><path vector-effect="non-scaling-stroke" d="M8 2L13 4.5v3.9c0 2.75-2.05 4.65-5 5.6-2.95-.95-5-2.85-5-5.6V4.5Z"/></svg>`,
  },
  bronze: {
    id: "bronze",
    name: "Bronze",
    minScore: 0,
    maxScore: 34,
    tagline: "Early footing; protect daily loss limits first.",
    fg: "#9a3412",
    bg: "#fff7ed",
    border: "#fed7aa",
    iconColor: "#c2410c",
    svg: `<svg ${SVG_ATTRS}><path vector-effect="non-scaling-stroke" d="M3.5 10.25L8 5.75l4.5 4.5"/></svg>`,
  },
  unranked: {
    id: "unranked",
    name: "Unranked",
    minScore: 0,
    maxScore: 0,
    tagline: "Log at least 5 trading days to calibrate.",
    fg: "#52525b",
    bg: "#f5f5f3",
    border: "#e4e4e0",
    iconColor: "#71717a",
    svg: `<svg ${SVG_ATTRS}><path vector-effect="non-scaling-stroke" stroke-dasharray="2.2 2" d="M8 2.25L13.75 8L8 13.75L2.25 8Z"/></svg>`,
  },
  blown: {
    id: "blown",
    name: "Blown",
    minScore: 0,
    maxScore: 0,
    tagline: "Account closed out; reset on a fresh ledger.",
    fg: "#b91c1c",
    bg: "#fef2f2",
    border: "#fecaca",
    iconColor: "#dc2626",
    svg: `<svg ${SVG_ATTRS}><path vector-effect="non-scaling-stroke" d="M8 2L13 4.5v3.9c0 2.75-2.05 4.65-5 5.6-2.95-.95-5-2.85-5-5.6V4.5Z"/><path vector-effect="non-scaling-stroke" d="M3.25 12.75L12.75 3.25"/></svg>`,
  },
};

export const ACTIVE_RANK_LADDER: RankTierMeta[] = [
  RANK_TIERS.legend,
  RANK_TIERS.master,
  RANK_TIERS.diamond,
  RANK_TIERS.platinum,
  RANK_TIERS.gold,
  RANK_TIERS.silver,
  RANK_TIERS.bronze,
];

export const MIN_RANK_DAYS = 5;

export interface RankDayInput {
  date: string;
  pnl: number | null;
  fills?: Array<{ ok?: boolean }>;
  breachesCount?: number;
}

export interface RankAccountInput {
  stage: "eval" | "funded" | "live" | "blown";
  sizeUsd?: number | null;
  dailyMaxLoss?: number | null;
  days: RankDayInput[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerpBand(value: number, x0: number, y0: number, x1: number, y1: number): number {
  if (x1 === x0) return y1;
  const t = clamp((value - x0) / (x1 - x0), 0, 1);
  return y0 + t * (y1 - y0);
}

export function scoreToTier(score: number): RankTierMeta {
  for (const tier of ACTIVE_RANK_LADDER) {
    if (score >= tier.minScore) return tier;
  }
  return RANK_TIERS.bronze;
}

export function getNextTier(tierId: RankTierId): RankTierMeta | null {
  const idx = ACTIVE_RANK_LADDER.findIndex((t) => t.id === tierId);
  if (idx <= 0) return null;
  return ACTIVE_RANK_LADDER[idx - 1];
}

export function generateHeuristicRankCoach(payload: RankCoachPayload): RankCoachComment {
  const { tier, label, nextTierLabel, pointsToNext, daysLogged, daysRequired, breakdown: b, signals: s } = payload;
  const reasons: string[] = [];
  const improvements: string[] = [];

  if (tier === "blown") {
    if (s.maxLossBreaches > 0) {
      reasons.push(`Daily max-loss limit was breached on ${s.maxLossBreaches} trading day${s.maxLossBreaches === 1 ? "" : "s"}.`);
    }
    if (s.overtrading) {
      reasons.push(`Overtrading showed up with ${s.avgFillsPerDay} fills/day (peak ${s.maxFillsInDay} in one session).`);
    }
    if (b.maxDrawdownPct > 5) {
      reasons.push(`Peak-to-trough drawdown reached ${b.maxDrawdownPct.toFixed(1)}% of account size.`);
    }
    if (!reasons.length) {
      reasons.push("This account is marked blown and archived from active ranking.");
    }
    improvements.push("Start a fresh account with a hard daily stop and half-size risk for your first 5 days.");
    if (s.overtrading) {
      improvements.push("Cap daily fills at 4–6 trades so one rough session cannot spiral.");
    } else {
      improvements.push("Log every session inside your defined trading window before scaling size.");
    }
    return {
      source: "heuristic",
      headline: "Account blown — protect daily loss limits before scaling again.",
      reasons: reasons.slice(0, 3),
      improvements: improvements.slice(0, 3),
      signals: s,
    };
  }

  if (tier === "unranked") {
    const left = Math.max(1, daysRequired - daysLogged);
    reasons.push(`Only ${daysLogged} of ${daysRequired} minimum trading days logged so far.`);
    if (s.overtrading) {
      reasons.push(`Early overtrading flag: averaging ${s.avgFillsPerDay} fills/day (peak ${s.maxFillsInDay}).`);
    } else if (s.offHoursBreaches > 0) {
      reasons.push(`${s.offHoursBreaches} off-hours fill${s.offHoursBreaches === 1 ? "" : "s"} logged outside your session window.`);
    }
    improvements.push(`Log ${left} more trading day${left === 1 ? "" : "s"} to unlock your official tier.`);
    if (s.overtrading) {
      improvements.push("Keep daily trade count tight (≤ 6 fills/day) during calibration so your initial rank starts high.");
    } else {
      improvements.push("Stick to your trading hours and daily max loss so your Discipline score opens near 35/35.");
    }
    return {
      source: "heuristic",
      headline: `Calibrating — ${left} more trading day${left === 1 ? "" : "s"} to unlock your rank.`,
      reasons: reasons.slice(0, 3),
      improvements: improvements.slice(0, 3),
      signals: s,
    };
  }

  const nextTarget = nextTierLabel ? `${nextTierLabel}${pointsToNext ? ` (+${pointsToNext} pts)` : ""}` : "Legend";

  // Diagnose concrete behavioral & statistical drivers
  const issues: Array<{ weight: number; tag: string; reason: string; fix: string }> = [];

  if (s.overtrading) {
    issues.push({
      weight: 95,
      tag: "Overtrading",
      reason: `Overtrading detected: averaging ${s.avgFillsPerDay} fills/day across ${b.tradingDays}d (${s.overtradeDays} heavy-volume day${s.overtradeDays === 1 ? "" : "s"}, peak ${s.maxFillsInDay} fills).`,
      fix: "Set a hard cap of 4–6 fills per session and step away after 2 consecutive red trades.",
    });
  }

  if (s.offHoursBreaches > 0 && (b.inHoursPct === null || b.inHoursPct < 95)) {
    const discGap = Math.max(2, b.disciplineMax - b.discipline);
    issues.push({
      weight: 90,
      tag: "Off-hours trading",
      reason: `${s.offHoursBreaches} fill${s.offHoursBreaches === 1 ? "" : "s"} taken outside your logged sessions (${b.inHoursPct !== null ? `${b.inHoursPct}% in-hours` : "off-hours breaches"}).`,
      fix: `Trade strictly inside your active session window to recover up to +${Math.min(discGap, 12)} Discipline pts.`,
    });
  }

  if (s.maxLossBreaches > 0) {
    issues.push({
      weight: 92,
      tag: "Daily loss breaches",
      reason: `Daily max-loss limit was breached on ${s.maxLossBreaches} of ${b.tradingDays} trading days (${b.cleanDaysPct}% clean).`,
      fix: "Lock out your platform immediately at your daily max loss — 0 breaches over the next 5 sessions lifts Discipline fast.",
    });
  }

  if (b.profitFactor !== null && b.profitFactor < 1.35) {
    issues.push({
      weight: 85,
      tag: "Thin edge",
      reason: `Profit Factor is ${b.profitFactor.toFixed(2)} with ${b.returnPct >= 0 ? "+" : ""}${b.returnPct.toFixed(1)}% return (${s.winDays}W/${s.lossDays}L).`,
      fix: "Cut losers faster or hold A+ winners longer — lifting Profit Factor above 1.6 adds the biggest boost to Edge (45 pts max).",
    });
  } else if (b.returnPct < 2 && b.edge < 34) {
    issues.push({
      weight: 70,
      tag: "Modest net return",
      reason: `Net return is ${b.returnPct >= 0 ? "+" : ""}${b.returnPct.toFixed(1)}% of account size (Edge ${b.edge}/${b.edgeMax}).`,
      fix: "Stay selective on A+ setups to compound net return past +4% without increasing risk per trade.",
    });
  }

  if (b.maxDrawdownPct > 4) {
    issues.push({
      weight: 80,
      tag: "Deep drawdown",
      reason: `Peak-to-trough drawdown reached ${b.maxDrawdownPct.toFixed(1)}% of account size (Survival ${b.survival}/${b.survivalMax}).`,
      fix: "Trim position size during red streaks until drawdown stays under 3% of account size.",
    });
  }

  if (b.tradingDays < 15 && tier !== "legend") {
    issues.push({
      weight: 55,
      tag: "Small sample",
      reason: `Sample depth is ${b.tradingDays} trading days (full Survival sample credit unlocks at 22+ days).`,
      fix: `Keep logging clean sessions — building past 15–22 trading days adds steady Survival points toward ${nextTarget}.`,
    });
  }

  issues.sort((a, bItem) => bItem.weight - a.weight);

  for (const item of issues.slice(0, 3)) {
    reasons.push(item.reason);
    improvements.push(item.fix);
  }

  if (tier === "legend") {
    if (!reasons.length) {
      reasons.push(
        `Strong across all three pillars: Edge ${b.edge}/${b.edgeMax}, Discipline ${b.discipline}/${b.disciplineMax}, Survival ${b.survival}/${b.survivalMax}.`
      );
    }
    if (!improvements.length) {
      improvements.push("Protect your Legend standing by keeping off-hours breaches at 0 and drawdown under 2%.");
    }
    return {
      source: "heuristic",
      headline: "Top-tier execution — edge, discipline, and drawdown are all dialed in.",
      reasons: reasons.slice(0, 3),
      improvements: improvements.slice(0, 3),
      signals: s,
    };
  }

  if (!reasons.length) {
    reasons.push(
      `Balanced profile in ${label} (Edge ${b.edge}/${b.edgeMax}, Discipline ${b.discipline}/${b.disciplineMax}, Survival ${b.survival}/${b.survivalMax}).`
    );
  }
  if (!improvements.length) {
    improvements.push(`Keep compounding clean, in-hours sessions to gain ${pointsToNext ?? 5} pts and reach ${nextTarget}.`);
  }

  const topTwo = issues.slice(0, 2).map((x) => x.tag.toLowerCase());
  const headline =
    topTwo.length >= 2
      ? `${capitalize(topTwo[0])} and ${topTwo[1]} are holding you in ${label}.`
      : topTwo.length === 1
      ? `${capitalize(topTwo[0])} is the main gap between ${label} and ${nextTierLabel || "the next tier"}.`
      : `Solid footing in ${label} — ${pointsToNext ?? ""} pts away from ${nextTierLabel || "the next tier"}.`;

  return {
    source: "heuristic",
    headline,
    reasons: reasons.slice(0, 3),
    improvements: improvements.slice(0, 3),
    signals: s,
  };
}

function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

export function buildRankCoachPayload(rank: Omit<AccountRankDto, "coach">, signals: RankCoachSignals, stage?: string): RankCoachPayload {
  return {
    tier: rank.tier,
    label: rank.label,
    score: rank.score,
    nextTier: rank.nextTier,
    nextTierLabel: rank.nextTierLabel,
    pointsToNext: rank.pointsToNext,
    daysLogged: rank.daysLogged,
    daysRequired: rank.daysRequired,
    stage,
    breakdown: rank.breakdown,
    signals,
  };
}

export const heuristicRankCoachProvider: RankCoachProvider = {
  source: "heuristic",
  async generate(payload: RankCoachPayload): Promise<RankCoachComment> {
    return generateHeuristicRankCoach(payload);
  },
};

/**
 * Drop-in adapter for plugging in an external HTTP API or MCP bridge later.
 * Expects JSON response `{ headline: string, reasons: string[], improvements: string[] }`
 * and falls back safely to the built-in heuristic coach on any error/timeout.
 */
export function createApiRankCoachProvider(opts: {
  endpoint: string;
  apiKey?: string;
  source?: "api" | "mcp";
  timeoutMs?: number;
}): RankCoachProvider {
  const source = opts.source || "api";
  const timeoutMs = opts.timeoutMs ?? 4500;
  return {
    source,
    async generate(payload: RankCoachPayload): Promise<RankCoachComment> {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (opts.apiKey) headers["Authorization"] = `Bearer ${opts.apiKey}`;
        const res = await fetch(opts.endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        if (!res.ok) return generateHeuristicRankCoach(payload);
        const data = (await res.json()) as Partial<RankCoachComment>;
        if (
          typeof data.headline === "string" &&
          data.headline.trim() &&
          Array.isArray(data.reasons) &&
          Array.isArray(data.improvements)
        ) {
          return {
            source,
            headline: data.headline.trim(),
            reasons: data.reasons.map((r) => String(r)).filter(Boolean).slice(0, 3),
            improvements: data.improvements.map((r) => String(r)).filter(Boolean).slice(0, 3),
            signals: payload.signals,
          };
        }
        return generateHeuristicRankCoach(payload);
      } catch {
        return generateHeuristicRankCoach(payload);
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export async function resolveRankCoachComment(
  rank: AccountRankDto,
  provider: RankCoachProvider = heuristicRankCoachProvider,
  stage?: string
): Promise<RankCoachComment> {
  const payload = buildRankCoachPayload(rank, rank.coach.signals, stage);
  return provider.generate(payload);
}

/**
 * Pure per-account rank calculator (0-100, NO consistency rule):
 * - Edge (45 pts): Profit Factor (25) + Net Return % of account size (20)
 * - Discipline (35 pts): In-hours fill ratio (20) + Daily Max Loss adherence (15)
 * - Survival & Sample (20 pts): Peak-to-trough Drawdown control (12) + Trading Days depth (8)
 */
export function computeAccountRank(input: RankAccountInput): AccountRankDto {
  const sizeUsd = input.sizeUsd && input.sizeUsd > 0 ? input.sizeUsd : 50000;
  const dailyMaxLoss = input.dailyMaxLoss && input.dailyMaxLoss > 0 ? input.dailyMaxLoss : 0;

  const activeDays = input.days
    .filter((d) => d.pnl !== null && Number.isFinite(d.pnl))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  const tradingDays = activeDays.length;
  let grossProfit = 0;
  let grossLoss = 0;
  let netPnl = 0;
  let totalTimedFills = 0;
  let okFills = 0;
  let breaches = 0;
  let maxLossBreaches = 0;
  let totalFills = 0;
  let maxFillsInDay = 0;
  let overtradeDays = 0;
  let winDays = 0;
  let lossDays = 0;

  let equity = 0;
  let peak = 0;
  let maxDd = 0;

  for (const d of activeDays) {
    const p = Number(d.pnl || 0);
    netPnl += p;
    if (p > 0) {
      grossProfit += p;
      winDays++;
    } else if (p < 0) {
      grossLoss += Math.abs(p);
      lossDays++;
    }

    equity += p;
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDd) maxDd = dd;

    if (dailyMaxLoss > 0 && p < -dailyMaxLoss) {
      maxLossBreaches++;
    }

    const dayFillsCount = Array.isArray(d.fills) ? d.fills.length : 0;
    totalFills += dayFillsCount;
    if (dayFillsCount > maxFillsInDay) maxFillsInDay = dayFillsCount;
    if (dayFillsCount >= 8 || (dayFillsCount >= 6 && p < 0)) {
      overtradeDays++;
    }

    if (Array.isArray(d.fills) && d.fills.length > 0) {
      for (const f of d.fills) {
        if (typeof f.ok === "boolean") {
          totalTimedFills++;
          if (f.ok) okFills++;
          else breaches++;
        }
      }
    } else if (typeof d.breachesCount === "number" && d.breachesCount > 0) {
      breaches += d.breachesCount;
    }
  }

  const avgFillsPerDay = tradingDays > 0 ? Number((totalFills / tradingDays).toFixed(1)) : 0;
  const signals: RankCoachSignals = {
    totalFills,
    avgFillsPerDay,
    maxFillsInDay,
    overtradeDays,
    overtrading: overtradeDays >= 2 || avgFillsPerDay >= 7 || maxFillsInDay >= 12,
    offHoursBreaches: breaches,
    maxLossBreaches,
    winDays,
    lossDays,
    winRatePct: tradingDays > 0 ? Math.round((winDays / tradingDays) * 100) : 0,
  };

  // 1. Edge (0..45)
  let profitFactor: number | null = null;
  let pfPts = 0;
  if (grossLoss > 0) {
    profitFactor = grossProfit / grossLoss;
    if (profitFactor < 1) {
      pfPts = lerpBand(profitFactor, 0, 0, 1, 8);
    } else if (profitFactor < 1.5) {
      pfPts = lerpBand(profitFactor, 1, 8, 1.5, 16);
    } else if (profitFactor < 2.2) {
      pfPts = lerpBand(profitFactor, 1.5, 16, 2.2, 22);
    } else {
      pfPts = lerpBand(profitFactor, 2.2, 22, 3.0, 25);
    }
  } else if (grossProfit > 0) {
    profitFactor = 9.99;
    pfPts = 25;
  }

  const returnPct = (netPnl / sizeUsd) * 100;
  let retPts = 0;
  if (returnPct < 0) {
    retPts = lerpBand(returnPct, -6, 0, 0, 4);
  } else if (returnPct < 2) {
    retPts = lerpBand(returnPct, 0, 4, 2, 10);
  } else if (returnPct < 6) {
    retPts = lerpBand(returnPct, 2, 10, 6, 16);
  } else {
    retPts = lerpBand(returnPct, 6, 16, 12, 20);
  }
  const edge = Math.round(clamp(pfPts + retPts, 0, 45));

  // 2. Discipline (0..35)
  const inHoursPct = totalTimedFills > 0 ? (okFills / totalTimedFills) * 100 : null;
  const hoursPts =
    inHoursPct !== null
      ? lerpBand(inHoursPct, 50, 0, 100, 20)
      : breaches > 0
      ? clamp(16 - breaches * 3, 0, 16)
      : 16;

  const cleanDaysPct = tradingDays > 0 ? ((tradingDays - maxLossBreaches) / tradingDays) * 100 : 100;
  const lossLimitPts = lerpBand(cleanDaysPct, 60, 0, 100, 15);
  const discipline = Math.round(clamp(hoursPts + lossLimitPts, 0, 35));

  // 3. Survival & Sample (0..20)
  const maxDrawdownPct = (maxDd / sizeUsd) * 100;
  let ddPts = 0;
  if (maxDrawdownPct <= 2) {
    ddPts = 12;
  } else if (maxDrawdownPct <= 5) {
    ddPts = lerpBand(maxDrawdownPct, 2, 12, 5, 8);
  } else if (maxDrawdownPct <= 10) {
    ddPts = lerpBand(maxDrawdownPct, 5, 8, 10, 2);
  } else {
    ddPts = lerpBand(maxDrawdownPct, 10, 2, 15, 0);
  }

  let samplePts = 0;
  if (tradingDays < 5) {
    samplePts = lerpBand(tradingDays, 0, 0, 5, 3);
  } else if (tradingDays < 12) {
    samplePts = lerpBand(tradingDays, 5, 3, 12, 6);
  } else {
    samplePts = lerpBand(tradingDays, 12, 6, 22, 8);
  }
  const survival = Math.round(clamp(ddPts + samplePts, 0, 20));

  const breakdown: AccountRankBreakdown = {
    edge,
    edgeMax: 45,
    discipline,
    disciplineMax: 35,
    survival,
    survivalMax: 20,
    profitFactor: profitFactor !== null ? Number(profitFactor.toFixed(2)) : null,
    returnPct: Number(returnPct.toFixed(2)),
    inHoursPct: inHoursPct !== null ? Math.round(inHoursPct) : null,
    cleanDaysPct: Math.round(cleanDaysPct),
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    tradingDays,
    breaches,
    maxLossBreaches,
  };

  const finalize = (base: Omit<AccountRankDto, "coach">): AccountRankDto => ({
    ...base,
    coach: generateHeuristicRankCoach(buildRankCoachPayload(base, signals, input.stage)),
  });

  if (input.stage === "blown") {
    return finalize({
      tier: "blown",
      label: RANK_TIERS.blown.name,
      score: 0,
      daysLogged: tradingDays,
      daysRequired: MIN_RANK_DAYS,
      nextTier: null,
      nextTierLabel: null,
      pointsToNext: null,
      breakdown,
    });
  }

  if (tradingDays < MIN_RANK_DAYS) {
    return finalize({
      tier: "unranked",
      label: RANK_TIERS.unranked.name,
      score: null,
      daysLogged: tradingDays,
      daysRequired: MIN_RANK_DAYS,
      nextTier: "bronze",
      nextTierLabel: "Ranked",
      pointsToNext: null,
      breakdown,
    });
  }

  const totalScore = clamp(edge + discipline + survival, 0, 100);
  const tierMeta = scoreToTier(totalScore);
  const next = getNextTier(tierMeta.id);

  return finalize({
    tier: tierMeta.id,
    label: tierMeta.name,
    score: totalScore,
    daysLogged: tradingDays,
    daysRequired: MIN_RANK_DAYS,
    nextTier: next ? next.id : null,
    nextTierLabel: next ? next.name : null,
    pointsToNext: next ? Math.max(1, next.minScore - totalScore) : null,
    breakdown,
  });
}

/**
 * Assigns per-user relative ranking (#1, #2, #3...) across a user's accounts.
 */
export function assignUserAccountRanks<T extends { rank?: AccountRankDto }>(accounts: T[]): void {
  const scored = accounts
    .filter((a) => a.rank && a.rank.score !== null && a.rank.tier !== "blown")
    .slice()
    .sort((a, b) => {
      const sa = a.rank?.score ?? -1;
      const sb = b.rank?.score ?? -1;
      if (sb !== sa) return sb - sa;
      return (b.rank?.breakdown.tradingDays ?? 0) - (a.rank?.breakdown.tradingDays ?? 0);
    });

  const totalRanked = scored.length;
  scored.forEach((a, idx) => {
    if (a.rank) {
      a.rank.userRank = idx + 1;
      a.rank.userAccountCount = totalRanked;
    }
  });
  for (const a of accounts) {
    if (a.rank && a.rank.userRank === undefined) {
      a.rank.userRank = null;
      a.rank.userAccountCount = totalRanked;
    }
  }
}

export function renderRankPillHtml(
  rank: AccountRankDto,
  opts: { asButton?: boolean; onClick?: string; compact?: boolean; showScore?: boolean; href?: string } = {}
): string {
  const meta = RANK_TIERS[rank.tier] || RANK_TIERS.unranked;
  const showScore = opts.showScore !== false;
  const scoreTxt =
    rank.tier === "unranked"
      ? `${rank.daysLogged}/${rank.daysRequired}d`
      : rank.tier === "blown"
      ? ""
      : showScore && rank.score !== null
      ? `${rank.score}`
      : "";
  const inner = `<span class="rk-ic">${meta.svg}</span><span class="rk-nm">${meta.name}</span>${
    scoreTxt ? `<span class="rk-sc mono">${scoreTxt}</span>` : ""
  }`;
  const cls = `rk-pill rk-${meta.id}${opts.compact ? " sm" : ""}`;
  const title =
    rank.tier === "unranked"
      ? `Unranked (${rank.daysLogged}/${rank.daysRequired} trading days)`
      : rank.tier === "blown"
      ? "Account blown"
      : `${meta.name} · ${rank.score}/100`;

  if (opts.href) {
    return `<a class="${cls}" href="${opts.href}" title="${title}">${inner}</a>`;
  }
  if (opts.asButton) {
    return `<button type="button" class="${cls}"${
      opts.onClick ? ` onclick="${opts.onClick}"` : ""
    } title="${title}">${inner}</button>`;
  }
  return `<span class="${cls}" title="${title}">${inner}</span>`;
}

export const RANK_CSS = `
.rk-pill{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:22px;padding:0 8px 0 6px;box-sizing:border-box;border-radius:999px;font-size:11px;font-weight:600;line-height:1;border:1px solid var(--rk-bd,#e4e4e0);background:var(--rk-bg,#f5f5f3);color:var(--rk-fg,#52525b);text-decoration:none;white-space:nowrap;font-family:inherit;vertical-align:middle;flex-shrink:0;transition:filter .12s ease,border-color .12s ease}
button.rk-pill,a.rk-pill{cursor:pointer}
@media(hover:hover){button.rk-pill:hover,a.rk-pill:hover{filter:brightness(.97)}}
.rk-pill.sm{height:20px;padding:0 6px 0 5px;font-size:11px;gap:3px}
.rk-ic{display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;color:var(--rk-ic,currentColor);flex-shrink:0}
.rk-ic svg{width:100%;height:100%;display:block}
.rk-nm{letter-spacing:-.01em;line-height:1;display:inline-block}
.rk-sc{font-size:11px;font-weight:700;opacity:.78;margin-left:1px;line-height:1;display:inline-block}
.rk-legend{--rk-fg:#854d0e;--rk-bg:#fefce8;--rk-bd:#fde047;--rk-ic:#ca8a04}
.rk-master{--rk-fg:#4338ca;--rk-bg:#eef2ff;--rk-bd:#c7d2fe;--rk-ic:#4f46e5}
.rk-diamond{--rk-fg:#0369a1;--rk-bg:#f0f9ff;--rk-bd:#bae6fd;--rk-ic:#0284c7}
.rk-platinum{--rk-fg:#0f766e;--rk-bg:#f0fdfa;--rk-bd:#99f6e4;--rk-ic:#0d9488}
.rk-gold{--rk-fg:#92400e;--rk-bg:#fffbeb;--rk-bd:#fde68a;--rk-ic:#d97706}
.rk-silver{--rk-fg:#334155;--rk-bg:#f8fafc;--rk-bd:#cbd5e1;--rk-ic:#64748b}
.rk-bronze{--rk-fg:#9a3412;--rk-bg:#fff7ed;--rk-bd:#fed7aa;--rk-ic:#c2410c}
.rk-unranked{--rk-fg:#52525b;--rk-bg:#f5f5f3;--rk-bd:#e4e4e0;--rk-ic:#71717a}
.rk-blown{--rk-fg:#b91c1c;--rk-bg:#fef2f2;--rk-bd:#fecaca;--rk-ic:#dc2626}
.rk-bar-row{display:flex;flex-direction:column;gap:5px;padding:10px 0;border-bottom:1px solid var(--line,#efefed)}
.rk-bar-row:last-child{border-bottom:none}
.rk-bar-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:12px}
.rk-bar-track{width:100%;height:6px;border-radius:3px;background:#f3f3f0;overflow:hidden}
.rk-bar-fill{height:100%;border-radius:3px;background:#191919;transition:width .25s ease}
.rk-bar-sub{font-size:11px;color:var(--muted,#5c5c5c)}
.rk-coach{margin-top:12px;padding:12px 14px;border-radius:12px;background:var(--soft,#f5f5f3);border:1px solid var(--line,#efefed);display:flex;flex-direction:column;gap:10px}
.rk-coach-head{font-size:12.5px;font-weight:700;color:var(--ink,#191919);line-height:1.35}
.rk-coach-grp{display:flex;flex-direction:column;gap:4px}
.rk-coach-lbl{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--subtle,#666666)}
.rk-coach-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:5px}
.rk-coach-list li{font-size:12px;color:var(--muted,#5c5c5c);line-height:1.4;display:flex;align-items:flex-start;gap:6px}
.rk-coach-dot{color:var(--ink,#191919);font-weight:700;flex-shrink:0}
`;

export function getRankIconsJson(): string {
  const map: Record<string, { name: string; svg: string; tagline: string }> = {};
  for (const [k, v] of Object.entries(RANK_TIERS)) {
    map[k] = { name: v.name, svg: v.svg, tagline: v.tagline };
  }
  return JSON.stringify(map).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}
