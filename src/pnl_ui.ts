import { PnlVisibility, PublicPnlCalendarDto } from "./journal";
import { getRankIconsJson, RANK_CSS } from "./ranks";
import { GITHUB_STAR_BTN, WOT_PROMO_CODE } from "./ui";

function esc(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}

function stageMeta(s: PublicPnlCalendarDto["stageBadge"]): { label: string; cls: string; dot: string } | null {
  if (s === "eval") return { label: "Eval", cls: "blue", dot: "#3b82f6" };
  if (s === "funded") return { label: "Funded", cls: "green", dot: "#10b981" };
  if (s === "payout_generated") return { label: "Payout Generated", cls: "green", dot: "#10b981" };
  if (s === "live") return { label: "Live", cls: "neutral", dot: "#191919" };
  if (s === "blown") return { label: "Blown", cls: "red", dot: "#dc2626" };
  return null;
}

function visLabel(v: PnlVisibility): string {
  if (v === "view_once") return "1-View Link";
  if (v === "members") return "Members Only";
  if (v === "private") return "Private";
  return "Public Read-Only";
}

const BRAND_MARK_SVG = `<svg width="20" height="20" viewBox="0 0 64 64" style="border-radius:5px;flex-shrink:0;" aria-hidden="true">
  <rect width="64" height="64" rx="14" fill="#0a0a0b"/>
  <rect x="12" y="31" width="8" height="8" fill="#ffffff"/>
  <rect x="20" y="39" width="8" height="8" fill="#ffffff"/>
  <rect x="28" y="25" width="8" height="14" fill="#ffffff"/>
  <rect x="36" y="39" width="8" height="8" fill="#ffffff"/>
  <rect x="44" y="17" width="8" height="22" fill="#ffffff"/>
</svg>`;

const BASE_STYLES = `
:root{
  --bg:#fbfbfa;--surface:#ffffff;--subtle-bg:#f5f5f3;--soft-hover:#ecece9;--line:#efefed;--line-strong:#e7e7e4;
  --ink:#191919;--muted:#5c5c5c;--faint:#666666;
  --g:#047857;--g-dot:#10b981;--gbg:#f0fdf4;--gb:#d1fae5;
  --r:#dc2626;--rbg:#fef2f2;--rb:#fee2e2;
  --b:#2563eb;--bbg:#eff6ff;--bb:#dbeafe;
  --a:#b45309;--abg:#fffbeb;--ab:#fef3c7;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html{scroll-padding-block-start:56px}
html,body{margin:0;padding:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Inter","Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.mono{font-family:ui-monospace,"SF Mono",Menlo,Monaco,Consolas,monospace}
.num{font-variant-numeric:tabular-nums;letter-spacing:-.025em}
.page{max-width:440px;min-height:100vh;margin:0 auto;padding:0;background:var(--surface);border-left:1px solid var(--line);border-right:1px solid var(--line);display:flex;flex-direction:column}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
@media(pointer:coarse),(max-width:720px){input,select,textarea{font-size:16px!important}}

/* Topbar (minimal brand + nav only) */
.topbar{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 20px;border-bottom:1px solid var(--line)}
.brand-row{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto}
.brand-row>a{flex-shrink:0}
.brand-name{font-size:13.5px;font-weight:700;letter-spacing:-.025em;color:var(--ink);text-decoration:none;white-space:nowrap}
.page-title{font-size:14px;font-weight:700;letter-spacing:-.02em;color:var(--ink);margin:0;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1 1 auto}

/* Unified Account Header */
.pub-hero{padding:16px 20px 0;display:flex;flex-direction:column;gap:6px}
.pub-hero-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;min-width:0}
.pub-title-col{min-width:0;flex:1 1 auto;display:flex;flex-direction:column;gap:5px}
.pub-acct-title{margin:0;font-size:16px;font-weight:700;letter-spacing:-.025em;line-height:1.25;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pub-acct-trigger{display:inline-flex;align-items:center;gap:6px;max-width:100%;min-width:0;margin:-4px -6px;padding:4px 6px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--ink);font:inherit;text-align:left;cursor:pointer;transition:background-color .12s ease,border-color .12s ease}
@media(hover:hover){.pub-acct-trigger:hover{background:var(--subtle-bg);border-color:var(--line)}}
.pub-acct-trigger .pub-acct-title{min-width:0}
.pub-acct-chev{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:6px;background:var(--surface);border:1px solid var(--line-strong);color:var(--ink);font-size:11px;line-height:1;flex-shrink:0;transition:background-color .12s ease,border-color .12s ease}
@media(hover:hover){.pub-acct-trigger:hover .pub-acct-chev{background:var(--soft-hover);border-color:#d4d4d0}}
.pub-meta-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;font-size:11.5px;color:var(--muted);line-height:1.2}
.stage-inline{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:var(--muted);line-height:1.2;white-space:nowrap;flex-shrink:0}
.stage-dot{width:6px;height:6px;border-radius:50%;display:inline-block;flex-shrink:0}
.meta-sep{color:var(--line-strong);font-size:11px;flex-shrink:0}
.acct-sub{font-size:11.5px;color:var(--faint);line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.pub-acct-count{font-size:11px;font-weight:600;color:var(--faint);white-space:nowrap;flex-shrink:0}
.tag{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:600;line-height:1.2;white-space:nowrap}
.tag.green{background:var(--gbg);color:var(--g);border:1px solid var(--gb)}
.tag.blue{background:var(--bbg);color:var(--b);border:1px solid var(--bb)}
.tag.amber{background:var(--abg);color:var(--a);border:1px solid var(--ab)}
.tag.red{background:var(--rbg);color:var(--r);border:1px solid var(--rb)}
.tag.neutral{background:var(--subtle-bg);color:var(--muted);border:1px solid transparent}
.dot-g{width:6px;height:6px;border-radius:50%;background:var(--g-dot);flex-shrink:0}
.top-link{font-size:12px;font-weight:600;color:var(--ink);text-decoration:none;padding:5px 10px;border-radius:8px;border:1px solid var(--line-strong);background:var(--surface);transition:background-color .12s ease,border-color .12s ease,color .12s ease}
@media(hover:hover){.top-link:hover{background:var(--subtle-bg);border-color:#d4d4d0}}
.top-link.primary{background:var(--ink);border-color:var(--ink);color:#fff}
@media(hover:hover){.top-link.primary:hover{background:#333333;border-color:#333333}}

/* Notice (View-Once) */
.notice{margin:12px 20px 0;padding:10px 12px;border-radius:10px;background:var(--abg);border:1px solid var(--ab);color:var(--a);font-size:11.5px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.notice a{color:var(--a);font-weight:700;text-decoration:underline;text-underline-offset:2px}

#appRoot{padding:0 20px}

/* Compact Quiet Market Session Card */
.sess-card{margin-top:12px;background:var(--subtle-bg);border:1px solid var(--line);border-radius:10px;padding:9px 11px;transition:background-color .15s ease,border-color .15s ease}
.sess-card.live{background:var(--gbg);border-color:var(--gb)}
.sess-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;min-width:0}
.sess-head-l{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;overflow:hidden}
.utc5-clock{font-size:12.5px;font-weight:700;color:var(--ink);letter-spacing:-.02em;white-space:nowrap}
.utc5-tz{font-size:10.5px;font-weight:600;color:var(--faint);white-space:nowrap}
.sess-name{font-size:11.5px;font-weight:700;color:var(--ink);white-space:nowrap}
.sess-card.s-asia .sess-name{color:#4338ca}
.sess-card.s-london .sess-name{color:var(--a)}
.sess-card.s-ny .sess-name{color:#1d4ed8}
.sess-meta-sep{color:var(--line-strong);font-size:10.5px;flex-shrink:0}
.sess-local{font-size:10.5px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.sess-right{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:600;color:var(--muted);flex-shrink:0;white-space:nowrap}
.sess-live-pill{display:inline-flex;align-items:center;gap:5px;padding:2px 7px;border-radius:999px;background:#fff;border:1px solid var(--gb);color:var(--g);font-size:10.5px;font-weight:700;white-space:nowrap}
@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.85)}}
.dot-g.pulse{animation:pulse 2s infinite ease-in-out}
.sess-track-shell{position:relative;height:5px;display:flex;align-items:center}
.sess-segs{display:flex;gap:3px;width:100%;height:5px}
.sess-seg{position:relative;height:100%;border-radius:3px;background:#e9e9e5;overflow:hidden;min-width:0}
.sess-seg.past{background:#dfdfd9}
.sess-seg.cur{background:#e5e5e0}
.sess-seg.cur.z-asia{background:#e0e7ff}
.sess-seg.cur.z-london{background:#fef3c7}
.sess-seg.cur.z-ny{background:#dbeafe}
.sess-card.live .sess-seg.cur{background:#d1fae5}
.sess-seg.brk{background:repeating-linear-gradient(-45deg,#ecece8,#ecece8 3px,#dfdfd9 3px,#dfdfd9 6px)}
.sess-seg-fill{position:absolute;top:0;left:0;bottom:0;border-radius:3px;background:#c8c8c2;transition:width .3s ease}
.sess-seg.cur.z-asia .sess-seg-fill{background:#818cf8}
.sess-seg.cur.z-london .sess-seg-fill{background:#f59e0b}
.sess-seg.cur.z-ny .sess-seg-fill{background:#60a5fa}
.sess-card.live .sess-seg.cur .sess-seg-fill{background:#34d399}
.sess-now-tick{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--ink);border-radius:2px;z-index:4;pointer-events:none;transform:translateX(-50%)}
.sess-card.s-asia .sess-now-tick{background:#4f46e5}
.sess-card.s-london .sess-now-tick{background:#b45309}
.sess-card.s-ny .sess-now-tick{background:#2563eb}
.sess-card.live .sess-now-tick{background:#047857}
.sess-seg-labels{display:flex;gap:3px;width:100%;margin-top:6px}
.sess-seg-lbl{display:flex;align-items:baseline;justify-content:flex-start;gap:3px;min-width:0;font-size:10.5px;color:var(--faint);line-height:1.2}
.sess-seg-lbl .sn{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sess-seg-lbl .st{font-size:10px;color:var(--faint);white-space:nowrap;opacity:.7}
.sess-seg-lbl.active{color:var(--ink)}
.sess-seg-lbl.active .sn{font-weight:700}
.sess-card.s-asia .sess-seg-lbl.active .sn{color:#4338ca}
.sess-card.s-london .sess-seg-lbl.active .sn{color:var(--a)}
.sess-card.s-ny .sess-seg-lbl.active .sn{color:#1d4ed8}
.sess-seg-lbl.active .st{color:var(--muted);opacity:1}

/* Public Sibling Accounts Modal List */
.pub-acct-list{display:flex;flex-direction:column;gap:6px}
.pub-acct-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:46px;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);text-decoration:none;transition:background-color .12s ease,border-color .12s ease}
@media(hover:hover){.pub-acct-opt:hover:not(.on){background:var(--subtle-bg);border-color:var(--line-strong)}}
.pub-acct-opt.on{background:var(--subtle-bg);border-color:var(--ink)}
.pub-acct-opt-l{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto}
.pub-acct-opt-nm{font-size:13px;font-weight:600;color:var(--ink);line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.pub-acct-opt-r{display:inline-flex;align-items:center;gap:6px;flex-shrink:0}
.pub-acct-chk{font-size:12px;font-weight:700;color:var(--ink)}

/* Account Switcher */
.acct-row{display:flex;align-items:center;gap:6px;margin-top:14px;overflow-x:auto;scrollbar-width:none}
.acct-row::-webkit-scrollbar{display:none}
.acct-btn{border:none;background:var(--subtle-bg);color:var(--muted);border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:600;cursor:pointer;font-family:inherit;flex-shrink:0;transition:background-color .12s ease,color .12s ease}
@media(hover:hover){.acct-btn:hover{color:var(--ink);background:var(--soft-hover)}}
.acct-btn.on{background:var(--ink);color:#fff}

/* Stage Journey Strip (Multi-stage / Graduated Accounts) */
.stage-strip{margin-top:14px;padding:3px;border-radius:10px;background:var(--subtle-bg);border:1px solid var(--line);display:grid;gap:3px}
.stage-tab{border:none;background:transparent;border-radius:7px;padding:7px 8px;min-height:44px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-width:0;text-align:left;cursor:pointer;font-family:inherit;transition:background-color .12s ease,color .12s ease}
@media(hover:hover){.stage-tab:hover:not(.on){background:var(--soft-hover)}}
.stage-tab.on{background:var(--surface);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.st-top{display:flex;align-items:center;gap:4px;width:100%;min-width:0;font-size:11px;font-weight:600;color:var(--muted);line-height:1.2}
.stage-tab.on .st-top{color:var(--ink)}
.st-lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.st-dot{width:5px;height:5px;border-radius:50%;flex-shrink:0}
.st-chk{font-size:10px;font-weight:700;color:var(--g);margin-left:auto;flex-shrink:0}
.st-val{font-size:12.5px;font-weight:700;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.day-st-pip{width:4px;height:4px;border-radius:50%;flex-shrink:0;display:inline-block}
.day-top-r{display:inline-flex;align-items:center;gap:3px;flex-shrink:0}

/* Unified KPI Strip (compact 2-col for 440px shell) */
.kpi-bar{margin-top:16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:hidden}
.kpi{padding:10px 12px;display:flex;flex-direction:column;gap:2px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);min-width:0}
.kpi:nth-child(2n){border-right:none}
.kpi:last-child{grid-column:span 2;border-bottom:none;border-right:none}
.kpi-l{font-size:11px;font-weight:600;color:var(--faint);text-transform:uppercase;letter-spacing:.03em}
.kpi-row{display:flex;align-items:baseline;gap:6px;min-width:0}
.kpi-v{font-size:15px;font-weight:700;line-height:1.2;color:var(--ink);white-space:nowrap}
.kpi-s{font-size:11px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* Calendar Controls */
.cal-wrap{margin-top:18px}
.cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;flex-wrap:wrap}
.m-nav{display:flex;align-items:center;gap:4px}
.m-btn{width:32px;height:32px;border-radius:8px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);font-size:15px;font-weight:600;cursor:pointer;display:grid;place-items:center;font-family:inherit;transition:background-color .12s ease,border-color .12s ease}
@media(hover:hover){.m-btn:hover{background:var(--subtle-bg);border-color:#d4d4d0}}
.m-lbl{font-size:13px;font-weight:600;letter-spacing:-.01em;min-width:106px;text-align:center}
.today-btn{border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);font-size:11px;font-weight:600;min-height:32px;padding:0 9px;border-radius:8px;cursor:pointer;font-family:inherit;margin-left:2px;transition:background-color .12s ease,border-color .12s ease}
@media(hover:hover){.today-btn:hover{background:var(--subtle-bg);border-color:#d4d4d0}}
.seg{display:inline-flex;border:none;border-radius:8px;padding:2px;background:var(--subtle-bg);gap:2px}
.seg button{border:none;background:transparent;padding:4px 8px;border-radius:6px;font-size:11px;font-weight:600;color:var(--muted);cursor:pointer;font-family:inherit}
.seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.06)}

/* Calendar Grid */
.cal-dow,.cal-row{display:grid;gap:3px;align-items:stretch}
.cal-dow.d5,.cal-row.d5{grid-template-columns:repeat(5,minmax(0,1fr)) 52px}
.cal-dow.d7,.cal-row.d7{grid-template-columns:repeat(7,minmax(0,1fr)) 46px}
.cal-dow{margin-bottom:4px}
.cal-dow span{font-size:11px;font-weight:600;color:var(--faint);text-align:center;letter-spacing:.03em}
.cal-dow span.wk-h{color:var(--ink)}
.cal-rows{display:flex;flex-direction:column;gap:4px}
.day{min-height:48px;border-radius:8px;border:1px solid transparent;background:var(--subtle-bg);padding:4px 3px;display:flex;flex-direction:column;justify-content:space-between;min-width:0;text-align:left;font-family:inherit;transition:border-color .12s ease}
.day.empty{border-color:transparent;background:transparent}
.day.has{cursor:pointer}
@media(hover:hover){.day.has:hover{border-color:var(--line-strong)}}
.day.win{background:var(--gbg);border-color:var(--gb)}
.day.loss{background:var(--rbg);border-color:var(--rb)}
.day.flat{background:var(--subtle-bg);border-color:var(--line)}
.day.today{box-shadow:inset 0 0 0 1.5px var(--ink)}
.day.breach{border-style:dashed;border-color:var(--a)}
.day-top{display:flex;align-items:center;justify-content:space-between;gap:2px;padding:0 1px}
.day-d{font-size:11px;font-weight:600;color:var(--faint);line-height:1;padding:0 1px}
.day-top .day-d{padding:0}
.day.has .day-d{color:var(--muted)}
.day-badge{font-size:9.5px;font-weight:700;line-height:1;flex-shrink:0}
.day-badge.ok{color:var(--g)}
.day-badge.warn{color:var(--a)}
.day-p{font-size:11px;font-weight:700;text-align:center;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.day-t{font-size:11px;color:var(--muted);text-align:center;line-height:1}
.wk{min-height:48px;border-radius:8px;border:1px solid var(--line);background:var(--surface);padding:4px 3px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;min-width:0}
.wk.win{background:var(--gbg);border-color:var(--gb)}
.wk.loss{background:var(--rbg);border-color:var(--rb)}
.wk-l{font-size:11px;font-weight:600;color:var(--faint)}
.wk-p{font-size:11px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.wk-d{font-size:11px;color:var(--faint)}

/* Discipline Strip & Modal Details */
.disc-card{margin-top:12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:hidden}
.disc-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 12px;border-bottom:1px solid var(--line);background:var(--subtle-bg);font-size:11px;font-weight:600;color:var(--muted);letter-spacing:.03em;text-transform:uppercase}
.disc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.disc-cell{padding:9px 10px;border-right:1px solid var(--line);display:flex;flex-direction:column;gap:2px;min-width:0}
.disc-cell:last-child{border-right:none}
.disc-l{font-size:10.5px;font-weight:600;color:var(--faint);text-transform:uppercase;letter-spacing:.02em}
.disc-v{font-size:14px;font-weight:700;line-height:1.2;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.disc-s{font-size:10.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.disc-wins{display:flex;align-items:center;gap:5px;flex-wrap:wrap;padding:7px 12px;border-top:1px solid var(--line);font-size:11px;color:var(--muted)}
.disc-win-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;background:var(--subtle-bg);color:var(--ink);font-size:10.5px;font-weight:600}
.m-disc{margin-bottom:12px;padding:10px 12px;border-radius:10px;background:var(--subtle-bg);border:1px solid var(--line);display:flex;flex-direction:column;gap:8px}
.m-disc-badges{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.m-sess-list{display:flex;flex-direction:column;gap:6px}
.m-sess-item{background:#fff;border:1px solid var(--line);border-radius:8px;padding:7px 9px;display:flex;flex-direction:column;gap:5px}
.m-sess-top{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;color:var(--ink)}
.m-mood-trail{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;padding-bottom:1px}
.m-mood-trail::-webkit-scrollbar{display:none}
.m-mood-chip{display:inline-flex;align-items:center;gap:3px;padding:2px 6px;border-radius:999px;background:var(--subtle-bg);border:1px solid var(--line);font-size:10.5px;color:var(--muted);white-space:nowrap;flex-shrink:0}
.fill-ih{display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;margin-left:5px;padding:1px 4px;border-radius:4px;line-height:1.1}
.fill-ih.ok{background:var(--gbg);color:var(--g)}
.fill-ih.out{background:var(--abg);color:var(--a)}

/* Empty State, Promo Hook & Footer */
.promo-hook{margin:16px 20px 0;padding:10px 12px;border-radius:12px;background:var(--subtle-bg);border:1px solid var(--line-strong);display:flex;align-items:center;justify-content:space-between;gap:10px}
.promo-hook-l{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto}
.promo-code-tag{display:inline-flex;align-items:center;justify-content:center;padding:4px 8px;border-radius:7px;background:var(--surface);border:1px solid var(--line-strong);font-size:11.5px;font-weight:700;color:var(--ink);letter-spacing:.05em;flex-shrink:0}
.promo-hook-copy{min-width:0;display:flex;flex-direction:column;gap:1px}
.promo-hook-h{font-size:12px;font-weight:600;color:var(--ink);line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.promo-hook-off{font-size:11px;font-weight:600;color:var(--g);line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.promo-hook-r{display:flex;align-items:center;gap:5px;flex-shrink:0}
.promo-btn{display:inline-flex;align-items:center;justify-content:center;min-height:30px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink);border-radius:7px;padding:0 9px;font-size:11px;font-weight:600;cursor:pointer;text-decoration:none;font-family:inherit;white-space:nowrap;box-shadow:0 1px 1px rgba(0,0,0,.03);transition:background-color .12s ease,border-color .12s ease,color .12s ease}
@media(hover:hover){.promo-btn:hover{background:var(--soft-hover);border-color:#d4d4d0}}
.promo-btn.ok{background:var(--gbg);border-color:var(--gb);color:var(--g)}
.empty-box{margin-top:20px;border:1px dashed var(--line-strong);border-radius:12px;padding:24px 16px;text-align:center}
.empty-box h2{margin:0 0 4px;font-size:14px;font-weight:600}
.empty-box p{margin:0;font-size:12px;color:var(--muted)}
.foot{position:relative;margin-top:auto;padding:92px 20px 54px;display:flex;flex-direction:column;align-items:center;text-align:center;font-size:11.5px;color:var(--muted);line-height:1.5;background:#ffffff;overflow:hidden}
.foot::before{content:"";position:absolute;left:0;right:0;bottom:0;width:100%;aspect-ratio:960/421;background:url('/assets/footer-nature.webp?v=2') center bottom/100% auto no-repeat;opacity:.58;-webkit-mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.5) 24%,#000 56%,#000 100%);mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.5) 24%,#000 56%,#000 100%);pointer-events:none;z-index:0}
.foot>*{position:relative;z-index:1}
.foot-nav{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 14px;text-shadow:0 1px 8px rgba(255,255,255,.95),0 0 14px rgba(255,255,255,.9)}
.foot-nav a{color:var(--ink);font-weight:400;text-decoration:underline;text-decoration-color:rgba(25,25,25,.24);text-underline-offset:3px;transition:color .12s,text-decoration-color .12s}
@media(hover:hover){.foot-nav a:hover{text-decoration-color:var(--ink)}}
.foot-meta{margin-top:9px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.foot-tz{font-size:11px;color:var(--muted);text-shadow:0 1px 8px rgba(255,255,255,.95),0 0 14px rgba(255,255,255,.9)}
.gh-star-btn{border:1px solid var(--line-strong);background:rgba(255,255,255,.88);backdrop-filter:blur(6px);color:var(--ink);font-size:11px;font-weight:500;padding:5px 10px;border-radius:8px;display:inline-flex;align-items:center;gap:5px;font-family:inherit;text-decoration:none;white-space:nowrap;flex-shrink:0;transition:background .12s,border-color .12s}
@media(hover:hover){.gh-star-btn:hover{background:#ffffff;border-color:#d4d4d0;text-decoration:none}.gh-star-btn:hover .gh-star-ico{color:#d97706}}
.gh-star-btn:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.gh-star-ico{color:var(--faint);transition:color .12s}

/* Day Breakdown Modal */
.modal-bg{position:fixed;inset:0;background:rgba(25,25,25,.28);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:16px;z-index:50}
.modal-bg.open{display:flex}
.modal{width:100%;max-width:380px;max-height:86vh;overflow-y:auto;overscroll-behavior:contain;background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;box-shadow:0 16px 40px rgba(0,0,0,.1)}
.modal-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:12px}
.sym-row{display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line);font-size:12px}
.sym-row:last-child{border-bottom:none}
${RANK_CSS}
`;

export function renderPublicPnlHtml(
  data: PublicPnlCalendarDto,
  opts: {
    appUrl: string;
    isOwner: boolean;
    isSignedIn: boolean;
    viewOnceFirstVisit?: boolean;
    initialAccountId?: string;
    initialMonth?: string;
    initialStage?: string;
  }
): string {
  const customTitle = (data.title || "").trim();
  const acctName = (data.accountName || "").trim();
  const title = customTitle || acctName || "PnL Calendar";
  const safeTitle = esc(title);
  const acctSubHtml = customTitle && acctName && customTitle.toLowerCase() !== acctName.toLowerCase()
    ? `<span class="acct-sub">${esc(acctName)}</span>`
    : "";
  const sm = stageMeta(data.stageBadge);
  const stageBadgeHtml = sm ? `<span class="stage-inline">${esc(sm.label)}</span>` : "";

  const isRr = data.displayUnit === "rr";
  const showDiscipline = Boolean(data.showDiscipline);
  const unitBadgeHtml = isRr ? `<span class="tag neutral mono">R-Multiple</span>` : "";

  const payload = {
    shareId: data.shareId,
    title,
    visibility: data.visibility,
    displayUnit: isRr ? "rr" : "usd",
    showDiscipline,
    tradingWindows: showDiscipline ? (data.tradingWindows || []) : [],
    todayUtc5: data.todayUtc5,
    activeSession: data.activeSession || null,
    accounts: data.accounts,
    initialAccountId: opts.initialAccountId || "",
    initialMonth: opts.initialMonth || "",
    initialStage: opts.initialStage || "",
  };

  const rightAction = opts.isOwner
    ? `<a class="top-link" href="/journal">Journal</a>`
    : opts.isSignedIn
    ? `<a class="top-link" href="/journal">My Journal</a>`
    : `<a class="top-link primary" href="/signin">Sign in</a>`;

  const viewOnceBanner = opts.viewOnceFirstVisit
    ? `<div class="notice">
        <span><strong>One-time preview.</strong> Sign in with a free WallOfTrade account to reopen this calendar later.</span>
        <a href="/signin">Sign in free</a>
      </div>`
    : "";

  const siblings = Array.isArray(data.siblingAccounts) ? data.siblingAccounts : [];
  const hasSiblings = siblings.length > 1;
  const curSibIdx = hasSiblings ? Math.max(0, siblings.findIndex((s) => s.current)) : 0;
  const countMetaHtml = hasSiblings
    ? `<span class="pub-acct-count mono">${curSibIdx + 1}/${siblings.length} accounts</span>`
    : "";
  const heroMetaParts = [stageBadgeHtml, acctSubHtml, unitBadgeHtml, countMetaHtml].filter(Boolean);
  const heroMetaHtml = heroMetaParts.join(`<span class="meta-sep" aria-hidden="true">·</span>`);

  const titleNodeHtml = hasSiblings
    ? `<button type="button" class="pub-acct-trigger" id="pubAcctTrigger" onclick="openPubAcctModal()" aria-haspopup="dialog" aria-expanded="false" title="Switch public account (${siblings.length})">
        <h1 class="pub-acct-title">${safeTitle}</h1>
        <span class="pub-acct-chev" aria-hidden="true">▾</span>
      </button>`
    : `<h1 class="pub-acct-title" title="${safeTitle}">${safeTitle}</h1>`;

  const siblingModalHtml = hasSiblings
    ? `<div class="modal-bg" id="pubAcctModal" onclick="if(event.target===this)closePubAcctModal()">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="pamTitle">
    <div class="modal-head">
      <div>
        <strong id="pamTitle" style="font-size:14.5px;">Public Accounts</strong>
        <div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px;">${siblings.length} shared accounts</div>
      </div>
      <button type="button" class="top-link" style="padding:4px 10px;font-size:11.5px;cursor:pointer;" onclick="closePubAcctModal()">Close</button>
    </div>
    <nav class="pub-acct-list" aria-label="Public accounts">${siblings
      .map((sib) => {
        const sibSm = stageMeta(sib.stageBadge);
        const stageTag = sibSm
          ? `<span class="tag ${sibSm.cls}">${esc(sibSm.label)}</span>`
          : "";
        const cls = sib.current ? "pub-acct-opt on" : "pub-acct-opt";
        const curAttr = sib.current ? ` aria-current="page"` : "";
        const chkHtml = sib.current ? `<span class="pub-acct-chk" aria-hidden="true">✓</span>` : "";
        return `<a class="${cls}" href="/pnl/${encodeURIComponent(sib.shareId)}"${curAttr}>
          <span class="pub-acct-opt-l"><span class="pub-acct-opt-nm">${esc(sib.title)}</span></span>
          <span class="pub-acct-opt-r">${stageTag}${chkHtml}</span>
        </a>`;
      })
      .join("")}</nav>
  </div>
</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<meta name="robots" content="noindex,nofollow" />
<title>${safeTitle} · walloftrade</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<style>${BASE_STYLES}</style>
</head>
<body>
<div class="page">
  <header class="topbar">
    <div class="brand-row">
      <a href="/" style="display:inline-flex;align-items:center;" aria-label="walloftrade">${BRAND_MARK_SVG}</a>
      <a href="/" class="brand-name">walloftrade</a>
    </div>
    <div style="flex-shrink:0;">${rightAction}</div>
  </header>

  ${viewOnceBanner}

  <section class="pub-hero" aria-label="Account summary">
    <div class="pub-hero-top">
      <div class="pub-title-col">
        ${titleNodeHtml}
        ${heroMetaHtml ? `<div class="pub-meta-line">${heroMetaHtml}</div>` : ""}
      </div>
      <span id="pubRankSlot" style="display:inline-flex;align-items:center;flex-shrink:0;padding-top:1px;"></span>
    </div>
  </section>

  <div id="appRoot"></div>

  <aside class="promo-hook" aria-label="Prop firm promo code">
    <div class="promo-hook-l">
      <span class="promo-code-tag mono">${esc(WOT_PROMO_CODE)}</span>
      <div class="promo-hook-copy">
        <div class="promo-hook-h">Prop firm promo</div>
        <div class="promo-hook-off">Up to 40% off</div>
      </div>
    </div>
    <div class="promo-hook-r">
      <button type="button" class="promo-btn mono" onclick="copyPubPromoCode(this)">Copy</button>
      <a class="promo-btn" href="/promos">Firms →</a>
    </div>
  </aside>

  <footer class="foot">
    <nav class="foot-nav" aria-label="Footer">
      <a href="/">walloftrade.com</a>
      <a href="/ranks">Ranks</a>
      <a href="/promos">Promos</a>
      <a href="/methodology">Methodology</a>
    </nav>
    <div class="foot-meta">
      ${GITHUB_STAR_BTN}
      <span class="foot-tz mono">UTC-5</span>
    </div>
  </footer>
</div>

${siblingModalHtml}

<div class="modal-bg" id="dayModal" onclick="if(event.target===this)closeDayModal()">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="mDate">
    <div class="modal-head">
      <div>
        <strong class="mono" style="font-size:14.5px;" id="mDate">—</strong>
        <div style="font-size:11.5px;color:var(--muted);margin-top:2px;" id="mAcct">Daily Breakdown</div>
      </div>
      <button type="button" class="top-link" style="padding:4px 10px;font-size:11.5px;cursor:pointer;" onclick="closeDayModal()">Close</button>
    </div>
    <div style="display:flex;align-items:baseline;justify-content:space-between;padding:12px 14px;border-radius:10px;background:var(--subtle-bg);border:1px solid var(--line);margin-bottom:12px;">
      <span class="mono num" style="font-size:22px;font-weight:700;" id="mPnl">${isRr ? "0R" : "$0"}</span>
      <span class="mono" style="font-size:11px;color:var(--muted);" id="mStats">0 trades</span>
    </div>
    <div id="mDisc" style="display:none;"></div>
    <div id="mSyms" style="max-height:320px;overflow-y:auto;"></div>
  </div>
</div>

<div class="modal-bg" id="rankModal" onclick="if(event.target===this)closeRankModal()">
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="rmTitle">
    <div class="modal-head">
      <div>
        <strong id="rmTitle" style="font-size:14.5px;">Account Rank</strong>
        <div class="mono" id="rmSub" style="font-size:11px;color:var(--muted);margin-top:2px;">—</div>
      </div>
      <button type="button" class="top-link" style="padding:4px 10px;font-size:11.5px;cursor:pointer;" onclick="closeRankModal()">Close</button>
    </div>
    <div id="rmBody"></div>
    <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;">
      <span style="color:var(--muted);">No consistency penalty · 5-day min</span>
      <a href="/ranks" style="color:var(--ink);font-weight:600;text-decoration:underline;text-decoration-color:rgba(25,25,25,.28);text-underline-offset:2px;">How ranks work →</a>
    </div>
  </div>
</div>

<script>
const DATA = ${safeJson(payload)};
const RANK_META = ${getRankIconsJson()};
const ACCOUNTS = Array.isArray(DATA.accounts) ? DATA.accounts : [];
const TODAY_STR = DATA.todayUtc5 || new Date().toISOString().slice(0, 10);
const IS_RR = DATA.displayUnit === "rr";
const SHOW_DISC = Boolean(DATA.showDiscipline);
const TRADING_WINDOWS = Array.isArray(DATA.tradingWindows) ? DATA.tradingWindows : [];
const MOOD_MAP = {
  calm: { em: "😌", lb: "Calm" },
  focused: { em: "🎯", lb: "Focused" },
  anxious: { em: "😬", lb: "Anxious" },
  tilted: { em: "😤", lb: "Tilted" },
  fomo: { em: "🔥", lb: "FOMO" },
  tired: { em: "🥱", lb: "Tired" },
  disciplined: { em: "✅", lb: "Disciplined" },
  greedy: { em: "🤑", lb: "Greedy" },
  drained: { em: "😮‍💨", lb: "Drained" }
};

function pad2(n) { return String(n).padStart(2, "0"); }
function escHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtSigned(v) {
  const n = Number(v || 0);
  const abs = Math.abs(n);
  if (IS_RR) {
    if (abs < 0.005) return "0R";
    const sign = n > 0 ? "+" : "-";
    return sign + abs.toFixed(2).replace(/\\.00$/, "").replace(/(\\.\\d)0$/, "$1") + "R";
  }
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  if (abs >= 1000) return sign + "$" + abs.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (Number.isInteger(abs)) return sign + "$" + abs;
  return sign + "$" + abs.toFixed(2);
}

function fmtCompact(v) {
  const n = Number(v || 0);
  const abs = Math.abs(n);
  if (IS_RR) {
    if (abs < 0.05) return "0R";
    const sign = n > 0 ? "+" : "-";
    return sign + abs.toFixed(1).replace(/\\.0$/, "") + "R";
  }
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  if (abs >= 10000) return sign + "$" + (abs / 1000).toFixed(1) + "k";
  if (abs >= 1000) return sign + "$" + (abs / 1000).toFixed(2).replace(/\\.00$/, "") + "k";
  if (Number.isInteger(abs)) return sign + "$" + abs;
  return sign + "$" + abs.toFixed(0);
}

let activeId = "all";
if (ACCOUNTS.length === 1) {
  activeId = ACCOUNTS[0].id;
} else if (DATA.initialAccountId && ACCOUNTS.some((a) => a.id === DATA.initialAccountId)) {
  activeId = DATA.initialAccountId;
}

const PUB_STAGES = ["eval", "funded", "live"];
const PUB_STAGE_META = {
  eval: { label: "Eval", dot: "#3b82f6" },
  funded: { label: "Funded", dot: "#10b981" },
  live: { label: "Live", dot: "#191919" }
};
const STAGE_ORDER = { eval: 1, funded: 2, live: 3 };
let activeStage = (DATA.initialStage === "eval" || DATA.initialStage === "funded" || DATA.initialStage === "live")
  ? DATA.initialStage
  : "all";

const initParts = TODAY_STR.split("-").map(Number);
let viewYear = initParts[0] || 2026;
let viewMonth = (initParts[1] || 1) - 1;
if (/^\\d{4}-\\d{2}$/.test(DATA.initialMonth || "")) {
  const mp = DATA.initialMonth.split("-").map(Number);
  if (mp[0] >= 2020 && mp[0] <= 2100 && mp[1] >= 1 && mp[1] <= 12) {
    viewYear = mp[0];
    viewMonth = mp[1] - 1;
  }
}

let calMode = "5d";
if (activeId !== "all") {
  const cur = ACCOUNTS.find((a) => a.id === activeId);
  if (cur && cur.platform === "vest_markets") calMode = "7d";
} else if (ACCOUNTS.length > 0 && ACCOUNTS.every((a) => a.platform === "vest_markets")) {
  calMode = "7d";
}

function syncUrl() {
  try {
    const u = new URL(location.href);
    const mStr = viewYear + "-" + pad2(viewMonth + 1);
    u.searchParams.set("m", mStr);
    if (ACCOUNTS.length > 1 && activeId && activeId !== "all") u.searchParams.set("a", activeId);
    else u.searchParams.delete("a");
    if (activeStage && activeStage !== "all") u.searchParams.set("s", activeStage);
    else u.searchParams.delete("s");
    history.replaceState(null, "", u.pathname + u.search);
  } catch {}
}

function getSelectedAccounts() {
  if (activeId !== "all") {
    const acct = ACCOUNTS.find((a) => a.id === activeId);
    return acct ? [acct] : [];
  }
  return ACCOUNTS;
}

function getActiveStageInfo() {
  const accts = getSelectedAccounts();
  const summary = {
    eval: { pnl: 0, days: 0, trades: 0 },
    funded: { pnl: 0, days: 0, trades: 0 },
    live: { pnl: 0, days: 0, trades: 0 }
  };
  let highestAcctStage = "eval";
  accts.forEach((acct) => {
    const as = acct && (acct.stage === "eval" || acct.stage === "funded" || acct.stage === "live") ? acct.stage : "funded";
    if ((STAGE_ORDER[as] || 0) > (STAGE_ORDER[highestAcctStage] || 0)) highestAcctStage = as;
    if (acct.stageSummary) {
      PUB_STAGES.forEach((st) => {
        const s = acct.stageSummary[st];
        if (!s) return;
        summary[st].pnl = Math.round((summary[st].pnl + Number(s.pnl || 0)) * 100) / 100;
        summary[st].days += Number(s.days || 0);
        summary[st].trades += Number(s.trades || 0);
      });
    } else {
      Object.values(acct.days || {}).forEach((d) => {
        const fills = Array.isArray(d.fills) ? d.fills : [];
        const seenDay = {};
        fills.forEach((f) => {
          const st = (f.stage === "eval" || f.stage === "funded" || f.stage === "live") ? f.stage : as;
          summary[st].pnl = Math.round((summary[st].pnl + Number(f.pnl || 0)) * 100) / 100;
          summary[st].trades += 1;
          seenDay[st] = true;
        });
        Object.keys(seenDay).forEach((st) => { summary[st].days += 1; });
      });
    }
  });
  const visible = PUB_STAGES.filter((st) => summary[st].trades > 0 || summary[st].days > 0 || accts.some((a) => a.stage === st));
  const totalPnl = Math.round((summary.eval.pnl + summary.funded.pnl + summary.live.pnl) * 100) / 100;
  return { summary, visible, totalPnl, highestAcctStage };
}

function selectStage(st) {
  activeStage = (st === "eval" || st === "funded" || st === "live") ? st : "all";
  syncUrl();
  render();
}

function getActiveDaysMap(stageOverride) {
  const stageFilter = stageOverride !== undefined ? stageOverride : activeStage;
  const accts = getSelectedAccounts();
  const isAllStage = !stageFilter || stageFilter === "all";
  const combined = {};
  accts.forEach((acct) => {
    const fallbackSt = (acct.stage === "eval" || acct.stage === "funded" || acct.stage === "live") ? acct.stage : "funded";
    Object.entries(acct.days || {}).forEach(([ds, d]) => {
      const rawFills = Array.isArray(d.fills) ? d.fills : [];
      if (isAllStage) {
        if (!combined[ds]) {
          combined[ds] = { pnl: 0, grossProfit: 0, grossLoss: 0, trades: 0, wins: 0, losses: 0, symbols: {}, fills: [], stagePnl: {}, inHoursCount: 0, outOfHoursCount: 0, maxLossBreach: false, sessions: [] };
        }
        combined[ds].pnl = Math.round((combined[ds].pnl + Number(d.pnl || 0)) * 100) / 100;
        combined[ds].grossProfit = Math.round((combined[ds].grossProfit + Number(d.grossProfit || 0)) * 100) / 100;
        combined[ds].grossLoss = Math.round((combined[ds].grossLoss + Number(d.grossLoss || 0)) * 100) / 100;
        combined[ds].trades += Number(d.trades || 0);
        combined[ds].wins += Number(d.wins || 0);
        combined[ds].losses += Number(d.losses || 0);
        if (typeof d.inHoursCount === "number") combined[ds].inHoursCount += d.inHoursCount;
        if (typeof d.outOfHoursCount === "number") combined[ds].outOfHoursCount += d.outOfHoursCount;
        if (d.maxLossBreach) combined[ds].maxLossBreach = true;
        if (Array.isArray(d.sessions)) combined[ds].sessions.push(...d.sessions);
        Object.entries(d.symbols || {}).forEach(([sym, info]) => {
          if (!combined[ds].symbols[sym]) combined[ds].symbols[sym] = { pnl: 0, trades: 0 };
          combined[ds].symbols[sym].pnl = Math.round((combined[ds].symbols[sym].pnl + Number(info.pnl || 0)) * 100) / 100;
          combined[ds].symbols[sym].trades += Number(info.trades || 0);
        });
        if (d.stagePnl) {
          PUB_STAGES.forEach((st) => {
            if (d.stagePnl[st] !== undefined && d.stagePnl[st] !== null) {
              combined[ds].stagePnl[st] = Math.round(((combined[ds].stagePnl[st] || 0) + Number(d.stagePnl[st])) * 100) / 100;
            }
          });
        }
        if (rawFills.length) combined[ds].fills.push(...rawFills);
      } else {
        const matchingFills = rawFills.filter((f) => ((f.stage === "eval" || f.stage === "funded" || f.stage === "live") ? f.stage : fallbackSt) === stageFilter);
        if (!matchingFills.length) return;
        if (!combined[ds]) {
          combined[ds] = { pnl: 0, grossProfit: 0, grossLoss: 0, trades: 0, wins: 0, losses: 0, symbols: {}, fills: [], stagePnl: {}, inHoursCount: 0, outOfHoursCount: 0, maxLossBreach: false, sessions: [] };
        }
        matchingFills.forEach((f) => {
          const p = Number(f.pnl || 0);
          combined[ds].pnl = Math.round((combined[ds].pnl + p) * 100) / 100;
          combined[ds].trades += 1;
          if (p > 0) {
            combined[ds].wins += 1;
            combined[ds].grossProfit = Math.round((combined[ds].grossProfit + p) * 100) / 100;
          } else if (p < 0) {
            combined[ds].losses += 1;
            combined[ds].grossLoss = Math.round((combined[ds].grossLoss + Math.abs(p)) * 100) / 100;
          }
          const sym = (f.symbol || "OTHER").toUpperCase();
          if (!combined[ds].symbols[sym]) combined[ds].symbols[sym] = { pnl: 0, trades: 0 };
          combined[ds].symbols[sym].pnl = Math.round((combined[ds].symbols[sym].pnl + p) * 100) / 100;
          combined[ds].symbols[sym].trades += 1;
          if (typeof f.inHours === "boolean") {
            if (f.inHours) combined[ds].inHoursCount += 1;
            else combined[ds].outOfHoursCount += 1;
          }
          combined[ds].fills.push(f);
        });
        combined[ds].stagePnl[stageFilter] = combined[ds].pnl;
        if (d.maxLossBreach && matchingFills.length === rawFills.length) combined[ds].maxLossBreach = true;
        if (Array.isArray(d.sessions)) {
          const matchingSess = d.sessions.filter((s) => !s.stage || s.stage === stageFilter);
          if (matchingSess.length) combined[ds].sessions.push(...matchingSess);
        }
      }
    });
  });
  return combined;
}

function selectAccount(id) {
  activeId = id;
  activeStage = "all";
  if (id !== "all") {
    const a = ACCOUNTS.find((x) => x.id === id);
    if (a) calMode = a.platform === "vest_markets" ? "7d" : "5d";
  }
  syncUrl();
  render();
}

function shiftMonth(delta) {
  viewMonth += delta;
  if (viewMonth < 0) { viewMonth = 11; viewYear--; }
  if (viewMonth > 11) { viewMonth = 0; viewYear++; }
  syncUrl();
  render();
}

function jumpToday() {
  const p = TODAY_STR.split("-").map(Number);
  viewYear = p[0];
  viewMonth = p[1] - 1;
  syncUrl();
  render();
}

function setCalMode(m) {
  calMode = m === "7d" ? "7d" : "5d";
  render();
}

function openDayModal(dateKey) {
  const days = getActiveDaysMap();
  const d = days[dateKey];
  if (!d) return;
  document.getElementById("mDate").textContent = dateKey;
  const stageInfo = getActiveStageInfo();
  const dayStages = d.stagePnl ? PUB_STAGES.filter((st) => d.stagePnl[st] !== undefined && d.stagePnl[st] !== null) : [];
  const stagePrefix = stageInfo.visible.length >= 2 && dayStages.length
    ? (dayStages.map((st) => PUB_STAGE_META[st].label).join(" + ") + " · ")
    : "";
  document.getElementById("mAcct").textContent = stagePrefix + "Daily Breakdown";
  const pnlEl = document.getElementById("mPnl");
  pnlEl.textContent = fmtSigned(d.pnl);
  pnlEl.style.color = d.pnl > 0 ? "var(--g)" : d.pnl < 0 ? "var(--r)" : "var(--ink)";
  const wr = (d.wins + d.losses) > 0 ? Math.round((d.wins / (d.wins + d.losses)) * 100) : 0;
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
  document.getElementById("mStats").textContent = plural(d.trades, "trade", "trades") + " · " + d.wins + "W/" + d.losses + "L (" + wr + "%)";

  const discEl = document.getElementById("mDisc");
  if (discEl) {
    if (SHOW_DISC) {
      const ih = Number(d.inHoursCount || 0);
      const oh = Number(d.outOfHoursCount || 0);
      const timed = ih + oh;
      const badges = [];
      if (timed > 0) {
        const ihPct = Math.round((ih / timed) * 100);
        badges.push('<span class="tag ' + (oh === 0 ? 'green' : 'amber') + ' mono">' + (oh === 0 ? '✓ ' : '! ') + ih + '/' + timed + ' in-hours (' + ihPct + '%)</span>');
      }
      badges.push(d.maxLossBreach
        ? '<span class="tag red mono">! Daily max loss breached</span>'
        : '<span class="tag green mono">✓ Within daily max loss</span>'
      );
      const sessList = Array.isArray(d.sessions) ? d.sessions : [];
      const sessHtml = sessList.length ? ('<div class="m-sess-list">' + sessList.map((s) => {
        const range = escHtml(s.startUtc5 || "—") + '–' + escHtml(s.endUtc5 || "live");
        const hrs = Number(s.hours || 0);
        const hrsTxt = hrs > 0 ? (hrs.toFixed(1).replace(/\\.0$/, "") + 'h') : '';
        const moods = Array.isArray(s.moods) ? s.moods : [];
        const moodHtml = moods.length ? ('<div class="m-mood-trail">' + moods.map((pt) => {
          const m = MOOD_MAP[pt.m] || { em: pt.em || "•", lb: pt.lb || pt.m || "Mood" };
          const em = pt.em || m.em;
          const lb = pt.lb || m.lb;
          const bpm = pt.bpm ? (' · ' + pt.bpm + 'bpm') : '';
          return '<span class="m-mood-chip mono" title="' + escHtml(lb) + '">' + escHtml(em) + ' ' + escHtml(pt.t || "") + escHtml(bpm) + '</span>';
        }).join("") + '</div>') : '';
        return '<div class="m-sess-item">'
          + '<div class="m-sess-top mono"><strong>Session ' + range + '</strong><span style="color:var(--muted);">' + hrsTxt + '</span></div>'
          + moodHtml
          + '</div>';
      }).join("") + '</div>') : '';
      discEl.className = "m-disc";
      discEl.style.display = "flex";
      discEl.innerHTML = '<div class="m-disc-badges">' + badges.join("") + '</div>' + sessHtml;
    } else {
      discEl.style.display = "none";
      discEl.innerHTML = "";
    }
  }

  const fills = Array.isArray(d.fills) ? d.fills : [];
  const listEl = document.getElementById("mSyms");
  const showFillStage = stageInfo.visible.length >= 2 && dayStages.length > 1;
  if (fills.length) {
    listEl.innerHTML = fills.map((f) => {
      const pnl = Number(f.pnl || 0);
      const col = pnl > 0 ? "var(--g)" : pnl < 0 ? "var(--r)" : "var(--muted)";
      const t = f.timeUtc5 ? '<span class="mono" style="font-size:11px;color:var(--muted);margin-left:6px;">' + escHtml(f.timeUtc5) + '</span>' : '';
      const stDot = (showFillStage && f.stage && PUB_STAGE_META[f.stage])
        ? '<span class="day-st-pip" style="background:' + PUB_STAGE_META[f.stage].dot + ';margin-right:5px;vertical-align:middle;" title="' + PUB_STAGE_META[f.stage].label + '"></span>'
        : '';
      const ihBadge = (SHOW_DISC && typeof f.inHours === "boolean")
        ? (f.inHours ? '<span class="fill-ih ok" title="In trading hours">✓</span>' : '<span class="fill-ih out" title="Outside trading hours">!</span>')
        : '';
      return '<div class="sym-row">'
        + '<div>' + stDot + '<strong class="mono">' + escHtml(f.symbol || "OTHER") + '</strong>' + t + ihBadge + '</div>'
        + '<strong class="mono num" style="color:' + col + ';">' + fmtSigned(pnl) + '</strong>'
        + '</div>';
    }).join("");
  } else {
    const syms = Object.entries(d.symbols || {}).sort((a, b) => Math.abs(b[1].pnl) - Math.abs(a[1].pnl));
    if (!syms.length) {
      listEl.innerHTML = '<div style="font-size:12px;color:var(--muted);padding:6px 0;">No trades recorded.</div>';
    } else {
      listEl.innerHTML = syms.map(([sym, info]) => {
        const col = info.pnl > 0 ? "var(--g)" : info.pnl < 0 ? "var(--r)" : "var(--muted)";
        return '<div class="sym-row">'
          + '<div><strong class="mono">' + escHtml(sym) + '</strong> <span class="mono" style="font-size:11px;color:var(--muted);">' + info.trades + 't</span></div>'
          + '<strong class="mono num" style="color:' + col + ';">' + fmtSigned(info.pnl) + '</strong>'
          + '</div>';
      }).join("");
    }
  }
  _lastFocusEl = document.activeElement;
  const _dm = document.getElementById("dayModal");
  _dm.classList.add("open");
  const _fb = _dm.querySelector("button, [tabindex]");
  if (_fb) _fb.focus();
}

let _lastFocusEl = null;
function closeDayModal() {
  document.getElementById("dayModal").classList.remove("open");
  if (_lastFocusEl && typeof _lastFocusEl.focus === "function") { _lastFocusEl.focus(); _lastFocusEl = null; }
}

function render() {
  const root = document.getElementById("appRoot");
  if (!ACCOUNTS.length) {
    root.innerHTML = '<div class="empty-box"><h2>No accounts shared yet</h2><p>The owner has not enabled any accounts for this PnL calendar.</p></div>';
    return;
  }

  const stageInfo = getActiveStageInfo();
  if (activeStage !== "all" && !stageInfo.visible.includes(activeStage)) {
    activeStage = "all";
  }
  const showStageStrip = stageInfo.visible.length >= 2;

  const days = getActiveDaysMap();
  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  let totalNet = 0;
  let totalGrossProfit = 0;
  let totalGrossLoss = 0;
  let winDays = 0;
  let lossDays = 0;
  let tradingDays = 0;
  let totalTrades = 0;
  let bestDay = null;
  let bestDayDate = null;
  let totalInHours = 0;
  let totalOutHours = 0;
  let totalBreachDays = 0;
  let totalSessCount = 0;
  let totalSessHours = 0;

  Object.entries(days).forEach(([ds, d]) => {
    tradingDays++;
    const p = Number(d.pnl || 0);
    totalNet = Math.round((totalNet + p) * 100) / 100;
    const gp = Number(d.grossProfit !== undefined ? d.grossProfit : (p > 0 ? p : 0));
    const gl = Number(d.grossLoss !== undefined ? d.grossLoss : (p < 0 ? Math.abs(p) : 0));
    totalGrossProfit = Math.round((totalGrossProfit + gp) * 100) / 100;
    totalGrossLoss = Math.round((totalGrossLoss + gl) * 100) / 100;
    totalTrades += Number(d.trades || 0);
    if (p > 0) winDays++;
    else if (p < 0) lossDays++;
    if (bestDay === null || p > bestDay) { bestDay = p; bestDayDate = ds; }
    if (SHOW_DISC) {
      totalInHours += Number(d.inHoursCount || 0);
      totalOutHours += Number(d.outOfHoursCount || 0);
      if (d.maxLossBreach) totalBreachDays++;
      if (Array.isArray(d.sessions)) {
        totalSessCount += d.sessions.length;
        d.sessions.forEach((s) => { totalSessHours += Number(s.hours || 0); });
      }
    }
  });

  const dayWr = (winDays + lossDays) > 0 ? Math.round((winDays / (winDays + lossDays)) * 100) : 0;

  let pfVal = "—";
  let pfSub = "No trades";
  let pfCol = "var(--ink)";
  if (tradingDays > 0 && (totalGrossProfit > 0 || totalGrossLoss > 0)) {
    if (totalGrossLoss <= 0) {
      pfVal = "∞";
      pfCol = "var(--g)";
      pfSub = fmtCompact(totalGrossProfit) + (IS_RR ? " / 0R" : " / $0");
    } else {
      const pf = totalGrossProfit / totalGrossLoss;
      pfVal = pf.toFixed(2);
      pfCol = pf >= 1.5 ? "var(--g)" : pf < 1 ? "var(--r)" : "var(--ink)";
      pfSub = fmtCompact(totalGrossProfit) + " / -" + fmtCompact(totalGrossLoss).replace(/^[+-]/, "");
    }
  }

  const sessBarHtml = '<div id="sessSection">' + buildSessHtml() + '</div>';

  // Update header account rank pill
  const activeAcctForRank = activeId === "all"
    ? (ACCOUNTS.slice().sort((x, y) => ((y.rank && y.rank.score !== null ? y.rank.score : -1) - (x.rank && x.rank.score !== null ? x.rank.score : -1)))[0] || null)
    : (ACCOUNTS.find((a) => a.id === activeId) || ACCOUNTS[0] || null);
  const pubRankEl = document.getElementById("pubRankSlot");
  const rankPillHtml = activeAcctForRank && activeAcctForRank.rank ? renderPubRankPill(activeAcctForRank.rank, true) : "";
  if (pubRankEl) pubRankEl.innerHTML = rankPillHtml;

  // Legacy multi-account switcher (hidden on single-account links)
  let acctRowHtml = "";
  if (ACCOUNTS.length > 1) {
    const btns = [
      '<button type="button" class="acct-btn' + (activeId === "all" ? " on" : "") + '" onclick="selectAccount(\\'all\\')">All Accounts</button>'
    ];
    ACCOUNTS.forEach((a, idx) => {
      const rkMini = a.rank ? (' ' + renderPubRankPill(a.rank, false, true)) : '';
      btns.push(
        '<button type="button" class="acct-btn' + (activeId === a.id ? " on" : "") + '" style="display:inline-flex;align-items:center;gap:5px;" onclick="selectAccount(\\'' + escHtml(a.id) + '\\')"><span>Account ' + (idx + 1) + '</span>' + rkMini + '</button>'
      );
    });
    acctRowHtml = '<div class="acct-row">' + btns.join("") + '</div>';
  }

  const is7d = calMode === "7d";
  const dowLabels = is7d ? ["MON","TUE","WED","THU","FRI","SAT","SUN","WK"] : ["MON","TUE","WED","THU","FRI","WK"];
  const firstDow = (new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
  const weeks = [];
  let curRow = Array(7).fill(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = (firstDow + d - 1) % 7;
    if (d > 1 && dow === 0) { weeks.push(curRow); curRow = Array(7).fill(null); }
    curRow[dow] = d;
  }
  weeks.push(curRow);

  const visibleCols = is7d ? 7 : 5;
  const rowsHtml = weeks.map((row, wIdx) => {
    if (!is7d && row.slice(0, 5).every((v) => v === null)) return "";
    let wkPnl = 0;
    let wkDays = 0;
    row.forEach((d) => {
      if (!d) return;
      const k = viewYear + "-" + pad2(viewMonth + 1) + "-" + pad2(d);
      if (days[k]) {
        wkPnl = Math.round((wkPnl + Number(days[k].pnl || 0)) * 100) / 100;
        wkDays++;
      }
    });

    const cellsHtml = row.slice(0, visibleCols).map((d) => {
      if (!d) return '<div class="day empty"></div>';
      const key = viewYear + "-" + pad2(viewMonth + 1) + "-" + pad2(d);
      const entry = days[key];
      const isToday = key === TODAY_STR;
      if (!entry) {
        return '<div class="day' + (isToday ? " today" : "") + '">'
          + '<div class="day-d mono">' + d + '</div>'
          + '</div>';
      }
      const p = Number(entry.pnl || 0);
      const hasIssue = SHOW_DISC && (Boolean(entry.maxLossBreach) || Number(entry.outOfHoursCount || 0) > 0);
      const cls = "day has " + (p > 0 ? "win" : p < 0 ? "loss" : "flat") + (isToday ? " today" : "") + (SHOW_DISC && entry.maxLossBreach ? " breach" : "");
      const col = p > 0 ? "var(--g)" : p < 0 ? "var(--r)" : "var(--muted)";
      let stPipHtml = "";
      if (showStageStrip && activeStage === "all" && entry.stagePnl) {
        const daySt = entry.stagePnl.live !== undefined ? "live"
          : entry.stagePnl.funded !== undefined ? "funded"
          : entry.stagePnl.eval !== undefined ? "eval" : null;
        if (daySt && PUB_STAGE_META[daySt]) {
          stPipHtml = '<span class="day-st-pip" style="background:' + PUB_STAGE_META[daySt].dot + ';" title="' + PUB_STAGE_META[daySt].label + '" aria-hidden="true"></span>';
        }
      }
      const discBadgeHtml = SHOW_DISC
        ? '<span class="day-badge ' + (hasIssue ? 'warn' : 'ok') + '" title="' + (hasIssue ? 'Rule exception' : 'Disciplined day') + '">' + (hasIssue ? '!' : '✓') + '</span>'
        : '';
      const dayTopHtml = (SHOW_DISC || stPipHtml)
        ? '<div class="day-top"><span class="day-d mono">' + d + '</span><span class="day-top-r">' + stPipHtml + discBadgeHtml + '</span></div>'
        : '<div class="day-d mono">' + d + '</div>';
      return '<button type="button" class="' + cls + '" onclick="openDayModal(\\'' + key + '\\')">'
        + dayTopHtml
        + '<div class="day-p mono num" style="color:' + col + ';">' + fmtCompact(p) + '</div>'
        + '<div class="day-t mono">' + entry.trades + 't</div>'
        + '</button>';
    }).join("");

    const wkCls = "wk" + (wkDays ? (wkPnl > 0 ? " win" : wkPnl < 0 ? " loss" : "") : "");
    const wkCol = !wkDays ? "var(--faint)" : wkPnl > 0 ? "var(--g)" : wkPnl < 0 ? "var(--r)" : "var(--muted)";
    const wkCell = '<div class="' + wkCls + '">'
      + '<span class="wk-l mono">W' + (wIdx + 1) + '</span>'
      + '<span class="wk-p mono num" style="color:' + wkCol + ';">' + (wkDays ? fmtCompact(wkPnl) : "—") + '</span>'
      + '<span class="wk-d mono">' + (wkDays ? (wkDays + "d") : "") + '</span>'
      + '</div>';

    return '<div class="cal-row ' + (is7d ? "d7" : "d5") + '">' + cellsHtml + wkCell + '</div>';
  }).join("");

  const netCol = totalNet > 0 ? "var(--g)" : totalNet < 0 ? "var(--r)" : "var(--ink)";
  const bestStr = bestDay === null ? "—" : fmtSigned(bestDay);
  const bestCol = bestDay !== null && bestDay > 0 ? "var(--g)" : bestDay !== null && bestDay < 0 ? "var(--r)" : "var(--ink)";
  const shortMonths = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const bestShortDate = bestDayDate ? (shortMonths[Number(bestDayDate.slice(5, 7)) - 1] + " " + Number(bestDayDate.slice(8, 10))) : "";

  let discStripHtml = '';
  if (SHOW_DISC) {
    const timedFills = totalInHours + totalOutHours;
    const ihVal = timedFills > 0 ? (Math.round((totalInHours / timedFills) * 100) + '%') : '—';
    const ihCol = timedFills === 0 ? 'var(--ink)' : (totalOutHours === 0 ? 'var(--g)' : 'var(--a)');
    const ihSub = timedFills > 0 ? (totalInHours + '/' + timedFills + ' fills') : 'No timed fills';
    const mlVal = tradingDays > 0 ? (totalBreachDays === 0 ? 'Clean' : (totalBreachDays + ' breach' + (totalBreachDays === 1 ? '' : 'es'))) : '—';
    const mlCol = tradingDays === 0 ? 'var(--ink)' : (totalBreachDays === 0 ? 'var(--g)' : 'var(--r)');
    const mlSub = tradingDays > 0 ? ((tradingDays - totalBreachDays) + '/' + tradingDays + ' days ok') : 'No trades';
    const shVal = totalSessHours > 0 ? (totalSessHours.toFixed(1).replace(/\\.0$/, '') + 'h') : (totalSessCount > 0 ? (totalSessCount + 's') : '—');
    const shSub = totalSessCount > 0 ? (totalSessCount + ' session' + (totalSessCount === 1 ? '' : 's')) : 'None logged';
    const winsHtml = TRADING_WINDOWS.length
      ? '<div class="disc-wins"><span class="mono" style="font-size:10.5px;color:var(--faint);">Windows:</span>' + TRADING_WINDOWS.map((w) => '<span class="disc-win-chip mono">' + escHtml(w.name) + ' ' + escHtml(w.startUtc5) + '–' + escHtml(w.endUtc5) + '</span>').join('') + '</div>'
      : '';
    discStripHtml = '<section class="disc-card" aria-label="Account discipline metrics">'
      + '<div class="disc-head"><span>Discipline</span><span class="mono" style="font-weight:500;text-transform:none;">UTC-5 rules</span></div>'
      + '<div class="disc-grid">'
        + '<div class="disc-cell"><span class="disc-l">In-Hours</span><span class="disc-v mono num" style="color:' + ihCol + ';">' + ihVal + '</span><span class="disc-s mono">' + ihSub + '</span></div>'
        + '<div class="disc-cell"><span class="disc-l">Max Loss</span><span class="disc-v mono num" style="color:' + mlCol + ';">' + mlVal + '</span><span class="disc-s mono">' + mlSub + '</span></div>'
        + '<div class="disc-cell"><span class="disc-l">Sessions</span><span class="disc-v mono num">' + shVal + '</span><span class="disc-s mono">' + shSub + '</span></div>'
      + '</div>'
      + winsHtml
    + '</section>';
  }

  let stageStripHtml = '';
  if (showStageStrip) {
    const fmtStageVal = (v, trades) => {
      if (!trades && Math.abs(Number(v || 0)) < 0.005) return IS_RR ? "0R" : "$0";
      return fmtCompact(v);
    };
    const valCol = (v, trades) => {
      if (!trades && Math.abs(Number(v || 0)) < 0.005) return "var(--faint)";
      return v > 0 ? "var(--g)" : v < 0 ? "var(--r)" : "var(--muted)";
    };
    const totalTradesAll = stageInfo.summary.eval.trades + stageInfo.summary.funded.trades + stageInfo.summary.live.trades;
    const tabs = [
      '<button type="button" role="tab" aria-selected="' + (activeStage === "all" ? "true" : "false") + '" class="stage-tab' + (activeStage === "all" ? " on" : "") + '" onclick="selectStage(\\'all\\')">'
        + '<span class="st-top"><span class="st-lbl">All</span></span>'
        + '<span class="st-val mono num" style="color:' + valCol(stageInfo.totalPnl, totalTradesAll) + ';">' + fmtStageVal(stageInfo.totalPnl, totalTradesAll) + '</span>'
      + '</button>'
    ];
    stageInfo.visible.forEach((st) => {
      const m = PUB_STAGE_META[st];
      const s = stageInfo.summary[st];
      const isGraduated = (STAGE_ORDER[stageInfo.highestAcctStage] || 0) > (STAGE_ORDER[st] || 0) && s.pnl > 0;
      const isOn = activeStage === st;
      tabs.push(
        '<button type="button" role="tab" aria-selected="' + (isOn ? "true" : "false") + '" class="stage-tab' + (isOn ? " on" : "") + '" onclick="selectStage(\\'' + st + '\\')">'
          + '<span class="st-top"><span class="st-dot" style="background:' + m.dot + ';" aria-hidden="true"></span><span class="st-lbl">' + m.label + '</span>' + (isGraduated ? '<span class="st-chk" aria-hidden="true">✓</span>' : '') + '</span>'
          + '<span class="st-val mono num" style="color:' + valCol(s.pnl, s.trades) + ';">' + fmtStageVal(s.pnl, s.trades) + '</span>'
        + '</button>'
      );
    });
    const colCount = tabs.length;
    stageStripHtml = '<div class="stage-strip" role="tablist" aria-label="Account stage breakdown" style="grid-template-columns:repeat(' + colCount + ',minmax(0,1fr));">' + tabs.join("") + '</div>';
  }

  root.innerHTML = ''
    + sessBarHtml
    + acctRowHtml
    + stageStripHtml
    + '<section class="kpi-bar">'
      + '<div class="kpi"><span class="kpi-l">Net</span><div class="kpi-row"><span class="kpi-v num mono" style="color:' + netCol + ';">' + fmtSigned(totalNet) + '</span></div></div>'
      + '<div class="kpi" title="' + escHtml(pfSub) + '"><span class="kpi-l">PF</span><div class="kpi-row"><span class="kpi-v num mono" style="color:' + pfCol + ';">' + pfVal + '</span></div></div>'
      + '<div class="kpi"><span class="kpi-l">Win</span><div class="kpi-row"><span class="kpi-v num mono">' + (tradingDays ? (dayWr + "%") : "—") + '</span>' + (tradingDays ? '<span class="kpi-s mono">' + winDays + 'W/' + lossDays + 'L</span>' : '') + '</div></div>'
      + '<div class="kpi"><span class="kpi-l">Best</span><div class="kpi-row"><span class="kpi-v num mono" style="color:' + bestCol + ';">' + bestStr + '</span>' + (bestShortDate ? '<span class="kpi-s">' + escHtml(bestShortDate) + '</span>' : '') + '</div></div>'
      + '<div class="kpi"><span class="kpi-l">Trades</span><div class="kpi-row"><span class="kpi-v num mono">' + totalTrades + '</span>' + (tradingDays ? '<span class="kpi-s mono">' + tradingDays + 'd</span>' : '') + '</div></div>'
    + '</section>'
    + discStripHtml
    + '<section class="cal-wrap">'
      + '<div class="cal-head">'
        + '<div class="m-nav">'
          + '<button type="button" class="m-btn" onclick="shiftMonth(-1)" aria-label="Previous month">‹</button>'
          + '<span class="m-lbl">' + monthNames[viewMonth] + ' ' + viewYear + '</span>'
          + '<button type="button" class="m-btn" onclick="shiftMonth(1)" aria-label="Next month">›</button>'
          + '<button type="button" class="today-btn" onclick="jumpToday()">Today</button>'
        + '</div>'
        + '<div class="seg">'
          + '<button type="button" class="' + (is7d ? "" : "on") + '" onclick="setCalMode(\\'5d\\')">5D</button>'
          + '<button type="button" class="' + (is7d ? "on" : "") + '" onclick="setCalMode(\\'7d\\')">7D</button>'
        + '</div>'
      + '</div>'
      + '<div class="cal-dow ' + (is7d ? "d7" : "d5") + ' mono">'
        + dowLabels.map((lbl, idx) => '<span class="' + (idx === dowLabels.length - 1 ? "wk-h" : "") + '">' + lbl + '</span>').join("")
      + '</div>'
      + '<div class="cal-rows">' + rowsHtml + '</div>'
    + '</section>';
}

function getLocalTzLabel() {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(new Date());
    const tz = parts.find((p) => p.type === "timeZoneName")?.value;
    if (tz && tz.length <= 6) return tz;
  } catch (_) {}
  const off = -new Date().getTimezoneOffset();
  const sign = off >= 0 ? "+" : "-";
  return "UTC" + sign + Math.floor(Math.abs(off) / 60);
}
function getLocalTimeStr() {
  const d = new Date();
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}
function fmtMinsCompact(m) {
  const mins = Math.max(1, Math.round(m));
  const h = Math.floor(mins / 60);
  const r = mins % 60;
  return h > 0 ? (h + "h" + (r > 0 ? " " + r + "m" : "")) : (r + "m");
}
function buildSessHtml() {
  const utc5Now = new Date(Date.now() - 5 * 3600 * 1000);
  const utc5H = utc5Now.getUTCHours();
  const utc5M = utc5Now.getUTCMinutes();
  const utc5ClockStr = pad2(utc5H) + ":" + pad2(utc5M);
  const futOff = (((utc5H * 60 + utc5M) - 18 * 60) % 1440 + 1440) % 1440;
  const mktSessions = [
    { id: "asia", label: "ASIA", short: "Asia", startStr: "18:00", start: 0, end: 540, range: "18:00–03:00" },
    { id: "london", label: "LONDON", short: "LDN", startStr: "03:00", start: 540, end: 870, range: "03:00–08:30" },
    { id: "ny", label: "NY", short: "NY", startStr: "08:30", start: 870, end: 1380, range: "08:30–17:00" },
    { id: "brk", label: "ROLLOVER", short: "", startStr: "17", start: 1380, end: 1440, range: "17:00–18:00" }
  ];
  const curSessObj = mktSessions.find((s) => futOff >= s.start && futOff < s.end) || mktSessions[0];
  const nowPct = ((futOff / 1440) * 100).toFixed(2);
  const leftMins = Math.max(1, curSessObj.end - futOff);
  const liveSess = DATA.activeSession;
  const isLive = Boolean(liveSess && liveSess.startUtc5);
  let rightHtml = '';
  if (isLive) {
    const rawTs = Number(liveSess.startedTs || 0);
    const startedMs = rawTs > 1e12 ? rawTs : rawTs * 1000;
    const elapsedMins = startedMs ? Math.max(1, Math.round((Date.now() - startedMs) / 60000)) : 0;
    const durStr = elapsedMins > 0 ? fmtMinsCompact(elapsedMins) : "";
    rightHtml = '<span class="sess-live-pill" title="Live since ' + escHtml(liveSess.startUtc5) + ' UTC-5"><span class="dot-g pulse" aria-hidden="true"></span>Live' + (durStr ? ' · ' + durStr : '') + '</span>';
  } else {
    rightHtml = '<span>' + fmtMinsCompact(leftMins) + ' left</span>';
  }
  const segsHtml = mktSessions.map((s) => {
    const span = s.end - s.start;
    const isPast = futOff >= s.end;
    const isCur = curSessObj.id === s.id;
    const fillPct = isCur ? Math.max(2, Math.min(100, ((futOff - s.start) / span) * 100)) : 0;
    const cls = "sess-seg z-" + s.id + (s.id === "brk" ? " brk" : "") + (isPast ? " past" : "") + (isCur ? " cur" : "");
    return '<div class="' + cls + '" style="flex:' + span + ';" title="' + s.label + ' · ' + s.range + ' UTC-5">'
      + (isCur ? '<div class="sess-seg-fill" style="width:' + fillPct.toFixed(1) + '%;"></div>' : '')
      + '</div>';
  }).join("");
  const labelsHtml = mktSessions.map((s) => {
    const span = s.end - s.start;
    const isCur = curSessObj.id === s.id;
    if (s.id === "brk") {
      return '<div class="sess-seg-lbl' + (isCur ? ' active' : '') + '" style="flex:' + span + ';justify-content:flex-end;"><span class="st" title="Rollover 17:00–18:00 UTC-5">17</span></div>';
    }
    return '<div class="sess-seg-lbl' + (isCur ? ' active' : '') + '" style="flex:' + span + ';"><span class="sn">' + s.short + '</span><span class="st">' + s.startStr + '</span></div>';
  }).join("");
  return '<section class="sess-card s-' + curSessObj.id + (isLive ? ' live' : '') + '" aria-label="24-hour market sessions">'
    + '<div class="sess-head">'
      + '<div class="sess-head-l">'
        + '<span class="sess-name">' + (curSessObj.short || "Rollover") + '</span>'
        + '<span class="sess-meta-sep" aria-hidden="true">·</span>'
        + '<span class="utc5-clock mono num">' + utc5ClockStr + '</span>'
        + '<span class="utc5-tz mono">UTC-5</span>'
        + '<span class="sess-meta-sep" aria-hidden="true">·</span>'
        + '<span class="sess-local mono">' + escHtml(getLocalTzLabel()) + ' ' + getLocalTimeStr() + '</span>'
      + '</div>'
      + '<div class="sess-right mono">' + rightHtml + '</div>'
    + '</div>'
    + '<div class="sess-track-shell">'
      + '<div class="sess-segs">' + segsHtml + '</div>'
      + '<div class="sess-now-tick" style="left:' + nowPct + '%;"></div>'
    + '</div>'
    + '<div class="sess-seg-labels mono">' + labelsHtml + '</div>'
    + '</section>';
}
function tickSession() {
  const el = document.getElementById("sessSection");
  if (el) el.innerHTML = buildSessHtml();
}

function renderPubRankPill(rk, interactive, compact) {
  if (!rk) return "";
  const m = RANK_META[rk.tier] || RANK_META.unranked;
  const scoreTxt = rk.tier === "unranked" ? (rk.daysLogged + "/" + rk.daysRequired + "d") : (rk.tier === "blown" ? "" : (rk.score !== null ? String(rk.score) : ""));
  const inner = '<span class="rk-ic">' + m.svg + '</span><span class="rk-nm">' + m.name + '</span>' + (scoreTxt && !compact ? '<span class="rk-sc mono">' + scoreTxt + '</span>' : '');
  const cls = 'rk-pill rk-' + rk.tier + (compact ? ' sm' : '');
  if (interactive) {
    return '<button type="button" class="' + cls + '" onclick="openRankModal()" title="View rank breakdown">' + inner + '</button>';
  }
  return '<span class="' + cls + '">' + inner + '</span>';
}
function openRankModal() {
  const a = activeId === "all"
    ? (ACCOUNTS.slice().sort((x, y) => ((y.rank && y.rank.score !== null ? y.rank.score : -1) - (x.rank && x.rank.score !== null ? x.rank.score : -1)))[0] || null)
    : (ACCOUNTS.find((x) => x.id === activeId) || ACCOUNTS[0] || null);
  if (!a || !a.rank) return;
  const rk = a.rank;
  const m = RANK_META[rk.tier] || RANK_META.unranked;
  const b = rk.breakdown;
  document.getElementById("rmTitle").textContent = DATA.title || "Account Rank";
  document.getElementById("rmSub").textContent = b.tradingDays + " trading days logged";
  const heroScore = rk.tier === "unranked"
    ? (rk.daysLogged + "/" + rk.daysRequired + "d")
    : (rk.tier === "blown" ? "Blown" : (rk.score + "/100"));
  const nextLine = rk.tier === "unranked"
    ? ("Log " + Math.max(1, rk.daysRequired - rk.daysLogged) + " more trading day(s) to unlock rank.")
    : rk.tier === "blown"
    ? m.tagline
    : rk.pointsToNext && rk.nextTierLabel
    ? (rk.pointsToNext + " pts to " + rk.nextTierLabel + " · " + m.tagline)
    : ("Top tier reached · " + m.tagline);
  const pfTxt = b.profitFactor !== null ? (b.profitFactor >= 9.99 ? "∞" : b.profitFactor.toFixed(2)) : "—";
  const hrsTxt = b.inHoursPct !== null ? (b.inHoursPct + "% in-hours") : "Neutral baseline";
  document.getElementById("rmBody").innerHTML = ''
    + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:10px;background:var(--subtle-bg);margin-bottom:10px;">'
      + '<div style="display:flex;flex-direction:column;gap:4px;">'
        + '<div>' + renderPubRankPill(rk, false, false) + '</div>'
        + '<div style="font-size:11.5px;color:var(--muted);line-height:1.35;">' + nextLine + '</div>'
      + '</div>'
      + '<strong class="mono num" style="font-size:20px;letter-spacing:-.03em;flex-shrink:0;">' + heroScore + '</strong>'
    + '</div>'
    + '<div class="rk-bar-row">'
      + '<div class="rk-bar-top"><strong>Edge</strong><span class="mono">' + b.edge + ' / ' + b.edgeMax + '</span></div>'
      + '<div class="rk-bar-track"><div class="rk-bar-fill" style="width:' + Math.round((b.edge / b.edgeMax) * 100) + '%;"></div></div>'
      + '<div class="rk-bar-sub mono">PF ' + pfTxt + ' · Return ' + (b.returnPct >= 0 ? '+' : '') + b.returnPct.toFixed(2) + '%</div>'
    + '</div>'
    + '<div class="rk-bar-row">'
      + '<div class="rk-bar-top"><strong>Discipline</strong><span class="mono">' + b.discipline + ' / ' + b.disciplineMax + '</span></div>'
      + '<div class="rk-bar-track"><div class="rk-bar-fill" style="width:' + Math.round((b.discipline / b.disciplineMax) * 100) + '%;"></div></div>'
      + '<div class="rk-bar-sub mono">' + hrsTxt + ' · ' + b.cleanDaysPct + '% within daily max loss</div>'
    + '</div>'
    + '<div class="rk-bar-row">'
      + '<div class="rk-bar-top"><strong>Survival &amp; Sample</strong><span class="mono">' + b.survival + ' / ' + b.survivalMax + '</span></div>'
      + '<div class="rk-bar-track"><div class="rk-bar-fill" style="width:' + Math.round((b.survival / b.survivalMax) * 100) + '%;"></div></div>'
      + '<div class="rk-bar-sub mono">Max DD ' + b.maxDrawdownPct.toFixed(2) + '% · ' + b.tradingDays + ' trading days</div>'
    + '</div>'
    + renderPubCoachHtml(rk);
  document.getElementById("rankModal").classList.add("open");
}
function renderPubCoachHtml(rk) {
  const c = rk && rk.coach;
  if (!c) return "";
  const reasonsHtml = (c.reasons || []).map((r) => '<li><span class="rk-coach-dot">·</span><span>' + escHtml(r) + '</span></li>').join("");
  const nextLbl = rk.nextTierLabel ? ('Path to ' + escHtml(rk.nextTierLabel)) : 'Maintaining top tier';
  const improvHtml = (c.improvements || []).map((im) => '<li><span class="rk-coach-dot">→</span><span>' + escHtml(im) + '</span></li>').join("");
  return '<div class="rk-coach">'
    + '<div class="rk-coach-head">' + escHtml(c.headline) + '</div>'
    + (reasonsHtml ? '<div class="rk-coach-grp"><div class="rk-coach-lbl mono">Why this rank</div><ul class="rk-coach-list">' + reasonsHtml + '</ul></div>' : '')
    + (improvHtml ? '<div class="rk-coach-grp"><div class="rk-coach-lbl mono">' + nextLbl + '</div><ul class="rk-coach-list">' + improvHtml + '</ul></div>' : '')
    + '</div>';
}
function closeRankModal() {
  document.getElementById("rankModal").classList.remove("open");
}
function openPubAcctModal() {
  const m = document.getElementById("pubAcctModal");
  if (!m) return;
  _lastFocusEl = document.activeElement;
  m.classList.add("open");
  const tr = document.getElementById("pubAcctTrigger");
  if (tr) tr.setAttribute("aria-expanded", "true");
  const cur = m.querySelector("a.pub-acct-opt.on, button");
  if (cur && typeof cur.focus === "function") cur.focus();
}
function closePubAcctModal() {
  const m = document.getElementById("pubAcctModal");
  if (!m || !m.classList.contains("open")) return;
  m.classList.remove("open");
  const tr = document.getElementById("pubAcctTrigger");
  if (tr) tr.setAttribute("aria-expanded", "false");
  if (_lastFocusEl && typeof _lastFocusEl.focus === "function") { _lastFocusEl.focus(); _lastFocusEl = null; }
}
function copyPubPromoCode(btn) {
  const code = ${JSON.stringify(WOT_PROMO_CODE)};
  const orig = btn.textContent;
  const done = () => {
    btn.textContent = "Copied";
    btn.classList.add("ok");
    setTimeout(() => { btn.textContent = orig; btn.classList.remove("ok"); }, 1600);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).then(done).catch(() => {});
  }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeDayModal(); closeRankModal(); closePubAcctModal(); }
});

render();
setInterval(tickSession, 30000);
</script>
</body>
</html>`;
}

export function renderPnlGateHtml(
  shareId: string,
  reason: "view_once" | "members",
  title?: string | null
): string {
  const safeTitle = esc((title || "").trim() || "PnL Calendar");
  const isViewOnce = reason === "view_once";
  const badgeText = isViewOnce ? "1-View Preview Used" : "Members Only";
  const badgeCls = isViewOnce ? "amber" : "blue";
  const heading = isViewOnce
    ? "Sign in to view this calendar again"
    : "Sign in to view this PnL calendar";
  const desc = isViewOnce
    ? "The owner set this calendar to 1 guest view. Sign in with a free WallOfTrade account to continue viewing."
    : "This PnL calendar is shared with signed-in WallOfTrade members. Create or sign in to a free account to open it.";

  const nextUrl = encodeURIComponent(`/pnl/${shareId}`);
  const signinHref = `/signin?next=${nextUrl}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<meta name="robots" content="noindex,nofollow" />
<title>${safeTitle} · walloftrade</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<style>
${BASE_STYLES}
.gate-wrap{flex:1;display:flex;align-items:center;justify-content:center;padding:40px 12px}
.gate-card{width:100%;max-width:420px;background:#fff;border:1px solid var(--line-strong);border-radius:12px;padding:28px 22px;text-align:center}
.gate-card h2{margin:14px 0 8px;font-size:18px;font-weight:700;letter-spacing:-.02em}
.gate-card p{margin:0 0 20px;font-size:13.5px;line-height:1.55;color:var(--muted)}
.gate-cta{display:block;width:100%;padding:11px 14px;border-radius:10px;background:var(--ink);color:#fff;font-size:13.5px;font-weight:600;text-decoration:none}
@media(hover:hover){.gate-cta:hover{background:#27272a}}
</style>
</head>
<body>
<div class="page">
  <header class="topbar">
    <div class="brand-row">
      <a href="/" style="display:inline-flex;align-items:center;" aria-label="walloftrade">${BRAND_MARK_SVG}</a>
      <h1 class="page-title">${safeTitle}</h1>
    </div>
    <a class="top-link primary" href="${signinHref}">Sign in</a>
  </header>

  <main class="gate-wrap">
    <div class="gate-card">
      <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;background:var(--abg);border:1px solid var(--ab);font-size:13px;" title="${badgeText}" aria-label="${badgeText}">🔒</span>
      <h2>${heading}</h2>
      <p>${desc}</p>
      <a class="gate-cta" href="${signinHref}">Sign in / Create free account</a>
      <div style="margin-top:12px;font-size:11.5px;color:var(--faint);">Free WallOfTrade account · Read-only access</div>
    </div>
  </main>

  <footer class="foot">
    <nav class="foot-nav" aria-label="Footer">
      <a href="/">walloftrade.com</a>
      <a href="/ranks">Ranks</a>
      <a href="/promos">Promos</a>
      <a href="/methodology">Methodology</a>
    </nav>
  </footer>
</div>
</body>
</html>`;
}

export function renderPnlPrivateHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<meta name="robots" content="noindex,nofollow" />
<title>Private Calendar · walloftrade</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<style>
${BASE_STYLES}
.lock-wrap{flex:1;display:flex;align-items:center;justify-content:center;padding:40px 12px}
.lock-card{width:100%;max-width:400px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:28px 24px;text-align:center}
.lock-card h2{margin:14px 0 8px;font-size:18px;font-weight:700;letter-spacing:-.02em}
.lock-card p{margin:0 0 20px;font-size:13.5px;line-height:1.55;color:var(--muted)}
</style>
</head>
<body>
<div class="page">
  <header class="topbar">
    <div class="brand-row">
      <a href="/" style="display:inline-flex;align-items:center;" aria-label="walloftrade">${BRAND_MARK_SVG}</a>
      <h1 class="page-title">PnL Calendar</h1>
    </div>
    <a class="top-link" href="/signin">Sign in</a>
  </header>

  <main class="lock-wrap">
    <div class="lock-card">
      <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:999px;background:var(--subtle-bg);border:1px solid var(--line);font-size:13px;" title="Private" aria-label="Private">🔒</span>
      <h2>This PnL calendar is private</h2>
      <p>The owner has restricted access to this link. If you are the owner, sign in to view or change visibility in your journal.</p>
      <a class="top-link primary" style="display:block;padding:10px 14px;" href="/signin">Owner Sign in</a>
    </div>
  </main>

  <footer class="foot">
    <nav class="foot-nav" aria-label="Footer">
      <a href="/">walloftrade.com</a>
      <a href="/ranks">Ranks</a>
      <a href="/promos">Promos</a>
      <a href="/methodology">Methodology</a>
    </nav>
  </footer>
</div>
</body>
</html>`;
}
