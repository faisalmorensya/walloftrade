import { Env, InviteLinkRow, PayoutRow, PromoCodeRow, TraderRow } from "./types";
import { TraderActivityHeatmapDto } from "./journal";
import { AccountRankDto, ACTIVE_RANK_LADDER, MIN_RANK_DAYS, RANK_CSS, RANK_TIERS, renderRankPillHtml } from "./ranks";
import { renderShareSheetHtml, ShareCardPayload, ShareCardPromo } from "./share";

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function formatUsd(cents: number): string {
  const hasCents = cents % 100 !== 0;
  return "$" + (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

function formatUsdParts(cents: number): { whole: string; frac: string } {
  const whole = "$" + Math.floor(cents / 100).toLocaleString("en-US");
  const rem = Math.abs(cents % 100);
  return { whole, frac: rem > 0 ? "." + String(rem).padStart(2, "0") : "" };
}

function formatDate(tsSec: number): string {
  return new Date(tsSec * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatMonthYear(tsSec: number): string {
  return new Date(tsSec * 1000).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export async function generateAndCacheCard(
  payout: PayoutRow, handle: string, _activeCount: number, _blownCount: number, env: Env
): Promise<string> {
  const led = payout.tier === 1 ? "#10b981" : payout.tier === 2 ? "#3b82f6" : "#f59e0b";
  const dateStr = new Date(payout.verified_at * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f6f6f8"/>
  <rect x="64" y="56" width="1072" height="518" rx="28" fill="#ffffff" stroke="#e5e7eb" stroke-width="2"/>
  <circle cx="122" cy="122" r="10" fill="${led}"/>
  <text x="150" y="130" font-family="ui-monospace,Menlo,monospace" font-size="22" font-weight="700" fill="${led}">${esc(payout.label.toUpperCase())}</text>
  <text x="1080" y="130" text-anchor="end" font-family="-apple-system,Inter,sans-serif" font-size="28" font-weight="800" fill="#0a0a0b">walloftrade</text>
  <text x="114" y="292" font-family="-apple-system,Inter,sans-serif" font-size="112" font-weight="800" fill="#0a0a0b">${esc(formatUsd(payout.amount_cents))}</text>
  <text x="118" y="346" font-family="-apple-system,Inter,sans-serif" font-size="28" fill="#64748b">${esc(payout.firm)} Payout · ${esc(dateStr)}</text>
  <line x1="114" y1="404" x2="1086" y2="404" stroke="#e5e7eb" stroke-width="2"/>
  <text x="114" y="468" font-family="-apple-system,Inter,sans-serif" font-size="30" font-weight="700" fill="#0a0a0b">@${esc(handle)}</text>
  <text x="114" y="519" font-family="ui-monospace,Menlo,monospace" font-size="19" font-weight="700" fill="#10b981">Verified · No wallet or tx data saved</text>
  <text x="1086" y="518" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="22" fill="#64748b">walloftrade.com/p/${esc(payout.id)}</text>
</svg>`;
  const key = `cards/${payout.id}.svg`;
  await env.BUCKET.put(key, svg, {
    httpMetadata: { contentType: "image/svg+xml", cacheControl: "public, max-age=31536000, immutable" },
  });
  return key;
}

export const BASE_CSS = `
:root{
  --bg:#fbfbfa;--surface:#ffffff;--soft:#f5f5f3;--soft-hover:#ecece9;--line:#efefed;--border:#e7e7e4;--ink:#191919;--muted:#5c5c5c;--subtle:#666666;
  --g:#047857;--g-dot:#10b981;--gbg:#f0fdf4;--gb:#d1fae5;
  --b:#2563eb;--b-dot:#3b82f6;--bbg:#eff6ff;--bb:#dbeafe;
  --a:#b45309;--a-dot:#f59e0b;--abg:#fffbeb;--ab:#fef3c7;
  --r:#dc2626;--r-dot:#ef4444;--rbg:#fef2f2;--rb:#fee2e2;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html{scroll-padding-top:64px}html,body{margin:0;padding:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Inter",sans-serif;-webkit-font-smoothing:antialiased}
.shell{max-width:440px;min-height:100vh;margin:0 auto;background:var(--surface);border-left:1px solid var(--line);border-right:1px solid var(--line);display:flex;flex-direction:column;position:relative}
.mono{font-family:ui-monospace,"SF Mono",Menlo,monospace}.num{font-variant-numeric:tabular-nums;letter-spacing:-.035em}
.led{width:6px;height:6px;border-radius:50%;display:inline-block;flex-shrink:0}
.lg{background:var(--g-dot)}.lb{background:var(--b-dot)}.la{background:var(--a-dot)}.lr{background:var(--r-dot)}
.top{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);backdrop-filter:blur(12px);border-bottom:1px solid var(--line);padding:11px 16px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.brand{display:flex;align-items:center;gap:7px;font-weight:700;font-size:13.5px;color:var(--ink);text-decoration:none;letter-spacing:-.025em;min-width:0;flex-shrink:0;white-space:nowrap}
@media(max-width:400px){.top .gh-star-btn{display:none}}
.logo-mark{width:20px;height:20px;border-radius:5px;background:url('/favicon.svg?v=2') center/contain no-repeat;display:inline-block;flex-shrink:0}
.pill{border:1px solid var(--ink);background:var(--ink);color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:8px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:5px;font-family:inherit;transition:background .12s,border-color .12s,color .12s,box-shadow .12s}
@media(hover:hover){.pill:hover{background:#333333;border-color:#333333}}
.pill.outline{background:#fff;color:var(--ink);border:1px solid var(--border);box-shadow:0 1px 1px rgba(0,0,0,.03)}
@media(hover:hover){.pill.outline:hover{background:var(--soft);border-color:#d4d4d0}}
.pill.ghost{background:var(--soft);color:var(--ink);padding:5px 9px;border:1px solid var(--border)}
@media(hover:hover){.pill.ghost:hover{background:var(--soft-hover);border-color:#d4d4d0}}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
@media(pointer:coarse),(max-width:720px){input,select,textarea,.in{font-size:16px!important}}
.pill.pro-nav{background:#fff;color:var(--ink);border:1px solid var(--border);padding:5px 10px;font-size:11.5px}
@media(hover:hover){.pill.pro-nav:hover{background:var(--soft);border-color:#d4d4d0}}
.badge{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;font-size:11px;font-weight:600;letter-spacing:.02em}
.badge.green{background:var(--gbg);color:var(--g);border:1px solid var(--gb)}
.badge.muted{background:var(--soft);color:var(--muted);border:1px solid var(--line)}
.badge.amber{background:var(--abg);color:var(--a);border:1px solid var(--ab)}
.badge.dark{background:var(--soft);color:var(--ink);border:1px solid var(--border)}
.pro-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-radius:10px;border:1px solid var(--border);background:var(--soft);font-size:11.5px;color:var(--ink);text-decoration:none;transition:background .12s,border-color .12s,color .12s;margin-top:8px}
@media(hover:hover){.pro-strip:hover{background:var(--soft-hover);border-color:#d4d4d0}}
.pro-feat{display:flex;align-items:flex-start;gap:8px;font-size:12px;color:var(--ink);line-height:1.45;padding:5px 0}
.pro-check{color:var(--g);font-weight:700;flex-shrink:0}
.main{padding:20px 20px 96px;flex:1}
.card{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:16px}
.hero-card{background:transparent;border:none;border-bottom:1px solid var(--line);border-radius:0;padding:8px 0 20px}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;background:transparent;border:none;border-bottom:1px solid var(--line);border-radius:8px;padding:13px 6px;margin:0 -6px;text-decoration:none;color:var(--ink);transition:background .12s}
@media(hover:hover){.row:hover{background:var(--soft)}}
.list{display:flex;flex-direction:column;gap:0}
.list>.row:last-child{border-bottom:none}
.cta{width:100%;min-height:44px;border:1px solid var(--ink);border-radius:10px;background:var(--ink);color:#fff;font-size:13.5px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;font-family:inherit;transition:background .12s,border-color .12s}
@media(hover:hover){.cta:hover:not(:disabled){background:#333333;border-color:#333333}}
.cta:disabled{opacity:.45;cursor:not-allowed}
.cta.sec{background:#fff;color:var(--ink);border:1px solid var(--border);box-shadow:0 1px 1px rgba(0,0,0,.03);margin-top:8px}
@media(hover:hover){.cta.sec:hover:not(:disabled){background:var(--soft);border-color:#d4d4d0}}
.in{width:100%;min-height:42px;border:1px solid var(--border);border-radius:10px;padding:0 13px;font-size:14px;background:#fff;margin-bottom:10px;font-family:inherit;color:var(--ink);transition:background .12s,border-color .12s}
.in:focus{border-color:var(--ink);background:#fff;outline:none}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}
.chip{border:1px solid var(--border);background:#fff;color:var(--ink);padding:7px 12px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.chip:hover:not(.on){background:var(--soft);border-color:#d4d4d0}}
.chip.on{background:var(--ink);border-color:var(--ink);color:#fff}
.steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:18px}
.step-bar{height:3px;border-radius:999px;background:var(--line)}
.step-bar.on{background:var(--ink)}
.seg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px;background:var(--soft);border:1px solid var(--line);padding:3px;border-radius:9px;margin-bottom:12px}
.seg button{border:none;background:transparent;padding:8px 8px;border-radius:7px;font-size:12px;font-weight:600;color:var(--muted);cursor:pointer;font-family:inherit;transition:color .12s,background .12s}
@media(hover:hover){.seg button:hover:not(.on){color:var(--ink)}}
.seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.avatar{width:44px;height:44px;border-radius:50%;background:var(--ink);color:#fff;font-weight:700;font-size:17px;display:grid;place-items:center;flex-shrink:0}
.dock-wrap{position:fixed;bottom:18px;left:0;right:0;display:flex;justify-content:center;pointer-events:none;z-index:30}
.dock{pointer-events:auto;background:rgba(255,255,255,.94);backdrop-filter:blur(16px);color:var(--ink);border:1px solid var(--border);border-radius:14px;padding:4px;display:flex;align-items:center;gap:2px;box-shadow:0 8px 28px rgba(0,0,0,.08)}
.dock a,.dock button{border:none;background:transparent;color:var(--ink);font-size:11.5px;font-weight:600;padding:8px 11px;border-radius:10px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-family:inherit;transition:background .12s,color .12s}
@media(hover:hover){.dock a:hover,.dock button:hover{background:var(--soft)}}
.dock a.hi,.dock button.hi{background:var(--gbg);color:var(--g)}
.dock .div{width:1px;height:14px;background:var(--line)}
.sheet-bg{position:fixed;inset:0;background:rgba(25,25,25,.28);backdrop-filter:blur(4px);display:none;align-items:flex-end;justify-content:center;z-index:40}
.sheet-bg.open{display:flex}
.sheet{width:100%;max-width:440px;background:#fff;border-radius:20px 20px 0 0;padding:20px 20px 30px;max-height:85vh;overflow-y:auto;overscroll-behavior:contain;box-shadow:0 -12px 36px rgba(0,0,0,.1)}
.receipt{background:#fff;border:1px solid var(--line);border-radius:16px 16px 8px 8px;padding:24px 20px 20px;position:relative}
.receipt::after{content:"";position:absolute;left:0;right:0;bottom:-8px;height:8px;background:radial-gradient(circle at 8px 8px,transparent 5px,#fff 5.5px);background-size:16px 8px}
.privacy-note{display:flex;align-items:flex-start;gap:8px;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:11px 12px;font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:14px}
.foot{position:relative;margin:24px -20px -96px;padding:136px 20px 88px;text-align:center;font-size:11px;color:#4a5d57;line-height:1.6;background-color:#ffffff;background-image:url('/assets/footer-nature.webp?v=2');background-repeat:no-repeat;background-position:center bottom;background-size:100% auto;overflow:hidden}
.foot::before{content:"";position:absolute;top:0;left:0;right:0;height:44px;pointer-events:none;z-index:1;background:linear-gradient(180deg,#ffffff 0%,rgba(255,255,255,0) 100%)}
.foot::after{content:"";position:absolute;left:0;right:0;bottom:0;height:132px;pointer-events:none;z-index:1;background:linear-gradient(180deg,rgba(255,255,255,0) 0%,rgba(255,255,255,.78) 48%,rgba(255,255,255,.92) 100%)}
.foot>*{position:relative;z-index:2}
.foot a{color:var(--ink);font-weight:600;text-decoration:underline;text-decoration-color:rgba(25,25,25,.28);text-underline-offset:2px}
@media(hover:hover){.foot a:hover{text-decoration-color:var(--ink)}}
.coffee-wrap{margin-top:10px;display:flex;flex-direction:column;align-items:center;gap:8px}
.coffee-btns{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}
.coffee-btn,.gh-star-btn{border:1px solid var(--border);background:rgba(255,255,255,.86);backdrop-filter:blur(6px);color:var(--ink);font-size:11px;font-weight:600;padding:6px 11px;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;font-family:inherit;text-decoration:none;white-space:nowrap;flex-shrink:0;transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.coffee-btn:hover,.gh-star-btn:hover{background:#ffffff;border-color:#d4d4d0;text-decoration:none}.gh-star-btn:hover .gh-star-ico{color:#d97706}}
.gh-star-btn:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.gh-star-ico{color:var(--subtle);transition:color .12s}
.coffee-btn.ok{background:var(--gbg);border-color:var(--gb);color:var(--g)}
`;

const TIP_WALLET = "0xbE3aD6a5669Dc0B8b12FeBC03608860C31E2eef6";
export const WOT_PROMO_CODE = "WOT";

export interface WotPromoFirm {
  slug: string;
  name: string;
  status: "active" | "soon";
  category: string;
  code: string;
  offer: string;
  note: string;
  url: string;
  logoUrl?: string;
  logoWidth?: number;
  logoHeight?: number;
}

export const WOT_PROMO_FIRMS: WotPromoFirm[] = [
  {
    slug: "fundednext",
    name: "FundedNext",
    status: "active",
    category: "Futures & CFD",
    code: WOT_PROMO_CODE,
    offer: "Partner discount",
    note: "Apply code WOT in the promo field at checkout on FundedNext CFD or Futures accounts.",
    url: "https://fundednext.com",
    logoUrl: "/assets/fundednext-logo.png",
    logoWidth: 178,
    logoHeight: 17,
  },
];

export const GITHUB_REPO_URL = "https://github.com/faisalmorensya/walloftrade";
export const GITHUB_STAR_BTN = `<a class="gh-star-btn" href="${GITHUB_REPO_URL}" target="_blank" rel="noopener noreferrer" aria-label="Star WallOfTrade on GitHub" title="Star on GitHub"><svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg><svg class="gh-star-ico" width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/></svg><span>Star</span></a>`;
export const COFFEE_FOOTER = `<div class="coffee-wrap">
  <div class="coffee-btns">
    ${GITHUB_STAR_BTN}
    <button type="button" class="coffee-btn" title="Copy Arbitrum One wallet address" onclick="navigator.clipboard?.writeText('${TIP_WALLET}');this.classList.add('ok');this.textContent='✓ Copied Arbitrum address (0xbE3a…eef6)';setTimeout(()=>{this.classList.remove('ok');this.textContent='Buy me ☕ · Arbitrum';},2400)">Buy me ☕ · Arbitrum</button>
  </div>
  <div>made with ❤️ by <a href="https://x.com/bugpain_" target="_blank" rel="noopener noreferrer">@bugpain_</a></div>
</div>`;

export interface LiveLedgerItem {
  id: string;
  handle: string | null;
  visibility: "public" | "private";
  firm: string;
  amount_cents: number;
  tier: 1 | 2 | 3;
  label: string;
  verified_at: number;
}

export interface LiveLedgerData {
  totalCents: number;
  totalCount: number;
  recent: LiveLedgerItem[];
}


export function renderLandingHtml(
  appUrl: string,
  live: LiveLedgerData,
  signedInHandle?: string,
  _isProOrAdmin = true
): string {
  const cleanUrl = appUrl.replace(/\/+$/, "");
  const journalHref = signedInHandle ? "/journal" : "/start";
  const verifyHref = signedInHandle ? "/verify" : "/start";
  const payoutWord = live.totalCount === 1 ? "payout" : "payouts";
  const totalParts = formatUsdParts(live.totalCents);

  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"/><link rel="apple-touch-icon" href="/favicon.svg?v=2"/>
<title>walloftrade — Proof of discipline, not screenshots</title>
<meta property="og:title" content="walloftrade — Proof of discipline, not screenshots"/>
<meta property="og:description" content="Sync trades, enforce your rules, and prove payouts on-chain with zero PII stored."/>
<meta property="og:url" content="${esc(appUrl)}"/>
<style>${BASE_CSS}
.qm-hero{padding:26px 0 24px;border-bottom:1px solid var(--line)}
.qm-h1{margin:0;font-size:31px;font-weight:700;line-height:1.1;letter-spacing:-.035em;color:var(--ink)}
.qm-sub{margin:10px 0 0;font-size:14px;line-height:1.5;color:var(--muted)}
.qm-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:20px}
.qm-actions .cta{margin-top:0}

.qm-agg{padding:22px 0;border-bottom:1px solid var(--line)}
.qm-agg-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.qm-agg-lbl{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.qm-agg-cnt{font-size:11px;font-weight:600;color:var(--subtle)}
.qm-total{font-size:38px;font-weight:700;line-height:1.05;color:var(--ink);letter-spacing:-.04em}
.qm-frac{font-size:21px;font-weight:600;color:var(--subtle)}
.qm-agg-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;font-size:12px;color:var(--muted)}
.qm-agg-foot a{color:var(--g);font-weight:600;text-decoration:underline;text-decoration-color:rgba(4,120,87,.35);text-underline-offset:2px}
@media(hover:hover){.qm-agg-foot a:hover{text-decoration-color:var(--g)}}

.qm-list{border-bottom:1px solid var(--line)}
.qm-item{padding:15px 0;border-bottom:1px solid var(--line)}
.qm-item:last-child{border-bottom:none}
.qm-item-h{font-size:13.5px;font-weight:600;color:var(--ink);letter-spacing:-.01em}
.qm-item-p{margin-top:3px;font-size:12.5px;line-height:1.45;color:var(--muted)}
.qm-item-p code{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-size:11.5px;background:var(--soft);border:1px solid var(--line);padding:1px 5px;border-radius:4px;color:var(--ink)}

.mcp-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:9px;padding:6px 8px;border-radius:8px;background:var(--soft);border:1px solid var(--line)}
.mcp-url{font-size:11.5px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mcp-btns{display:flex;gap:4px;flex-shrink:0}
.mcp-btn{border:1px solid var(--border);background:#fff;color:var(--ink);border-radius:6px;padding:4px 8px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.mcp-btn:hover{background:var(--soft-hover);border-color:#d4d4d0}}
.mcp-btn.ok{background:var(--gbg);border-color:var(--gb);color:var(--g)}
.mcp-code{display:none;margin-top:8px;padding:10px 12px;background:var(--soft);border-radius:8px;font-size:11px;line-height:1.45;color:var(--ink);overflow-x:auto}
.mcp-code.open{display:block}
.mcp-code-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;color:var(--muted);font-size:11px;font-weight:600}

.qm-lookup{padding:20px 0 4px}
.qm-lookup-lbl{display:block;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);margin-bottom:8px}
.qm-lookup-row{display:flex;gap:8px;align-items:center}
.qm-lookup-row .in{margin-bottom:0;flex:1;min-width:0}
.qm-lookup-btn{border:none;background:var(--ink);color:#fff;font-size:12.5px;font-weight:600;padding:0 16px;min-height:42px;border-radius:10px;cursor:pointer;font-family:inherit;flex-shrink:0;transition:background .12s}
@media(hover:hover){.qm-lookup-btn:hover{background:#333333}}
.promo-card{margin-top:16px;padding:12px 14px;border-radius:12px;background:var(--soft);border:1px solid var(--border)}
.promo-card-id{display:flex;align-items:center;gap:10px;min-width:0}
.promo-code-chip{display:inline-flex;align-items:center;justify-content:center;padding:5px 10px;border-radius:8px;background:#fff;border:1px solid var(--border);font-size:13px;font-weight:700;color:var(--ink);letter-spacing:.06em;flex-shrink:0}
.promo-card-h{font-size:13px;font-weight:600;color:var(--ink);line-height:1.25;letter-spacing:-.01em}
.promo-card-sub{font-size:12px;color:var(--muted);line-height:1.35;margin-top:2px}
.promo-card-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}
.promo-act-btn{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--border);background:#fff;color:var(--ink);font-size:12px;font-weight:600;cursor:pointer;text-decoration:none;font-family:inherit;white-space:nowrap;box-shadow:0 1px 1px rgba(0,0,0,.03);transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.promo-act-btn:hover{background:var(--soft-hover);border-color:#d4d4d0}}
.promo-act-btn.ok{background:var(--gbg);border-color:var(--gb);color:var(--g)}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/"><span class="logo-mark" aria-hidden="true"></span>walloftrade</a>
    <nav style="display:flex;align-items:center;gap:6px;" aria-label="Account">
      ${GITHUB_STAR_BTN}
      ${
        signedInHandle
          ? `<a class="pill ghost mono" href="/@${esc(signedInHandle)}" style="font-size:11.5px;max-width:108px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">@${esc(signedInHandle)}</a><a class="pill" href="/journal" style="white-space:nowrap;flex-shrink:0;">Journal</a>`
          : `<a class="pill ghost" href="/signin" style="white-space:nowrap;flex-shrink:0;">Sign in</a><a class="pill" href="/start" style="white-space:nowrap;flex-shrink:0;">Start</a>`
      }
    </nav>
  </header>

  <main class="main" style="padding-bottom:44px;">
    <section class="qm-hero" aria-label="Introduction">
      <h1 class="qm-h1">Proof of discipline, not screenshots.</h1>
      <p class="qm-sub">Sync trades, enforce your rules, and prove payouts on-chain.</p>
      <div class="qm-actions">
        <a class="cta" href="${journalHref}">${signedInHandle ? "Open journal" : "Start journal"}</a>
        <a class="cta sec" href="${verifyHref}">${signedInHandle ? "+ Verify payout" : "Verify payout"}</a>
      </div>
    </section>

    <section class="qm-agg" aria-label="Verified Payout Totals">
      <div class="qm-agg-top">
        <span class="qm-agg-lbl mono"><span class="led lg" aria-hidden="true"></span>Verified payouts</span>
        <span class="qm-agg-cnt mono">${live.totalCount} ${payoutWord}</span>
      </div>
      <div class="qm-total num">${esc(totalParts.whole)}<span class="qm-frac">${esc(totalParts.frac)}</span></div>
      <div class="qm-agg-foot">
        <span>Zero-PII cryptographic aggregate</span>
        <a href="/ranks">Ranks</a>
        <a href="/methodology">Methodology →</a>
      </div>
    </section>

    <section class="promo-card" aria-label="Prop firm promo code">
      <div class="promo-card-id">
        <span class="promo-code-chip mono">${esc(WOT_PROMO_CODE)}</span>
        <div style="min-width:0;">
          <div class="promo-card-h">Prop firm promo code</div>
          <div class="promo-card-sub">Save at checkout on partner prop firms</div>
        </div>
      </div>
      <div class="promo-card-actions">
        <button type="button" class="promo-act-btn mono" id="btnCopyHomePromo">Copy ${esc(WOT_PROMO_CODE)}</button>
        <a class="promo-act-btn" href="/promos">Eligible firms →</a>
      </div>
    </section>

    <section class="qm-list" aria-label="Core capabilities">
      <div class="qm-item">
        <div class="qm-item-h">Journal</div>
        <div class="qm-item-p">Auto-sync trades via our open-source <a href="${GITHUB_REPO_URL}/tree/main/extension" target="_blank" rel="noopener noreferrer" style="color:var(--ink);font-weight:600;text-decoration:underline;text-underline-offset:2px;">Chrome extension</a>, CSV, or MCP.</div>
      </div>

      <div class="qm-item">
        <div class="qm-item-h">Payout proof</div>
        <div class="qm-item-p">On-chain or signed email verification. Public or invite-only walls.</div>
      </div>

      <div class="qm-item">
        <div class="qm-item-h">Agent MCP</div>
        <div class="qm-item-p">Connect AI agents directly to <code>/mcp</code>.</div>
        <div class="mcp-bar">
          <span class="mcp-url mono" id="mcpUrlTxt">${esc(cleanUrl)}/mcp</span>
          <div class="mcp-btns">
            <button type="button" class="mcp-btn mono" id="btnCopyMcpUrl">Copy</button>
            <button type="button" class="mcp-btn mono" id="btnToggleMcpSetup" aria-expanded="false" aria-controls="mcpSetupBox">Setup ▾</button>
          </div>
        </div>
        <div class="mcp-code mono" id="mcpSetupBox">
          <div class="mcp-code-head">
            <span>MCP CONFIG · KEY IN JOURNAL ⚙</span>
            <button type="button" class="mcp-btn mono" id="btnCopyMcpCfg" style="padding:2px 7px;font-size:11px;">Copy JSON</button>
          </div>
          <pre style="margin:0;white-space:pre-wrap;">{
  "walloftrade": {
    "type": "http",
    "url": "${esc(cleanUrl)}/mcp",
    "headers": {
      "Authorization": "Bearer wot_..."
    }
  }
}</pre>
        </div>
      </div>
    </section>

    <form class="qm-lookup" id="homeSearch">
      <label class="qm-lookup-lbl mono" for="homeSearchIn">Inspect a trader wall</label>
      <div class="qm-lookup-row">
        <input class="in mono" id="homeSearchIn" placeholder="@trader" autocomplete="off" spellcheck="false" required/>
        <button class="qm-lookup-btn" type="submit">Open</button>
      </div>
    </form>

    <footer class="foot">
      <div>Zero PII · No wallet or tx hash saved · <a href="/promos">Promo code</a> · <a href="/methodology">How it works</a></div>
      ${COFFEE_FOOTER}
    </footer>
  </main>
</div>
<div id="homeLiveStatus" class="sr-only" role="status" aria-live="polite"></div>
<script>
document.getElementById("homeSearch").addEventListener("submit", (e) => {
  e.preventDefault();
  const q = (document.getElementById("homeSearchIn").value || "").trim();
  const h = q.replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (h.length >= 2) { location.href = "/@" + h; }
});
(function(){
  const urlEl = document.getElementById("mcpUrlTxt");
  const btnCopyUrl = document.getElementById("btnCopyMcpUrl");
  const btnToggle = document.getElementById("btnToggleMcpSetup");
  const box = document.getElementById("mcpSetupBox");
  const btnCopyCfg = document.getElementById("btnCopyMcpCfg");
  const btnCopyPromo = document.getElementById("btnCopyHomePromo");
  const statusEl = document.getElementById("homeLiveStatus");
  const mcpUrl = urlEl ? urlEl.textContent.trim() : "";

  function announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }
  function copyText(txt, btn, doneLabel) {
    const orig = btn.textContent;
    const finish = () => {
      btn.textContent = doneLabel;
      btn.classList.add("ok");
      announce(doneLabel);
      setTimeout(() => { btn.textContent = orig; btn.classList.remove("ok"); }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(finish).catch(() => {});
    }
  }
  if (btnCopyUrl) btnCopyUrl.addEventListener("click", () => copyText(mcpUrl, btnCopyUrl, "Copied"));
  if (btnCopyPromo) btnCopyPromo.addEventListener("click", () => copyText(${JSON.stringify(WOT_PROMO_CODE)}, btnCopyPromo, "Copied"));
  if (btnToggle && box) {
    btnToggle.addEventListener("click", () => {
      const open = box.classList.toggle("open");
      btnToggle.setAttribute("aria-expanded", open ? "true" : "false");
      btnToggle.textContent = open ? "Hide ▴" : "Setup ▾";
    });
  }
  if (btnCopyCfg) {
    const cfg = JSON.stringify({
      walloftrade: {
        type: "http",
        url: mcpUrl,
        headers: { Authorization: "Bearer wot_..." }
      }
    }, null, 2);
    btnCopyCfg.addEventListener("click", () => copyText(cfg, btnCopyCfg, "Copied"));
  }
})();
</script></body></html>`;
}

export function renderAuthPage(mode: "start" | "signin", xEnabled = false): string {
  const isStart = mode === "start";
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"/><link rel="apple-touch-icon" href="/favicon.svg?v=2"/>
<title>${isStart ? "Claim your wall" : "Sign in"} · walloftrade</title>
<style>${BASE_CSS}</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/"><span class="logo-mark"></span>walloftrade</a>
    <a class="pill ghost" href="/">Back</a>
  </header>
  <main class="main">
    <h1 style="margin:6px 0 8px;font-size:26px;letter-spacing:-.03em;">${isStart ? "Claim your wall" : "Welcome back"}</h1>
    <p style="font-size:13px;color:var(--muted);margin:0 0 18px;line-height:1.5;">
      ${xEnabled ? "Sign in with X to lock your exact @handle, or use a passwordless email magic link." : "Passwordless magic-link sign in. Your email is hashed in memory and never stored in plain text."}
    </p>
    ${
      xEnabled
        ? `<a class="cta" href="/auth/x" style="margin-bottom:14px;"><span style="display:inline-grid;place-items:center;width:18px;height:18px;border-radius:4px;background:#fff;color:#0a0a0b;font-size:11px;font-weight:900;line-height:1;">X</span>Continue with X</a>
           <div style="display:flex;align-items:center;gap:10px;margin:0 0 14px;color:var(--subtle);font-size:11px;">
             <span style="flex:1;height:1px;background:var(--border);"></span>
             <span class="mono">OR EMAIL</span>
             <span style="flex:1;height:1px;background:var(--border);"></span>
           </div>`
        : ""
    }
    <form id="f" class="card">
      ${isStart ? '<input class="in mono" name="handle" placeholder="@your_handle" required/>' : ""}
      <input class="in" type="email" name="email" placeholder="you@email.com" required/>
      <button class="cta ${xEnabled ? "sec" : ""}" type="submit" style="${xEnabled ? "margin-top:0;" : ""}">${isStart ? "Create Wall with Email →" : "Send Magic Link"}</button>
      <div id="msg" style="margin-top:12px;font-size:13px;color:var(--g);word-break:break-all;"></div>
    </form>
  </main>
</div>
<script>
document.getElementById("f").addEventListener("submit", async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target).entries());
  const res = await fetch("${isStart ? "/api/traders" : "/api/auth/magic"}", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  const data = await res.json();
  const msg = document.getElementById("msg");
  if (!res.ok) { msg.style.color = "#ef4444"; msg.textContent = data.error || "Error"; return; }
  if (data.redirect) { location.href = data.redirect; return; }
  msg.style.color = "#10b981";
  msg.innerHTML = data.devLink ? 'Dev magic link: <a href="' + data.devLink + '">' + data.devLink + '</a>' : "Magic link sent. Check your inbox (expires in 15m).";
});
</script></body></html>`;
}

export function renderVerifyPageHtml(trader: TraderRow): string {
  const firms = [
    "Tradeify",
    "Vest Markets",
    "Lucid Trading",
    "MyFundedFutures",
    "Apex",
    "Topstep",
    "FTMO",
    "FundedNext",
    "Other",
  ];
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"/><link rel="apple-touch-icon" href="/favicon.svg?v=2"/>
<title>Add Proof · @${esc(trader.handle)} · walloftrade</title>
<style>${BASE_CSS}</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/@${esc(trader.handle)}">← @${esc(trader.handle)}</a>
    <span style="font-size:13px;font-weight:700;">Add Proof</span>
    <a class="pill ghost" href="/@${esc(trader.handle)}">Cancel</a>
  </header>
  <main class="main" style="padding-bottom:44px;">
    <div class="steps">
      <div class="step-bar on" id="s1"></div>
      <div class="step-bar" id="s2"></div>
      <div class="step-bar" id="s3"></div>
    </div>

    <div id="step1">
      <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:8px;">Choose Firm</div>
      <div class="chips" id="firmChips">
        ${firms.map((f, i) => `<button type="button" class="chip ${i === 0 ? "on" : ""}" data-firm="${f}">${f}</button>`).join("")}
      </div>
      <input class="in" id="customFirm" placeholder="Enter firm name" style="display:none;"/>

      <div class="privacy-note">
        <span class="led lg" style="margin-top:4px;" aria-hidden="true"></span>
        <span><strong>Privacy guarantee:</strong> We never save your email, wallet address, or transaction hash — everything is verified in memory and purged immediately.</span>
      </div>

      <div class="card" style="margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="font-size:14px;">Signed Email (.eml)</strong>
          <span class="badge green" style="font-size:11px;">Recommended · 15s</span>
        </div>
        <div style="font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:12px;">
          Best for bank or exchange payouts (Riseworks, FTMO, Tradeify, Vest Markets, Wise).<br/>
          <strong>Tip:</strong> In Gmail, open the payout email → <strong>⋮</strong> → <strong>Download message</strong>.
        </div>
        ${
          trader.email_hash.startsWith("x:")
            ? `<div style="background:#fafafa;border:1px solid var(--border);border-radius:12px;padding:12px;margin-bottom:10px;">
                 <div style="font-size:12px;font-weight:600;margin-bottom:6px;">Confirm your payout email once</div>
                 <div style="font-size:11px;color:var(--muted);margin-bottom:8px;">Needed so we can cryptographically match the email recipient (only a hash is saved).</div>
                 <input class="in" type="email" id="linkEmailIn" placeholder="your-payout@email.com" style="margin-bottom:8px;"/>
                 <button class="cta" id="btnLinkEmail" type="button">Send Confirmation Link</button>
                 <div id="linkEmailMsg" style="margin-top:8px;font-size:12px;color:var(--g);"></div>
               </div>`
            : `<input class="in" type="file" id="emlFile" accept=".eml" style="padding-top:10px;"/>
               <button class="cta" id="btnEml" type="button">Verify Signed .eml Receipt</button>`
        }
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="font-size:14px;">Crypto Payout (Arbitrum / Base)</strong>
          <span class="badge muted" style="font-size:11px;">Self-custody · 30s</span>
        </div>
        <div id="walletBox" style="margin-bottom:12px;">
          ${
            trader.wallet_mask
              ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
                   <span class="badge green mono"><span class="led lg" aria-hidden="true"></span>Wallet Verified · ${esc(trader.wallet_mask)}</span>
                   <button type="button" class="pill ghost" id="btnSignWallet" style="font-size:11px;padding:4px 6px;">Switch</button>
                 </div>
                 <div style="font-size:11px;color:var(--muted);">Only a one-way hash is saved — your full wallet is never stored.</div>`
              : `<div style="font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:10px;">
                   Prove you own your receiving Arbitrum or Base wallet once (free, gasless sign) so nobody else can claim your payouts. <em>Withdrew to an exchange (Binance/OKX/Bybit)? Use Signed Email (.eml) above.</em>
                 </div>
                 <button class="cta sec" id="btnSignWallet" type="button" style="margin-top:0;">1-Tap Verify Wallet Ownership</button>`
          }
        </div>
        <input class="in mono" id="txInput" placeholder="Paste Arbiscan/Basescan URL or 0x... Tx hash"/>
        <button class="cta sec" id="btnPreviewTx" type="button" style="margin-top:0;">Find Payout →</button>
      </div>

      <div id="err1" style="margin-top:12px;font-size:12px;color:var(--r);text-align:center;"></div>
    </div>

    <div id="step2" style="display:none;">
      <h2 style="margin:0 0 6px;font-size:22px;letter-spacing:-.03em;">Found Payout</h2>
      <div style="font-size:13px;color:var(--muted);margin-bottom:16px;">Confirm details before publishing to @${esc(trader.handle)}.</div>
      <div class="hero-card" style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span class="badge muted" id="pNet">Arbitrum One</span>
          <span class="badge green"><span class="led lg" aria-hidden="true"></span>Wallet Hash Matched</span>
        </div>
        <div class="num" id="pAmt" style="font-size:36px;font-weight:800;margin-bottom:4px;">$0.00</div>
        <div id="pFirm" style="font-size:13px;color:var(--muted);margin-bottom:14px;">Tradeify</div>
        <div style="border-top:1px solid var(--border);padding-top:12px;font-size:12px;color:#52525b;display:flex;flex-direction:column;gap:6px;">
          <div><span class="led lg" style="margin-right:7px;" aria-hidden="true"></span>Verified on-chain · recipient matched</div>
          <div><span class="led lg" style="margin-right:7px;" aria-hidden="true"></span>Raw tx hash &amp; wallet will NOT be saved</div>
        </div>
      </div>
      <button class="cta" id="btnPublishTx" type="button">Confirm &amp; Publish</button>
      <button class="cta sec" id="btnBack1" type="button">← Back</button>
      <div id="err2" style="margin-top:10px;font-size:12px;color:var(--r);text-align:center;"></div>
    </div>
  </main>
</div>
<script>
let selectedFirm = "Tradeify";
const customFirm = document.getElementById("customFirm");
document.querySelectorAll("#firmChips .chip").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll("#firmChips .chip").forEach((b) => b.classList.remove("on"));
    btn.classList.add("on");
    if (btn.dataset.firm === "Other") {
      customFirm.style.display = "block";
      customFirm.focus();
      selectedFirm = customFirm.value.trim() || "Prop Firm";
    } else {
      customFirm.style.display = "none";
      selectedFirm = btn.dataset.firm;
    }
  };
});
customFirm.oninput = () => { selectedFirm = customFirm.value.trim() || "Prop Firm"; };

const err1 = document.getElementById("err1");
const err2 = document.getElementById("err2");

const signBtn = document.getElementById("btnSignWallet");
if (signBtn) {
  signBtn.onclick = async () => {
    err1.textContent = "";
    if (!window.ethereum) {
      err1.textContent = "No browser wallet detected (MetaMask/Rabby/Coinbase). For exchange withdrawals, use Signed Email (.eml) above.";
      return;
    }
    try {
      signBtn.disabled = true;
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const address = accounts[0];
      const nr = await fetch("/api/wallet/nonce", { method: "POST" });
      const nd = await nr.json();
      if (!nr.ok) throw new Error(nd.error || "Could not start wallet sign");
      const signature = await window.ethereum.request({
        method: "personal_sign",
        params: [nd.message, address]
      });
      const vr = await fetch("/api/wallet/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, signature, nonceToken: nd.nonceToken })
      });
      const vd = await vr.json();
      if (!vr.ok) throw new Error(vd.error || "Wallet verification failed");
      location.reload();
    } catch (e) {
      err1.textContent = e.message || "Wallet sign cancelled.";
      signBtn.disabled = false;
    }
  };
}

const linkEmailBtn = document.getElementById("btnLinkEmail");
if (linkEmailBtn) {
  linkEmailBtn.onclick = async () => {
    const msg = document.getElementById("linkEmailMsg");
    const email = (document.getElementById("linkEmailIn").value || "").trim();
    if (!email.includes("@")) { msg.style.color = "#ef4444"; msg.textContent = "Enter a valid email."; return; }
    linkEmailBtn.disabled = true;
    const r = await fetch("/api/auth/link-email", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email })
    });
    const d = await r.json();
    if (!r.ok) { msg.style.color = "#ef4444"; msg.textContent = d.error || "Error"; linkEmailBtn.disabled = false; return; }
    msg.style.color = "#10b981";
    msg.innerHTML = d.devLink ? 'Dev link: <a href="' + d.devLink + '">' + d.devLink + '</a>' : "Confirmation link sent! Open it from your inbox, then upload your .eml.";
  };
}

const emlBtn = document.getElementById("btnEml");
if (emlBtn) {
  emlBtn.onclick = async () => {
    err1.textContent = "";
    const f = document.getElementById("emlFile").files[0];
    if (!f) { err1.textContent = "Select a .eml payout email first."; return; }
    emlBtn.disabled = true; emlBtn.textContent = "Verifying DKIM...";
    const r = await fetch("/api/verify/eml?firm=" + encodeURIComponent(selectedFirm), { method: "POST", body: await f.text() });
    const d = await r.json();
    if (!r.ok) { err1.textContent = d.error; emlBtn.disabled = false; emlBtn.textContent = "Verify Signed .eml Receipt"; return; }
    location.href = "/p/" + d.id + "?new=1";
  };
}

let pendingTx = "";
document.getElementById("btnPreviewTx").onclick = async () => {
  err1.textContent = "";
  pendingTx = document.getElementById("txInput").value.trim();
  if (!pendingTx) { err1.textContent = "Paste an Arbiscan/Basescan URL or 0x... transaction hash."; return; }
  const btn = document.getElementById("btnPreviewTx");
  btn.disabled = true; btn.textContent = "Checking Arbitrum / Base...";
  const r = await fetch("/api/verify/tx/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ txHash: pendingTx, firm: selectedFirm })
  });
  const d = await r.json();
  btn.disabled = false; btn.textContent = "Find Payout →";
  if (!r.ok) { err1.textContent = d.error; return; }
  document.getElementById("pNet").textContent = (d.network || "Arbitrum One") + (d.tokenSymbol ? " · " + d.tokenSymbol : "");
  document.getElementById("pAmt").textContent = "+$" + (d.amountCents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  document.getElementById("pFirm").textContent = d.firm + " Payout";
  document.getElementById("step1").style.display = "none";
  document.getElementById("step2").style.display = "block";
  document.getElementById("s2").classList.add("on");
};

document.getElementById("btnBack1").onclick = () => {
  document.getElementById("step2").style.display = "none";
  document.getElementById("step1").style.display = "block";
  document.getElementById("s2").classList.remove("on");
};

document.getElementById("btnPublishTx").onclick = async () => {
  err2.textContent = "";
  const btn = document.getElementById("btnPublishTx");
  btn.disabled = true; btn.textContent = "Publishing...";
  const r = await fetch("/api/verify/tx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ txHash: pendingTx, firm: selectedFirm })
  });
  const d = await r.json();
  if (!r.ok) { err2.textContent = d.error; btn.disabled = false; btn.textContent = "Confirm & Publish"; return; }
  location.href = "/p/" + d.id + "?new=1";
};
</script></body></html>`;
}

function mapSharePromos(
  promos: PromoCodeRow[],
  preferredFirm?: string
): { promos?: ShareCardPromo[]; defaultPromoIndex?: number } {
  if (!promos.length) return {};
  const list: ShareCardPromo[] = promos.map((p) => ({
    firm: p.firm,
    code: p.code,
    ...(p.discount ? { discount: p.discount } : {}),
    ...(p.url ? { url: p.url } : {}),
  }));
  let defaultPromoIndex = 0;
  if (preferredFirm) {
    const target = preferredFirm.toLowerCase();
    const idx = list.findIndex((p) => p.firm.toLowerCase() === target);
    if (idx >= 0) defaultPromoIndex = idx;
  }
  return { promos: list, defaultPromoIndex };
}

function buildSingleSharePayload(
  payout: PayoutRow,
  handle: string,
  xVerified: boolean,
  appUrl: string,
  isPrivate: boolean,
  inviteKey?: string,
  promos: PromoCodeRow[] = []
): ShareCardPayload {
  const { whole, frac } = formatUsdParts(payout.amount_cents);
  const keyQuery = inviteKey ? `?key=${encodeURIComponent(inviteKey)}` : "";
  const cleanHost = appUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const shareUrl = `${appUrl.replace(/\/$/, "")}/p/${payout.id}${keyQuery}`;
  const fp = `${payout.proof_hash.slice(0, 6)}…${payout.proof_hash.slice(-4)}`;
  const badgeText = payout.label.toLowerCase().includes("dkim")
    ? "DKIM RSA-256 VERIFIED"
    : payout.label.toUpperCase();
  return {
    kind: "single",
    handle,
    xVerified,
    amountWhole: whole,
    amountFrac: frac,
    headerSub: "OFFICIAL PAYOUT RECORD",
    badgeText,
    cols: [
      { label: "SOURCE", value: payout.firm },
      { label: "VERIFIED", value: formatDate(payout.verified_at) },
      { label: "METHOD", value: payout.label },
    ],
    footerCenter: `Zero PII · SHA-256: ${fp}`,
    footerRight: `${cleanHost}/p/${payout.id}`,
    shareUrl,
    tweetText: `${formatUsd(payout.amount_cents)} ${payout.firm} payout — cryptographically verified on @walloftrade.\n\nVerify live: ${shareUrl}`,
    filename: `walloftrade-${payout.id}`,
    isPrivate,
    ...mapSharePromos(promos, payout.firm),
  };
}

export function renderProofLiveHtml(
  payout: PayoutRow,
  handle: string,
  xVerified: boolean,
  appUrl: string,
  promos: PromoCodeRow[] = []
): string {
  const wallUrl = `${appUrl.replace(/\/$/, "")}/@${handle}`;
  const { whole, frac } = formatUsdParts(payout.amount_cents);
  const sharePayload = buildSingleSharePayload(payout, handle, xVerified, appUrl, false, undefined, promos);
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"/><link rel="apple-touch-icon" href="/favicon.svg?v=2"/>
<title>Proof Live · @${esc(handle)} · walloftrade</title>
<style>${BASE_CSS}</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/@${esc(handle)}"><span class="logo-mark"></span>walloftrade</a>
    <a class="pill ghost" href="/@${esc(handle)}">Done</a>
  </header>
  <main class="main" style="display:flex;flex-direction:column;justify-content:center;text-align:center;">
    <div class="steps" style="margin-bottom:28px;">
      <div class="step-bar on"></div><div class="step-bar on"></div><div class="step-bar on"></div>
    </div>
    <div style="margin-bottom:14px;">
      <span class="badge green mono" title="Proof is live"><span class="led lg" aria-hidden="true"></span>@${esc(handle)}</span>
    </div>
    <div class="hero-card" style="margin-bottom:14px;">
      <div class="num" style="font-size:38px;font-weight:800;margin-bottom:6px;">${esc(whole)}<span style="font-size:22px;color:var(--subtle);">${esc(frac)}</span></div>
      <div style="font-size:13px;color:var(--muted);display:flex;align-items:center;justify-content:center;gap:7px;">
        <strong>${esc(payout.firm)}</strong><span>·</span><span class="led lg" style="width:6px;height:6px;" aria-hidden="true"></span><span>${esc(payout.label)}</span>
      </div>
    </div>
    <div style="font-size:12px;color:var(--muted);margin-bottom:22px;line-height:1.5;">
      Share this verified card &amp; link instead of a raw screenshot.<br/>Your wallet &amp; transaction hash were purged and never saved.
    </div>
    <button class="cta" onclick="openShareSheet()" type="button">Share Payout Card</button>
    <button class="cta sec" onclick="navigator.clipboard?.writeText('${esc(wallUrl)}');this.textContent='✓ Wall Link Copied'" type="button">Copy Wall Link</button>
    <a href="/@${esc(handle)}" style="display:inline-block;margin-top:16px;font-size:13px;font-weight:600;color:var(--ink);text-decoration:none;">Go to My Wall →</a>
  </main>
  ${renderShareSheetHtml(sharePayload)}
</div></body></html>`;
}

export function renderPrivateLockedHtml(handle: string): string {
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"/><link rel="apple-touch-icon" href="/favicon.svg?v=2"/>
<meta name="robots" content="noindex, nofollow"/>
<title>Private Wall · @${esc(handle)} · walloftrade</title>
<style>${BASE_CSS}</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/"><span class="logo-mark"></span>walloftrade</a>
    <a class="pill ghost" href="/signin">Sign in</a>
  </header>
  <main class="main" style="display:flex;flex-direction:column;justify-content:center;text-align:center;">
    <div class="hero-card" style="padding:28px 20px;">
      <div style="margin-bottom:14px;"><span style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:999px;background:var(--abg);border:1px solid var(--ab);font-size:14px;" title="Private wall" aria-label="Private wall">🔒</span></div>
      <div style="font-size:22px;font-weight:800;margin-bottom:8px;">@${esc(handle)}</div>
      <div style="font-size:13px;color:var(--muted);line-height:1.5;margin-bottom:20px;">
        This verified wall is invite-only. Ask @${esc(handle)} for an expiring private pass link to inspect their verified payouts.
      </div>
      <a class="cta sec" href="/signin">Are you @${esc(handle)}? Sign in</a>
    </div>
  </main>
</div></body></html>`;
}

export function renderProfileHtml(
  trader: TraderRow,
  payouts: PayoutRow[],
  isOwner: boolean,
  invites: InviteLinkRow[],
  appUrl: string,
  viaInvite = false,
  inviteKey?: string,
  promos: PromoCodeRow[] = [],
  canUseJournal = false,
  activity?: TraderActivityHeatmapDto,
  topPublicRank?: { rank: AccountRankDto; shareId: string } | null
): string {
  const actData: TraderActivityHeatmapDto = activity || {
    todayUtc5: new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10),
    includePnl: false,
    days: {},
  };
  const actJson = JSON.stringify(actData).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
  const totalCents = payouts.reduce((s, p) => s + p.amount_cents, 0);
  const { whole, frac } = formatUsdParts(totalCents);
  const isPrivate = trader.visibility === "private";
  const wallUrl = `${appUrl.replace(/\/$/, "")}/@${trader.handle}`;
  const cleanHost = appUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const initial = (trader.handle[0] || "T").toUpperCase();
  const keyQuery = inviteKey ? `?key=${encodeURIComponent(inviteKey)}` : "";
  const uniqueFirms = [...new Set(payouts.map((p) => p.firm))];
  const sourcesLabel = uniqueFirms.length ? uniqueFirms.slice(0, 3).join(" · ") : "Verified Trader";
  const lifetimeSharePayload: ShareCardPayload = {
    kind: "lifetime",
    handle: trader.handle,
    xVerified: Boolean(trader.x_id_hash),
    amountWhole: whole,
    amountFrac: frac,
    headerSub: "LIFETIME VERIFIED LEDGER",
    eyebrow: "TOTAL VERIFIED PAYOUTS",
    badgeText: "CRYPTOGRAPHICALLY VERIFIED",
    cols: [
      { label: "VERIFIED PAYOUTS", value: `${payouts.length} ${payouts.length === 1 ? "Payout" : "Payouts"}` },
      { label: "VERIFIED SOURCES", value: sourcesLabel },
      { label: "MEMBER SINCE", value: formatMonthYear(trader.created_at) },
    ],
    footerCenter: "Zero PII · No wallet or tx saved",
    footerRight: `${cleanHost}/@${trader.handle}`,
    shareUrl: `${wallUrl}${keyQuery}`,
    tweetText: `${formatUsd(totalCents)} in cryptographically verified payouts (${payouts.length} ${payouts.length === 1 ? "payout" : "payouts"}) on @walloftrade.\n\nVerify live: ${wallUrl}${keyQuery}`,
    filename: `walloftrade-${trader.handle}-lifetime`,
    isPrivate,
    ...mapSharePromos(promos),
  };

  const rows = payouts.length
    ? payouts
        .map((p) => {
          const led = p.tier === 1 ? "lg" : p.tier === 2 ? "lb" : "la";
          return `<a class="row" href="/p/${esc(p.id)}${keyQuery}">
            <div style="min-width:0;">
              <div style="font-weight:700;font-size:14px;">${esc(p.firm)}</div>
              <div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(formatDate(p.verified_at))} · ${esc(p.label)}</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
              <span class="led ${led}" aria-hidden="true"></span>
              <span class="num" style="font-weight:800;font-size:15px;">${esc(formatUsd(p.amount_cents))}</span>
              <span style="color:var(--subtle);font-size:16px;">›</span>
            </div>
          </a>`;
        })
        .join("")
    : `<div class="card" style="text-align:center;color:var(--muted);font-size:13px;padding:24px 16px;">
         No verified payouts yet.${isOwner ? '<div style="margin-top:12px;"><a class="cta" href="/verify">+ Verify Your First Payout</a></div>' : ""}
       </div>`;

  const inviteRows = invites
    .map((inv) => {
      const link = `${wallUrl}?key=${inv.token}`;
      const viewsTxt = inv.max_views ? `${inv.views}/${inv.max_views} views` : `${inv.views} views`;
      return `<div class="row" style="padding:11px 13px;">
        <div style="min-width:0;">
          <div style="font-weight:700;font-size:12px;">${esc(inv.label)} · <span class="mono" style="color:var(--muted);font-weight:500;">${viewsTxt}</span></div>
          <div class="mono" style="font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:210px;">?key=${esc(inv.token)}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="pill" style="padding:5px 10px;font-size:11px;" onclick="navigator.clipboard?.writeText('${esc(link)}');this.textContent='Copied'" type="button">Copy</button>
          <button class="pill ghost" style="padding:5px 8px;font-size:11px;color:var(--r);" onclick="revokeInvite('${esc(inv.id)}')" type="button" aria-label="Revoke invite"><span aria-hidden="true">✕</span></button>
        </div>
      </div>`;
    })
    .join("");

  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg"/><link rel="apple-touch-icon" href="/favicon.svg"/>
${isPrivate ? '<meta name="robots" content="noindex, nofollow"/>' : ""}
<title>@${esc(trader.handle)} · ${esc(formatUsd(totalCents))} Verified · walloftrade</title>
<meta property="og:title" content="@${esc(trader.handle)} · ${esc(formatUsd(totalCents))} Verified Payouts"/>
<meta property="og:description" content="${payouts.length} cryptographically verified payouts on walloftrade. Zero screenshots. No wallet or tx data saved."/>
<style>${BASE_CSS}
:root{--c-empty:#f1f5f9;--c-sess:#93c5fd;--c-win1:#a7f3d0;--c-win2:#34d399;--c-win3:#059669;--c-loss1:#fecdd3;--c-loss2:#fb7185;--c-loss3:#e11d48}
.badge.red{background:#fff1f2;color:#be123c;border:1px solid #fecdd3}
.badge.blue{background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe}
.act-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.act-title{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.05em}
.mini-seg{display:inline-flex;background:var(--soft);border:1px solid var(--line);padding:2px;border-radius:8px;gap:2px}
.mini-seg button{border:none;background:transparent;padding:3px 8px;border-radius:6px;font-size:11px;font-weight:600;color:var(--muted);cursor:pointer;font-family:inherit}
.mini-seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.act-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:16px}
.act-kpi{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:10px 8px;text-align:center}
.act-kpi-v{font-size:15px;font-weight:700;line-height:1.15;color:var(--ink)}
.act-kpi-l{font-size:11px;font-weight:600;color:var(--muted);margin-top:4px;letter-spacing:.03em}
.hm-outer{position:relative}
.hm-scroll{overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}
.hm-scroll::-webkit-scrollbar{height:5px}
.hm-scroll::-webkit-scrollbar-thumb{background:#e4e4e7;border-radius:999px}
.hm-wrap{display:inline-flex;gap:5px;min-width:100%}
.hm-dow{display:grid;grid-template-rows:14px repeat(7,11px);gap:3px;font-size:11px;font-weight:700;color:var(--subtle);padding-right:2px;user-select:none}
.hm-dow span{display:flex;align-items:center;height:11px}
.hm-cols-wrap{display:flex;flex-direction:column;gap:3px}
.hm-months{display:flex;gap:3px;height:14px;align-items:center;font-size:11px;font-weight:700;color:var(--muted);user-select:none}
.hm-m-lbl{width:11px;flex-shrink:0;overflow:visible;white-space:nowrap}
.hm-grid{display:flex;gap:3px}
.hm-week{display:flex;flex-direction:column;gap:3px}
.hm-cell{width:11px;height:11px;border-radius:3px;border:none;padding:0;cursor:pointer;background:var(--c-empty);transition:transform .08s,box-shadow .12s;position:relative;outline:1px solid rgba(15,23,42,.04);outline-offset:-1px}
.hm-cell.fut{opacity:.28;cursor:default;pointer-events:none}
.hm-cell.sess{background:var(--c-sess)}
.hm-cell.win1{background:var(--c-win1)}
.hm-cell.win2{background:var(--c-win2)}
.hm-cell.win3{background:var(--c-win3)}
.hm-cell.loss1{background:var(--c-loss1)}
.hm-cell.loss2{background:var(--c-loss2)}
.hm-cell.loss3{background:var(--c-loss3)}
@media(hover:hover){.hm-cell:hover{transform:scale(1.22);z-index:5;box-shadow:0 0 0 1.5px var(--ink)}}
.hm-cell.sel{box-shadow:0 0 0 2px var(--ink);z-index:6;transform:scale(1.16)}
.hm-tip{position:fixed;z-index:80;pointer-events:none;background:#0a0a0b;color:#fff;border-radius:10px;padding:7px 10px;font-size:11px;line-height:1.35;box-shadow:0 10px 26px rgba(0,0,0,.24);opacity:0;transform:translate(-50%,-100%) translateY(-4px);transition:opacity .1s ease;white-space:nowrap;max-width:260px}
.hm-tip.show{opacity:1}
.hm-tip-top{display:flex;align-items:center;gap:6px;font-weight:700;margin-bottom:2px}
.hm-tip-dot{width:7px;height:7px;border-radius:2px;display:inline-block;flex-shrink:0}
.hm-tip-sub{font-size:11px;color:#d4d4d8}
.hm-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid #f1f5f9;font-size:11px;color:var(--muted);flex-wrap:wrap}
.hm-leg{display:inline-flex;align-items:center;gap:4px}
.hm-sw{width:9px;height:9px;border-radius:2.5px;display:inline-block}
.day-detail{margin-top:11px;padding:11px 12px;border-radius:13px;background:#fafafa;border:1px solid var(--border);transition:border-color .15s,background .15s}
.day-detail.win{background:#f0fdf4;border-color:#bbf7d0}
.day-detail.loss{background:#fff1f2;border-color:#fecdd3}
.day-detail.sess{background:#eff6ff;border-color:#bfdbfe}
.dd-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.dd-date{font-size:12px;font-weight:800;color:var(--ink)}
.dd-desc{font-size:11.5px;color:#3f3f46;line-height:1.45;margin-bottom:8px}
.dd-pills{display:flex;flex-wrap:wrap;gap:5px}
.dd-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:#fff;border:1px solid var(--border);font-size:11px;font-weight:700;color:var(--ink)}
</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/"><span class="logo-mark"></span>walloftrade</a>
    ${
      isOwner
        ? `<div style="display:flex;align-items:center;gap:6px;">
            <a class="pill pro-nav" href="/journal"><span class="led lg" style="width:6px;height:6px;" aria-hidden="true"></span>Journal</a>
            <form method="POST" action="/auth/logout" style="margin:0;"><button class="pill ghost" style="padding:6px 8px;" type="submit">Sign out</button></form>
          </div>`
        : '<button class="pill outline" onclick="openShareSheet()" type="button">Share</button>'
    }
  </header>
  <main class="main">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px;">
      <div class="avatar">${esc(initial)}</div>
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:18px;letter-spacing:-.02em;">@${esc(trader.handle)}</strong>
          <span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:999px;font-size:11px;font-weight:800;background:${isPrivate ? "var(--abg)" : "var(--gbg)"};color:${isPrivate ? "#b45309" : "#047857"};border:1px solid ${isPrivate ? "var(--ab)" : "var(--gb)"};" title="${viaInvite ? "Private pass" : isPrivate ? "Private wall" : "Verified"}" aria-label="${viaInvite ? "Private pass" : isPrivate ? "Private wall" : "Verified"}">${isPrivate ? "🔒" : "✓"}</span>
          ${
            topPublicRank
              ? renderRankPillHtml(topPublicRank.rank, { href: `/pnl/${encodeURIComponent(topPublicRank.shareId)}` })
              : ""
          }
          ${
            trader.x_id_hash
              ? `<a href="https://x.com/${esc(trader.handle)}" target="_blank" rel="noopener noreferrer" class="badge muted" style="font-size:11px;text-decoration:none;gap:5px;" title="Verified X Account"><span style="display:inline-grid;place-items:center;width:14px;height:14px;border-radius:3px;background:#0a0a0b;color:#fff;font-size:11px;font-weight:900;line-height:1;">X</span><span style="color:#047857;font-weight:800;">✓</span></a>`
              : isOwner
              ? `<a href="/auth/x?mode=link" class="badge muted" style="font-size:11px;text-decoration:none;gap:5px;" title="Link your X account to lock this handle"><span style="display:inline-grid;place-items:center;width:14px;height:14px;border-radius:3px;background:#0a0a0b;color:#fff;font-size:11px;font-weight:900;line-height:1;">X</span>Connect</a>`
              : ""
          }
        </div>
        <div style="font-size:12px;color:var(--muted);margin-top:2px;">Joined ${esc(formatMonthYear(trader.created_at))}</div>
      </div>
    </div>

    <div id="wallPropPane">
      <div class="hero-card" style="margin-bottom:16px;">
        <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.06em;margin-bottom:8px;">TOTAL VERIFIED PAYOUTS</div>
        <div class="num" style="font-size:40px;font-weight:800;line-height:1.05;">${esc(whole)}<span style="font-size:24px;color:var(--subtle);font-weight:700;">${esc(frac)}</span></div>
        <div style="font-size:12px;color:var(--muted);margin:6px 0 0;">${payouts.length} Verified ${payouts.length === 1 ? "Payout" : "Payouts"} · Cryptographically Proven</div>
      </div>

      <section class="card" aria-label="Trading Activity" style="margin-bottom:22px;">
        <div class="act-head">
          <div class="act-title mono">
            <span class="led lg" style="width:6px;height:6px;" aria-hidden="true"></span>
            <span>TRADING ACTIVITY</span>
          </div>
          <div class="mini-seg mono">
            <button type="button" id="actR3m" class="on" data-act-range="3m">3M</button>
            <button type="button" id="actR6m" data-act-range="6m">6M</button>
            <button type="button" id="actR1y" data-act-range="1y">1Y</button>
          </div>
        </div>
        <div class="act-kpis">
          <div class="act-kpi">
            <div class="act-kpi-v num mono" id="actKSessions">0</div>
            <div class="act-kpi-l mono">SESSIONS</div>
          </div>
          <div class="act-kpi">
            <div class="act-kpi-v num mono" id="actKTrades">0</div>
            <div class="act-kpi-l mono">TRADES</div>
          </div>
          <div class="act-kpi">
            <div class="act-kpi-v num mono" style="color:#047857;" id="actKWinDays">0d</div>
            <div class="act-kpi-l mono">PROFIT DAYS</div>
          </div>
          <div class="act-kpi">
            <div class="act-kpi-v num mono" style="color:#be123c;" id="actKLossDays">0d</div>
            <div class="act-kpi-l mono">LOSS DAYS</div>
          </div>
        </div>
        <div class="hm-outer">
          <div class="hm-scroll" id="hmScroll">
            <div class="hm-wrap">
              <div class="hm-dow mono">
                <span></span><span>M</span><span></span><span>W</span><span></span><span>F</span><span></span><span></span>
              </div>
              <div class="hm-cols-wrap">
                <div class="hm-months mono" id="hmMonths"></div>
                <div class="hm-grid" id="hmGrid"></div>
              </div>
            </div>
          </div>
        </div>
        <div class="hm-foot mono">
          <span class="hm-leg">
            <span>Loss</span>
            <i class="hm-sw" style="background:var(--c-loss3);"></i>
            <i class="hm-sw" style="background:var(--c-loss2);"></i>
            <i class="hm-sw" style="background:var(--c-loss1);"></i>
          </span>
          <span class="hm-leg">
            <i class="hm-sw" style="background:var(--c-empty);border:1px solid #e2e8f0;"></i>
            <span>Idle</span>
            <i class="hm-sw" style="background:var(--c-sess);margin-left:4px;"></i>
            <span>Session</span>
          </span>
          <span class="hm-leg">
            <i class="hm-sw" style="background:var(--c-win1);"></i>
            <i class="hm-sw" style="background:var(--c-win2);"></i>
            <i class="hm-sw" style="background:var(--c-win3);"></i>
            <span>Profit</span>
          </span>
        </div>
        <div class="day-detail" id="dayDetail"></div>
      </section>

      ${
        promos.length
          ? `<div style="margin-bottom:22px;">
               <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.04em;margin-bottom:10px;">PROP-FIRM DISCOUNT CODES</div>
               <div class="list">
                 ${promos
                   .map(
                     (p) => `<div class="row" style="padding:12px 14px;cursor:default;">
                       <div style="min-width:0;">
                         <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                           <strong style="font-size:14px;">${esc(p.firm)}</strong>
                           ${p.discount ? `<span class="badge green" style="font-size:11px;padding:2px 8px;">${esc(p.discount)}</span>` : ""}
                         </div>
                       </div>
                       <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                         <button type="button" class="pill outline mono" style="padding:6px 10px;font-size:11px;font-weight:700;" title="Copy discount code" onclick="navigator.clipboard?.writeText('${esc(p.code)}');const t=this.textContent;this.textContent='✓ Copied';setTimeout(()=>this.textContent=t,1600)">${esc(p.code)}</button>
                         ${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" class="pill" style="padding:6px 10px;font-size:11px;" title="Visit ${esc(p.firm)}">↗</a>` : ""}
                       </div>
                     </div>`
                   )
                   .join("")}
               </div>
             </div>`
          : ""
      }

      <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.04em;margin-bottom:10px;">VERIFIED PAYOUTS (${payouts.length})</div>
      <div class="list">${rows}</div>
    </div>

    <style>${RANK_CSS}</style>
    <div class="foot">Verified on walloftrade · Not screenshotted.<br/>Raw emails, wallets &amp; transaction hashes are never saved · <a href="/promos">Promo code</a> · <a href="/ranks">Ranks</a> · <a href="/methodology">Methodology &amp; limits</a>${COFFEE_FOOTER}</div>
  </main>

  ${
    isOwner
      ? `<div class="dock-wrap">
           <div class="dock">
             <a href="/verify">+ Proof</a>
             <span class="div"></span>
             <a href="/journal" class="hi"><span class="led lg" style="width:6px;height:6px;" aria-hidden="true"></span>Journal</a>
             <span class="div"></span>
             <button type="button" onclick="document.getElementById('codesSheet').classList.add('open')">Codes</button>
             <span class="div"></span>
             <button type="button" onclick="document.getElementById('visSheet').classList.add('open')">Privacy</button>
             <span class="div"></span>
             <button type="button" onclick="openShareSheet()">Share</button>
           </div>
         </div>
         <div class="sheet-bg" id="codesSheet" onclick="if(event.target===this)this.classList.remove('open')">
           <div class="sheet" role="dialog" aria-modal="true" aria-label="Invite and promo codes">
             <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
               <strong style="font-size:16px;">Prop-Firm Discount Codes</strong>
               <button type="button" class="pill ghost" onclick="document.getElementById('codesSheet').classList.remove('open')">Close</button>
             </div>
             <div style="font-size:12px;color:var(--muted);margin-bottom:14px;line-height:1.45;">
               Shown on your wall and optionally included on your payout share cards.
             </div>
             <form id="promoForm" class="card" style="padding:14px;background:#fafafa;margin-bottom:14px;">
               <input class="in" name="firm" list="promoFirms" placeholder="Prop firm (e.g. Tradeify, FTMO, Apex)" maxlength="32" required style="background:#fff;"/>
               <datalist id="promoFirms">
                 <option value="Tradeify"></option><option value="FTMO"></option><option value="Apex"></option><option value="Topstep"></option><option value="Lucid Trading"></option><option value="MyFundedFutures"></option><option value="Vest Markets"></option><option value="FundedNext"></option>
               </datalist>
               <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;">
                 <input class="in mono" name="code" placeholder="CODE (e.g. KAI)" maxlength="24" required style="background:#fff;text-transform:uppercase;"/>
                 <input class="in" name="discount" placeholder="Perk (e.g. 40% off)" maxlength="28" style="background:#fff;"/>
               </div>
               <input class="in" type="url" name="url" placeholder="Affiliate URL (optional, https://...)" maxlength="256" style="background:#fff;"/>
               <button class="cta" id="btnAddPromo" type="submit">+ Save Discount Code</button>
               <div id="promoMsg" style="margin-top:8px;font-size:12px;color:var(--r);"></div>
             </form>
             <div class="list">
               ${
                 promos.length
                   ? promos
                       .map(
                         (p) => `<div class="row" style="padding:11px 13px;">
                           <div style="min-width:0;">
                             <div style="font-weight:700;font-size:13px;">${esc(p.firm)} · <span class="mono" style="color:#047857;">${esc(p.code)}</span></div>
                             <div style="font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:250px;">${esc([p.discount, p.url].filter(Boolean).join(" · ") || "No perk or link")}</div>
                           </div>
                           <button class="pill ghost" style="padding:5px 8px;font-size:11px;color:var(--r);" onclick="deletePromo('${esc(p.id)}')" type="button" aria-label="Delete promo code"><span aria-hidden="true">✕</span></button>
                         </div>`
                       )
                       .join("")
                   : '<div style="font-size:12px;color:var(--muted);text-align:center;padding:8px 0;">No discount codes added yet.</div>'
               }
             </div>
           </div>
         </div>
         <script>(function(){let _lf=null;document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;const o=document.querySelectorAll('.sheet-bg.open');if(!o.length)return;o[o.length-1].classList.remove('open');});const mo=new MutationObserver(function(ms){for(const m of ms){const el=m.target;if(el.classList&&el.classList.contains('sheet-bg')){if(el.classList.contains('open')){_lf=document.activeElement;const f=el.querySelector('input,button,select,textarea,[tabindex]');if(f)setTimeout(()=>f.focus(),0);}else if(_lf&&typeof _lf.focus==='function'){_lf.focus();_lf=null;}}}});document.querySelectorAll('.sheet-bg').forEach(s=>mo.observe(s,{attributes:true,attributeFilter:['class']}));})();</script>
         <div class="sheet-bg" id="visSheet" onclick="if(event.target===this)this.classList.remove('open')">
           <div class="sheet" role="dialog" aria-modal="true" aria-label="Wall visibility">
             <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
               <strong style="font-size:16px;">Wall Privacy</strong>
               <button type="button" class="pill ghost" onclick="document.getElementById('visSheet').classList.remove('open')">Close</button>
             </div>
             <div class="seg">
               <button class="${!isPrivate ? "on" : ""}" onclick="setVis('public')" type="button">Public</button>
               <button class="${isPrivate ? "on" : ""}" onclick="setVis('private')" type="button">Private</button>
             </div>
             ${
               isPrivate
                 ? `<div style="font-size:12px;color:var(--muted);margin-bottom:10px;">Hidden from search engines. Share via expiring pass:</div>
                    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:12px;">
                      <button class="pill" style="justify-content:center;font-size:11px;padding:9px 4px;" onclick="makeInvite('24h')" type="button">+ 24h Pass</button>
                      <button class="pill" style="justify-content:center;font-size:11px;padding:9px 4px;" onclick="makeInvite('7d')" type="button">+ 7d Pass</button>
                      <button class="pill" style="justify-content:center;font-size:11px;padding:9px 4px;" onclick="makeInvite('1view')" type="button">+ 1-View</button>
                    </div>
                    <div class="list">${inviteRows || '<div style="font-size:12px;color:var(--muted);text-align:center;">No active invite links.</div>'}</div>`
                 : `<div style="font-size:12px;color:var(--muted);line-height:1.5;">Anyone with your link can view your wall. Switch to Private anytime for invite-only access and expiring passes, or open your <a href="/journal" style="color:var(--ink);font-weight:700;">Trading Journal</a>.</div>`
             }
             <div id="visMsg" style="margin-top:10px;font-size:12px;color:var(--r);"></div>
           </div>
         </div>
         <script>
         async function setVis(visibility) {
           const r = await fetch("/api/visibility", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ visibility }) });
           const d = await r.json();
           if (!r.ok) {
             document.getElementById("visMsg").textContent = d.error || "Could not update privacy.";
             return;
           }
           location.reload();
         }
         async function makeInvite(preset) {
           const r = await fetch("/api/invites", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ preset }) });
           const d = await r.json();
           if (!r.ok) {
             document.getElementById("visMsg").textContent = d.error || "Could not create invite.";
             return;
           }
           location.reload();
         }
         async function revokeInvite(id) {
           await fetch("/api/invites/" + id, { method:"DELETE" });
           location.reload();
         }
         const promoForm = document.getElementById("promoForm");
         if (promoForm) {
           promoForm.addEventListener("submit", async (e) => {
             e.preventDefault();
             const msg = document.getElementById("promoMsg");
             const btn = document.getElementById("btnAddPromo");
             msg.textContent = "";
             btn.disabled = true;
             const body = Object.fromEntries(new FormData(promoForm).entries());
             const r = await fetch("/api/promo-codes", {
               method: "POST",
               headers: { "Content-Type": "application/json" },
               body: JSON.stringify(body)
             });
             const d = await r.json();
             if (!r.ok) { msg.textContent = d.error || "Could not save code."; btn.disabled = false; return; }
             location.reload();
           });
         }
         async function deletePromo(id) {
           await fetch("/api/promo-codes/" + id, { method: "DELETE" });
           location.reload();
         }
         </script>`
      : ""
  }
  ${renderShareSheetHtml(lifetimeSharePayload)}
</div>
<div class="hm-tip" id="hmTip"></div>
<script>
(function(){
  const ACT_DATA = ${actJson};
  const TODAY = new Date(ACT_DATA.todayUtc5 + "T00:00:00Z");
  const DAYS_MAP = ACT_DATA.days || {};
  const SHOW_PNL = Boolean(ACT_DATA.includePnl);
  const activeKeys = Object.keys(DAYS_MAP).sort();
  let curRange = "3m";
  let selectedKey = activeKeys.length ? activeKeys[activeKeys.length - 1] : ACT_DATA.todayUtc5;

  function fmtKey(d) {
    return d.toISOString().slice(0, 10);
  }
  function fmtPretty(iso) {
    const d = new Date(iso + "T00:00:00Z");
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  }
  function fmtSignedUsd(n) {
    return (n >= 0 ? "+$" : "-$") + Math.abs(Math.round(n)).toLocaleString("en-US");
  }
  function cellClass(rec) {
    if (!rec) return "";
    if (rec.outcome === "session") return "sess";
    if (rec.outcome === "win") return "win" + rec.level;
    if (rec.outcome === "loss") return "loss" + rec.level;
    return "";
  }
  function swatchColor(rec) {
    if (!rec) return "#f1f5f9";
    if (rec.outcome === "session") return "#93c5fd";
    if (rec.outcome === "win") return rec.level === 3 ? "#059669" : rec.level === 2 ? "#34d399" : "#a7f3d0";
    return rec.level === 3 ? "#e11d48" : rec.level === 2 ? "#fb7185" : "#fecdd3";
  }
  function showTip(el, key) {
    const tip = document.getElementById("hmTip");
    if (!tip) return;
    const rec = DAYS_MAP[key];
    const rect = el.getBoundingClientRect();
    let topStatus = "No activity";
    let subLine = "Rest / no sessions logged";
    if (rec) {
      if (rec.outcome === "win") {
        topStatus = (SHOW_PNL && typeof rec.pnl === "number") ? ("Profit Day · " + fmtSignedUsd(rec.pnl)) : "Profit Day";
      } else if (rec.outcome === "loss") {
        topStatus = (SHOW_PNL && typeof rec.pnl === "number") ? ("Loss Day · " + fmtSignedUsd(rec.pnl)) : "Loss Day";
      } else {
        topStatus = "Session Logged";
      }
      const plural = (n, o, m) => n + " " + (n === 1 ? o : m);
          subLine = plural(rec.sessions, "session", "sessions")
        + " · " + plural(rec.trades, "trade", "trades")
        + (rec.hrs ? (" · " + rec.hrs + "h") : "");
    }
    tip.innerHTML =
      '<div class="hm-tip-top">' +
        '<span class="hm-tip-dot" style="background:' + swatchColor(rec) + ';"></span>' +
        '<span>' + fmtPretty(key) + '</span>' +
      '</div>' +
      '<div class="hm-tip-sub mono">' + topStatus + ' · ' + subLine + '</div>';
    const left = Math.max(110, Math.min(window.innerWidth - 110, rect.left + rect.width / 2));
    tip.style.left = left + "px";
    tip.style.top = (rect.top - 4) + "px";
    tip.classList.add("show");
  }
  function renderDayDetail(key) {
    const box = document.getElementById("dayDetail");
    if (!box) return;
    const rec = DAYS_MAP[key];
    if (!rec) {
      box.className = "day-detail";
      const emptyNote = activeKeys.length
        ? "No trading sessions started or trades recorded on this day. Tap or hover any colored square to inspect a day."
        : "No trading sessions or trades recorded yet. Tap or hover any square once sessions are logged.";
      box.innerHTML =
        '<div class="dd-top">' +
          '<span class="dd-date mono">' + fmtPretty(key) + '</span>' +
          '<span class="led" style="background:#cbd5e1;" title="No activity" aria-label="No activity"></span>' +
        '</div>' +
        '<div class="dd-desc" style="margin-bottom:0;">' + emptyNote + '</div>';
      return;
    }
    const cls = rec.outcome === "win" ? "win" : rec.outcome === "loss" ? "loss" : "sess";
    const badgeCls = rec.outcome === "win" ? "green" : rec.outcome === "loss" ? "red" : "blue";
    const hasPnl = SHOW_PNL && typeof rec.pnl === "number";
    const statusTip = rec.outcome === "win" ? "Profit day" : rec.outcome === "loss" ? "Loss day" : "Session logged";
    const statusHtml = hasPnl && (rec.outcome === "win" || rec.outcome === "loss")
      ? '<span class="badge ' + badgeCls + ' mono">' + fmtSignedUsd(rec.pnl) + '</span>'
      : '<span class="led ' + (rec.outcome === "win" ? "lg" : rec.outcome === "loss" ? "lr" : "lb") + '" style="width:8px;height:8px;" title="' + statusTip + '" aria-label="' + statusTip + '"></span>';
    const desc = rec.outcome === "session"
      ? (plural(rec.sessions, "session", "sessions") + " started (" + rec.hrs + "h). No CSV fills imported for this day yet.")
      : (plural(rec.sessions, "session", "sessions") + " started (" + rec.hrs + "h) with " + plural(rec.trades, "trade", "trades") + " (" + rec.wins + "W / " + rec.losses + "L)."
        + (rec.breaches > 0 ? " " + rec.breaches + " off-hours breach flagged." : " Clean discipline — 0 breaches."));
    box.className = "day-detail " + cls;
    box.innerHTML =
      '<div class="dd-top">' +
        '<span class="dd-date mono">' + fmtPretty(key) + '</span>' +
        statusHtml +
      '</div>' +
      '<div class="dd-desc">' + desc + '</div>' +
      '<div class="dd-pills mono">' +
        '<span class="dd-pill">▶ ' + plural(rec.sessions, 'Session', 'Sessions') + ' (' + rec.hrs + 'h)</span>' +
        '<span class="dd-pill">⇄ ' + plural(rec.trades, "Trade", "Trades") + '</span>' +
        (rec.trades > 0 ? '<span class="dd-pill">' + rec.wins + 'W / ' + rec.losses + 'L</span>' : '') +
        (rec.breaches > 0 ? '<span class="dd-pill" style="color:#b45309;border-color:#fde68a;background:#fffbeb;" title="' + rec.breaches + ' breach(es)">! ' + rec.breaches + '</span>' : '<span class="dd-pill" style="color:#047857;border-color:#bbf7d0;background:#ecfdf5;" title="Clean discipline">✓</span>') +
      '</div>';
  }
  function renderHeatmap() {
    const weeksCount = curRange === "3m" ? 14 : curRange === "6m" ? 26 : 52;
    const todayDow = (TODAY.getUTCDay() + 6) % 7;
    const endSunday = new Date(TODAY.getTime() + (6 - todayDow) * 86400000);
    const startMonday = new Date(endSunday.getTime() - (weeksCount * 7 - 1) * 86400000);
    let totalSessions = 0, totalTrades = 0, winDays = 0, lossDays = 0;
    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const monthsHtml = [];
    const weeksHtml = [];
    let lastMonth = -1;
    for (let w = 0; w < weeksCount; w++) {
      const wkStart = new Date(startMonday.getTime() + w * 7 * 86400000);
      const m = wkStart.getUTCMonth();
      const showM = m !== lastMonth && (w === 0 || wkStart.getUTCDate() <= 7);
      if (showM) lastMonth = m;
      monthsHtml.push('<span class="hm-m-lbl">' + (showM ? monthNames[m] : "") + '</span>');
      const cells = [];
      for (let d = 0; d < 7; d++) {
        const cur = new Date(wkStart.getTime() + d * 86400000);
        const key = fmtKey(cur);
        const isFuture = cur.getTime() > TODAY.getTime();
        const rec = isFuture ? null : DAYS_MAP[key];
        if (rec) {
          totalSessions += rec.sessions;
          totalTrades += rec.trades;
          if (rec.outcome === "win") winDays++;
          else if (rec.outcome === "loss") lossDays++;
        }
        const cls = "hm-cell" + (isFuture ? " fut" : "") + (rec ? " " + cellClass(rec) : "") + (key === selectedKey ? " sel" : "");
        cells.push('<button type="button" class="' + cls + '" data-date="' + key + '" aria-label="' + key + '"></button>');
      }
      weeksHtml.push('<div class="hm-week">' + cells.join("") + '</div>');
    }
    document.getElementById("actKSessions").textContent = String(totalSessions);
    document.getElementById("actKTrades").textContent = String(totalTrades);
    document.getElementById("actKWinDays").textContent = winDays + "d";
    document.getElementById("actKLossDays").textContent = lossDays + "d";
    document.getElementById("hmMonths").innerHTML = monthsHtml.join("");
    document.getElementById("hmGrid").innerHTML = weeksHtml.join("");
    const sc = document.getElementById("hmScroll");
    if (sc) sc.scrollLeft = sc.scrollWidth;
    const tip = document.getElementById("hmTip");
    document.querySelectorAll(".hm-cell:not(.fut)").forEach((el) => {
      const key = el.getAttribute("data-date");
      el.addEventListener("mouseenter", () => showTip(el, key));
      el.addEventListener("mouseleave", () => { if (tip) tip.classList.remove("show"); });
      el.addEventListener("click", () => {
        selectedKey = key;
        document.querySelectorAll(".hm-cell.sel").forEach((s) => s.classList.remove("sel"));
        el.classList.add("sel");
        renderDayDetail(key);
      });
    });
    renderDayDetail(selectedKey);
  }
  document.querySelectorAll("[data-act-range]").forEach((btn) => {
    btn.addEventListener("click", () => {
      curRange = btn.getAttribute("data-act-range") || "3m";
      document.querySelectorAll("[data-act-range]").forEach((b) => {
        b.className = b.getAttribute("data-act-range") === curRange ? "on" : "";
      });
      renderHeatmap();
    });
  });
  renderHeatmap();
})();
</script>
</body></html>`;
}

export function renderProofPageHtml(
  payout: PayoutRow,
  handle: string,
  xVerified: boolean,
  appUrl: string,
  isPrivate: boolean,
  inviteKey?: string,
  promos: PromoCodeRow[] = []
): string {
  const trail = JSON.parse(payout.trail_json) as string[];
  const led = payout.tier === 1 ? "lg" : payout.tier === 2 ? "lb" : "la";
  const keyQuery = inviteKey ? `?key=${encodeURIComponent(inviteKey)}` : "";
  const shareUrl = `${appUrl.replace(/\/$/, "")}/p/${payout.id}${keyQuery}`;
  const ogImg = `${appUrl.replace(/\/$/, "")}/og/${payout.id}.svg${keyQuery}`;
  const { whole, frac } = formatUsdParts(payout.amount_cents);
  const sharePayload = buildSingleSharePayload(payout, handle, xVerified, appUrl, isPrivate, inviteKey, promos);

  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg"/><link rel="apple-touch-icon" href="/favicon.svg"/>
${isPrivate ? '<meta name="robots" content="noindex, nofollow"/>' : ""}
<title>${esc(formatUsd(payout.amount_cents))} ${esc(payout.firm)} · @${esc(handle)} · walloftrade</title>
<meta property="og:title" content="${esc(formatUsd(payout.amount_cents))} Verified Payout · @${esc(handle)}"/>
<meta property="og:description" content="${esc(payout.label)} · Verified on walloftrade with zero wallet or tx data saved."/>
<meta property="og:image" content="${esc(ogImg)}"/>
<meta name="twitter:card" content="summary_large_image"/>
<style>${BASE_CSS}</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/@${esc(handle)}${keyQuery}">← @${esc(handle)}</a>
    <span style="font-size:13px;font-weight:700;">Proof Inspector</span>
    <span class="mono" style="font-size:11px;color:var(--muted);">${esc(payout.id)}</span>
  </header>
  <main class="main" style="padding-bottom:44px;">
    <div class="receipt" style="margin-bottom:22px;">
      <div style="text-align:center;margin-bottom:14px;">
        <span class="badge green mono"><span class="led ${led}" aria-hidden="true"></span>${esc(payout.label.toUpperCase())}</span>
      </div>
      <div class="num" style="text-align:center;font-size:40px;font-weight:800;line-height:1.05;">${esc(whole)}<span style="font-size:24px;color:var(--subtle);font-weight:700;">${esc(frac)}</span></div>
      <div style="text-align:center;font-size:13px;color:var(--muted);margin:6px 0 20px;">${esc(payout.firm)} · ${esc(formatDate(payout.verified_at))}</div>

      <div style="border-top:1px dashed var(--border);padding-top:16px;margin-bottom:16px;">
        <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.05em;margin-bottom:10px;">VERIFICATION AUDIT TRAIL</div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${trail.map((t) => `<div style="display:flex;align-items:center;gap:9px;font-size:12px;color:#27272a;"><span class="led ${led}" aria-hidden="true"></span><span>${esc(t)}</span></div>`).join("")}
        </div>
      </div>

      <button class="cta" onclick="openShareSheet()" type="button">Share Payout Card</button>
      <button class="cta sec" onclick="navigator.clipboard?.writeText('${esc(shareUrl)}');this.textContent='✓ Proof Link Copied'" type="button">Copy Proof Link</button>

      <div class="mono" style="font-size:11px;color:var(--subtle);margin-top:16px;word-break:break-all;text-align:center;">
        SHA-256 FINGERPRINT: ${esc(payout.proof_hash.slice(0, 18))}…${esc(payout.proof_hash.slice(-10))}
      </div>
    </div>

    <div style="text-align:center;">
      <a href="/@${esc(handle)}${keyQuery}" style="font-size:13px;font-weight:600;color:var(--ink);text-decoration:none;">← Back to @${esc(handle)}'s Wall</a>
    </div>
    <div class="foot"><a href="/methodology">How verification works &amp; known limits</a>${COFFEE_FOOTER}</div>
  </main>
  ${renderShareSheetHtml(sharePayload)}
</div></body></html>`;
}

export function renderMethodologyHtml(appUrl: string, signedInHandle?: string): string {
  const backHref = signedInHandle ? `/@${esc(signedInHandle)}` : "/";
  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg"/><link rel="apple-touch-icon" href="/favicon.svg"/>
<title>Verification Methodology · walloftrade</title>
<meta property="og:title" content="Verification Methodology · walloftrade"/>
<meta property="og:description" content="What walloftrade cryptographically verifies — and what it does not guarantee. Zero raw PII stored."/>
<meta property="og:url" content="${esc(appUrl.replace(/\/$/, ""))}/methodology"/>
<style>${BASE_CSS}
.m-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:16px;margin-bottom:12px}
.m-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid var(--line)}
.m-checks{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}
.m-check{display:flex;align-items:flex-start;gap:9px;font-size:13px;color:var(--ink);line-height:1.45}
.m-ok{color:var(--g);font-weight:700;flex-shrink:0;line-height:1.35}
.m-warn{background:var(--abg);border:1px solid var(--ab);border-radius:10px;padding:10px 12px;font-size:12px;color:var(--a);line-height:1.45;display:flex;align-items:flex-start;gap:8px}
.m-domains{font-size:11px;color:var(--muted);line-height:1.5;margin-top:10px}
.m-scope-row{display:flex;align-items:flex-start;gap:10px;padding:10px 0;font-size:13px;color:var(--ink);line-height:1.4;border-bottom:1px solid var(--line)}
.m-scope-row:last-child{border-bottom:none;padding-bottom:0}
</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/"><span class="logo-mark"></span>walloftrade</a>
    <a class="pill ghost" href="${backHref}">← Back</a>
  </header>
  <main class="main" style="padding-bottom:44px;">
    <div style="margin-bottom:12px;">
      <span class="badge muted mono" style="font-size:11px;letter-spacing:.05em;">VERIFICATION METHODOLOGY</span>
    </div>
    <h1 style="margin:0 0 10px;font-size:28px;line-height:1.1;letter-spacing:-.035em;">What we prove — and what we don't.</h1>
    <p style="margin:0 0 22px;font-size:13.5px;color:var(--muted);line-height:1.5;">
      Cryptographic checks with zero raw PII stored. No fake claims.
    </p>

    <div class="m-card">
      <div class="m-head">
        <strong style="font-size:14.5px;letter-spacing:-.01em;">Signed Email Receipt (.eml)</strong>
        <span class="badge green mono" style="font-size:11px;padding:3px 9px;">DKIM RSA-SHA256</span>
      </div>
      <div class="m-checks">
        <div class="m-check"><span class="m-ok">✓</span><span>Live DNS TXT public key &amp; SHA-256 body hash verified (l= spoofing blocked)</span></div>
        <div class="m-check"><span class="m-ok">✓</span><span>Allowlisted firm domain &amp; recipient (To:) matches registered email hash</span></div>
        <div class="m-check"><span class="m-ok">✓</span><span>Payout-intent check &amp; peppered anti-replay hash blocks duplicates</span></div>
      </div>
      <div class="m-warn">
        <span style="font-weight:800;color:#d97706;flex-shrink:0;">▲</span>
        <span><strong>Limitation:</strong> Payment rails (Riseworks, Wise) use trader-selected firm labels and could theoretically reflect non-trading transfers.</span>
      </div>
      <div class="m-domains mono">
        Allowlisted domains: ftmo.com · riseworks.io · fundednext.com · tradeify.co · topstep.com · wise.com · vestmarkets.com · lucidtrading.com · myfundedfutures.com · apextraderfunding.com
      </div>
    </div>

    <div class="m-card">
      <div class="m-head">
        <strong style="font-size:14.5px;letter-spacing:-.01em;">On-Chain Transfer (Arbitrum / Base)</strong>
        <span class="badge green mono" style="font-size:11px;padding:3px 9px;">USDC / USDT</span>
      </div>
      <div class="m-checks">
        <div class="m-check"><span class="m-ok">✓</span><span>Gasless wallet ownership signature (personal_sign over expiring nonce)</span></div>
        <div class="m-check"><span class="m-ok">✓</span><span>Confirmed official 6-decimal stablecoin transfer (USDC, USDT0, USDC.e, USDbC)</span></div>
        <div class="m-check"><span class="m-ok">✓</span><span>Anti-replay fingerprint recorded (0 B raw tx hash or wallet stored)</span></div>
      </div>
      <div class="m-warn">
        <span style="font-weight:800;color:#d97706;flex-shrink:0;">▲</span>
        <span><strong>Limitation:</strong> Unlisted sender wallets are labeled <strong>Self-Reported Source</strong>. Only recipient control and stablecoin amount are proven on-chain — not that the sender is a prop-firm treasury.</span>
      </div>
    </div>

    <div class="m-card" style="margin-bottom:20px;">
      <div class="m-head" style="margin-bottom:4px;">
        <strong style="font-size:14.5px;">Honest Scope</strong>
        <span class="mono" style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.05em;">SUMMARY</span>
      </div>
      <div class="m-scope-row">
        <span class="led lg" style="margin-top:6px;"></span>
        <span>Proves the receipt was not Photoshopped, inspect-element edited, or borrowed from someone else</span>
      </div>
      <div class="m-scope-row">
        <span style="color:#d97706;font-weight:900;width:8px;text-align:center;flex-shrink:0;">–</span>
        <span>Does <strong>NOT</strong> prove net profitability, evaluation fees spent, or blown accounts</span>
      </div>
      <div class="m-scope-row">
        <span class="m-ok">✓</span>
        <span>0 B of raw email files, wallet addresses, tx hashes, or X OAuth tokens are ever stored</span>
      </div>
    </div>

    <a class="cta" href="${signedInHandle ? "/verify" : "/start"}">${signedInHandle ? "+ Verify a Payout →" : "Verify Your Payout →"}</a>
    <div class="foot">${COFFEE_FOOTER}</div>
  </main>
</div></body></html>`;
}

export function renderRanksHtml(appUrl: string, signedInHandle?: string): string {
  const backHref = signedInHandle ? "/journal" : "/";
  const tierRows = ACTIVE_RANK_LADDER.map(
    (t) => `<div class="rk-row">
      <div class="rk-row-left">
        <span class="rk-pill rk-${t.id}"><span class="rk-ic">${t.svg}</span><span class="rk-nm">${t.name}</span></span>
        <span class="rk-tag">${esc(t.tagline)}</span>
      </div>
      <span class="mono rk-rng">${t.minScore}–${t.maxScore}</span>
    </div>`
  ).join("");
  const specialRows = [RANK_TIERS.unranked, RANK_TIERS.blown]
    .map(
      (t) => `<div class="rk-row">
      <div class="rk-row-left">
        <span class="rk-pill rk-${t.id}"><span class="rk-ic">${t.svg}</span><span class="rk-nm">${t.name}</span></span>
        <span class="rk-tag">${esc(t.tagline)}</span>
      </div>
      <span class="mono rk-rng">${t.id === "unranked" ? `< ${MIN_RANK_DAYS}d` : "Closed"}</span>
    </div>`
    )
    .join("");

  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg"/><link rel="apple-touch-icon" href="/favicon.svg"/>
<title>Account Ranks · walloftrade</title>
<meta property="og:title" content="Account Ranks · walloftrade"/>
<meta property="og:description" content="How per-account trading ranks (Bronze to Legend) are calculated from Edge, Discipline, and Survival — with zero consistency penalty."/>
<meta property="og:url" content="${esc(appUrl.replace(/\/$/, "")) }/ranks"/>
<style>${BASE_CSS}${RANK_CSS}
.rk-sec{padding:16px 0;border-bottom:1px solid var(--line)}
.rk-sec:last-of-type{border-bottom:none}
.rk-h{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--subtle);margin:0 0 12px}
.rk-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid var(--line)}
.rk-row:last-child{border-bottom:none;padding-bottom:0}
.rk-row-left{display:flex;flex-direction:column;gap:4px;min-width:0}
.rk-tag{font-size:12px;color:var(--muted);line-height:1.35}
.rk-rng{font-size:12px;font-weight:700;color:var(--ink);flex-shrink:0}
.rk-pillar{padding:12px 0;border-bottom:1px solid var(--line)}
.rk-pillar:last-child{border-bottom:none;padding-bottom:0}
.rk-p-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:4px}
.rk-p-pts{font-size:12px;font-weight:700;color:var(--ink)}
.rk-p-desc{font-size:12.5px;color:var(--muted);line-height:1.5;margin:0}
</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/"><span class="logo-mark"></span>walloftrade</a>
    <a class="pill ghost" href="${backHref}">← Back</a>
  </header>
  <main class="main" style="padding-bottom:44px;">
    <div style="margin-bottom:10px;">
      <span class="badge muted mono" style="font-size:11px;letter-spacing:.05em;">ACCOUNT RANKS</span>
    </div>
    <h1 style="margin:0 0 8px;font-size:26px;line-height:1.12;letter-spacing:-.035em;">How account ranks are calculated.</h1>
    <p style="margin:0 0 18px;font-size:13.5px;color:var(--muted);line-height:1.5;">
      Every trading account earns its own 0–100 score and tier from Bronze to Legend, based on real execution — normalized by account size with zero consistency-rule penalty.
    </p>

    <section class="rk-sec">
      <h2 class="rk-h mono">Score Formula (100 Points)</h2>
      <div class="rk-pillar">
        <div class="rk-p-head"><strong style="font-size:14px;">Edge</strong><span class="mono rk-p-pts">45 pts</span></div>
        <p class="rk-p-desc">Profit Factor (up to 25 pts, peaking at PF 3.0+) plus Net Return % relative to account size (up to 20 pts, peaking at +12%). A disciplined $25k account scores on the exact same footing as a $150k account.</p>
      </div>
      <div class="rk-pillar">
        <div class="rk-p-head"><strong style="font-size:14px;">Discipline</strong><span class="mono rk-p-pts">35 pts</span></div>
        <p class="rk-p-desc">In-hours fill ratio (up to 20 pts for fills inside your logged sessions) plus Daily Max Loss adherence (up to 15 pts for keeping daily drawdowns inside your rule limit).</p>
      </div>
      <div class="rk-pillar">
        <div class="rk-p-head"><strong style="font-size:14px;">Survival &amp; Sample</strong><span class="mono rk-p-pts">20 pts</span></div>
        <p class="rk-p-desc">Peak-to-trough drawdown control relative to account size (up to 12 pts, full credit at &le;2% DD) plus sample depth across logged trading days (up to 8 pts at 22+ days).</p>
      </div>
    </section>

    <section class="rk-sec">
      <h2 class="rk-h mono">Rank Ladder</h2>
      ${tierRows}
    </section>

    <section class="rk-sec">
      <h2 class="rk-h mono">Calibration &amp; Status</h2>
      ${specialRows}
      <p style="margin:12px 0 0;font-size:12px;color:var(--muted);line-height:1.5;">
        <strong>No consistency rule:</strong> Big green days are never penalized. Ranks are computed independently per account (Eval, Funded, Live) and ordered #1, #2, #3 inside your own journal switcher.
      </p>
    </section>

    <div style="margin-top:18px;">
      <a class="cta" href="${signedInHandle ? "/journal" : "/start"}">${signedInHandle ? "Open Journal →" : "Start Tracking →"}</a>
    </div>
    <div class="foot"><a href="/promos">Promo code</a> · <a href="/methodology">Verification methodology</a>${COFFEE_FOOTER}</div>
  </main>
</div></body></html>`;
}

export function renderPromosHtml(appUrl: string, signedInHandle?: string): string {
  const backHref = signedInHandle ? "/journal" : "/";
  const activeFirms = WOT_PROMO_FIRMS.filter((f) => f.status === "active");
  const activeCountLabel = activeFirms.length === 1 ? "1 active firm" : `${activeFirms.length} active firms`;

  const firmCardsHtml = activeFirms
    .map((f) => {
      const brandHtml = f.logoUrl
        ? `<img class="pr-firm-logo" src="${esc(f.logoUrl)}" alt="${esc(f.name)}"${f.logoWidth ? ` width="${f.logoWidth}"` : ""}${f.logoHeight ? ` height="${f.logoHeight}"` : ""} decoding="async"/>`
        : `<span class="pr-firm-name">${esc(f.name)}</span>`;
      return `<article class="pr-firm">
        <div class="pr-firm-head">
          <div class="pr-firm-brand">${brandHtml}</div>
          <span class="badge green mono">Active</span>
        </div>
        <div class="pr-firm-body">
          <div class="pr-firm-meta">
            <span class="pr-meta-pill">${esc(f.category)}</span>
            <span class="pr-meta-pill mono">Code: ${esc(f.code)}</span>
          </div>
          <p class="pr-firm-note">${esc(f.note)}</p>
          <div class="pr-firm-actions">
            <button type="button" class="cta sec" style="margin-top:0;min-height:40px;font-size:12.5px;" data-copy-code="${esc(f.code)}">Copy ${esc(f.code)}</button>
            <a class="cta" style="min-height:40px;font-size:12.5px;" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" aria-label="Visit ${esc(f.name)}">Visit site ↗</a>
          </div>
        </div>
      </article>`;
    })
    .join("");

  return `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"/><link rel="apple-touch-icon" href="/favicon.svg?v=2"/>
<title>Promo Code ${esc(WOT_PROMO_CODE)} · walloftrade</title>
<meta property="og:title" content="Prop Firm Promo Code ${esc(WOT_PROMO_CODE)} · walloftrade"/>
<meta property="og:description" content="Use official WallOfTrade promo code ${esc(WOT_PROMO_CODE)} on eligible partner prop firms."/>
<meta property="og:url" content="${esc(appUrl.replace(/\/$/, ""))}/promos"/>
<style>${BASE_CSS}
.pr-code-card{background:var(--soft);border:1px solid var(--border);border-radius:14px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px}
.pr-code-lbl{font-size:10.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
.pr-code-val{font-size:28px;font-weight:700;letter-spacing:.06em;line-height:1.1;color:var(--ink);margin-top:3px}
.pr-code-meta{font-size:11.5px;color:var(--muted);margin-top:4px}
.pr-sec{padding:16px 0;border-top:1px solid var(--line)}
.pr-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.pr-h{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--subtle);margin:0}
.pr-cnt{font-size:11px;color:var(--muted)}
.pr-firm{background:#fff;border:1px solid var(--border);border-radius:14px;overflow:hidden;margin-bottom:10px}
.pr-firm:last-child{margin-bottom:0}
.pr-firm-head{padding:16px 16px 14px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:12px}
.pr-firm-brand{min-width:0;display:flex;align-items:center}
.pr-firm-logo{display:block;height:17px;width:auto;max-width:196px;object-fit:contain}
.pr-firm-name{font-size:16px;font-weight:700;letter-spacing:-.02em;color:var(--ink);line-height:1.2}
.pr-firm-body{padding:14px 16px 16px}
.pr-firm-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.pr-meta-pill{display:inline-flex;align-items:center;padding:3px 8px;border-radius:6px;background:var(--soft);border:1px solid var(--line);font-size:11px;font-weight:600;color:var(--ink)}
.pr-firm-note{margin:0 0 14px;font-size:12.5px;line-height:1.5;color:var(--muted)}
.pr-firm-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pr-step{display:flex;align-items:flex-start;gap:10px;padding:9px 0;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--ink);line-height:1.45}
.pr-step:last-child{border-bottom:none;padding-bottom:0}
.pr-step-num{width:20px;height:20px;border-radius:6px;background:var(--soft);border:1px solid var(--border);color:var(--ink);font-size:11px;font-weight:700;display:inline-grid;place-items:center;flex-shrink:0;margin-top:1px}
.pr-more{margin-top:12px;padding:11px 13px;border-radius:10px;background:var(--soft);border:1px solid var(--line);font-size:12px;color:var(--muted);line-height:1.45}
.pr-copy-ok{background:var(--gbg)!important;border-color:var(--gb)!important;color:var(--g)!important}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
</style></head><body>
<div class="shell">
  <header class="top">
    <a class="brand" href="/"><span class="logo-mark"></span>walloftrade</a>
    <a class="pill outline" href="${backHref}">← Back</a>
  </header>
  <main class="main" style="padding-bottom:44px;">
    <div style="margin-bottom:10px;">
      <span class="badge muted mono" style="font-size:11px;letter-spacing:.05em;">PARTNER PROMOS</span>
    </div>
    <h1 style="margin:0 0 8px;font-size:26px;line-height:1.12;letter-spacing:-.035em;">Prop firm promo code.</h1>
    <p style="margin:0 0 18px;font-size:13.5px;color:var(--muted);line-height:1.5;">
      Use one official code across WallOfTrade partner prop firms. Active eligible firms are listed below.
    </p>

    <div class="pr-code-card">
      <div style="min-width:0;">
        <div class="pr-code-lbl mono">Promo code</div>
        <div class="pr-code-val mono num">${esc(WOT_PROMO_CODE)}</div>
        <div class="pr-code-meta">${esc(activeCountLabel)} · Apply at checkout</div>
      </div>
      <button type="button" class="pill" style="min-height:40px;padding:0 16px;font-size:12.5px;flex-shrink:0;" data-copy-code="${esc(WOT_PROMO_CODE)}">Copy ${esc(WOT_PROMO_CODE)}</button>
    </div>

    <section class="pr-sec" aria-label="Eligible prop firms">
      <div class="pr-sec-head">
        <h2 class="pr-h mono">Eligible Firms</h2>
        <span class="pr-cnt mono">${esc(activeCountLabel)}</span>
      </div>
      ${firmCardsHtml}
      <div class="pr-more">
        <strong style="color:var(--ink);">More firms coming soon.</strong> Code <span class="mono" style="font-weight:700;color:var(--ink);">${esc(WOT_PROMO_CODE)}</span> applies only to active partner firms listed on this page.
      </div>
    </section>

    <section class="pr-sec" aria-label="How to apply promo code">
      <div class="pr-sec-head">
        <h2 class="pr-h mono">How to Apply</h2>
      </div>
      <div class="pr-step"><span class="pr-step-num mono">1</span><span>Copy code <strong class="mono">${esc(WOT_PROMO_CODE)}</strong> using any copy button above.</span></div>
      <div class="pr-step"><span class="pr-step-num mono">2</span><span>Enter <strong class="mono">${esc(WOT_PROMO_CODE)}</strong> in the promo or coupon field at checkout on an eligible firm.</span></div>
      <div class="pr-step"><span class="pr-step-num mono">3</span><span>Track your account rules, journal fills, and verify payouts in <a href="${signedInHandle ? "/journal" : "/start"}" style="color:var(--ink);font-weight:600;text-decoration:underline;text-underline-offset:2px;">WallOfTrade</a>.</span></div>
    </section>

    <div class="foot"><a href="/ranks">Ranks</a> · <a href="/methodology">Verification methodology</a>${COFFEE_FOOTER}</div>
  </main>
</div>
<div id="promoLiveStatus" class="sr-only" role="status" aria-live="polite"></div>
<script>
(function(){
  const statusEl = document.getElementById("promoLiveStatus");
  document.querySelectorAll("[data-copy-code]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const code = btn.getAttribute("data-copy-code") || ${JSON.stringify(WOT_PROMO_CODE)};
      const orig = btn.textContent;
      const done = () => {
        btn.textContent = "✓ Copied";
        btn.classList.add("pr-copy-ok");
        if (statusEl) statusEl.textContent = "Copied promo code " + code;
        setTimeout(() => {
          btn.textContent = orig;
          btn.classList.remove("pr-copy-ok");
        }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(done).catch(() => {});
      }
    });
  });
})();
</script></body></html>`;
}
