import { JournalBootstrapDto } from "./journal";
import { getRankIconsJson, RANK_CSS } from "./ranks";
import { GITHUB_REPO_URL, GITHUB_STAR_BTN, WOT_PROMO_CODE } from "./ui";

function safeJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderAdminJournalHtml(
  initialData: JournalBootstrapDto,
  adminHandle: string,
  badgeLabel: "ADMIN" | "" = ""
): string {
  const bootJson = safeJson(initialData);
  const safeHandle = esc(adminHandle);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<meta name="robots" content="noindex,nofollow" />
<title>Journal · walloftrade</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<style>
:root{
  --bg:#fbfbfa;--surface:#ffffff;--soft:#f5f5f3;--soft-hover:#ecece9;--line:#efefed;--border:#e7e7e4;--ink:#191919;--muted:#5c5c5c;--subtle:#666666;
  --g:#047857;--g-dot:#10b981;--gbg:#f0fdf4;--gb:#d1fae5;--b:#2563eb;--b-dot:#3b82f6;--bbg:#eff6ff;--bb:#dbeafe;
  --a:#b45309;--a-dot:#f59e0b;--abg:#fffbeb;--ab:#fef3c7;--r:#dc2626;--r-dot:#ef4444;--rbg:#fef2f2;--rb:#fee2e2;
  --bs:#eff6ff;
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html{scroll-padding-top:64px}html,body{margin:0;padding:0;background:var(--bg);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Inter",sans-serif;-webkit-font-smoothing:antialiased}
.shell{max-width:440px;min-height:100vh;margin:0 auto;background:var(--surface);border-left:1px solid var(--line);border-right:1px solid var(--line);display:flex;flex-direction:column;position:relative}
.mono{font-family:ui-monospace,"SF Mono",Menlo,monospace}
.num{font-variant-numeric:tabular-nums;letter-spacing:-.035em}
.led{width:6px;height:6px;border-radius:50%;display:inline-block;flex-shrink:0}
.lg{background:var(--g-dot)}
.la{background:var(--a-dot)}
.lr{background:var(--r-dot)}
.lb{background:var(--b-dot)}
.ld{background:var(--ink)}
.st-icon{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:999px;font-size:11px;font-weight:700;line-height:1;flex-shrink:0}
.st-icon.green{background:var(--gbg);color:var(--g);border:1px solid var(--gb)}
.st-icon.blue{background:var(--bbg);color:#1d4ed8;border:1px solid var(--bb)}
.st-icon.amber{background:var(--abg);color:var(--a);border:1px solid var(--ab)}
.st-icon.red{background:var(--rbg);color:var(--r);border:1px solid var(--rb)}
.st-icon.dark{background:var(--soft);color:var(--muted);border:1px solid var(--border)}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
.pulse{animation:pulse 1.6s infinite}

.top{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.94);backdrop-filter:blur(12px);border-bottom:1px solid var(--line);padding:11px 16px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.brand{display:flex;align-items:center;gap:7px;font-weight:700;font-size:13.5px;color:var(--ink);text-decoration:none;letter-spacing:-.025em;min-width:0;flex-shrink:1;white-space:nowrap}
.brand-word{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.top-actions{display:flex;align-items:center;gap:5px;flex-shrink:0}
@media(max-width:360px){.top{padding:10px 12px}.brand-word{display:none}}
.pill{border:1px solid var(--ink);background:var(--ink);color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:8px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;font-family:inherit;text-decoration:none;transition:background .12s,border-color .12s,color .12s,box-shadow .12s}
@media(hover:hover){.pill:hover{background:#333333;border-color:#333333}}
.pill.outline{background:#fff;color:var(--ink);border:1px solid var(--border);box-shadow:0 1px 1px rgba(0,0,0,.03)}
@media(hover:hover){.pill.outline:hover{background:var(--soft);border-color:#d4d4d0}}
.pill.ghost{background:var(--soft);color:var(--ink);padding:5px 9px;border:1px solid var(--border)}
@media(hover:hover){.pill.ghost:hover{background:var(--soft-hover);border-color:#d4d4d0}}
.sess-card .pill.ghost{background:#fff;border-color:var(--border)}
@media(hover:hover){.sess-card .pill.ghost:hover{background:var(--soft-hover);border-color:#d4d4d0}}
button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,[role='button']:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
@media(pointer:coarse),(max-width:720px){input,select,textarea,.in,.rr-row input,.pnl-url-row .in,.mood-desc-em,.mood-desc-lb{font-size:16px!important}}
.fold{margin-top:10px;border-top:none;padding-top:0}
.fold-sum{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;font-size:11px;font-weight:600;color:var(--ink);letter-spacing:.03em;text-transform:uppercase;user-select:none;padding:7px 10px;border-radius:8px;background:var(--soft);border:1px solid var(--border);transition:background .12s,border-color .12s}
.fold-sum::-webkit-details-marker{display:none}
@media(hover:hover){.fold-sum:hover{background:var(--soft-hover);border-color:#d4d4d0}}
.fold-right{display:inline-flex;align-items:center;gap:6px;min-width:0}
.fold-summary{font-size:11px;font-weight:600;color:var(--muted);text-transform:none;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fold-chev{font-size:11px;transition:transform .15s ease;color:var(--ink);flex-shrink:0}
.fold[open] .fold-chev{transform:rotate(180deg)}
.fold .pipeline-wrap{margin-top:10px;border-top:none;padding-top:0}

.badge{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:6px;font-size:11px;font-weight:600;letter-spacing:.02em}
.badge.green{background:var(--gbg);color:var(--g);border:1px solid var(--gb)}
.badge.blue{background:var(--bbg);color:#1d4ed8;border:1px solid var(--bb)}
.badge.amber{background:var(--abg);color:var(--a);border:1px solid var(--ab)}
.badge.red{background:var(--rbg);color:var(--r);border:1px solid var(--rb)}
.badge.dark{background:var(--soft);color:var(--ink);border:1px solid var(--border)}

.main{padding:14px 20px 16px;flex:1;display:flex;flex-direction:column;gap:0}
.j-foot{position:relative;margin-top:auto;padding:92px 20px 54px;display:flex;flex-direction:column;align-items:center;text-align:center;font-size:11.5px;color:var(--muted);line-height:1.5;background:#ffffff;overflow:hidden}
.j-foot::before{content:"";position:absolute;left:0;right:0;bottom:0;width:100%;aspect-ratio:960/421;background:url('/assets/footer-nature.webp?v=2') center bottom/100% auto no-repeat;opacity:.58;-webkit-mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.5) 24%,#000 56%,#000 100%);mask-image:linear-gradient(180deg,transparent 0%,rgba(0,0,0,.5) 24%,#000 56%,#000 100%);pointer-events:none;z-index:0}
.j-foot>*{position:relative;z-index:1}
.foot-nav{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 14px;text-shadow:0 1px 8px rgba(255,255,255,.95),0 0 14px rgba(255,255,255,.9)}
.foot-nav a{color:var(--ink);font-weight:400;text-decoration:underline;text-decoration-color:rgba(25,25,25,.24);text-underline-offset:3px;transition:color .12s,text-decoration-color .12s}
@media(hover:hover){.foot-nav a:hover{text-decoration-color:var(--ink)}}
.foot-meta{margin-top:9px;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.foot-tz{font-size:11px;color:var(--muted);text-shadow:0 1px 8px rgba(255,255,255,.95),0 0 14px rgba(255,255,255,.9)}
.j-foot a.gh-star-btn{text-decoration:none}

.acct-hero{padding:2px 0 0;display:flex;flex-direction:column;gap:4px}
.acct-hero-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;min-width:0}
.acct-trigger{display:inline-flex;align-items:center;gap:6px;max-width:100%;min-width:0;margin:-4px -6px;padding:4px 6px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--ink);font:inherit;text-align:left;cursor:pointer;transition:background-color .12s ease,border-color .12s ease}
@media(hover:hover){.acct-trigger:hover{background:var(--soft);border-color:var(--line)}}
.acct-hero-title{font-size:16px;font-weight:700;letter-spacing:-.025em;line-height:1.25;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.acct-chev{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:6px;background:#fff;border:1px solid var(--border);color:var(--ink);font-size:11px;line-height:1;flex-shrink:0;transition:background-color .12s ease,border-color .12s ease}
@media(hover:hover){.acct-trigger:hover .acct-chev{background:var(--soft-hover);border-color:#d4d4d0}}
.acct-meta-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.acct-meta-left{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto;font-size:11.5px;color:var(--muted);line-height:1.2;overflow:hidden}
.acct-stage-txt{font-weight:600;color:var(--muted);white-space:nowrap;flex-shrink:0}
.acct-meta-sep{color:var(--border);font-size:11px;flex-shrink:0}
.acct-meta-actions{display:flex;align-items:center;gap:4px;flex-shrink:0}
.icon-btn{width:28px;height:28px;border-radius:7px;border:1px solid var(--border);background:#fff;color:var(--ink);font-size:13px;font-weight:600;cursor:pointer;display:grid;place-items:center;font-family:inherit;transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.icon-btn:hover{background:var(--soft);border-color:#d4d4d0}}

.sess-card{margin-top:12px;margin-bottom:4px;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:10px 12px;transition:background-color .15s ease,border-color .15s ease}
.sess-card.live{background:var(--gbg);border-color:var(--gb)}
.sess-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;min-width:0}
.utc5-hero{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}
.utc5-time-row{display:flex;align-items:baseline;gap:5px;line-height:1.15;min-width:0;flex-wrap:nowrap}
.sess-name{font-size:11.5px;font-weight:700;color:var(--ink);white-space:nowrap}
.sess-card.s-asia .sess-name{color:#4338ca}
.sess-card.s-london .sess-name{color:var(--a)}
.sess-card.s-ny .sess-name{color:#1d4ed8}
.utc5-clock{font-size:13px;font-weight:700;color:var(--ink);letter-spacing:-.02em;white-space:nowrap}
.utc5-sec{font-size:11px;font-weight:500;color:var(--subtle);margin-left:-4px;white-space:nowrap}
.utc5-tz{font-size:10.5px;font-weight:600;color:var(--subtle);white-space:nowrap}
.sess-meta-row{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--subtle);line-height:1.2;margin-bottom:8px}
.sess-meta-sep{color:var(--border);flex-shrink:0}
.sess-actions{display:flex;align-items:center;gap:4px;flex-shrink:0}
.sess-strip{margin-bottom:0}
.sess-track-shell{position:relative;display:flex;flex-direction:column;gap:3px}
.sess-segs{position:relative;display:flex;gap:3px;width:100%;height:5px}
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
.sess-rule-rail{position:relative;width:100%;height:3px;border-radius:2px;background:#e9e9e5}
.rule-band{position:absolute;top:0;bottom:0;border-radius:2px;background:#6ee7b7;border:none;padding:0;z-index:2;transition:background-color .15s ease;cursor:pointer}
.rule-band::after{content:"";position:absolute;inset:-6px 0}
@media(hover:hover){.rule-band:hover{background:#34d399}}
.rule-band.active{background:#059669}
.sess-now-tick{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--ink);border-radius:2px;z-index:4;pointer-events:none;transform:translateX(-50%)}
.sess-card.s-asia .sess-now-tick{background:#4f46e5}
.sess-card.s-london .sess-now-tick{background:#b45309}
.sess-card.s-ny .sess-now-tick{background:#2563eb}
.sess-card.live .sess-now-tick{background:#047857}
.sess-seg-labels{display:flex;gap:3px;width:100%;margin-top:6px}
.sess-seg-lbl{display:flex;align-items:baseline;justify-content:flex-start;gap:3px;min-width:0;font-size:10.5px;color:var(--subtle);line-height:1.2;transition:color .15s ease}
.sess-seg-lbl .sn{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sess-seg-lbl .st{font-size:10px;color:var(--subtle);white-space:nowrap;opacity:.7}
.sess-seg-lbl.active{color:var(--ink)}
.sess-seg-lbl.active .sn{font-weight:700}
.sess-card.s-asia .sess-seg-lbl.active .sn{color:#4338ca}
.sess-card.s-london .sess-seg-lbl.active .sn{color:var(--a)}
.sess-card.s-ny .sess-seg-lbl.active .sn{color:#1d4ed8}
.sess-seg-lbl.active .st{color:var(--muted);opacity:1}
.sess-foot{display:flex;flex-direction:column;gap:8px;margin-top:9px;padding-top:9px;border-top:1px solid var(--border)}
.sess-foot-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.rule-status{display:flex;flex-direction:column;gap:2px;min-width:0}
.rule-line{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rule-sub{font-size:11px;color:var(--muted)}
.btn-start{border:none;background:var(--ink);color:#fff;font-size:12px;font-weight:600;padding:8px 14px;border-radius:9px;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:5px;flex-shrink:0;transition:background .12s}
@media(hover:hover){.btn-start:hover{background:#333333}}
.btn-start.off-hours{background:var(--abg);color:var(--a);border:1px solid var(--ab)}
@media(hover:hover){.btn-start.off-hours:hover{background:#fef3c7}}
.btn-stop{border:none;background:var(--r);color:#fff;font-size:12px;font-weight:600;padding:8px 14px;border-radius:9px;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:5px;flex-shrink:0;transition:background .12s}
@media(hover:hover){.btn-stop:hover{background:#b91c1c}}
.preset-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:10px}
.preset-btn{border:1px solid var(--border);background:#fff;border-radius:9px;padding:8px 8px;cursor:pointer;font-family:inherit;text-align:left;display:flex;flex-direction:column;gap:2px;transition:background .12s,border-color .12s}
@media(hover:hover){.preset-btn:hover{background:var(--soft);border-color:#d4d4d0}}

.mood-trail{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding:2px 1px}
.mood-trail::-webkit-scrollbar{display:none}
.m-chip{flex-shrink:0;display:inline-flex;align-items:center;gap:3px;padding:3px 4px 3px 8px;border-radius:999px;border:1px solid var(--line);background:var(--soft);font-size:11px;cursor:pointer;font-family:inherit;color:var(--ink);transition:border-color .12s,background .12s;user-select:none}
@media(hover:hover){.m-chip:hover{background:var(--soft-hover)}}
.m-chip.latest{border-color:var(--border);background:#fff;font-weight:600}
.m-chip.editing{border-color:var(--ink);background:var(--ink);color:#fff;font-weight:600}
.m-chip .mt{font-size:11px;color:var(--muted)}
.m-chip.editing .mt{color:#d4d4d8}
.m-del{width:22px;height:22px;border-radius:50%;border:none;background:transparent;color:var(--subtle);font-size:11px;line-height:1;display:inline-grid;place-items:center;cursor:pointer;padding:0;margin-left:1px;font-family:inherit;transition:background .12s,color .12s}
@media(hover:hover){.m-del:hover{background:var(--rb);color:var(--r)}}
.m-chip.editing .m-del{background:rgba(255,255,255,.16);color:#fca5a5}
.m-arrow{flex-shrink:0;font-size:11px;color:var(--subtle)}

.live-mood-bar{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;padding-top:2px}
.live-mood-bar.editing .lm-btn{border-style:dashed;border-color:var(--muted)}
.lm-btn{border:1px solid transparent;background:var(--soft);border-radius:9px;padding:7px 2px;cursor:pointer;display:grid;place-items:center;font-family:inherit;transition:transform .08s,background .12s,border-color .12s}
@media(hover:hover){.lm-btn:hover{background:var(--soft-hover)}}
.lm-btn:active{transform:scale(.95)}
.lm-btn.custom-slot{border:1px dashed var(--border);background:transparent}
.lm-btn .em{font-size:17px;line-height:1}
.lm-btn.on{background:var(--ink);border-color:var(--ink);border-style:solid !important}
.mood-desc-bar{display:flex;align-items:center;justify-content:center;min-height:28px;margin-top:5px;margin-bottom:8px}
.mood-desc-txt{font-size:11px;font-weight:600;color:var(--muted);text-align:center}
.mood-desc-edit{display:inline-flex;align-items:center;justify-content:center;gap:5px}
.mood-desc-em{width:34px;height:26px;border:1px solid transparent;border-radius:7px;text-align:center;font-size:14px;background:var(--soft);color:var(--ink);font-family:inherit;padding:0}
.mood-desc-lb{width:146px;height:26px;border:1px solid transparent;border-radius:7px;text-align:center;font-size:11px;font-weight:600;background:var(--soft);color:var(--ink);font-family:inherit;padding:0 8px}
.mood-desc-em:focus,.mood-desc-lb:focus{background:#fff;border-color:var(--ink)}
.mood-desc-ok{height:26px;padding:0 9px;border:none;border-radius:7px;background:var(--ink);color:#fff;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit}

.hero{background:transparent;border:none;border-bottom:1px solid var(--line);border-radius:0;padding:12px 0 10px}
.hero-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.hero .fold{margin-top:8px;padding-top:7px}
.pipeline-wrap{background:transparent;border:none;border-top:1px solid var(--line);border-radius:0;padding:12px 0 0;margin-top:14px;margin-bottom:0}
.pipeline-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.pipe-all-btn{border:1px solid var(--border);background:#fff;color:var(--ink);font-size:11px;font-weight:600;padding:4px 9px;border-radius:7px;cursor:pointer;font-family:inherit;transition:background-color .12s ease,border-color .12s ease,color .12s ease}
@media(hover:hover){.pipe-all-btn:hover:not(.on){background:var(--soft);border-color:#d4d4d0}}
.pipe-all-btn.on{background:var(--ink);border-color:var(--ink);color:#fff}
.pipe-rail{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start}
.pipe-track-bg{position:absolute;top:10px;left:16.66%;right:16.66%;height:2px;background:var(--line);border-radius:99px;z-index:1}
.pipe-track-fill{position:absolute;top:10px;left:16.66%;height:2px;border-radius:99px;z-index:2;transition:width .25s ease}
.pipe-node{position:relative;z-index:3;border:none;background:transparent;padding:0 3px;cursor:pointer;display:flex;flex-direction:column;align-items:center;text-align:center;font-family:inherit}
.p-dot{width:20px;height:20px;border-radius:50%;background:#fff;border:1.5px solid var(--border);display:grid;place-items:center;font-size:11px;font-weight:700;color:var(--subtle);margin-bottom:5px;transition:background-color .15s ease,border-color .15s ease,color .15s ease,transform .15s ease}
.pipe-node.done .p-dot{background:var(--g-dot);border-color:var(--g-dot);color:#fff}
.pipe-node.active-eval .p-dot{background:var(--bbg);border-color:var(--b-dot);color:#1d4ed8}
.pipe-node.active-funded .p-dot{background:var(--gbg);border-color:var(--g-dot);color:var(--g)}
.pipe-node.active-live .p-dot{background:var(--soft);border-color:var(--ink);color:var(--ink)}
.pipe-node.selected .p-dot{transform:scale(1.06)}
.p-card{width:100%;padding:6px 4px;border-radius:8px;border:1px solid transparent;transition:background-color .12s ease,border-color .12s ease}
.pipe-node.selected .p-card{background:var(--soft);border-color:var(--border)}
.pipe-node.all-hi .p-card{background:transparent;border-color:var(--line)}
.p-lbl{font-size:11px;font-weight:600;letter-spacing:.03em;color:var(--muted)}
.pipe-node.selected .p-lbl{color:var(--ink)}
.p-pnl{font-size:12px;font-weight:700;margin-top:2px;line-height:1.15}
.p-sub{font-size:11px;color:var(--subtle);margin-top:2px}
.stage-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-bottom:10px;background:var(--soft);padding:3px;border-radius:9px}
.stage-seg.four{grid-template-columns:repeat(4,minmax(0,1fr))}
.stage-seg button{border:none;background:transparent;color:var(--muted);border-radius:7px;padding:7px 4px;font-size:11.5px;font-weight:600;cursor:pointer;font-family:inherit;transition:background .12s,color .12s}
.stage-seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;background:var(--soft);padding:3px;border-radius:9px;margin-bottom:10px}
.seg button{border:none;background:transparent;color:var(--muted);border-radius:7px;padding:7px 8px;font-size:11.5px;font-weight:600;cursor:pointer;font-family:inherit;transition:background .12s,color .12s}
.seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.size-presets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-bottom:6px}
.size-chip{border:1px solid var(--border);background:var(--soft);color:var(--ink);border-radius:8px;padding:6px 4px;font-size:11.5px;font-weight:600;cursor:pointer;font-family:inherit;transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.size-chip:hover{background:var(--soft-hover)}}
.size-chip.on{background:var(--ink);border-color:var(--ink);color:#fff}
.danger-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 12px;border:1px solid var(--line);border-radius:10px;background:#fff;margin-bottom:7px}
.danger-row.armed{border-color:var(--r);background:var(--rbg)}
.btn-del{border:1px solid var(--rb);background:#fff;color:var(--r);font-size:11px;font-weight:600;padding:6px 10px;border-radius:8px;cursor:pointer;font-family:inherit;white-space:nowrap;flex-shrink:0}
.btn-del.armed{background:var(--r);border-color:var(--r);color:#fff}
.btn-del:disabled{opacity:.4;cursor:not-allowed}
.m-nav{display:flex;align-items:center;gap:4px}
.m-btn{width:32px;height:32px;border-radius:8px;border:1px solid var(--border);background:#fff;color:var(--ink);font-size:15px;font-weight:600;cursor:pointer;display:grid;place-items:center;font-family:inherit;transition:background .12s,border-color .12s}
@media(hover:hover){.m-btn:hover{background:var(--soft);border-color:#d4d4d0}}
.m-lbl{font-size:13px;font-weight:600;letter-spacing:-.01em;min-width:106px;text-align:center}
.today-btn{border:1px solid var(--border);background:#fff;color:var(--ink);font-size:11px;font-weight:600;min-height:32px;padding:0 9px;border-radius:8px;cursor:pointer;font-family:inherit;margin-left:2px;transition:background .12s,border-color .12s}
@media(hover:hover){.today-btn:hover{background:var(--soft);border-color:#d4d4d0}}
.hero-mid{display:flex;align-items:center;justify-content:space-between;gap:12px}
.hero-kpi{min-width:0;flex:1}
.hero-val-row{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}
.hero-pnl{font-size:24px;font-weight:700;line-height:1.1;letter-spacing:-0.025em;color:var(--ink)}
.hero-goal{font-size:12px;font-weight:500;color:var(--subtle);line-height:1.2}
.hero-meta-row{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:11px;line-height:1.25;color:var(--muted);flex-wrap:wrap}
.hero-stage-tag{display:inline-flex;align-items:center;gap:4px;font-weight:600;color:var(--ink);white-space:nowrap}
.hero-stage-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0}
.hero-pct{font-weight:700;color:var(--ink);white-space:nowrap}
.hero-sep{color:var(--border);user-select:none}
.spark-wrap{width:88px;height:30px;flex-shrink:0;display:flex;align-items:center}
.ts-svg{width:88px;height:30px;display:block;overflow:visible}
.goal-bar-wrap{margin-top:8px}
.goal-track{width:100%;height:4px;border-radius:99px;background:var(--soft);overflow:hidden}
.goal-fill{height:100%;width:0%;border-radius:99px;transition:width .2s ease,background-color .2s ease}
.ts-head{display:flex;align-items:center;justify-content:space-between;margin-top:6px;font-size:10.5px;color:var(--muted);gap:8px}
.ts-head:empty{display:none}
.ts-legend{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
.ts-dot{width:5px;height:5px;border-radius:50%;display:inline-block;margin-right:3px;vertical-align:middle}
.ts-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;color:var(--subtle);margin-top:5px;line-height:1.25}
.today-box{margin-top:8px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--soft);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:0}
.today-box.single{grid-template-columns:minmax(0,1fr)}
.today-box.hit,.today-box.cap{background:var(--soft);border-color:var(--line)}
.tb-cell{min-width:0;padding-right:10px}
.today-box.single .tb-cell{padding-right:0}
.tb-cell.dd{padding-right:0;padding-left:10px;border-left:1px solid var(--border)}
.tb-top{display:flex;align-items:baseline;justify-content:space-between;gap:6px}
.stat-k{font-size:11px;font-weight:500;color:var(--subtle);line-height:1.2;white-space:nowrap}
.stat-v{font-size:13.5px;font-weight:700;color:var(--ink);line-height:1.2;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.stat-s{font-size:10.5px;color:var(--muted);margin-top:2px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tb-cell.dd .stat-s{text-align:right}
.cap-pill{display:inline-flex;align-items:center;gap:4px;margin-top:4px;padding:2px 7px;border-radius:6px;border:none;background:var(--soft);font-size:11px;font-weight:600;color:var(--muted)}
.st-pip{width:6px;height:6px;border-radius:50%;display:inline-block}

.cal-card{background:transparent;border:none;border-radius:0;padding:16px 0 8px}
.cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap}
.cal-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding:0 2px}
.mini-seg{display:inline-flex;background:var(--soft);padding:2px;border-radius:7px;gap:2px}
.mini-seg button{border:none;background:transparent;padding:3px 8px;border-radius:5px;font-size:11px;font-weight:600;color:var(--muted);cursor:pointer;font-family:inherit}
.mini-seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.cal-dow,.cal-row{display:grid;gap:4px;align-items:stretch}
.cal-dow.d5,.cal-row.d5{grid-template-columns:repeat(5,minmax(0,1fr)) 52px}
.cal-dow.d7,.cal-row.d7{grid-template-columns:repeat(7,minmax(0,1fr)) 46px}
.cal-dow{margin-bottom:5px;text-align:center}
.cal-dow span{font-size:11px;font-weight:600;color:var(--subtle);letter-spacing:.03em}
.cal-dow span.wk-h{color:var(--ink)}
.cal-rows{display:flex;flex-direction:column;gap:4px}

.day-cell{min-height:49px;border-radius:8px;border:1px solid transparent;background:var(--soft);padding:4px 3px;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer;min-width:0;transition:border-color .12s,background .12s}
@media(hover:hover){.day-cell:hover{border-color:var(--border);background:var(--soft-hover)}}
.day-cell.empty{background:transparent;border-color:transparent;cursor:default}
@media(hover:hover){.day-cell.empty:hover{background:transparent;border-color:transparent}}
.day-cell.win{background:var(--gbg);border-color:var(--gb)}
.day-cell.loss{background:var(--rbg);border-color:var(--rb)}
.day-cell.pending{background:var(--soft);border-color:var(--border)}
.day-cell.breach{border:1.5px dashed #d97706 !important}
.day-cell.today{box-shadow:inset 0 0 0 1.5px var(--ink)}
.day-num{font-size:11px;font-weight:600;color:var(--muted);line-height:1;display:flex;align-items:center;justify-content:space-between;padding:0 1px}
.day-pnl{font-size:11px;font-weight:700;line-height:1.1;letter-spacing:-.04em;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.day-t{font-size:11px;color:var(--muted);text-align:center;line-height:1.1}
.b-dot{background:var(--a);color:#fff;font-size:11px;font-weight:800;width:12px;height:12px;border-radius:50%;display:inline-grid;place-items:center}

.wk-cell{min-height:49px;border-radius:8px;border:1px solid var(--line);background:#fff;padding:4px 3px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;cursor:pointer;min-width:0}
.wk-cell.hit{background:var(--gbg);border-color:var(--gb)}
.wk-cell.neg{background:var(--rbg);border-color:var(--rb)}
.wk-bar{width:100%;height:3px;border-radius:99px;background:var(--line);overflow:hidden}
.wk-bar>i{display:block;height:100%;border-radius:99px}
.cal-legend{display:flex;justify-content:center;gap:14px;margin-top:8px;padding-top:7px;border-top:1px solid var(--line);font-size:11px;color:var(--muted)}

.audit-bar-wrap{padding:11px 12px;border-radius:10px;background:var(--soft);border:1px solid transparent;margin-bottom:10px}
.audit-track{position:relative;height:18px;border-radius:99px;background:var(--border);margin:8px 0 4px}
.audit-sess{position:absolute;top:2px;bottom:2px;border-radius:99px;background:var(--g-dot);opacity:.85}
.audit-pin{position:absolute;top:50%;transform:translate(-50%,-50%);width:14px;height:14px;border-radius:50%;border:2px solid #fff;display:grid;place-items:center;font-size:11px;font-weight:800;color:#fff;z-index:3}
.audit-pin.ok{background:var(--g)}
.audit-pin.bad{background:var(--a)}
.audit-moods-row{position:relative;height:20px;margin-bottom:4px}
.audit-m-pin{position:absolute;top:0;transform:translateX(-50%);font-size:13px;line-height:1;background:none;border:none;padding:2px;cursor:pointer;transition:transform .1s}
@media(hover:hover){.audit-m-pin:hover{transform:translateX(-50%) scale(1.22)}}

.mood-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;margin-bottom:2px}
.mood-btn{border:1px solid transparent;background:var(--soft);border-radius:9px;padding:8px 2px;cursor:pointer;display:grid;place-items:center;font-family:inherit;color:var(--ink);transition:transform .08s,border-color .12s,background .12s}
@media(hover:hover){.mood-btn:hover{background:var(--soft-hover)}}
.mood-btn:active{transform:scale(.95)}
.mood-btn.custom-slot{border:1px dashed var(--border);background:transparent}
.mood-btn span.em{font-size:18px;line-height:1}
.mood-btn.on{border-color:var(--ink);background:var(--ink);color:#fff;border-style:solid !important}

.row-pill{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border:1px solid transparent;border-radius:10px;background:var(--soft);margin-bottom:6px;font-size:12px}
.row-pill.bad{border-color:var(--ab);background:var(--abg)}
.dropzone{border:1.5px dashed var(--border);border-radius:10px;padding:18px 12px;text-align:center;background:var(--soft);cursor:pointer;display:block;margin-bottom:10px;transition:border-color .12s,background .12s}
@media(hover:hover){.dropzone:hover{border-color:var(--ink);background:#fff}}
.in{width:100%;min-height:38px;border:1px solid var(--border);border-radius:9px;padding:7px 11px;font-size:13px;background:#fff;font-family:inherit;color:var(--ink);transition:background .12s,border-color .12s}
.in:focus{background:#fff;border-color:var(--ink);outline:none}
.cta{width:100%;min-height:42px;border:1px solid var(--ink);border-radius:10px;background:var(--ink);color:#fff;font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;font-family:inherit;transition:background .12s,border-color .12s}
@media(hover:hover){.cta:hover:not(:disabled){background:#333333;border-color:#333333}}
.cta:disabled{opacity:.45;cursor:not-allowed}
.cta.red{background:var(--r);border-color:var(--r)}
@media(hover:hover){.cta.red:hover:not(:disabled){background:#b91c1c;border-color:#b91c1c}}
.cta.sec{background:#fff;color:var(--ink);border:1px solid var(--border);box-shadow:0 1px 1px rgba(0,0,0,.03)}
@media(hover:hover){.cta.sec:hover:not(:disabled){background:var(--soft);border-color:#d4d4d0}}
.firm-group{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff;margin-bottom:8px}
.firm-head{padding:7px 11px;background:var(--soft);border-bottom:1px solid var(--line);font-size:11px;font-weight:600;color:var(--muted);display:flex;justify-content:space-between}
.acct-opt{display:flex;align-items:center;justify-content:space-between;padding:10px 11px;border:none;border-bottom:1px solid var(--line);background:#fff;cursor:pointer;transition:background .12s}
@media(hover:hover){.acct-opt:hover{background:var(--soft)}}
.acct-opt:last-child{border-bottom:none}
.acct-opt.active{background:var(--gbg)}
.sheet-bg{position:fixed;inset:0;background:rgba(25,25,25,.28);backdrop-filter:blur(4px);display:none;align-items:flex-end;justify-content:center;z-index:40}
.sheet-bg.open{display:flex}
.sheet{width:100%;max-width:440px;background:#fff;border-radius:20px 20px 0 0;padding:18px 20px 26px;max-height:88vh;overflow-y:auto;overscroll-behavior:contain;box-shadow:0 -12px 36px rgba(0,0,0,.1)}
.toast{position:fixed;top:60px;left:50%;transform:translateX(-50%);background:var(--ink);color:#fff;padding:7px 14px;border-radius:8px;font-size:11.5px;font-weight:600;z-index:60;display:none;box-shadow:0 8px 24px rgba(0,0,0,.14);white-space:nowrap}
@keyframes hrPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.2);opacity:.72}}
.hr-pill{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:7px;font-size:11px;font-weight:600;border:1px solid var(--border);background:#fff;color:var(--ink);cursor:pointer;line-height:1.2;transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.hr-pill:hover{background:var(--soft-hover);border-color:#d4d4d0}}
.hr-pill.on{background:var(--gbg);border-color:var(--gb);color:var(--g)}
.hr-pill.high{background:var(--abg);border-color:var(--ab);color:var(--a)}
.hr-pill.spike{background:var(--rbg);border-color:var(--rb);color:var(--r)}
.hr-dot{display:inline-block;animation:hrPulse 1s ease-in-out infinite}
.pop-pill{display:inline-flex;align-items:center;justify-content:center;gap:3px;padding:4px 7px;border-radius:7px;font-size:11px;font-weight:600;border:1px solid var(--border);background:#fff;color:var(--ink);cursor:pointer;line-height:1.2;transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.pop-pill:hover{background:var(--soft-hover);border-color:#d4d4d0}}
.pop-pill.on{background:var(--ink);border-color:var(--ink);color:#fff}
.m-bpm{font-size:11px;font-weight:600;color:var(--g);margin-left:1px}
.m-bpm.high{color:var(--a)}
.m-bpm.spike{color:var(--r)}
.hr-live-tag{display:inline-flex;align-items:center;gap:3px;font-size:11px;font-weight:600;padding:2px 6px;border-radius:6px;background:var(--gbg);border:1px solid var(--gb);color:var(--g)}
.hr-live-tag.high{background:var(--abg);border-color:var(--ab);color:var(--a)}
.hr-live-tag.spike{background:var(--rbg);border-color:var(--rb);color:var(--r)}
.share-lock-box{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:10px;border:1px dashed var(--bb);background:var(--bs);margin-bottom:10px}
.sess-share-btn{display:inline-flex;align-items:center;gap:3px;padding:3px 8px;border-radius:6px;font-size:11px;font-weight:600;border:1px solid var(--border);background:#fff;color:var(--ink);cursor:pointer}
@media(hover:hover){.sess-share-btn:hover:not(:disabled){background:var(--soft)}}
.sess-share-btn:disabled{opacity:.5;cursor:not-allowed;color:var(--muted);background:var(--soft)}
.share-canvas-wrap{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:10px;margin:10px 0;display:flex;justify-content:center;align-items:center}
.share-canvas-wrap canvas{max-width:100%;max-height:360px;width:auto;height:auto;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.08);display:block}
.rr-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 11px;border-radius:9px;background:var(--soft);border:1px solid transparent;margin-bottom:8px}
.rr-row input{width:92px;padding:5px 8px;border:1px solid var(--border);border-radius:7px;font-size:12px;font-weight:600;text-align:right;background:#fff;color:var(--ink)}
.pnl-sec{margin-bottom:14px}
.pnl-lbl{display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);margin-bottom:6px}
.pnl-url-row{display:flex;gap:6px;align-items:center}
.pnl-url-row .in{flex:1;min-width:0;font-size:11.5px;background:var(--soft);box-sizing:border-box}
.pnl-vis-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:7px}
.pnl-vis-btn{text-align:left;padding:10px 11px;border-radius:9px;cursor:pointer;border:1px solid var(--border);background:#fff;color:var(--ink);font-family:inherit;transition:border-color .12s,background .12s}
@media(hover:hover){.pnl-vis-btn:hover:not(.on){background:var(--soft);border-color:#d4d4d0}}
.pnl-vis-btn.on{border-color:var(--ink);background:var(--ink);color:#fff}
.pnl-vis-btn .pv-t{font-size:12px;font-weight:600;line-height:1.2}
.pnl-vis-btn .pv-d{font-size:11px;color:var(--muted);margin-top:3px;line-height:1.25}
.pnl-vis-btn.on .pv-d{color:rgba(255,255,255,.72)}
.pnl-acct-list{display:flex;flex-direction:column;gap:6px}
.pnl-acct-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border:1px solid var(--border);border-radius:9px;background:#fff;cursor:pointer;transition:border-color .12s,background .12s}
@media(hover:hover){.pnl-acct-row:hover:not(.on){background:var(--soft);border-color:#d4d4d0}}
.pnl-acct-row.on{border-color:var(--gb);background:var(--gbg)}
.pnl-acct-row input[type=checkbox]{width:16px;height:16px;accent-color:var(--g);flex-shrink:0;cursor:pointer;margin:0}
.pnl-stage-row{display:flex;flex-wrap:wrap;gap:6px}
.pnl-stage-pill{border:1px solid var(--border);background:#fff;color:var(--ink);border-radius:7px;padding:5px 10px;font-size:11.5px;font-weight:600;cursor:pointer;font-family:inherit;transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.pnl-stage-pill:hover:not(.on){background:var(--soft);border-color:#d4d4d0}}
.pnl-stage-pill.on{background:var(--ink);border-color:var(--ink);color:#fff}
.onboard-card{background:var(--soft);border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:12px}
.onboard-head{margin-bottom:10px}
.onboard-title{font-size:14px;font-weight:700;color:var(--ink);letter-spacing:-.01em}
.onboard-sub{font-size:12px;color:var(--muted);line-height:1.4;margin-top:3px}
.onboard-list{display:flex;flex-direction:column;gap:8px}
.onboard-row{width:100%;min-height:48px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--ink);text-align:left;font-family:inherit;cursor:pointer;transition:border-color .12s,background .12s}
@media(hover:hover){.onboard-row:hover{border-color:#d4d4cf;background:#fcfcfb}}
.onboard-row:focus-visible,.sync-tab:focus-visible,.code-copy-btn:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.onboard-row-body{min-width:0;flex:1}
.onboard-row-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.onboard-row-title{font-size:13px;font-weight:600;color:var(--ink)}
.onboard-badge{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:600;background:var(--gbg);color:var(--g);border:1px solid var(--gb);white-space:nowrap}
.onboard-row-desc{font-size:11.5px;color:var(--muted);line-height:1.35;margin-top:2px}
.onboard-chev{font-size:14px;color:var(--subtle);flex-shrink:0}
.onboard-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid var(--border);font-size:11.5px;color:var(--muted)}
.sync-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:var(--soft);border:1px solid var(--border);border-radius:10px;padding:3px;margin-bottom:12px}
.sync-tab{min-height:34px;border:none;border-radius:7px;background:transparent;color:var(--muted);font-size:12px;font-weight:600;font-family:inherit;cursor:pointer;transition:background .12s,color .12s}
@media(hover:hover){.sync-tab:hover:not(.on){color:var(--ink)}}
.sync-tab.on{background:var(--surface);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.sync-lead{font-size:12px;color:var(--muted);line-height:1.45;margin-bottom:12px}
.step-list{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}
.step-row{display:flex;align-items:flex-start;gap:10px;padding:9px 11px;border-radius:10px;background:var(--soft);border:1px solid var(--line)}
.step-num{width:22px;height:22px;border-radius:999px;background:var(--surface);border:1px solid var(--border);display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:var(--ink);flex-shrink:0;margin-top:1px}
.step-body{min-width:0;flex:1;font-size:12px;line-height:1.4;color:var(--muted)}
.step-body strong{color:var(--ink);font-weight:600}
.step-body code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;background:var(--surface);border:1px solid var(--border);border-radius:5px;padding:1px 4px;color:var(--ink)}
.sync-key-card{border:1px solid var(--border);border-radius:10px;padding:10px 11px;background:var(--surface);margin-bottom:10px}
.sync-key-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sync-key-reveal{display:none;background:var(--gbg);border:1px solid var(--gb);border-radius:8px;padding:8px 9px;margin-top:8px}
.code-box{position:relative;background:var(--soft);border:1px solid var(--border);border-radius:10px;padding:10px 11px;margin-bottom:10px}
.code-box pre{margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:1.45;color:var(--ink);overflow-x:auto;white-space:pre}
.code-box-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.code-copy-btn{border:1px solid var(--border);background:var(--surface);color:var(--ink);border-radius:6px;padding:3px 8px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap}
@media(hover:hover){.code-copy-btn:hover{background:var(--soft-hover)}}
.sync-note{font-size:11.5px;color:var(--muted);line-height:1.4}
.sync-note button{background:none;border:none;padding:0;color:var(--ink);font-weight:600;text-decoration:underline;text-underline-offset:2px;cursor:pointer;font-family:inherit;font-size:inherit}
.gh-star-btn{border:1px solid var(--border);background:rgba(255,255,255,.88);backdrop-filter:blur(6px);color:var(--ink);font-size:11px;font-weight:500;padding:5px 10px;border-radius:8px;display:inline-flex;align-items:center;gap:5px;font-family:inherit;text-decoration:none;white-space:nowrap;flex-shrink:0;transition:background .12s,border-color .12s}
@media(hover:hover){.gh-star-btn:hover{background:#ffffff;border-color:#d4d4d0;text-decoration:none}.gh-star-btn:hover .gh-star-ico{color:#d97706}}
.gh-star-btn:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.gh-star-ico{color:var(--subtle);transition:color .12s}
.promo-hook{margin-top:16px;padding:10px 12px;border-radius:12px;background:var(--soft);border:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px}
.promo-hook-l{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto}
.promo-code-tag{display:inline-flex;align-items:center;justify-content:center;padding:4px 8px;border-radius:7px;background:#fff;border:1px solid var(--border);font-size:11.5px;font-weight:700;color:var(--ink);letter-spacing:.05em;flex-shrink:0}
.promo-hook-copy{min-width:0;display:flex;flex-direction:column;gap:1px}
.promo-hook-h{font-size:12px;font-weight:600;color:var(--ink);line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.promo-hook-off{font-size:11px;font-weight:600;color:var(--g);line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.promo-hook-r{display:flex;align-items:center;gap:5px;flex-shrink:0}
.promo-btn{display:inline-flex;align-items:center;justify-content:center;min-height:30px;border:1px solid var(--border);background:#fff;color:var(--ink);border-radius:7px;padding:0 9px;font-size:11px;font-weight:600;cursor:pointer;text-decoration:none;font-family:inherit;white-space:nowrap;box-shadow:0 1px 1px rgba(0,0,0,.03);transition:background-color .12s ease,border-color .12s ease,color .12s ease}
@media(hover:hover){.promo-btn:hover{background:var(--soft-hover);border-color:#d4d4d0}}
.promo-btn.ok{background:var(--gbg);border-color:var(--gb);color:var(--g)}
.trade-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 6px;font-size:11px;font-weight:700;letter-spacing:.04em;color:var(--muted)}
.trade-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;min-height:46px;border:1px solid var(--line);border-radius:10px;background:var(--surface);margin-bottom:6px;transition:border-color .12s,background .12s}
.trade-row.bad{border-color:var(--ab);background:var(--abg)}
.trade-row.armed{border-color:var(--r);background:var(--rbg)}
.trade-main{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.trade-top{display:flex;align-items:center;gap:5px;min-width:0}
.trade-sym{font-size:12.5px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.trade-meta{font-size:11px;color:var(--muted);display:flex;align-items:center;gap:5px;flex-wrap:wrap;line-height:1.25}
.trade-right{display:flex;align-items:center;gap:5px;flex-shrink:0}
.trade-pnl{font-size:12.5px;font-weight:700;white-space:nowrap}
.trade-act-btn{min-height:30px;padding:0 8px;border-radius:7px;border:1px solid var(--border);background:var(--surface);color:var(--ink);font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap;flex-shrink:0;transition:background .12s,border-color .12s,color .12s}
@media(hover:hover){.trade-act-btn:hover{background:var(--soft)}}
.trade-act-btn.del{color:var(--r);border-color:var(--rb);min-width:30px;padding:0 7px}
@media(hover:hover){.trade-act-btn.del:hover{background:var(--rbg)}}
.trade-act-btn.del.armed{background:var(--r);border-color:var(--r);color:#fff;padding:0 9px}
.trade-act-btn:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.trade-field-lbl{font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.03em;margin-bottom:4px;display:block}
${RANK_CSS}
</style>
</head>
<body>
<div class="toast" id="toast" role="status" aria-live="polite" aria-atomic="true"></div>

<div class="shell">
  <header class="top">
    <a class="brand" href="/@${safeHandle}" title="View public wall @${safeHandle}">
      <svg width="20" height="20" viewBox="0 0 64 64" style="border-radius:6px;flex-shrink:0;" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#0a0a0b"/>
        <rect x="12" y="31" width="8" height="8" fill="#ffffff"/>
        <rect x="20" y="39" width="8" height="8" fill="#ffffff"/>
        <rect x="28" y="25" width="8" height="14" fill="#ffffff"/>
        <rect x="36" y="39" width="8" height="8" fill="#ffffff"/>
        <rect x="44" y="17" width="8" height="22" fill="#ffffff"/>
      </svg>
      <span class="brand-word">walloftrade</span>
    </a>
    <div class="top-actions">
      <a class="pill ghost" href="/@${safeHandle}" style="font-size:11px;padding:5px 8px;" title="Public wall @${safeHandle}">Wall</a>
      <button type="button" class="pill ghost" style="font-size:11px;padding:5px 8px;" onclick="openPnlShareSheet()" title="Share read-only PnL Calendar">Share</button>
      <button type="button" class="icon-btn" onclick="openSettingsSheet()" title="Settings, Fees &amp; Sync Keys" aria-label="Settings">⚙</button>
      <button type="button" class="pill" style="padding:5px 10px;font-size:11px;white-space:nowrap;flex-shrink:0;" onclick="openImportSheet()" title="Log or sync trades via Extension, CSV, or MCP">+ Log</button>
    </div>
  </header>

  <main class="main">
    <!-- 1. Unified Account Header (matches public /pnl layout) -->
    <section class="acct-hero" aria-label="Account summary">
      <div class="acct-hero-top">
        <button type="button" class="acct-trigger" onclick="openAccountPicker()" title="Switch account">
          <strong class="acct-hero-title" id="acctTitle">—</strong>
          <span class="acct-chev" aria-hidden="true">▾</span>
        </button>
        <span id="acctRankSlot" style="display:inline-flex;align-items:center;flex-shrink:0;padding-top:1px;"></span>
      </div>
      <div class="acct-meta-row">
        <div class="acct-meta-left">
          <span class="acct-stage-txt" id="acctStage">—</span>
          <span class="acct-meta-sep" aria-hidden="true">·</span>
          <span class="mono" style="font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" id="acctSub">—</span>
        </div>
        <div class="acct-meta-actions">
          <button type="button" class="icon-btn" onclick="cycleAccount(-1)" aria-label="Previous account" title="Previous account">‹</button>
          <button type="button" class="icon-btn" onclick="cycleAccount(1)" aria-label="Next account" title="Next account">›</button>
          <button type="button" class="icon-btn" onclick="openPurgeSheet()" aria-label="Delete records" title="Delete records">⋯</button>
        </div>
      </div>
    </section>

    <!-- 2. Compact Colorized Market Session & Discipline Window Card -->
    <section class="sess-card" id="sessCard">
      <div class="sess-head">
        <div class="utc5-hero">
          <div class="utc5-time-row">
            <span class="sess-name" id="mktLabel">NY</span>
            <span class="sess-meta-sep" aria-hidden="true">·</span>
            <span class="utc5-clock num mono" id="utc5Clock">--:--</span>
            <span class="utc5-sec num mono" id="utc5Sec">:--</span>
            <span class="utc5-tz mono">UTC-5</span>
          </div>
        </div>
        <div class="sess-actions">
          <button type="button" class="hr-pill mono" id="hrBtn" onclick="toggleHrConnect()" title="Connect WHOOP / BLE Heart Rate Monitor">♡ HR</button>
          <button type="button" class="pop-pill mono" id="popBtn" onclick="toggleSessionPopout()" title="Pop out floating session window" aria-label="Pop out floating session window"><span aria-hidden="true">⧉</span></button>
          <button type="button" class="pill ghost" style="padding:3px 7px;font-size:11px;" onclick="openHoursSheet()">Hours</button>
        </div>
      </div>
      <div class="sess-meta-row mono">
        <span id="mktRange">08:30–17:00</span>
        <span class="sess-meta-sep" aria-hidden="true">·</span>
        <span id="localClockSub">LOC --:--</span>
      </div>

      <div class="sess-strip" aria-label="24-hour market sessions">
        <div class="sess-track-shell" id="tlTrack"></div>
        <div class="sess-seg-labels mono">
          <div class="sess-seg-lbl" id="lblAsia" style="flex:540;"><span class="sn">Asia</span><span class="st">18:00</span></div>
          <div class="sess-seg-lbl" id="lblLondon" style="flex:330;"><span class="sn">LDN</span><span class="st">03:00</span></div>
          <div class="sess-seg-lbl" id="lblNy" style="flex:510;"><span class="sn">NY</span><span class="st">08:30</span></div>
          <div class="sess-seg-lbl" id="lblBrk" style="flex:60;justify-content:flex-end;"><span class="st" title="Rollover 17:00–18:00 UTC-5">17</span></div>
        </div>
      </div>

      <div class="sess-foot" id="sessFoot"></div>
    </section>

    <!-- 3. Compact Timeseries Stage Journey & Consistency Hero -->
    <section class="hero">
      <div class="hero-top">
        <span class="mono" style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.04em;">PROGRESS</span>
        <button type="button" class="pill ghost" style="padding:3px 8px;font-size:11px;" onclick="openEditAccountSheet(activeAccountId)">Goals</button>
      </div>

      <div class="hero-mid">
        <div class="hero-kpi">
          <div class="hero-val-row">
            <span class="num hero-pnl" id="heroPnl">$0</span>
            <span class="num hero-goal" id="heroGoal">/ $3,000</span>
          </div>
          <div class="hero-meta-row">
            <span class="hero-stage-tag" id="heroStageBadge"><i class="hero-stage-dot" id="heroStageDot"></i><span id="heroStageName">Eval</span></span>
            <span class="hero-sep" aria-hidden="true">·</span>
            <span class="num hero-pct" id="ringPct">0%</span>
            <span id="paceBadge" style="display:none;"></span>
          </div>
        </div>
        <div class="spark-wrap">
          <svg class="ts-svg" id="tsSvg" viewBox="0 0 88 30" preserveAspectRatio="none" aria-hidden="true"></svg>
        </div>
      </div>

      <div class="goal-bar-wrap">
        <div class="goal-track"><div class="goal-fill" id="goalFill"></div></div>
        <div class="ts-foot num">
          <span id="tsLeft">—</span>
          <span id="tsRight">—</span>
        </div>
        <div class="ts-head" id="tsHead" style="display:none;">
          <span id="tsTitle"></span>
          <span class="ts-legend" id="tsLegend"></span>
        </div>
      </div>

      <div class="today-box" id="todayTargetBox"></div>

      <details class="fold" id="stageFold">
        <summary class="fold-sum mono" onclick="stageFoldUserToggled=true;"><span>Stage journey</span><span class="fold-right"><span id="foldSummary" class="fold-summary num"></span><span class="fold-chev" aria-hidden="true">▾</span></span></summary>
        <div class="pipeline-wrap">
          <div class="pipeline-head">
            <span class="mono" style="font-size:11px;font-weight:700;color:var(--muted);letter-spacing:.04em;">FILTER BY STAGE</span>
            <button type="button" class="pipe-all-btn mono" id="btnAllStages" onclick="setActiveStage('all')">All stages</button>
          </div>
          <div class="pipe-rail" id="pipeRail"></div>
        </div>
      </details>
    </section>

    <!-- 4. Visual Calendar -->
    <section class="cal-card">
      <div class="cal-head">
        <div class="m-nav">
          <button type="button" class="m-btn" onclick="shiftMonth(-1)" aria-label="Previous month"><span aria-hidden="true">‹</span></button>
          <span class="m-lbl" id="monthLabel">—</span>
          <button type="button" class="m-btn" onclick="shiftMonth(1)" aria-label="Next month"><span aria-hidden="true">›</span></button>
          <button type="button" class="today-btn" onclick="jumpToday()">Today</button>
        </div>
        <div class="mini-seg">
          <button type="button" id="btn5d" class="on" onclick="setCalMode('5d')">5D</button>
          <button type="button" id="btn7d" onclick="setCalMode('7d')">7D</button>
        </div>
      </div>
      <div class="cal-bar">
        <div class="mono" style="font-size:11px;color:var(--muted);" id="calStats"></div>
      </div>
      <div id="emptyOnboard" style="display:none;"></div>
      <div class="cal-dow d5 mono" id="calDow"></div>
      <div class="cal-rows" id="calRows"></div>
    </section>

    <aside class="promo-hook" aria-label="Prop firm promo code">
      <div class="promo-hook-l">
        <span class="promo-code-tag mono">${esc(WOT_PROMO_CODE)}</span>
        <div class="promo-hook-copy">
          <div class="promo-hook-h">Prop firm promo</div>
          <div class="promo-hook-off">Up to 40% off</div>
        </div>
      </div>
      <div class="promo-hook-r">
        <button type="button" class="promo-btn mono" onclick="copyJournalPromoCode(this)">Copy</button>
        <a class="promo-btn" href="/promos">Firms →</a>
      </div>
    </aside>
  </main>
  <footer class="j-foot">
    <nav class="foot-nav" aria-label="Footer">
      <a href="/@${safeHandle}">@${safeHandle}</a>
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

<!-- Sheet A: Start Session (Global / Account-Independent) -->
<div class="sheet-bg" id="startSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div style="display:flex;align-items:center;gap:7px;">
        <strong style="font-size:15px;">Start Session</strong>
        <span class="badge mono" id="startWinBadge" style="background:var(--gbg);color:var(--g);border:1px solid var(--gb);">Window open</span>
      </div>
      <button type="button" class="pill ghost" onclick="document.getElementById('startSheet').classList.remove('open')">Close</button>
    </div>
    <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:6px;">START MOOD</div>
    <div class="mood-grid" id="startMoodGrid"></div>
    <div class="mood-desc-bar" id="startMoodDesc"></div>
    <button type="button" class="cta" id="btnConfirmStart" onclick="confirmStartSession()">● Start Clock</button>
  </div>
</div>

<!-- Sheet B: Stop Session (Hours + End Mood ONLY — PnL via CSV later) -->
<div class="sheet-bg" id="stopSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div style="display:flex;align-items:center;gap:7px;">
        <strong style="font-size:15px;">Stop Session</strong>
      </div>
      <button type="button" class="pill ghost" onclick="document.getElementById('stopSheet').classList.remove('open')">Close</button>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr 0.7fr;gap:7px;margin-bottom:10px;padding:9px;border-radius:12px;background:#fafafa;border:1px solid var(--border);">
      <div>
        <div class="mono" style="font-size:11px;color:var(--muted);">START (UTC-5)</div>
        <input class="in mono" id="stopStartTime" value="09:30" style="min-height:31px;padding:4px 7px;margin-top:3px;font-size:12px;" oninput="recalcStopDur()" />
      </div>
      <div>
        <div class="mono" style="font-size:11px;color:var(--muted);">STOP (UTC-5)</div>
        <input class="in mono" id="stopEndTime" value="11:15" style="min-height:31px;padding:4px 7px;margin-top:3px;font-size:12px;" oninput="recalcStopDur()" />
      </div>
      <div style="text-align:center;">
        <div class="mono" style="font-size:11px;color:var(--muted);">HOURS</div>
        <div class="mono" id="stopTotalHrs" style="font-size:15px;font-weight:800;margin-top:8px;">1.7h</div>
      </div>
    </div>

    <div style="margin-bottom:10px;padding:7px 9px;border:1px solid var(--border);border-radius:11px;background:#fafafa;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span class="mono" style="font-size:11px;color:var(--muted);">LOGGED MOODS</span>
        <span class="mono" style="font-size:11px;color:var(--subtle);" id="stopTrailHint">TAP TO EDIT · × DEL</span>
      </div>
      <div class="mood-trail" id="stopTrailPreview"></div>
    </div>

    <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:6px;">END MOOD</div>
    <div class="mood-grid" id="endMoodGrid"></div>
    <div class="mood-desc-bar" id="endMoodDesc"></div>
    <button type="button" class="cta red" id="btnConfirmStop" onclick="confirmStopSession()">■ Stop &amp; Save</button>
  </div>
</div>

<!-- Sheet C: Visual Day Result & Audit Timeline -->
<div class="sheet-bg" id="daySheet" onclick="if(event.target===this){clearTradeDelArm();this.classList.remove('open')}">
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="daySheetTitle">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:6px;">
      <div style="display:flex;align-items:center;gap:6px;min-width:0;">
        <strong class="mono" style="font-size:14.5px;" id="daySheetTitle">—</strong>
        <span class="st-icon green" id="dayStatusBadge" title="Clean" aria-label="Clean">✓</span>
      </div>
      <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
        <button type="button" class="pill outline mono" id="btnShareDay" style="padding:4px 9px;font-size:11px;" onclick="openJournalShare('day', -1)">Share Day ↗</button>
        <button type="button" class="pill ghost" onclick="clearTradeDelArm();document.getElementById('daySheet').classList.remove('open')">Close</button>
      </div>
    </div>

    <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:8px;">
      <div class="num" style="font-size:26px;font-weight:800;" id="dayBigPnl">$0</div>
      <div class="mono" style="font-size:11.5px;color:var(--muted);" id="dayHrsChip">0.0h</div>
    </div>
    <div id="dayShareLockWrap"></div>

    <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:4px;">MARK DAY STAGE</div>
    <div class="stage-seg" id="dayStageSeg"></div>

    <div class="audit-bar-wrap">
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted);" class="mono">
        <span>SESSION · FILLS · MOOD (UTC-5)</span>
        <span>✓ OK · ! BREACH</span>
      </div>
      <div class="audit-track" id="auditTrack"></div>
      <div class="audit-moods-row" id="auditMoods"></div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--subtle);" class="mono">
        <span>06:00</span><span>10:00</span><span>14:00</span><span>18:00</span>
      </div>
    </div>

    <div id="dayPillsList" style="margin-bottom:11px;"></div>

    <div style="display:flex;gap:8px;">
      <button type="button" class="cta sec" style="min-height:38px;font-size:12px;flex:1;" onclick="document.getElementById('daySheet').classList.remove('open');openImportSheet();">+ Log / Sync</button>
      <button type="button" class="cta sec" id="btnDelDay" style="min-height:38px;font-size:12px;width:auto;padding:0 13px;color:#b91c1c;border-color:var(--rb);" onclick="triggerDeleteDay()">Delete Day</button>
    </div>
  </div>
</div>

<!-- Sheet C2: Edit Trade -->
<div class="sheet-bg" id="tradeSheet" onclick="if(event.target===this){clearTradeDelArm();this.classList.remove('open')}">
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="tradeSheetTitle">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:12px;">
      <div style="min-width:0;">
        <strong id="tradeSheetTitle" style="font-size:15px;">Edit Trade</strong>
        <div class="mono" id="tradeSheetSub" style="font-size:11px;color:var(--muted);margin-top:2px;">—</div>
      </div>
      <button type="button" class="pill ghost" onclick="clearTradeDelArm();document.getElementById('tradeSheet').classList.remove('open')">Close</button>
    </div>
    <form onsubmit="event.preventDefault();saveEditedTrade();">
    <input type="hidden" id="editTradeId" value="" />
    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:10px;">
      <div>
        <label class="trade-field-lbl mono" for="fTradeSymbol">SYMBOL</label>
        <input class="in mono" id="fTradeSymbol" maxlength="32" placeholder="e.g. MNQ, BTC-PERP" />
      </div>
      <div>
        <label class="trade-field-lbl mono" for="fTradePnl">NET PNL ($)</label>
        <input class="in mono num" id="fTradePnl" type="number" step="0.01" inputmode="decimal" placeholder="0.00" />
      </div>
    </div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:10px;">
      <div>
        <label class="trade-field-lbl mono" for="fTradeDate">TRADE DATE (UTC-5)</label>
        <input class="in mono" id="fTradeDate" type="date" />
      </div>
      <div>
        <label class="trade-field-lbl mono" for="fTradeTime">TIME (UTC-5)</label>
        <input class="in mono" id="fTradeTime" type="time" step="60" />
      </div>
    </div>
    <div style="margin-bottom:10px;">
      <div class="trade-field-lbl mono">STAGE</div>
      <div class="stage-seg" id="tradeStageSeg"></div>
    </div>
    <div id="tradeErr" class="mono" style="display:none;font-size:11px;color:var(--r);margin-bottom:8px;"></div>
    <div style="display:flex;gap:8px;">
      <button type="button" class="cta sec" id="btnDelTrade" style="width:auto;padding:0 14px;color:var(--r);border-color:var(--rb);" onclick="triggerDeleteTradeFromSheet()">Delete</button>
      <button type="submit" class="cta" id="btnSaveTrade" style="flex:1;">Save trade</button>
    </div>
    </form>
  </div>
</div>

<!-- Sheet D: Log & Sync Trades (Extension, CSV, MCP) -->
<div class="sheet-bg" id="importSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="importSheetTitle">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong id="importSheetTitle" style="font-size:15px;">Log &amp; Sync Trades</strong>
      <button type="button" class="pill ghost" onclick="document.getElementById('importSheet').classList.remove('open')">Close</button>
    </div>
    <div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:10px;" id="importAcctLabel">—</div>

    <div class="sync-tabs" role="tablist" aria-label="Trade logging methods">
      <button type="button" class="sync-tab on" id="tabBtnExt" role="tab" aria-selected="true" aria-controls="importPanelExt" onclick="setImportTab('ext')">Extension</button>
      <button type="button" class="sync-tab" id="tabBtnCsv" role="tab" aria-selected="false" aria-controls="importPanelCsv" onclick="setImportTab('csv')">CSV</button>
      <button type="button" class="sync-tab" id="tabBtnMcp" role="tab" aria-selected="false" aria-controls="importPanelMcp" onclick="setImportTab('mcp')">MCP</button>
    </div>

    <!-- Panel 1: Chrome Extension -->
    <div id="importPanelExt" role="tabpanel" aria-labelledby="tabBtnExt">
      <div class="sync-lead">Auto-sync closed trades in real time from <strong>TradingView</strong> (Paper, Tradovate, TopstepX, Tradeify) and <strong>Vest Markets</strong>.</div>
      <div class="step-list">
        <div class="step-row">
          <span class="step-num mono">1</span>
          <div class="step-body"><strong>Get the open-source extension:</strong> download or clone the <code>extension/</code> folder from <a href="${GITHUB_REPO_URL}/tree/main/extension" target="_blank" rel="noopener noreferrer" style="color:var(--ink);font-weight:600;text-decoration:underline;text-underline-offset:2px;">GitHub ↗</a>.</div>
        </div>
        <div class="step-row">
          <span class="step-num mono">2</span>
          <div class="step-body"><strong>Load it in Chrome:</strong> open <code>chrome://extensions</code>, turn on <strong>Developer mode</strong>, click <strong>Load unpacked</strong>, and select <code>extension/</code>.</div>
        </div>
        <div class="step-row">
          <span class="step-num mono">3</span>
          <div class="step-body"><strong>Connect with a Sync Key:</strong> generate a key below, click the WallOfTrade icon in Chrome, and paste your key.</div>
        </div>
      </div>
      <div class="sync-key-card">
        <div class="sync-key-head">
          <div style="min-width:0;">
            <div class="mono" style="font-size:11px;font-weight:700;color:var(--ink);">SYNC KEY</div>
            <div style="font-size:11px;color:var(--muted);">Used by the Chrome extension &amp; MCP</div>
          </div>
          <button type="button" class="pill outline" id="btnGenImportExtKey" style="padding:5px 10px;font-size:11px;white-space:nowrap;flex-shrink:0;" onclick="generateSyncKey('ext')">+ New Key</button>
        </div>
        <div id="importExtTokenBox" class="sync-key-reveal">
          <div class="mono" style="font-size:11px;font-weight:700;color:var(--g);margin-bottom:4px;">COPY NOW · SHOWN ONCE</div>
          <div style="display:flex;align-items:center;gap:6px;">
            <input class="in mono" id="importExtTokenInput" readonly style="font-size:11px;padding:5px 7px;flex:1;min-width:0;" />
            <button type="button" class="code-copy-btn" onclick="copyInputValue('importExtTokenInput','Sync key copied')">Copy</button>
          </div>
        </div>
      </div>
      <div class="sync-note">Active keys can be reviewed or revoked anytime in <button type="button" onclick="document.getElementById('importSheet').classList.remove('open');openSettingsSheet();">Settings</button>.</div>
    </div>

    <!-- Panel 2: Bulk CSV Import -->
    <div id="importPanelCsv" role="tabpanel" aria-labelledby="tabBtnCsv" style="display:none;">
      <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:4px;">TAG FILLS TO STAGE</div>
      <div class="stage-seg" id="importStageSeg"></div>
      <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:4px;">CSV TIMESTAMPS TIMEZONE</div>
      <select class="in mono" id="importTzSelect" style="margin-bottom:10px;font-size:11.5px;" onchange="saveImportTzPref(this.value)"></select>
      <label class="dropzone" for="csvIn">
        <input id="csvIn" type="file" accept=".csv,text/csv" style="display:none;" onchange="handleCsvPick(this)" />
        <div style="font-size:12.5px;font-weight:700;" id="csvTitle">Choose Tradovate / Vest .csv</div>
        <div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px;">Audits fill timestamps vs session hours</div>
      </label>
      <div id="importFeeHint" class="row-pill" style="margin-bottom:10px;font-size:11px;"></div>
      <div id="csvResultBox" style="display:none;margin-bottom:10px;"></div>
      <button type="button" class="cta" id="btnUploadCsv" onclick="uploadCsv()" disabled>Import &amp; Audit CSV</button>
    </div>

    <!-- Panel 3: AI & MCP -->
    <div id="importPanelMcp" role="tabpanel" aria-labelledby="tabBtnMcp" style="display:none;">
      <div class="sync-lead">Connect Claude, Cursor, or any MCP client to log fills, start sessions, and audit your stats via natural language.</div>
      <div class="sync-key-card">
        <div class="sync-key-head">
          <div style="min-width:0;">
            <div class="mono" style="font-size:11px;font-weight:700;color:var(--ink);">MCP BEARER TOKEN</div>
            <div style="font-size:11px;color:var(--muted);">Generate a key to auto-fill the config below</div>
          </div>
          <button type="button" class="pill outline" id="btnGenImportMcpKey" style="padding:5px 10px;font-size:11px;white-space:nowrap;flex-shrink:0;" onclick="generateSyncKey('mcp')">+ New Key</button>
        </div>
      </div>
      <div class="code-box">
        <div class="code-box-head">
          <span class="mono" style="font-size:11px;font-weight:700;color:var(--muted);">MCP CLIENT CONFIG</span>
          <button type="button" class="code-copy-btn" onclick="copyMcpConfig()">Copy config</button>
        </div>
        <pre id="mcpConfigPre"></pre>
      </div>
      <div class="sync-note">Endpoint: <code id="mcpEndpointCode" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;">/mcp</code> · New users can also register via <code>wot_register_start</code>.</div>
    </div>
  </div>
</div>

<!-- Sheet E: Preferred Trading Hours (Full Sessions or Custom Rule Windows) -->
<div class="sheet-bg" id="hoursSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div>
        <strong style="font-size:15px;">My Trading Rules (UTC-5)</strong>
        <div class="mono" style="font-size:11px;color:var(--muted);">Choose full sessions or custom hours</div>
      </div>
      <button type="button" class="pill ghost" onclick="document.getElementById('hoursSheet').classList.remove('open')">Close</button>
    </div>
    <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:5px;">QUICK ADD FULL SESSION</div>
    <div class="preset-grid">
      <button type="button" class="preset-btn" onclick="addPresetTradingWindow('Asia','18:00','03:00')">
        <strong style="font-size:11px;">+ Asia</strong>
        <span class="mono" style="font-size:11px;color:var(--muted);">18:00–03:00</span>
      </button>
      <button type="button" class="preset-btn" onclick="addPresetTradingWindow('London','03:00','08:30')">
        <strong style="font-size:11px;">+ London</strong>
        <span class="mono" style="font-size:11px;color:var(--muted);">03:00–08:30</span>
      </button>
      <button type="button" class="preset-btn" onclick="addPresetTradingWindow('NY','08:30','17:00')">
        <strong style="font-size:11px;">+ NY</strong>
        <span class="mono" style="font-size:11px;color:var(--muted);">08:30–17:00</span>
      </button>
    </div>
    <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:5px;">YOUR ALLOWED WINDOWS</div>
    <div id="hoursList" style="margin-bottom:10px;"></div>
    <div style="display:grid;grid-template-columns:1.2fr 0.9fr 0.9fr;gap:6px;margin-bottom:8px;">
      <input class="in" id="newWinName" placeholder="Custom name" />
      <input class="in mono" id="newWinStart" value="09:30" />
      <input class="in mono" id="newWinEnd" value="11:30" />
    </div>
    <button type="button" class="cta" style="min-height:38px;font-size:12px;" onclick="addTradingWindow()">+ Add Custom Window</button>
  </div>
</div>

<!-- Sheet F: Account Picker -->
<div class="sheet-bg" id="pickerSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="font-size:15px;">Accounts</strong>
      <div style="display:flex;gap:6px;">
        <button type="button" class="pill" style="padding:4px 9px;font-size:11px;" onclick="openEditAccountSheet(null)">+ Add</button>
        <button type="button" class="pill ghost" onclick="document.getElementById('pickerSheet').classList.remove('open')">Close</button>
      </div>
    </div>
    <input class="in" id="pickerSearch" placeholder="Search..." oninput="renderAccountPicker()" style="margin-bottom:9px;" />
    <div id="pickerList"></div>
  </div>
</div>

<!-- Sheet G: Stage Goals / Add Account -->
<div class="sheet-bg" id="acctSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="font-size:15px;" id="acctSheetTitle">Stage Goals</strong>
      <button type="button" class="pill ghost" onclick="document.getElementById('acctSheet').classList.remove('open')">Close</button>
    </div>
    <input type="hidden" id="editAcctId" value="" />
    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:8px;">
      <input class="in" id="fFirm" placeholder="Prop Firm" />
      <input class="in" id="fLabel" placeholder="Account" />
    </div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:8px;">
      <select class="in" id="fPlatform">
        <option value="tradovate">Tradovate (5D)</option>
        <option value="vest_markets">Vest Markets (7D)</option>
        <option value="other">Other</option>
      </select>
      <select class="in" id="fStage">
        <option value="eval">Eval</option>
        <option value="funded">Funded</option>
        <option value="live">Live</option>
        <option value="blown">Blown</option>
      </select>
    </div>
    <div style="margin-bottom:8px;">
      <div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:4px;">ACCOUNT SIZE ($)</div>
      <div class="size-presets" id="sizePresetBar">
        <button type="button" class="size-chip num" data-size="5000" onclick="pickAccountSize(5000)">$5k</button>
        <button type="button" class="size-chip num" data-size="10000" onclick="pickAccountSize(10000)">$10k</button>
        <button type="button" class="size-chip num" data-size="25000" onclick="pickAccountSize(25000)">$25k</button>
        <button type="button" class="size-chip num" data-size="50000" onclick="pickAccountSize(50000)">$50k</button>
        <button type="button" class="size-chip num" data-size="100000" onclick="pickAccountSize(100000)">$100k</button>
        <button type="button" class="size-chip num" data-size="150000" onclick="pickAccountSize(150000)">$150k</button>
      </div>
      <input class="in mono" id="fSizeUsd" type="number" min="100" step="100" placeholder="Or enter custom size (USD)" oninput="syncAccountSizePresets()" />
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:8px;">
      <div><div class="mono" style="font-size:11px;color:#1d4ed8;margin-bottom:3px;">EVAL ($)</div><input class="in mono" id="fEvalGoal" type="number" /></div>
      <div><div class="mono" style="font-size:11px;color:#047857;margin-bottom:3px;">FUNDED ($)</div><input class="in mono" id="fFundedGoal" type="number" /></div>
      <div><div class="mono" style="font-size:11px;color:var(--ink);margin-bottom:3px;">LIVE ($)</div><input class="in mono" id="fLiveGoal" type="number" /></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:8px;">
      <div><div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:3px;">EVAL CONSIST. (%)</div><input class="in mono" id="fEvalCons" type="number" min="1" max="99" placeholder="Optional" /></div>
      <div><div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:3px;">FUNDED CONS. (%)</div><input class="in mono" id="fFundedCons" type="number" min="1" max="99" placeholder="Optional" /></div>
      <div><div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:3px;">LIVE CONS. (%)</div><input class="in mono" id="fLiveCons" type="number" min="1" max="99" placeholder="Optional" /></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:8px;">
      <div><div class="mono" style="font-size:11px;color:#b91c1c;margin-bottom:3px;">EVAL MAX DD ($)</div><input class="in mono" id="fEvalMaxDd" type="number" min="1" placeholder="Optional" /></div>
      <div><div class="mono" style="font-size:11px;color:#b91c1c;margin-bottom:3px;">FUNDED MAX DD ($)</div><input class="in mono" id="fFundedMaxDd" type="number" min="1" placeholder="Optional" /></div>
      <div><div class="mono" style="font-size:11px;color:#b91c1c;margin-bottom:3px;">LIVE MAX DD ($)</div><input class="in mono" id="fLiveMaxDd" type="number" min="1" placeholder="Optional" /></div>
    </div>
    <div style="margin-bottom:11px;">
      <div class="mono" style="font-size:11px;color:var(--r);margin-bottom:3px;">MAX LOSS / DAY ($)</div>
      <input class="in mono" id="fMaxLoss" type="number" />
    </div>
    <div id="acctErr" class="mono" style="display:none;font-size:11px;color:#b91c1c;margin-bottom:8px;"></div>
    <button type="button" class="cta sec" id="btnOpenPurgeFromAcct" style="min-height:36px;font-size:11.5px;color:#b91c1c;border-color:var(--rb);margin-bottom:8px;display:none;" onclick="document.getElementById('acctSheet').classList.remove('open');openPurgeSheet();">Delete Records Permanently…</button>
    <div style="display:flex;gap:8px;">
      <button type="button" class="cta red" id="btnDelAcct" style="width:auto;padding:0 14px;display:none;" onclick="deleteCurrentEditAccount()">Del</button>
      <button type="button" class="cta" id="btnSaveAcct" onclick="saveAccount()">Save</button>
    </div>
  </div>
</div>

<!-- Sheet H: Permanently Delete Records per Account -->
<div class="sheet-bg" id="purgeSheet" onclick="if(event.target===this){clearPurgeArm();this.classList.remove('open')}">
  <div class="sheet" role="dialog" aria-modal="true">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div style="display:flex;align-items:center;gap:7px;">
        <strong style="font-size:15px;">Delete Records</strong>
        <span class="badge red mono">PERMANENT</span>
      </div>
      <button type="button" class="pill ghost" onclick="clearPurgeArm();document.getElementById('purgeSheet').classList.remove('open')">Close</button>
    </div>

    <div class="row-pill" style="margin-bottom:9px;">
      <div>
        <strong style="font-size:12.5px;" id="purgeAcctName">—</strong>
        <div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px;" id="purgeCounts">0 sessions · 0 CSV fills</div>
      </div>
      <span class="badge red mono">IRREVERSIBLE</span>
    </div>

    <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:4px;">FILTER BY STAGE</div>
    <div class="stage-seg four" id="purgeStageSeg"></div>

    <div id="purgeActions"></div>
  </div>
</div>

<!-- Sheet J: Settings (Default Futures Trade Costs) -->
<div class="sheet-bg" id="settingsSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div>
        <strong style="font-size:15px;">Settings · Futures Fees</strong>
        <div class="mono" style="font-size:11px;color:var(--muted);">Default round-turn cost per contract (all prop firms)</div>
      </div>
      <button type="button" class="pill ghost" onclick="document.getElementById('settingsSheet').classList.remove('open')">Close</button>
    </div>

    <button type="button" class="row-pill" style="cursor:pointer;margin-bottom:10px;width:100%;text-align:left;font-family:inherit;" onclick="toggleDraftAutoFees()">
      <div>
        <strong style="font-size:12px;">Auto-deduct on CSV import</strong>
        <div style="font-size:11px;color:var(--muted);">Subtracts contracts × fee from gross futures PnL</div>
      </div>
      <span class="st-icon green" id="btnToggleAutoFees" title="Auto-deduct fees: ON" aria-label="Auto-deduct fees: ON">✓</span>
    </button>

    <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:6px;">COST PER CONTRACT ($ ROUND-TURN)</div>
    <div id="settingsFeesList" style="margin-bottom:10px;"></div>

    <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-bottom:11px;">
      <input class="in mono" id="newFeeSym" placeholder="Symbol (e.g. YM)" />
      <input class="in mono" id="newFeeAmt" type="number" step="0.01" min="0" placeholder="$ / contract" />
      <button type="button" class="pill outline" style="padding:0 11px;font-size:11px;" onclick="addDraftCustomFee()">+ Add</button>
    </div>

    <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:6px;">POP-OUT WINDOW ICON</div>
    <div class="row-pill" style="margin-bottom:11px;">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        <span id="settingsPopIconPreview" style="display:inline-flex;flex-shrink:0;"></span>
        <div style="min-width:0;">
          <strong style="font-size:11.5px;">Session Popup Icon</strong>
          <div class="mono" style="font-size:11px;color:var(--muted);" id="settingsPopIconSub">Official walloftrade</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
        <div class="mini-seg">
          <button type="button" id="setIconOff" class="on" onclick="setPopIconMode('official')">Official</button>
          <button type="button" id="setIconCus" onclick="triggerPopIconCustom()">Custom</button>
        </div>
        <label class="pill outline" style="padding:3.5px 8px;font-size:11px;cursor:pointer;" title="Upload custom icon image">
          <input type="file" id="settingsPopIconInput" accept="image/*" style="display:none;" onchange="if(this.files&&this.files[0]){handlePopIconUpload(this.files[0]);this.value='';}" />
          Upload
        </label>
      </div>
    </div>

    <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:6px;">CUSTOM MOOD (SLOT 6)</div>
    <div style="display:grid;grid-template-columns:56px 1fr auto;gap:6px;margin-bottom:11px;">
      <input class="in" id="setCmEmoji" placeholder="✨" maxlength="4" style="text-align:center;" />
      <input class="in" id="setCmLabel" placeholder="Custom description" maxlength="16" />
      <button type="button" class="pill outline" style="padding:0 11px;font-size:11px;" onclick="saveCustomMoodFromSettings()">Save</button>
    </div>

    <div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:12px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <div style="min-width:0;">
          <div class="mono" style="font-size:11px;font-weight:700;color:var(--muted);">SYNC KEYS · EXTENSION &amp; MCP</div>
          <div style="font-size:11px;color:var(--muted);">Auto-sync TradingView, Vest Markets, or MCP clients</div>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
          <button type="button" class="pill ghost" style="padding:4px 7px;font-size:11px;" onclick="document.getElementById('settingsSheet').classList.remove('open');openImportSheet('ext');">Guide</button>
          <button type="button" class="pill outline" id="btnGenExtKey" style="padding:4px 9px;font-size:11px;white-space:nowrap;" onclick="generateExtToken()">+ New Key</button>
        </div>
      </div>
      <div id="extNewTokenBox" style="display:none;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:7px 9px;margin-bottom:7px;">
        <div class="mono" style="font-size:11px;font-weight:700;color:#047857;margin-bottom:3px;">COPY NOW (SHOWN ONCE)</div>
        <div style="display:flex;align-items:center;gap:6px;">
          <input class="in mono" id="extNewTokenInput" readonly style="font-size:11px;padding:4px 6px;flex:1;" />
          <button type="button" class="pill outline" style="padding:4px 8px;font-size:11px;" onclick="copyExtToken()">Copy</button>
        </div>
      </div>
      <div id="extTokensList" style="max-height:110px;overflow-y:auto;"></div>
    </div>

    <div style="display:flex;gap:8px;">
      <button type="button" class="cta sec" style="width:auto;padding:0 12px;font-size:11.5px;" onclick="resetDraftFees()">Reset Defaults</button>
      <button type="button" class="cta" id="btnSaveSettings" style="flex:1;" onclick="saveJournalSettings()">Save Settings</button>
    </div>
  </div>
</div>

<!-- Sheet I: Share Daily / Session Card (CSV-Gated, RR or $ PnL) -->
<div class="sheet-bg" id="shareJournalSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <div>
        <strong style="font-size:14px;" id="shareSheetTitle">Share Daily Card</strong>
        <div class="mono" style="font-size:11px;color:var(--muted);margin-top:1px;" id="shareSheetSub">CSV AUDITED · CLEAN EXPORT</div>
      </div>
      <button type="button" class="pill ghost" onclick="document.getElementById('shareJournalSheet').classList.remove('open')">Close</button>
    </div>

    <div class="seg" style="margin-bottom:8px;">
      <button type="button" id="shModeRR" class="on" onclick="setShareMode('rr')">R-Multiple (RR)</button>
      <button type="button" id="shModeUsd" onclick="setShareMode('usd')">$ PnL</button>
    </div>

    <div class="rr-row" id="shareRrRow">
      <div>
        <div class="mono" style="font-size:11px;font-weight:700;color:var(--ink);">1R UNIT ($ RISK)</div>
        <div style="font-size:11px;color:var(--muted);">Hides dollar totals on card</div>
      </div>
      <div style="display:flex;align-items:center;gap:4px;">
        <span class="mono" style="font-size:11px;color:var(--muted);">$</span>
        <input type="number" id="shareOneRInput" class="mono" min="1" step="10" value="250" oninput="onShareOneRChange(this.value)">
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:6px;margin-bottom:2px;">
      <div class="seg" style="margin:0;">
        <button type="button" id="shFmtX" class="on" onclick="setShareFmt('x')">X · 16:9</button>
        <button type="button" id="shFmtIg" onclick="setShareFmt('ig')">IG · 9:16</button>
      </div>
      <div class="seg" style="margin:0;">
        <button type="button" id="shThemeLight" class="on" onclick="setShareTheme('light')">Light</button>
        <button type="button" id="shThemeDark" onclick="setShareTheme('dark')">Dark</button>
      </div>
    </div>

    <div class="share-canvas-wrap">
      <canvas id="jShareCanvas" width="1200" height="675"></canvas>
    </div>

    <div style="display:flex;gap:8px;">
      <button type="button" class="cta" style="flex:1;min-height:40px;font-size:12.5px;" onclick="downloadJournalSharePng()">↓ Download PNG</button>
      <button type="button" class="cta sec" style="width:auto;padding:0 14px;min-height:40px;font-size:12.5px;" onclick="postJournalShareToX()">Post to X ↗</button>
    </div>
  </div>
</div>

<!-- Sheet R: Account Rank Breakdown -->
<div class="sheet-bg" id="rankSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="rkSheetTitle">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:14px;">
      <div>
        <strong id="rkSheetTitle" style="font-size:15px;letter-spacing:-.01em;">Account Rank</strong>
        <div class="mono" id="rkSheetSub" style="font-size:11px;color:var(--muted);margin-top:2px;">—</div>
      </div>
      <button type="button" class="pill ghost" onclick="document.getElementById('rankSheet').classList.remove('open')">Close</button>
    </div>
    <div id="rkSheetBody"></div>
    <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <span style="font-size:11px;color:var(--muted);">No consistency penalty · 5-day minimum</span>
      <a href="/ranks" target="_blank" rel="noopener" class="pill ghost" style="font-size:11px;padding:4px 8px;text-decoration:none;">How ranks work →</a>
    </div>
  </div>
</div>

<!-- Sheet J: Share Read-Only PnL Calendar (Per-Account /pnl/<id>) -->
<div class="sheet-bg" id="pnlShareSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <div>
        <strong style="font-size:15px;letter-spacing:-.01em;">Share PnL Calendar</strong>
        <div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px;">1 LINK PER ACCOUNT · ANONYMOUS VIEWER</div>
      </div>
      <button type="button" class="pill ghost" onclick="document.getElementById('pnlShareSheet').classList.remove('open')">Close</button>
    </div>

    <div class="pnl-sec">
      <label class="pnl-lbl" for="pnlShareAcctSelect">Account</label>
      <select id="pnlShareAcctSelect" class="in" style="box-sizing:border-box;" onchange="switchPnlShareAccount(this.value)"></select>
    </div>

    <div class="pnl-sec">
      <div class="pnl-lbl">
        <span>Account Viewer Link</span>
        <button type="button" class="pill ghost" style="padding:0;font-size:11px;text-transform:none;letter-spacing:0;color:var(--muted);" onclick="rotatePnlShareLink()">Rotate link ↻</button>
      </div>
      <div class="pnl-url-row">
        <input type="text" id="pnlShareUrlInput" readonly class="in mono" value="Loading…" />
        <button type="button" class="pill" style="padding:8px 12px;font-size:11px;flex-shrink:0;" onclick="copyPnlShareUrl()">Copy</button>
        <a id="pnlShareOpenLink" href="#" target="_blank" rel="noopener" class="pill outline" style="padding:7px 11px;font-size:11px;flex-shrink:0;text-decoration:none;">Open ↗</a>
      </div>
    </div>

    <div class="pnl-sec">
      <label class="pnl-lbl" for="pnlShareTitleInput">Page Title (optional)</label>
      <input type="text" id="pnlShareTitleInput" class="in" style="box-sizing:border-box;" maxlength="60" placeholder="PnL Calendar" />
      <div class="mono" style="font-size:11px;color:var(--muted);margin-top:5px;">Defaults to your account name if left blank.</div>
    </div>

    <div class="pnl-sec">
      <div class="pnl-lbl">Account Stage Badge</div>
      <div id="pnlShareStageRow" class="pnl-stage-row"></div>
    </div>

    <div class="pnl-sec">
      <div class="pnl-lbl">Display Unit</div>
      <div id="pnlShareUnitGrid" class="pnl-vis-grid"></div>
      <div id="pnlShareRRow" class="rr-row" style="display:none;margin-top:7px;margin-bottom:0;">
        <div style="min-width:0;">
          <label for="pnlShareRInput" style="font-size:12px;font-weight:600;color:var(--ink);display:block;">1R Risk Unit ($)</label>
          <div id="pnlShareRHint" class="mono" style="font-size:11px;color:var(--muted);margin-top:1px;">Hides all $ amounts on the public page</div>
        </div>
        <input type="number" id="pnlShareRInput" class="mono" min="1" step="any" placeholder="100" inputmode="decimal" />
      </div>
    </div>

    <div class="pnl-sec">
      <div class="pnl-lbl">Discipline Data</div>
      <label id="pnlShareDiscRow" class="pnl-acct-row" for="pnlShareDiscCheck">
        <div style="min-width:0;">
          <div style="font-size:12px;font-weight:600;color:var(--ink);line-height:1.25;">Include discipline data</div>
          <div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px;line-height:1.3;">Shares in-hours %, max-loss compliance, trading windows, session hours &amp; mood trails</div>
        </div>
        <input type="checkbox" id="pnlShareDiscCheck" onchange="setDraftPnlDiscipline(this.checked)" />
      </label>
    </div>

    <div class="pnl-sec">
      <div class="pnl-lbl">Access Mode</div>
      <div id="pnlShareVisGrid" class="pnl-vis-grid"></div>
      <div id="pnlShareVisHint" class="mono" style="display:none;font-size:11px;color:var(--muted);margin-top:6px;line-height:1.35;">Public accounts on your profile link to each other in the public viewer.</div>
    </div>

    <div id="pnlShareMsg" class="mono" style="font-size:11px;min-height:16px;margin-bottom:8px;color:var(--muted);"></div>

    <button type="button" class="cta" id="pnlShareSaveBtn" onclick="savePnlShareConfig()">Save Share Settings</button>
  </div>
</div>

<script>
const BOOT = ${bootJson};
const RANK_META = ${getRankIconsJson()};
const USER_HANDLE = "${safeHandle}";
const ALL_MOODS = {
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
const CUSTOM_MOOD_ID = "custom_mood";
const MOODS_START = ["calm","focused","anxious","tired","fomo",CUSTOM_MOOD_ID];
const MOODS_LIVE = ["calm","focused","anxious","tilted","fomo",CUSTOM_MOOD_ID];
const MOODS_END = ["disciplined","calm","tilted","greedy","drained",CUSTOM_MOOD_ID];
let CUSTOM_MOOD = { em: "✨", lb: "Custom" };
try {
  const savedSingle = JSON.parse(localStorage.getItem("wot_custom_mood") || "null");
  if (savedSingle && typeof savedSingle === "object") {
    CUSTOM_MOOD = {
      em: String(savedSingle.em || "✨").trim().slice(0, 4) || "✨",
      lb: String(savedSingle.lb || "Custom").trim().slice(0, 16) || "Custom"
    };
  } else {
    const legacyArr = JSON.parse(localStorage.getItem("wot_custom_moods") || "[]");
    if (Array.isArray(legacyArr) && legacyArr[0]) {
      CUSTOM_MOOD = {
        em: String(legacyArr[0].em || "✨").trim().slice(0, 4) || "✨",
        lb: String(legacyArr[0].lb || "Custom").trim().slice(0, 16) || "Custom"
      };
    }
  }
} catch {}
ALL_MOODS[CUSTOM_MOOD_ID] = { em: CUSTOM_MOOD.em, lb: CUSTOM_MOOD.lb };
function escAttr(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
function escHtml(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function saveCustomMoodStore() {
  try { localStorage.setItem("wot_custom_mood", JSON.stringify(CUSTOM_MOOD)); } catch {}
}
function updateCustomMoodInline(emojiRaw, labelRaw, ctx, commit) {
  const nextEm = String(emojiRaw || "").trim().slice(0, 4) || "✨";
  const nextLb = String(labelRaw || "").trim().slice(0, 16) || "Custom";
  CUSTOM_MOOD = { em: nextEm, lb: nextLb };
  ALL_MOODS[CUSTOM_MOOD_ID] = { em: nextEm, lb: nextLb };
  saveCustomMoodStore();
  document.querySelectorAll('[data-custom-mood-em="1"]').forEach((el) => { el.textContent = nextEm; });
  if (popWin && !popWin.closed) {
    popWin.document.querySelectorAll('[data-custom-mood-em="1"]').forEach((el) => { el.textContent = nextEm; });
  }
  renderSettingsCustomMoods();
  if (!commit) return;
  if ((ctx === "live" || ctx === "pop") && activeSession && activeSession.moodLog.length) {
    const targetIdx = (selectedMoodChip && selectedMoodChip.source === "live" && activeSession.moodLog[selectedMoodChip.moodIdx])
      ? selectedMoodChip.moodIdx
      : activeSession.moodLog.length - 1;
    const pt = activeSession.moodLog[targetIdx];
    if (pt && pt.m === CUSTOM_MOOD_ID) {
      pt.em = nextEm;
      pt.lb = nextLb;
      persistSessionMoods(activeSession.id, activeSession.moodLog, true);
    }
    render(false);
    showToast(nextEm + " " + nextLb);
    flashPopToast(nextEm + " " + nextLb);
  } else if (ctx === "day" && selectedMoodChip && selectedMoodChip.source === "day") {
    const a = getAcct();
    const sess = a && a.days[selectedMoodChip.dateKey] && a.days[selectedMoodChip.dateKey].sessions[selectedMoodChip.sessIdx];
    const pt = sess && sess.moodLog[selectedMoodChip.moodIdx];
    if (pt && pt.m === CUSTOM_MOOD_ID) {
      pt.em = nextEm;
      pt.lb = nextLb;
      persistSessionMoods(sess.id, sess.moodLog);
      openDaySheet(selectedMoodChip.dateKey, false);
    }
    showToast(nextEm + " " + nextLb);
  } else if (ctx === "settings") {
    render(false);
    showToast("Custom mood: " + nextEm + " " + nextLb);
    flashPopToast(nextEm + " " + nextLb);
  }
}
function renderMoodDescHtml(activeId, ctx) {
  if (activeId === CUSTOM_MOOD_ID) {
    const emId = "cmEm_" + ctx;
    const lbId = "cmLb_" + ctx;
    const onIn = "updateCustomMoodInline(document.getElementById('" + emId + "').value,document.getElementById('" + lbId + "').value,'" + ctx + "',false)";
    const onCommit = "updateCustomMoodInline(document.getElementById('" + emId + "').value,document.getElementById('" + lbId + "').value,'" + ctx + "',true)";
    return '<div class="mood-desc-edit">'
      + '<input class="mood-desc-em" id="' + emId + '" value="' + escAttr(CUSTOM_MOOD.em) + '" maxlength="4" aria-label="Custom icon" oninput="' + onIn + '" onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();' + onCommit + ';}" />'
      + '<input class="mood-desc-lb" id="' + lbId + '" value="' + escAttr(CUSTOM_MOOD.lb) + '" placeholder="Custom description" maxlength="16" aria-label="Custom mood description" oninput="' + onIn + '" onkeydown="if(event.key===\\'Enter\\'){event.preventDefault();' + onCommit + ';}" />'
      + ((ctx === "live" || ctx === "day") ? '<button type="button" class="mood-desc-ok" aria-label="Save custom mood" onclick="' + onCommit + '"><span aria-hidden="true">✓</span></button>' : '')
      + '</div>';
  }
  return '<span class="mood-desc-txt">' + escAttr(moodLb(activeId || "")) + '</span>';
}
function renderSettingsCustomMoods() {
  const emEl = document.getElementById("setCmEmoji");
  const lbEl = document.getElementById("setCmLabel");
  if (emEl && document.activeElement !== emEl) emEl.value = CUSTOM_MOOD.em;
  if (lbEl && document.activeElement !== lbEl) lbEl.value = CUSTOM_MOOD.lb;
}
function saveCustomMoodFromSettings() {
  const emEl = document.getElementById("setCmEmoji");
  const lbEl = document.getElementById("setCmLabel");
  updateCustomMoodInline(emEl ? emEl.value : "✨", lbEl ? lbEl.value : "Custom", "settings", true);
}
const STAGES = ["eval","funded","live"];
const STAGE_META = {
  eval: { lb: "Eval", badge: "blue", col: "#3b82f6" },
  funded: { lb: "Funded", badge: "green", col: "#10b981" },
  live: { lb: "Live", badge: "dark", col: "#0a0a0b" }
};
function normStage(s) { return (s === "eval" || s === "funded" || s === "live") ? s : "funded"; }

let ACCOUNTS = BOOT.accounts || [];
let TRADING_WINDOWS = BOOT.windows || [];
let JOURNAL_SETTINGS = BOOT.settings || {
  autoDeductFuturesFees: true,
  futuresFees: { ES: 5.76, NQ: 5.76, MES: 1.82, MNQ: 1.82, CL: 5.98, GC: 6.20 }
};
let activeSession = BOOT.activeSession || null;
let TODAY_STR = BOOT.todayUtc5;
let todaySessionHours = Number(BOOT.todaySessionHours || 0);

function readAccountIdFromUrl() {
  try {
    const p = window.location.pathname || "";
    if (p.startsWith("/journal/")) {
      let seg = decodeURIComponent(p.slice("/journal/".length));
      while (seg.endsWith("/")) seg = seg.slice(0, -1);
      if (seg && ACCOUNTS.some((a) => a.id === seg)) return seg;
    }
    const sp = new URLSearchParams(window.location.search || "");
    const q = sp.get("account") || sp.get("acct") || "";
    if (q && ACCOUNTS.some((a) => a.id === q)) return q;
  } catch {}
  return "";
}
function syncAccountUrl(accountId, pushHistory) {
  try {
    const target = accountId ? ("/journal/" + encodeURIComponent(accountId)) : "/journal";
    const hash = window.location.hash || "";
    const nextUrl = target + hash;
    const current = (window.location.pathname || "") + (window.location.search || "") + hash;
    if (current === nextUrl) return;
    if (pushHistory) window.history.pushState({ accountId: accountId || "" }, "", nextUrl);
    else window.history.replaceState({ accountId: accountId || "" }, "", nextUrl);
  } catch {}
}

const initParts = TODAY_STR.split("-").map(Number);
let viewYear = initParts[0] || new Date().getFullYear();
let viewMonth = (initParts[1] || 1) - 1;
let activeAccountId = readAccountIdFromUrl() || (ACCOUNTS[0] && ACCOUNTS[0].id) || "";
let activeStage = normStage(getAcct() && getAcct().stage);
let stageFoldUserToggled = false;
let calMode = (getAcct() && getAcct().platform === "vest_markets") ? "7d" : "5d";
let selectedStartMood = "focused";
let selectedEndMood = "disciplined";
let selectedImportStage = activeStage;
let selectedMoodChip = null;
let pendingCsvText = "";
syncAccountUrl(activeAccountId, false);

function getAcct() { return ACCOUNTS.find((a) => a.id === activeAccountId) || ACCOUNTS[0]; }
function fmtUsd(n) { return "$" + Math.abs(Math.round(n)).toLocaleString("en-US"); }
function fmtSigned(n) { return (n > 0 ? "+" : n < 0 ? "-" : "") + fmtUsd(n); }
function fmtSignedPrecise(n) {
  const num = Number(n) || 0;
  const abs = Math.abs(num);
  const hasCents = Math.abs(abs - Math.round(abs)) > 0.001;
  const formatted = abs.toLocaleString("en-US", hasCents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 });
  return (num > 0 ? "+" : num < 0 ? "-" : "") + "$" + formatted;
}
function fmtCompact(n) {
  const s = n > 0 ? "+" : n < 0 ? "-" : "";
  const a = Math.abs(n);
  return a >= 1000 ? s + "$" + (a / 1000).toFixed(1) + "k" : s + "$" + Math.round(a);
}
function pad2(n) { return String(n).padStart(2, "0"); }
function toMins(hhmm) { const [h, m] = String(hhmm || "00:00").split(":").map(Number); return (h || 0) * 60 + (m || 0); }
function minsToHhmm(m) { const x = ((m % 1440) + 1440) % 1440; return pad2(Math.floor(x / 60)) + ":" + pad2(x % 60); }
function localTzLabel() {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" }).formatToParts(new Date());
    return (parts.find((p) => p.type === "timeZoneName")?.value || "LOC").slice(0, 5);
  } catch { return "LOC"; }
}
function localOffsetFromUtc5Mins() {
  // JS getTimezoneOffset() is minutes behind UTC (e.g. Tokyo = -540). UTC-5 is +300 behind UTC.
  return 300 - new Date().getTimezoneOffset();
}
function utc5ToLocalStr(hhmm) { return minsToHhmm(toMins(hhmm) + localOffsetFromUtc5Mins()); }
function getNowUtc5() {
  const d = new Date(Date.now() - 5 * 3600 * 1000);
  return {
    tradeDate: d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate()),
    timeUtc5: pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes())
  };
}
function getNowLocalStr() {
  const d = new Date();
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}
function em(id) {
  if (id && typeof id === "object") return id.em || (ALL_MOODS[id.m] && ALL_MOODS[id.m].em) || "•";
  return (ALL_MOODS[id] && ALL_MOODS[id].em) || "•";
}
function moodLb(id) {
  if (id && typeof id === "object") return id.lb || (ALL_MOODS[id.m] && ALL_MOODS[id.m].lb) || id.m || "";
  return (ALL_MOODS[id] && ALL_MOODS[id].lb) || String(id || "");
}

// Dialog keyboard & focus management (Escape + focus restore)
(function(){
  let _lastFocused = null;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openSheets = document.querySelectorAll('.sheet-bg.open');
    if (!openSheets.length) return;
    const top = openSheets[openSheets.length - 1];
    if (top.id === 'purgeSheet' && typeof clearPurgeArm === 'function') clearPurgeArm();
    if ((top.id === 'tradeSheet' || top.id === 'daySheet') && typeof clearTradeDelArm === 'function') clearTradeDelArm();
    top.classList.remove('open');
  });
  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      const el = m.target;
      if (el.classList && el.classList.contains('sheet-bg')) {
        if (el.classList.contains('open')) {
          _lastFocused = document.activeElement;
          const first = el.querySelector('input:not([type=hidden]),select,textarea,button,[tabindex]');
          if (first) setTimeout(() => first.focus(), 0);
        } else if (_lastFocused && typeof _lastFocused.focus === 'function') {
          _lastFocused.focus();
          _lastFocused = null;
        }
      }
    }
  });
  document.querySelectorAll('.sheet-bg').forEach((s) => mo.observe(s, { attributes: true, attributeFilter: ['class'] }));
})();
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function onMoodChipKey(e, scope, idx) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectMoodChip(scope, idx); } }
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window._t);
  window._t = setTimeout(() => { el.style.display = "none"; }, 1800);
}
async function api(url, opts) {
  const res = await fetch(url, Object.assign({ headers: { "Content-Type": "application/json" } }, opts || {}));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
async function refreshFromServer(keepAccountId) {
  const data = await api("/api/admin/journal", { method: "GET" });
  ACCOUNTS = data.accounts || [];
  TRADING_WINDOWS = data.windows || [];
  if (data.settings) JOURNAL_SETTINGS = data.settings;
  activeSession = data.activeSession || null;
  TODAY_STR = data.todayUtc5;
  todaySessionHours = Number(data.todaySessionHours || 0);
  if (keepAccountId && ACCOUNTS.some((a) => a.id === keepAccountId)) activeAccountId = keepAccountId;
  else if (!ACCOUNTS.some((a) => a.id === activeAccountId)) activeAccountId = (ACCOUNTS[0] && ACCOUNTS[0].id) || "";
  syncAccountUrl(activeAccountId, false);
  render(true);
}

function isChipSelected(source, dateKey, sessIdx, i) {
  return !!(selectedMoodChip && selectedMoodChip.source === source && (selectedMoodChip.dateKey || "") === (dateKey || "") && (selectedMoodChip.sessIdx || 0) === (sessIdx || 0) && selectedMoodChip.moodIdx === i);
}
function moodChipsHtml(log, source, dateKey, sessIdx) {
  if (!log || !log.length) return '<span class="mono" style="font-size:11px;color:var(--subtle);">—</span>';
  return log.map((pt, i) => {
    const isLast = i === log.length - 1;
    const isEd = isChipSelected(source, dateKey, sessIdx, i);
    const args = "'" + source + "','" + (dateKey || "") + "'," + (sessIdx || 0) + "," + i;
    const bpmNum = Number(pt.bpm);
    const hasBpm = Number.isFinite(bpmNum) && bpmNum >= 30 && bpmNum <= 240;
    const bioTag = hasBpm
      ? '<span class="m-bpm' + (bpmNum >= 110 ? ' spike' : bpmNum >= 95 ? ' high' : '') + ' mono">· ' + Math.round(bpmNum) + '♡</span>'
      : '';
    return (i > 0 ? '<span class="m-arrow">→</span>' : '')
      + '<span class="m-chip' + (isEd ? ' editing' : isLast ? ' latest' : '') + '" role="button" tabindex="0" onclick="selectMoodChip(' + args + ')" onkeydown="onMoodChipKey(event,' + args + ')" title="' + moodLb(pt) + ' · Tap to edit">'
      + '<span>' + em(pt) + '</span><span class="mt mono">' + pt.t + '</span>' + bioTag
      + '<button type="button" class="m-del" onclick="event.stopPropagation();deleteMoodChip(' + args + ')" aria-label="Delete">×</button>'
      + '</span>';
  }).join("");
}
function scrollTrailsToEnd(scope) {
  requestAnimationFrame(() => {
    (scope || document).querySelectorAll(".mood-trail").forEach((el) => { el.scrollLeft = el.scrollWidth; });
  });
}

async function persistSessionMoods(sessionId, moodLog, includeTelemetry) {
  try {
    const bodyObj = { moodLog };
    if (includeTelemetry && activeSession && activeSession.id === sessionId) {
      bodyObj.telemetryLog = sessionTelemetry;
    }
    await api("/api/admin/journal/sessions/" + encodeURIComponent(sessionId) + "/moods", {
      method: "POST",
      body: JSON.stringify(bodyObj)
    });
  } catch (e) {
    showToast(e.message || "Could not sync trades. Check your connection and try again.");
  }
}

function selectMoodChip(source, dateKey, sessIdx, moodIdx) {
  if (isChipSelected(source, dateKey, sessIdx, moodIdx)) selectedMoodChip = null;
  else selectedMoodChip = { source, dateKey: dateKey || "", sessIdx: sessIdx || 0, moodIdx };
  if (source === "live") render(false);
  else if (source === "stop") renderStopTrail();
  else if (source === "day") openDaySheet(dateKey, false);
}

async function deleteMoodChip(source, dateKey, sessIdx, moodIdx) {
  let log = null, sessId = null;
  if (source === "live" || source === "stop") {
    log = activeSession ? activeSession.moodLog : null;
    sessId = activeSession ? activeSession.id : null;
  } else {
    const a = getAcct();
    const sess = a && a.days[dateKey] && a.days[dateKey].sessions[sessIdx];
    log = sess ? sess.moodLog : null;
    sessId = sess ? sess.id : null;
  }
  if (!log || !log[moodIdx]) return;
  const removed = log.splice(moodIdx, 1)[0];
  selectedMoodChip = null;
  render(false);
  if (source === "stop") renderStopTrail();
  if (source === "day") openDaySheet(dateKey, false);
  showToast("Deleted " + em(removed) + " @ " + removed.t);
  if (sessId) await persistSessionMoods(sessId, log, source === "live" || source === "stop");
}

async function tapLiveMood(moodId) {
  if (!activeSession) return;
  const mInfo = ALL_MOODS[moodId];
  if (selectedMoodChip && selectedMoodChip.source === "live" && activeSession.moodLog[selectedMoodChip.moodIdx]) {
    const pt = activeSession.moodLog[selectedMoodChip.moodIdx];
    pt.m = moodId;
    if (moodId.startsWith("custom_") && mInfo) { pt.em = mInfo.em; pt.lb = mInfo.lb; }
    else { delete pt.em; delete pt.lb; }
    selectedMoodChip = null;
    render(false);
    showToast("Edited → " + em(moodId) + " @ " + pt.t);
    await persistSessionMoods(activeSession.id, activeSession.moodLog, true);
    return;
  }
  const tStr = getNowUtc5().timeUtc5;
  const pt = { t: tStr, m: moodId };
  if (moodId.startsWith("custom_") && mInfo) { pt.em = mInfo.em; pt.lb = mInfo.lb; }
  if (hrCurrentBpm) pt.bpm = hrCurrentBpm;
  activeSession.moodLog.push(pt);
  recordTelemetrySample(true);
  render(true);
  const bioSuffix = hrCurrentBpm ? (" · " + hrCurrentBpm + "♡") : "";
  showToast(em(moodId) + " " + moodLb(moodId) + " @ " + tStr + bioSuffix);
  await persistSessionMoods(activeSession.id, activeSession.moodLog, true);
}

async function replaceDayMood(moodId) {
  if (!selectedMoodChip || selectedMoodChip.source !== "day") return;
  const { dateKey, sessIdx, moodIdx } = selectedMoodChip;
  const a = getAcct();
  const sess = a && a.days[dateKey] && a.days[dateKey].sessions[sessIdx];
  if (!sess || !sess.moodLog[moodIdx]) return;
  const pt = sess.moodLog[moodIdx];
  pt.m = moodId;
  if (moodId === CUSTOM_MOOD_ID) { pt.em = CUSTOM_MOOD.em; pt.lb = CUSTOM_MOOD.lb; }
  else { delete pt.em; delete pt.lb; }
  const t = pt.t;
  if (moodId !== CUSTOM_MOOD_ID) selectedMoodChip = null;
  render(false);
  openDaySheet(dateKey, false);
  showToast("Edited → " + em(moodId) + " " + moodLb(moodId) + " @ " + t);
  await persistSessionMoods(sess.id, sess.moodLog);
}

function setActiveStage(st) {
  activeStage = st === "all" ? "all" : normStage(st);
  render(false);
}
function renderStageSeg(containerId, currentStage, fnName) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = STAGES.map((st) =>
    '<button type="button" class="' + (currentStage === st ? 'on' : '') + '" onclick="' + fnName + '(\\'' + st + '\\')">' + STAGE_META[st].lb + '</button>'
  ).join("");
}
function selectAccount(accountId, pushHistory) {
  const acct = ACCOUNTS.find((a) => a.id === accountId);
  if (!acct) return;
  activeAccountId = acct.id;
  activeStage = normStage(acct.stage);
  stageFoldUserToggled = false;
  const _fold = document.getElementById("stageFold");
  if (_fold) _fold.open = false;
  calMode = acct.platform === "vest_markets" ? "7d" : "5d";
  const b5 = document.getElementById("btn5d");
  const b7 = document.getElementById("btn7d");
  if (b5) b5.className = calMode === "5d" ? "on" : "";
  if (b7) b7.className = calMode === "7d" ? "on" : "";
  selectedMoodChip = null;
  syncAccountUrl(acct.id, !!pushHistory);
  render(true);
}
function cycleAccount(delta) {
  if (!ACCOUNTS.length) return;
  const idx = ACCOUNTS.findIndex((a) => a.id === activeAccountId);
  const next = (idx + delta + ACCOUNTS.length) % ACCOUNTS.length;
  selectAccount(ACCOUNTS[next].id, true);
}
window.addEventListener("popstate", () => {
  const nextId = readAccountIdFromUrl() || (ACCOUNTS[0] && ACCOUNTS[0].id) || "";
  if (nextId && nextId !== activeAccountId) selectAccount(nextId, false);
});
const MARKET_SESSIONS = [
  { id: "asia",   label: "ASIA",     offsetStart: 0,    offsetEnd: 540,  range: "18:00–03:00" },
  { id: "london", label: "LONDON",   offsetStart: 540,  offsetEnd: 870,  range: "03:00–08:30" },
  { id: "ny",     label: "NY",       offsetStart: 870,  offsetEnd: 1380, range: "08:30–17:00" },
  { id: "brk",    label: "ROLLOVER", offsetStart: 1380, offsetEnd: 1440, range: "17:00–18:00" }
];
function clockToFuturesOffset(clockMins) { return ((clockMins - 18 * 60) % 1440 + 1440) % 1440; }
function windowToFuturesSpan(w) {
  const sOff = clockToFuturesOffset(toMins(w.startUtc5));
  let eOff = clockToFuturesOffset(toMins(w.endUtc5));
  if (eOff <= sOff) eOff = 1440;
  return { sOff, eOff };
}
function getMarketSession(offsetMins) {
  for (let i = 0; i < MARKET_SESSIONS.length; i++) {
    const s = MARKET_SESSIONS[i];
    if (offsetMins >= s.offsetStart && offsetMins < s.offsetEnd) return s;
  }
  return MARKET_SESSIONS[3];
}
function getActiveRuleWindow(offsetMins) {
  for (let i = 0; i < TRADING_WINDOWS.length; i++) {
    const w = TRADING_WINDOWS[i];
    const { sOff, eOff } = windowToFuturesSpan(w);
    if (offsetMins >= sOff && offsetMins < eOff) return { win: w, minsLeft: eOff - offsetMins };
  }
  return null;
}
function getNextRuleWindow(offsetMins) {
  if (!TRADING_WINDOWS.length) return null;
  let best = null;
  for (let i = 0; i < TRADING_WINDOWS.length; i++) {
    const w = TRADING_WINDOWS[i];
    const { sOff } = windowToFuturesSpan(w);
    const wait = sOff > offsetMins ? (sOff - offsetMins) : (1440 - offsetMins + sOff);
    if (!best || wait < best.wait) best = { win: w, wait };
  }
  return best;
}
function fmtDurMins(m) {
  const mins = Math.max(1, Math.round(m));
  const h = Math.floor(mins / 60);
  const r = mins % 60;
  return h > 0 ? (h + "h" + (r > 0 ? " " + r + "m" : "")) : (r + "m");
}
function getActiveWindow(utc5Str) {
  const hit = getActiveRuleWindow(clockToFuturesOffset(toMins(utc5Str)));
  return hit ? hit.win : null;
}
function setCalMode(m) {
  calMode = m;
  document.getElementById("btn5d").className = m === "5d" ? "on" : "";
  document.getElementById("btn7d").className = m === "7d" ? "on" : "";
  render(false);
}
function shiftMonth(delta) {
  viewMonth += delta;
  if (viewMonth < 0) { viewMonth = 11; viewYear--; }
  if (viewMonth > 11) { viewMonth = 0; viewYear++; }
  render(false);
}
function jumpToday() {
  const p = TODAY_STR.split("-").map(Number);
  if (p[0] && p[1]) {
    viewYear = p[0];
    viewMonth = p[1] - 1;
  }
  render(false);
}
function getMondayWeekStart(dateStr) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
function getMonthTradingStats(year, month, is7d) {
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  let total = 0, elapsed = 0, remaining = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dow = (new Date(Date.UTC(year, month, d)).getUTCDay() + 6) % 7;
    if (!is7d && dow >= 5) continue;
    total++;
    const key = year + "-" + pad2(month + 1) + "-" + pad2(d);
    if (key <= TODAY_STR) elapsed++; else remaining++;
  }
  return { total, elapsed, remaining };
}

function render(pinEnd = true) {
  const a = getAcct();
  if (!a) return;
  const idx = ACCOUNTS.findIndex((x) => x.id === a.id);
  const is7d = calMode === "7d";
  document.getElementById("btn5d").className = is7d ? "" : "on";
  document.getElementById("btn7d").className = is7d ? "on" : "";

  document.getElementById("acctTitle").textContent = a.firm + " · " + a.label;
  const platName = a.platform === "vest_markets" ? "Vest" : a.platform === "tradovate" ? "Tradovate" : "Other";
  document.getElementById("acctSub").textContent = platName + " · " + (idx + 1) + "/" + ACCOUNTS.length + " accounts";
  const sb = document.getElementById("acctStage");
  if (sb) sb.textContent = a.stage === "eval" ? "Eval" : a.stage === "funded" ? "Funded" : a.stage === "live" ? "Live" : "Blown";
  const rkSlot = document.getElementById("acctRankSlot");
  if (rkSlot) rkSlot.innerHTML = renderRankPill(a.rank, { interactive: true });
  const aLed = document.getElementById("acctLed");
  if (aLed) {
    aLed.className = "led " + (a.stage === "blown" ? "lr" : a.stage === "eval" ? "lb" : "lg");
    aLed.title = a.stage.toUpperCase();
    aLed.setAttribute("aria-label", a.stage.toUpperCase());
  }

  // 2. Live 24h UTC-5 Futures-Day Timeline + Discipline Rule Overlay
  const nowParts = getNowUtc5();
  const nowDateUtc5 = new Date(Date.now() - 5 * 3600 * 1000);
  TODAY_STR = nowParts.tradeDate;
  const curUtc5 = nowParts.timeUtc5;
  const curOffset = clockToFuturesOffset(toMins(curUtc5));
  const mkt = getMarketSession(curOffset);
  const activeRule = getActiveRuleWindow(curOffset);
  const nextRule = activeRule ? null : getNextRuleWindow(curOffset);

  const clkEl = document.getElementById("utc5Clock");
  if (clkEl) clkEl.textContent = curUtc5;
  const secEl = document.getElementById("utc5Sec");
  if (secEl) secEl.textContent = ":" + pad2(nowDateUtc5.getUTCSeconds());
  const mktShort = mkt.id === "asia" ? "Asia" : mkt.id === "london" ? "LDN" : mkt.id === "ny" ? "NY" : "Rollover";
  const mktEl = document.getElementById("mktLabel");
  if (mktEl) mktEl.textContent = mktShort;
  const mktRangeEl = document.getElementById("mktRange");
  if (mktRangeEl) mktRangeEl.textContent = mkt.range;
  const locEl = document.getElementById("localClockSub");
  if (locEl) locEl.textContent = localTzLabel() + " " + getNowLocalStr();

  const lblMap = { asia: "lblAsia", london: "lblLondon", ny: "lblNy", brk: "lblBrk" };
  MARKET_SESSIONS.forEach((s) => {
    const el = document.getElementById(lblMap[s.id]);
    if (el) el.className = "sess-seg-lbl" + (mkt.id === s.id ? " active" : "");
  });

  const segsHtml = '<div class="sess-segs">' + MARKET_SESSIONS.map((s) => {
    const span = s.offsetEnd - s.offsetStart;
    const isPast = curOffset >= s.offsetEnd;
    const isCur = mkt.id === s.id;
    const fillPct = isCur ? Math.max(2, Math.min(100, ((curOffset - s.offsetStart) / span) * 100)) : 0;
    const cls = "sess-seg z-" + s.id + (s.id === "brk" ? " brk" : "") + (isPast ? " past" : "") + (isCur ? " cur" : "");
    return '<div class="' + cls + '" style="flex:' + span + ';" title="' + s.label + ' · ' + s.range + ' UTC-5">'
      + (isCur ? '<div class="sess-seg-fill" style="width:' + fillPct.toFixed(1) + '%;"></div>' : '')
      + '</div>';
  }).join("") + '</div>';
  const ruleBandsHtml = TRADING_WINDOWS.map((w) => {
    const { sOff, eOff } = windowToFuturesSpan(w);
    const left = (sOff / 1440) * 100;
    const width = Math.max(2, ((eOff - sOff) / 1440) * 100);
    const isHit = activeRule && activeRule.win.id === w.id;
    return '<button type="button" class="rule-band' + (isHit ? ' active' : '') + '" style="left:' + left.toFixed(2) + '%;width:' + width.toFixed(2) + '%;" onclick="openHoursSheet()" title="' + w.name + ' (' + w.startUtc5 + '–' + w.endUtc5 + ' UTC-5)" aria-label="Edit trading window ' + escAttr(w.name) + '"></button>';
  }).join("");
  const nowPct = (curOffset / 1440) * 100;
  const ruleRailHtml = TRADING_WINDOWS.length ? ('<div class="sess-rule-rail">' + ruleBandsHtml + '</div>') : '';
  const trackEl = document.getElementById("tlTrack");
  if (trackEl) trackEl.innerHTML = segsHtml + ruleRailHtml + '<div class="sess-now-tick" style="left:' + nowPct.toFixed(2) + '%;"></div>';

  const sessCard = document.getElementById("sessCard");
  const sessFoot = document.getElementById("sessFoot");
  if (activeSession) {
    sessCard.className = "sess-card live s-" + mkt.id;
    const elapsedSec = Math.max(0, Math.floor((Date.now() - activeSession.startedTs) / 1000));
    const hh = Math.floor(elapsedSec / 3600);
    const mm = Math.floor((elapsedSec % 3600) / 60);
    const ss = elapsedSec % 60;
    const dur = (hh > 0 ? pad2(hh) + ":" : "") + pad2(mm) + ":" + pad2(ss);

    const isEditingLive = !!(selectedMoodChip && selectedMoodChip.source === "live" && activeSession.moodLog[selectedMoodChip.moodIdx]);
    const editPt = isEditingLive ? activeSession.moodLog[selectedMoodChip.moodIdx] : null;
    const activeMood = isEditingLive ? editPt.m : (activeSession.moodLog[activeSession.moodLog.length - 1]?.m || null);
    const moodBtns = MOODS_LIVE.map((mId) => {
      const isCus = mId === CUSTOM_MOOD_ID;
      return '<button type="button" class="lm-btn' + (isCus ? ' custom-slot' : '') + (activeMood === mId ? ' on' : '') + '" title="' + escAttr(moodLb(mId)) + '" onclick="tapLiveMood(\\'' + mId + '\\')">'
        + '<span class="em"' + (isCus ? ' data-custom-mood-em="1"' : '') + '>' + em(mId) + '</span></button>';
    }).join("");
    const prevScroll = document.getElementById("liveMoodTrail")?.scrollLeft || 0;
    const hrStats = getLiveHrSummary();
    const ruleBadgeHtml = activeRule
      ? '<span class="mono" style="font-size:11px;font-weight:700;color:#047857;" title="In trading window">' + activeRule.win.name + '</span>'
      : '<span class="st-icon amber" title="Outside trading hours" aria-label="Outside trading hours">!</span>';
    sessFoot.innerHTML = ''
      + '<div class="sess-foot-row">'
      + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">'
      + '<span class="led lg pulse" aria-hidden="true"></span><span class="mono" style="font-size:11px;font-weight:700;color:var(--g);">LIVE</span>'
      + '<strong class="mono" id="liveTimerVal" style="font-size:14.5px;">' + dur + '</strong>'
      + ruleBadgeHtml
      + '<span id="liveHrReadout" class="' + (hrStats ? ('hr-live-tag ' + hrToneClass(hrStats.bpm) + ' mono') : 'mono') + '" style="' + (hrStats ? '' : 'display:none;') + '">' + (hrStats ? hrStats.html : '') + '</span>'
      + (isEditingLive
          ? '<span class="mono" style="font-size:11px;font-weight:700;color:#b45309;" title="Editing mood">✎ ' + editPt.t + '</span>'
          : '<span class="mono" style="font-size:11px;color:var(--muted);" title="Logged moods">· ' + activeSession.moodLog.length + '</span>')
      + '</div>'
      + '<button type="button" class="btn-stop" onclick="openStopSheet()">■ Stop</button>'
      + '</div>'
      + '<div class="mood-trail" id="liveMoodTrail">' + moodChipsHtml(activeSession.moodLog, "live") + '</div>'
      + '<div class="live-mood-bar' + (isEditingLive ? ' editing' : '') + '">' + moodBtns + '</div>'
      + '<div class="mood-desc-bar" id="liveMoodDesc" style="margin-bottom:0;">' + renderMoodDescHtml(activeMood, "live") + '</div>';
    if (pinEnd) scrollTrailsToEnd(sessFoot);
    else { const tEl = document.getElementById("liveMoodTrail"); if (tEl) tEl.scrollLeft = prevScroll; }
  } else {
    sessCard.className = "sess-card s-" + mkt.id;
    const hrs = Number(todaySessionHours || 0).toFixed(1);
    if (activeRule) {
      sessFoot.innerHTML = ''
        + '<div class="sess-foot-row">'
        + '<div class="rule-status">'
        + '<div class="rule-line"><span class="led lg pulse" aria-hidden="true"></span><span>' + activeRule.win.name + '</span></div>'
        + '<div class="rule-sub mono">' + activeRule.win.startUtc5 + '–' + activeRule.win.endUtc5 + ' · ' + fmtDurMins(activeRule.minsLeft) + ' left · ' + hrs + 'h today</div>'
        + '</div>'
        + '<button type="button" class="btn-start" onclick="openStartSheet()">● Start</button>'
        + '</div>';
    } else {
      const nextText = nextRule
        ? ('Next: ' + nextRule.win.name + ' ' + nextRule.win.startUtc5 + ' (in ' + fmtDurMins(nextRule.wait) + ')')
        : 'No trading window set · Tap Hours';
      sessFoot.innerHTML = ''
        + '<div class="sess-foot-row">'
        + '<div class="rule-status">'
        + '<div class="rule-line"><span class="led la" aria-hidden="true"></span><span style="color:var(--a);">Off-hours ·</span><span class="mono" style="font-size:11px;color:var(--ink);font-weight:700;">' + hrs + 'h today</span></div>'
        + '<div class="rule-sub mono">' + nextText + '</div>'
        + '</div>'
        + '<button type="button" class="btn-start off-hours" onclick="openStartSheet()" title="Outside your allowed hours">● Start</button>'
        + '</div>';
    }
  }

  // 3. Timeseries Stage Journey & Consistency Hero (Cumulative across account; only calendar grid switches months)
  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  document.getElementById("monthLabel").textContent = monthNames[viewMonth] + " " + viewYear;
  const todayParts = TODAY_STR.split("-").map(Number);

  const computeStageMetrics = (acct, st) => {
    const baseGoal = Math.max(1, Number((acct.stageGoals && acct.stageGoals[st]) || 1));
    const total = Number((acct.stageTotals && acct.stageTotals[st]) || 0);
    const rawCons = acct.stageConsistency ? acct.stageConsistency[st] : null;
    const consPct = (rawCons && rawCons > 0 && rawCons < 100) ? Number(rawCons) : null;
    const rawMaxDd = acct.stageMaxDrawdown ? acct.stageMaxDrawdown[st] : null;
    const maxDd = (rawMaxDd && Number(rawMaxDd) > 0) ? Number(rawMaxDd) : null;
    const bestDay = Math.max(0, Number((acct.stageBestDay && acct.stageBestDay[st]) || 0));
    const todayEntry = acct.days && acct.days[TODAY_STR];
    const todayPnl = (todayEntry && todayEntry.stagePnl && todayEntry.stagePnl[st] !== null && todayEntry.stagePnl[st] !== undefined)
      ? Number(todayEntry.stagePnl[st]) : 0;
    let effectiveGoal = baseGoal;
    let dayCap = null;
    let goalExpanded = false;
    if (consPct) {
      const baseCap = Math.floor(baseGoal * (consPct / 100));
      if (bestDay > baseCap) {
        effectiveGoal = Math.max(baseGoal, Math.ceil(bestDay / (consPct / 100)));
        dayCap = Math.floor(bestDay);
        goalExpanded = effectiveGoal > baseGoal;
      } else {
        dayCap = baseCap;
      }
    }
    let runPnl = 0, peakPnl = 0;
    if (maxDd && acct.days) {
      Object.keys(acct.days).sort().forEach((ds) => {
        const e = acct.days[ds];
        if (e && e.stagePnl && e.stagePnl[st] !== null && e.stagePnl[st] !== undefined) {
          runPnl += Number(e.stagePnl[st]);
          if (runPnl > peakPnl) peakPnl = runPnl;
        }
      });
    }
    const usedDd = maxDd ? Math.max(0, peakPnl - total) : 0;
    const ddLeft = maxDd ? Math.max(0, maxDd - usedDd) : null;
    const remaining = Math.max(0, effectiveGoal - total);
    const curRatio = total > 0 ? Math.round((bestDay / total) * 100) : 0;
    let started = total !== 0;
    if (!started && acct.days) {
      for (const entry of Object.values(acct.days)) {
        if (entry.stagePnl && entry.stagePnl[st] !== null && entry.stagePnl[st] !== undefined) { started = true; break; }
        if ((entry.sessions || []).some((s) => normStage(s.stage) === st)) { started = true; break; }
      }
    }
    const pct = Math.round((total / effectiveGoal) * 100);
    const done = started && total >= effectiveGoal;
    return { baseGoal, effectiveGoal, total, consPct, maxDd, ddLeft, bestDay, todayPnl, dayCap, goalExpanded, remaining, curRatio, started, pct, done };
  };

  const stageMap = {
    eval: computeStageMetrics(a, "eval"),
    funded: computeStageMetrics(a, "funded"),
    live: computeStageMetrics(a, "live")
  };
  const stEval = stageMap.eval;
  const stFund = stageMap.funded;
  const stLive = stageMap.live;
  const isAll = activeStage === "all";
  const acctStageNorm = normStage(a.stage);
  const curAcctStage = stLive.started || acctStageNorm === "live" ? "live" : stFund.started || acctStageNorm === "funded" ? "funded" : acctStageNorm;
  const evalGraduated = (acctStageNorm === "funded" || acctStageNorm === "live") && stEval.started && stEval.total >= 0;
  const fundGraduated = acctStageNorm === "live" && stFund.started && stFund.total >= 0;
  const combinedTotal = Math.round((stEval.total + stFund.total + stLive.total) * 100) / 100;

  let railPct = 0;
  if (stLive.started || acctStageNorm === "live") railPct = 100;
  else if (stEval.done || evalGraduated || acctStageNorm === "funded" || stFund.started) railPct = 50 + Math.min(50, Math.max(0, stFund.pct) * 0.5);
  else railPct = Math.min(50, Math.max(0, stEval.pct) * 0.5);
  const railColor = (stLive.started || acctStageNorm === "live") ? "#0a0a0b" : (stFund.started || acctStageNorm === "funded") ? "#10b981" : "#3b82f6";

  const foldSummaryEl = document.getElementById("foldSummary");
  if (foldSummaryEl) {
    const fParts = [];
    STAGES.forEach((st) => {
      const m = stageMap[st];
      if (m.started || st === acctStageNorm) {
        const col = m.total > 0 ? "#047857" : m.total < 0 ? "#dc2626" : "var(--muted)";
        fParts.push('<span>' + STAGE_META[st].lb + ' <strong style="color:' + col + ';">' + (m.started ? fmtCompact(m.total) : '$0') + '</strong></span>');
      }
    });
    foldSummaryEl.innerHTML = fParts.length > 1 ? fParts.join(' <span style="color:var(--border);">·</span> ') : '';
  }

  const allBtn = document.getElementById("btnAllStages");
  if (allBtn) {
    allBtn.className = "pipe-all-btn mono" + (isAll ? " on" : "");
    allBtn.textContent = (stEval.started || stFund.started || stLive.started) ? ("All · " + fmtCompact(combinedTotal)) : "All stages";
  }

  const pipeNodesHtml = STAGES.map((st, i) => {
    const m = stageMap[st];
    const isSel = activeStage === st;
    const isDone = m.done || (st === "eval" && evalGraduated) || (st === "funded" && fundGraduated);
    const isActiveSt = m.started || st === acctStageNorm;
    const cls = "pipe-node"
      + (isDone ? " done" : isActiveSt ? (" active-" + st) : "")
      + (isSel ? " selected" : (isAll && m.started) ? " all-hi" : "");
    const dotTxt = isDone ? "✓" : String(i + 1);
    const pnlCol = m.total > 0 ? "#047857" : m.total < 0 ? "#dc2626" : "var(--subtle)";
    return '<button type="button" class="' + cls + '" onclick="setActiveStage(\\'' + st + '\\')">'
      + '<span class="p-dot mono">' + dotTxt + '</span>'
      + '<div class="p-card">'
      + '<div class="p-lbl mono">' + STAGE_META[st].lb.toUpperCase() + '</div>'
      + '<div class="p-pnl num mono" style="color:' + pnlCol + ';">' + (m.started ? fmtCompact(m.total) : '$0') + '</div>'
      + '<div class="p-sub mono" style="color:' + (m.goalExpanded ? '#b45309' : 'var(--subtle)') + ';">/ ' + fmtCompact(m.effectiveGoal).replace("+", "") + '</div>'
      + '</div>'
      + '</button>';
  }).join("");
  document.getElementById("pipeRail").innerHTML = ''
    + '<div class="pipe-track-bg"></div>'
    + '<div class="pipe-track-fill" style="width:' + (railPct * 0.6666).toFixed(1) + '%;background:' + railColor + ';"></div>'
    + pipeNodesHtml;

  const sortedDates = Object.keys(a.days || {}).sort();
  const series = [];
  sortedDates.forEach((ds) => {
    const entry = a.days[ds];
    if (!entry || !entry.stagePnl) return;
    if (isAll) {
      STAGES.forEach((st) => {
        const v = entry.stagePnl[st];
        if (v !== null && v !== undefined) series.push({ ds, stage: st, pnl: Number(v) });
      });
    } else {
      const v = entry.stagePnl[activeStage];
      if (v !== null && v !== undefined) series.push({ ds, stage: activeStage, pnl: Number(v) });
    }
  });

  let winDays = 0, lossDays = 0, breachDays = 0;
  Object.entries(a.days || {}).forEach(([, entry]) => {
    const sp = isAll ? entry.pnl : (entry.stagePnl ? entry.stagePnl[activeStage] : null);
    if (sp !== null && sp !== undefined) {
      if (sp > 0) winDays++; else if (sp < 0) lossDays++;
    }
    const stBreaches = isAll ? (entry.breaches || []) : (entry.breaches || []).filter((b) => normStage(b.stage) === activeStage);
    if (stBreaches.length) breachDays++;
  });

  const focusSt = isAll ? curAcctStage : activeStage;
  const focusM = stageMap[focusSt];
  const totalPnl = isAll ? combinedTotal : focusM.total;
  const activeGoal = isAll
    ? (((stEval.started ? stEval.effectiveGoal : 0) + (stFund.started ? stFund.effectiveGoal : 0) + (stLive.started ? stLive.effectiveGoal : 0)) || stageMap[curAcctStage].effectiveGoal)
    : focusM.effectiveGoal;
  const pct = Math.round((totalPnl / Math.max(1, activeGoal)) * 100);
  const remainingAmt = Math.max(0, activeGoal - totalPnl);
  const weeklyTarget = Math.round(activeGoal / 4);

  const heroEl = document.getElementById("heroPnl");
  heroEl.textContent = fmtSigned(totalPnl);
  heroEl.style.color = totalPnl >= 0 ? "var(--ink)" : "#dc2626";
  const hsb = document.getElementById("heroStageBadge");
  const hsbLbl = isAll ? "All Stages" : STAGE_META[activeStage].lb;
  const ringCol = totalPnl < 0 ? "#dc2626" : isAll ? "#0a0a0b" : STAGE_META[activeStage].col;
  if (hsb) {
    hsb.title = hsbLbl;
    hsb.setAttribute("aria-label", hsbLbl);
  }
  const hsd = document.getElementById("heroStageDot");
  if (hsd) hsd.style.background = isAll ? "#0a0a0b" : STAGE_META[activeStage].col;
  const hsn = document.getElementById("heroStageName");
  if (hsn) hsn.textContent = hsbLbl + (!isAll && focusM.goalExpanded ? " ↑" : "");
  document.getElementById("heroGoal").textContent = "/ " + fmtUsd(activeGoal);

  const clamped = Math.max(0, Math.min(100, pct));
  const goalFill = document.getElementById("goalFill");
  if (goalFill) {
    goalFill.style.width = clamped + "%";
    goalFill.style.background = ringCol;
  }
  const pctEl = document.getElementById("ringPct");
  if (pctEl) {
    pctEl.textContent = pct + "%";
    pctEl.style.color = totalPnl < 0 ? "#dc2626" : "var(--ink)";
  }

  // Compact Inline Sparkline SVG (88x30) + Legend only in All-Stages view
  const tsHeadEl = document.getElementById("tsHead");
  if (tsHeadEl) tsHeadEl.style.display = isAll ? "flex" : "none";
  document.getElementById("tsTitle").textContent = isAll ? "Combined" : "";
  document.getElementById("tsLegend").innerHTML = isAll
    ? '<span><i class="ts-dot" style="background:#3b82f6;"></i>Eval</span>'
      + '<span><i class="ts-dot" style="background:#10b981;"></i>Funded</span>'
      + (stLive.started ? '<span><i class="ts-dot" style="background:#0a0a0b;"></i>Live</span>' : '')
    : "";

  const W = 88, H = 30, padX = 3, padY = 4;
  if (!series.length) {
    document.getElementById("tsSvg").innerHTML = '<line x1="2" y1="15" x2="86" y2="15" stroke="#e4e4e7" stroke-width="1.25" stroke-dasharray="2 3"/>';
  } else {
    let cum = 0;
    const pts = [{ ds: "", stage: series[0].stage, val: 0, pnl: 0 }];
    series.forEach((r) => { cum += r.pnl; pts.push({ ds: r.ds, stage: r.stage, val: cum, pnl: r.pnl }); });
    const vals = pts.map((p) => p.val);
    const maxV = Math.max(isAll ? Math.max(...vals, 100) : activeGoal, ...vals, 100);
    const minV = Math.min(0, ...vals);
    const spanV = Math.max(1, maxV - minV);
    const xOf = (i) => padX + (pts.length > 1 ? (i / (pts.length - 1)) * (W - padX * 2) : (W - padX * 2));
    const yOf = (v) => padY + (1 - (v - minV) / spanV) * (H - padY * 2);

    const svgParts = [];
    const y0 = yOf(0).toFixed(1);
    svgParts.push('<line x1="0" y1="' + y0 + '" x2="' + W + '" y2="' + y0 + '" stroke="#efefed" stroke-width="1"/>');
    if (!isAll) {
      const yt = yOf(activeGoal).toFixed(1);
      svgParts.push('<line x1="0" y1="' + yt + '" x2="' + W + '" y2="' + yt + '" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="2 3"/>');
    }
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1], p1 = pts[i];
      const segCol = !isAll && totalPnl < 0 ? "#dc2626" : STAGE_META[p1.stage].col;
      const x1 = xOf(i - 1).toFixed(1), y1 = yOf(p0.val).toFixed(1);
      const x2 = xOf(i).toFixed(1), y2 = yOf(p1.val).toFixed(1);
      svgParts.push('<polygon points="' + x1 + ',' + y1 + ' ' + x2 + ',' + y2 + ' ' + x2 + ',' + y0 + ' ' + x1 + ',' + y0 + '" fill="' + segCol + '" opacity="0.1"/>');
      svgParts.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + segCol + '" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>');
      if (i === pts.length - 1) {
        svgParts.push('<circle cx="' + x2 + '" cy="' + y2 + '" r="4.5" fill="' + segCol + '" opacity="0.18"/>');
        svgParts.push('<circle cx="' + x2 + '" cy="' + y2 + '" r="2.2" fill="' + segCol + '"/>');
      }
    }
    document.getElementById("tsSvg").innerHTML = svgParts.join("");
  }

  document.getElementById("tsLeft").textContent = isAll
    ? (plural(series.length, "trading day", "trading days"))
    : (remainingAmt > 0 ? (fmtUsd(remainingAmt) + " left") : "Target hit");
  if (isAll) {
    const rParts = [];
    if (stEval.started) rParts.push("Eval " + fmtCompact(stEval.total));
    if (stFund.started) rParts.push("Funded " + fmtCompact(stFund.total));
    if (stLive.started) rParts.push("Live " + fmtCompact(stLive.total));
    document.getElementById("tsRight").textContent = rParts.join(" · ") || "No activity";
  } else {
    document.getElementById("tsRight").textContent = focusM.dayCap
      ? (Math.ceil(focusM.remaining / Math.max(1, focusM.dayCap)) + "d min @ " + fmtUsd(focusM.dayCap) + " cap")
      : plural(series.length, "trading day", "trading days");
  }

  // Compact 2-column Today & Risk Limit (Max DD left / Max loss left) stat strip
  const wr = (winDays + lossDays) > 0 ? Math.round((winDays / (winDays + lossDays)) * 100) : 0;
  const todayBox = document.getElementById("todayTargetBox");
  const hasDd = focusM.maxDd !== null;
  const fRem = focusM.remaining;
  const todayEntryAll = a.days && a.days[TODAY_STR];
  const todayVal = isAll
    ? ((todayEntryAll && todayEntryAll.pnl !== null && todayEntryAll.pnl !== undefined) ? Number(todayEntryAll.pnl) : 0)
    : focusM.todayPnl;
  const dml = Math.max(0, Number(a.dailyMaxLoss || 0));
  const lossUsed = todayVal < 0 ? Math.abs(todayVal) : 0;
  const dmlLeft = Math.max(0, dml - lossUsed);
  const dmlBreached = dml > 0 && lossUsed >= dml;
  const dmlRatio = dml > 0 ? (dmlLeft / dml) : 1;
  const dmlCol = dmlBreached ? "#b91c1c" : dmlRatio <= 0.4 ? "#b45309" : "var(--ink)";

  const showRightCol = hasDd || dml > 0;
  todayBox.className = showRightCol ? "today-box" : "today-box single";

  const rightColHtml = hasDd
    ? (() => {
        const ddRatio = focusM.ddLeft / Math.max(1, focusM.maxDd);
        const ddCol = focusM.ddLeft <= 0 ? "#b91c1c" : ddRatio <= 0.4 ? "#b45309" : "var(--ink)";
        return '<div class="tb-cell dd">'
          + '<div class="tb-top"><span class="stat-k">Max DD left</span><span class="stat-v num" style="color:' + ddCol + ';">' + fmtUsd(focusM.ddLeft) + '</span></div>'
          + '<div class="stat-s num">of ' + fmtUsd(focusM.maxDd) + ' limit</div>'
          + '</div>';
      })()
    : dml > 0
    ? '<div class="tb-cell dd">'
      + '<div class="tb-top"><span class="stat-k">Max loss left</span><span class="stat-v num" style="color:' + dmlCol + ';">' + fmtUsd(dmlLeft) + '</span></div>'
      + '<div class="stat-s num">' + (dmlBreached ? ('<span style="color:#b91c1c;font-weight:600;">Limit hit (-' + fmtUsd(dml) + ')</span>') : ('of -' + fmtUsd(dml) + ' daily')) + '</div>'
      + '</div>'
    : "";

  if (focusM.consPct && focusM.dayCap !== null) {
    const todayBooked = Math.max(0, todayVal);
    const todayCapLeft = Math.max(0, focusM.dayCap - todayBooked);
    const todayNeed = fRem <= 0 ? 0 : Math.min(fRem, todayCapLeft);
    const isCapHit = fRem > 0 && todayCapLeft <= 0;
    const isDone = fRem <= 0;
    const todayCol = todayVal > 0 ? "#047857" : todayVal < 0 ? "#b91c1c" : "var(--ink)";
    const statusDot = dmlBreached
      ? '<span style="color:#b91c1c;font-size:12px;" title="Daily max loss reached">!</span>'
      : isDone
      ? '<span style="color:#047857;font-size:12px;" title="Stage target hit">✓</span>'
      : isCapHit
      ? '<span style="color:#b45309;font-size:11px;" title="Daily cap hit">●</span>'
      : '';
    const dmlPart = hasDd && dml > 0 ? (' · ' + fmtUsd(dmlLeft) + ' loss left') : '';
    const subTxt = isDone
      ? ("Cap " + fmtUsd(focusM.dayCap) + "/d · " + focusM.curRatio + "%/" + focusM.consPct + "%" + dmlPart)
      : isCapHit
      ? ("Cap hit · " + focusM.curRatio + "%/" + focusM.consPct + "%" + dmlPart)
      : ("+" + fmtUsd(todayNeed) + " cap · " + focusM.curRatio + "%/" + focusM.consPct + "%" + dmlPart);
    todayBox.innerHTML = ''
      + '<div class="tb-cell">'
      + '<div class="tb-top"><span class="stat-k">Today</span><span class="stat-v num" style="color:' + todayCol + ';">' + fmtSigned(todayVal) + statusDot + '</span></div>'
      + '<div class="stat-s num">' + subTxt + '</div>'
      + '</div>'
      + rightColHtml;
  } else {
    const todayCol = todayVal > 0 ? "#047857" : todayVal < 0 ? "#b91c1c" : "var(--ink)";
    const statusHtml = dmlBreached
      ? '<span style="color:#b91c1c;font-size:12px;" title="Daily max loss reached">!</span>'
      : fRem <= 0
      ? '<span style="color:#047857;font-size:12px;" title="Stage target hit">✓</span>'
      : '';
    const subTxt = hasDd && dml > 0
      ? (dmlBreached
          ? ('<span style="color:#b91c1c;font-weight:600;">Daily limit hit (-' + fmtUsd(dml) + ')</span>')
          : (fmtUsd(dmlLeft) + ' of -' + fmtUsd(dml) + ' daily left'))
      : (fRem <= 0 ? 'Stage target reached' : (fmtUsd(fRem) + ' to target'));
    todayBox.innerHTML = ''
      + '<div class="tb-cell">'
      + '<div class="tb-top"><span class="stat-k">Today</span><span class="stat-v num" style="color:' + todayCol + ';">' + fmtSigned(todayVal) + statusHtml + '</span></div>'
      + '<div class="stat-s num">' + subTxt + '</div>'
      + '</div>'
      + rightColHtml;
  }

  // 4. Calendar (supports ALL COMBINED with stage pip dots + single-stage filtering)
  document.getElementById("calStats").innerHTML = '<strong style="color:var(--ink);">' + (isAll ? 'ALL STAGES' : STAGE_META[activeStage].lb.toUpperCase()) + '</strong> · ' + wr + '% · ' + winDays + 'W/' + lossDays + 'L'
    + (breachDays ? ' · <strong style="color:#d97706;">' + breachDays + '!</strong>' : '');

  const onboardEl = document.getElementById("emptyOnboard");
  if (onboardEl) {
    const hasAnyDays = Object.keys(a.days || {}).length > 0;
    if (!hasAnyDays) {
      onboardEl.style.display = "block";
      onboardEl.innerHTML = ''
        + '<div class="onboard-card">'
        + '<div class="onboard-head">'
        + '<div class="onboard-title">Log your first trades</div>'
        + '<div class="onboard-sub">Choose how to record fills for ' + escHtml(a.firm + ' · ' + a.label) + '. Every fill is audited against your session hours.</div>'
        + '</div>'
        + '<div class="onboard-list">'
        + '<button type="button" class="onboard-row" onclick="openImportSheet(\\'ext\\')">'
        + '<div class="onboard-row-body"><div class="onboard-row-top"><span class="onboard-row-title">Chrome extension</span><span class="onboard-badge">Recommended</span></div><div class="onboard-row-desc">Auto-sync closed trades from TradingView &amp; Vest Markets</div></div>'
        + '<span class="onboard-chev" aria-hidden="true">›</span>'
        + '</button>'
        + '<button type="button" class="onboard-row" onclick="openImportSheet(\\'csv\\')">'
        + '<div class="onboard-row-body"><div class="onboard-row-top"><span class="onboard-row-title">Import CSV</span></div><div class="onboard-row-desc">Upload a Tradovate or Vest Markets export</div></div>'
        + '<span class="onboard-chev" aria-hidden="true">›</span>'
        + '</button>'
        + '<button type="button" class="onboard-row" onclick="openImportSheet(\\'mcp\\')">'
        + '<div class="onboard-row-body"><div class="onboard-row-top"><span class="onboard-row-title">AI &amp; MCP</span></div><div class="onboard-row-desc">Log trades or review stats from Claude, Cursor, or any MCP client</div></div>'
        + '<span class="onboard-chev" aria-hidden="true">›</span>'
        + '</button>'
        + '</div>'
        + '<div class="onboard-foot"><span>Open-source journal &amp; sync extension</span>${GITHUB_STAR_BTN}</div>'
        + '</div>';
    } else {
      onboardEl.style.display = "none";
      onboardEl.innerHTML = "";
    }
  }

  const dowLabels = is7d ? ["M","T","W","T","F","S","S","WK"] : ["MON","TUE","WED","THU","FRI","WK"];
  const dowEl = document.getElementById("calDow");
  dowEl.className = "cal-dow " + (is7d ? "d7" : "d5") + " mono";
  dowEl.innerHTML = dowLabels.map((l, i) => '<span class="' + (i === dowLabels.length - 1 ? 'wk-h' : '') + '">' + l + '</span>').join("");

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
  document.getElementById("calRows").innerHTML = weeks.map((row, wIdx) => {
    if (!is7d && row.slice(0, 5).every((v) => v === null)) return "";
    let wkPnl = 0, wkDays = 0;
    row.forEach((d) => {
      if (!d) return;
      const k = viewYear + "-" + pad2(viewMonth + 1) + "-" + pad2(d);
      const entry = a.days[k];
      const sp = !entry ? null : isAll ? entry.pnl : (entry.stagePnl ? entry.stagePnl[activeStage] : null);
      if (sp !== null && sp !== undefined) { wkPnl += sp; wkDays++; }
    });
    const dayCells = row.slice(0, visibleCols).map((d) => {
      if (!d) return '<div class="day-cell empty"></div>';
      const key = viewYear + "-" + pad2(viewMonth + 1) + "-" + pad2(d);
      const entry = a.days[key];
      const stPnl = !entry ? null : isAll ? entry.pnl : (entry.stagePnl ? entry.stagePnl[activeStage] : null);
      const stSess = !entry ? [] : isAll ? (entry.sessions || []) : (entry.sessions || []).filter((x) => normStage(x.stage) === activeStage);
      const stBreaches = !entry ? [] : isAll ? (entry.breaches || []) : (entry.breaches || []).filter((b) => normStage(b.stage) === activeStage);
      const hasStageData = (stPnl !== null && stPnl !== undefined) || stSess.length > 0;
      const hasOtherStage = !isAll && !hasStageData && entry && (entry.pnl !== null || (entry.sessions && entry.sessions.length > 0));
      const isPending = hasStageData && (stPnl === null || stPnl === undefined);
      const hasBreach = stBreaches.length > 0;
      const cls = "day-cell"
        + (isPending ? " pending" : (stPnl !== null && stPnl !== undefined) ? (stPnl >= 0 ? " win" : " loss") : "")
        + (hasBreach ? " breach" : "")
        + (key === TODAY_STR ? " today" : "");
      const pnlCol = !hasStageData ? "#d4d4d8" : isPending ? "#64748b" : stPnl >= 0 ? "#047857" : "#b91c1c";
      const hrs = stSess.length ? stSess.reduce((s, x) => s + x.hrs, 0).toFixed(1) + "h" : "";
      let cornerHtml = "";
      if (hasBreach) {
        cornerHtml = '<span class="b-dot">!</span>';
      } else if (isAll && hasStageData) {
        const daySt = (entry && entry.stagePnl && entry.stagePnl.live !== null && entry.stagePnl.live !== undefined) ? "live"
          : (entry && entry.stagePnl && entry.stagePnl.funded !== null && entry.stagePnl.funded !== undefined) ? "funded"
          : (entry && entry.stagePnl && entry.stagePnl.eval !== null && entry.stagePnl.eval !== undefined) ? "eval"
          : normStage(stSess[0] && stSess[0].stage);
        cornerHtml = '<span class="st-pip" style="background:' + STAGE_META[daySt].col + ';" title="' + STAGE_META[daySt].lb + '"></span>';
      } else if (hasOtherStage) {
        cornerHtml = '<span style="color:#a1a1aa;font-size:11px;">◦</span>';
      }
      return '<button type="button" class="' + cls + '" style="font-family:inherit;text-align:center;" onclick="openDaySheet(\\'' + key + '\\')">'
        + '<div class="day-num"><span>' + d + '</span>' + cornerHtml + '</div>'
        + (hasStageData
            ? '<div class="day-pnl mono" style="color:' + pnlCol + ';">' + (isPending ? '◌' : fmtCompact(stPnl)) + '</div>'
              + '<div class="day-t mono">' + (hrs || '&nbsp;') + '</div>'
            : '<div class="day-pnl mono" style="color:#d4d4d8;">—</div><div class="day-t">&nbsp;</div>')
        + '</button>';
    }).join("");

    const wkRowPct = weeklyTarget > 0 ? Math.round((wkPnl / weeklyTarget) * 100) : 0;
    const wkCls = "wk-cell" + (wkDays ? (wkPnl >= weeklyTarget ? " hit" : wkPnl < 0 ? " neg" : "") : "");
    const wkCol = !wkDays ? "var(--subtle)" : wkPnl >= 0 ? "#047857" : "#b91c1c";
    const wkBarCol = wkPnl < 0 ? "#ef4444" : wkRowPct >= 100 ? "#10b981" : "#3b82f6";
    const wkCell = '<button type="button" class="' + wkCls + '" style="font-family:inherit;text-align:center;" onclick="showToast(\\'W' + (wIdx + 1) + ': ' + (wkDays ? fmtSigned(wkPnl) + ' (' + wkRowPct + '%)' : '—') + '\\')">'
      + '<span class="mono" style="font-size:11px;color:var(--muted);">W' + (wIdx + 1) + '</span>'
      + '<span class="mono" style="font-size:11px;font-weight:800;color:' + wkCol + ';">' + (wkDays ? fmtCompact(wkPnl) : '—') + '</span>'
      + '<span class="wk-bar"><i style="width:' + Math.max(0, Math.min(100, wkRowPct)) + '%;background:' + wkBarCol + ';"></i></span>'
      + '</button>';
    return '<div class="cal-row ' + (is7d ? 'd7' : 'd5') + '">' + dayCells + wkCell + '</div>';
  }).join("");
  syncPopoutUi(false);
}

function renderMoodGrid(id, descId, ids, sel, fn, ctx) {
  document.getElementById(id).innerHTML = ids.map((mId) => {
    const isCus = mId === CUSTOM_MOOD_ID;
    return '<button type="button" class="mood-btn' + (isCus ? ' custom-slot' : '') + (sel === mId ? ' on' : '') + '" title="' + escAttr(moodLb(mId)) + '" onclick="' + fn + '(\\'' + mId + '\\')">'
      + '<span class="em"' + (isCus ? ' data-custom-mood-em="1"' : '') + '>' + em(mId) + '</span></button>';
  }).join("");
  const dEl = descId ? document.getElementById(descId) : null;
  if (dEl) dEl.innerHTML = renderMoodDescHtml(sel, ctx);
}
function pickStartMood(id) {
  selectedStartMood = id;
  renderMoodGrid("startMoodGrid", "startMoodDesc", MOODS_START, id, "pickStartMood", "start");
}
async function pickEndMood(id) {
  if (selectedMoodChip && selectedMoodChip.source === "stop" && activeSession && activeSession.moodLog[selectedMoodChip.moodIdx]) {
    const pt = activeSession.moodLog[selectedMoodChip.moodIdx];
    pt.m = id;
    if (id === CUSTOM_MOOD_ID) { pt.em = CUSTOM_MOOD.em; pt.lb = CUSTOM_MOOD.lb; }
    else { delete pt.em; delete pt.lb; }
    selectedMoodChip = null;
    render(false);
    renderStopTrail();
    showToast("Edited → " + em(id) + " " + moodLb(id) + " @ " + pt.t);
    await persistSessionMoods(activeSession.id, activeSession.moodLog);
    return;
  }
  selectedEndMood = id;
  renderMoodGrid("endMoodGrid", "endMoodDesc", MOODS_END, id, "pickEndMood", "stop");
}

function openStartSheet() {
  const win = getActiveWindow(getNowUtc5().timeUtc5);
  const b = document.getElementById("startWinBadge");
  const winTip = win ? ("Open: " + win.name) : "Outside trading hours";
  b.className = "led " + (win ? "lg pulse" : "la");
  b.textContent = "";
  b.title = winTip;
  b.setAttribute("aria-label", winTip);
  renderMoodGrid("startMoodGrid", "startMoodDesc", MOODS_START, selectedStartMood, "pickStartMood", "start");
  document.getElementById("startSheet").classList.add("open");
}
async function confirmStartSession() {
  const btn = document.getElementById("btnConfirmStart");
  btn.disabled = true;
  try {
    const nowP = getNowUtc5();
    const payload = { startMood: selectedStartMood, startUtc5: nowP.timeUtc5, tradeDate: nowP.tradeDate };
    if (selectedStartMood === CUSTOM_MOOD_ID) { payload.startMoodEm = CUSTOM_MOOD.em; payload.startMoodLb = CUSTOM_MOOD.lb; }
    if (hrCurrentBpm) payload.startBpm = hrCurrentBpm;
    const res = await api("/api/admin/journal/sessions/start", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    activeSession = res.session;
    hrSamples = hrCurrentBpm ? [hrCurrentBpm] : [];
    sessionTelemetry = (activeSession && Array.isArray(activeSession.bpmLog)) ? activeSession.bpmLog.slice() : [];
    lastTelemetrySampleMs = Date.now();
    selectedMoodChip = null;
    document.getElementById("startSheet").classList.remove("open");
    render(true);
    const startBio = hrCurrentBpm ? (" · " + hrCurrentBpm + "♡") : "";
    showToast("Session started @ " + activeSession.startUtc5 + " UTC-5" + startBio);
  } catch (e) {
    showToast(e.message || "Could not start session. Check your connection and try again.");
  } finally {
    btn.disabled = false;
  }
}

function recalcStopDur() {
  const s = toMins(document.getElementById("stopStartTime").value);
  const e = toMins(document.getElementById("stopEndTime").value);
  document.getElementById("stopTotalHrs").textContent = Math.max(0.1, (e - s) / 60).toFixed(1) + "h";
}
function renderStopTrail() {
  const log = activeSession ? activeSession.moodLog : [];
  const el = document.getElementById("stopTrailPreview");
  const isEd = !!(selectedMoodChip && selectedMoodChip.source === "stop" && log[selectedMoodChip.moodIdx]);
  const hint = document.getElementById("stopTrailHint");
  if (hint) hint.textContent = isEd ? ("EDIT " + log[selectedMoodChip.moodIdx].t + " · TAP MOOD BELOW") : "TAP TO EDIT · × DEL";
  el.innerHTML = moodChipsHtml(log, "stop");
  if (!isEd) scrollTrailsToEnd(el.parentElement);
}
function openStopSheet() {
  selectedMoodChip = null;
  document.getElementById("stopStartTime").value = activeSession ? activeSession.startUtc5 : getNowUtc5().timeUtc5;
  document.getElementById("stopEndTime").value = getNowUtc5().timeUtc5;
  recalcStopDur();
  renderStopTrail();
  renderMoodGrid("endMoodGrid", "endMoodDesc", MOODS_END, selectedEndMood, "pickEndMood", "stop");
  document.getElementById("stopSheet").classList.add("open");
}
async function confirmStopSession() {
  if (!activeSession) return;
  const btn = document.getElementById("btnConfirmStop");
  btn.disabled = true;
  try {
    recordTelemetrySample(true);
    const startUtc5 = (document.getElementById("stopStartTime").value || "").trim();
    const endUtc5 = (document.getElementById("stopEndTime").value || "").trim();
    const payload = { startUtc5, endUtc5, endMood: selectedEndMood, moodLog: activeSession.moodLog, telemetryLog: sessionTelemetry };
    if (selectedEndMood === CUSTOM_MOOD_ID) { payload.endMoodEm = CUSTOM_MOOD.em; payload.endMoodLb = CUSTOM_MOOD.lb; }
    if (hrCurrentBpm) payload.endBpm = hrCurrentBpm;
    await api("/api/admin/journal/sessions/" + encodeURIComponent(activeSession.id) + "/stop", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    hrSamples = [];
    sessionTelemetry = [];
    document.getElementById("stopSheet").classList.remove("open");
    await refreshFromServer(activeAccountId);
    showToast("Session saved · auto-matches CSV fills");
  } catch (e) {
    showToast(e.message || "Could not stop session. Try again in a moment.");
  } finally {
    btn.disabled = false;
  }
}

let currentDayKey = "";
async function markDayStage(st) {
  if (!currentDayKey) return;
  try {
    await api("/api/admin/journal/day-stage", {
      method: "POST",
      body: JSON.stringify({ accountId: activeAccountId, tradeDate: currentDayKey, stage: st })
    });
    activeStage = normStage(st);
    await refreshFromServer(activeAccountId);
    openDaySheet(currentDayKey, false);
    showToast("Marked " + currentDayKey + " → " + STAGE_META[activeStage].lb);
  } catch (e) {
    showToast(e.message || "Could not update stage. Try again.");
  }
}

function openDaySheet(dateKey, pinEnd = true) {
  const dateChanged = currentDayKey !== dateKey;
  currentDayKey = dateKey;
  clearPurgeArm();
  if (pinEnd || dateChanged) clearTradeDelArm();
  if (pinEnd && selectedMoodChip && selectedMoodChip.dateKey !== dateKey) selectedMoodChip = null;
  const a = getAcct();
  const entry = (a && a.days[dateKey]) || { pnl: null, stagePnl: { eval: null, funded: null, live: null }, sessions: [], fills: [], breaches: [] };
  const delDayBtn = document.getElementById("btnDelDay");
  if (delDayBtn) {
    const hasAny = (entry.sessions && entry.sessions.length > 0) || (entry.fills && entry.fills.length > 0);
    delDayBtn.style.display = hasAny ? "flex" : "none";
    delDayBtn.textContent = "Delete Day";
    delDayBtn.style.background = "#fff";
    delDayBtn.style.color = "#b91c1c";
  }
  document.getElementById("daySheetTitle").textContent = dateKey;
  const totalHrs = entry.sessions.reduce((s, x) => s + x.hrs, 0).toFixed(1);
  const isPending = entry.pnl === null;
  const hasBreach = entry.breaches && entry.breaches.length > 0;

  const fallbackSt = activeStage === "all" ? normStage(a && a.stage) : normStage(activeStage);
  const dayCurrentStage = (entry.fills && entry.fills[0] && entry.fills[0].stage) || (entry.sessions && entry.sessions[0] && entry.sessions[0].stage) || fallbackSt;
  renderStageSeg("dayStageSeg", normStage(dayCurrentStage), "markDayStage");

  const badge = document.getElementById("dayStatusBadge");
  const dTip = hasBreach ? "Rule breach" : isPending ? "Pending CSV" : "Clean";
  badge.className = "st-icon " + (hasBreach ? "amber" : isPending ? "blue" : "green");
  badge.textContent = hasBreach ? "!" : isPending ? "◌" : "✓";
  badge.title = dTip;
  badge.setAttribute("aria-label", dTip);

  const pnlEl = document.getElementById("dayBigPnl");
  pnlEl.textContent = isPending ? "◌ CSV" : fmtSigned(entry.pnl);
  pnlEl.style.color = isPending ? "#64748b" : entry.pnl >= 0 ? "#059669" : "#dc2626";
  document.getElementById("dayHrsChip").textContent = totalHrs + "h";

  const shareDayBtn = document.getElementById("btnShareDay");
  if (shareDayBtn) {
    shareDayBtn.disabled = isPending;
    shareDayBtn.textContent = isPending ? "🔒 Share Day" : "Share Day ↗";
    shareDayBtn.style.opacity = isPending ? "0.5" : "1";
    shareDayBtn.style.cursor = isPending ? "not-allowed" : "pointer";
    shareDayBtn.title = isPending ? "Import CSV first to unlock sharing" : "Share verified daily card";
  }
  const lockWrap = document.getElementById("dayShareLockWrap");
  if (lockWrap) {
    lockWrap.innerHTML = isPending
      ? '<div class="share-lock-box"><div style="font-size:11px;color:#1e40af;"><strong>🔒 Sharing locked</strong> · Sync or import fills first to share daily or session cards.</div><button type="button" class="pill" style="padding:4px 9px;font-size:11px;flex-shrink:0;" onclick="document.getElementById(\\'daySheet\\').classList.remove(\\'open\\');openImportSheet();">+ Log / Sync</button></div>'
      : '';
  }

  const minM = 360, spanM = 720;
  const pctOf = (hhmm) => Math.max(3, Math.min(97, ((toMins(hhmm) - minM) / spanM) * 100));
  const sessBars = entry.sessions.map((s) => {
    const l = pctOf(s.start), r = pctOf(s.end);
    return '<div class="audit-sess" style="left:' + l + '%;width:' + Math.max(4, r - l) + '%;"></div>';
  }).join("");
  const fillPins = (entry.fills || []).map((f) =>
    '<div class="audit-pin ' + (f.ok ? 'ok' : 'bad') + '" style="left:' + pctOf(f.t) + '%;" title="' + escAttr(f.t + ' ' + fmtSignedPrecise(f.pnl) + (f.symbol ? ' · ' + f.symbol : '')) + '">' + (f.ok ? '✓' : '!') + '</div>'
  ).join("");
  document.getElementById("auditTrack").innerHTML = sessBars + fillPins;

  const moodPins = entry.sessions.flatMap((s, sIdx) => (s.moodLog || []).map((pt, mIdx) =>
    '<button type="button" class="audit-m-pin" style="left:' + pctOf(pt.t) + '%;" onclick="selectMoodChip(\\'day\\',\\'' + dateKey + '\\',' + sIdx + ',' + mIdx + ')" title="' + pt.t + ' ' + escAttr(moodLb(pt)) + (pt.bpm ? ' · ' + pt.bpm + ' BPM' : '') + '">' + em(pt) + '</button>'
  )).join("");
  document.getElementById("auditMoods").innerHTML = moodPins;

  const sRows = entry.sessions.map((s, sIdx) => {
    const isEditingSess = !!(selectedMoodChip && selectedMoodChip.source === "day" && selectedMoodChip.dateKey === dateKey && selectedMoodChip.sessIdx === sIdx && s.moodLog[selectedMoodChip.moodIdx]);
    const edMood = isEditingSess ? s.moodLog[selectedMoodChip.moodIdx].m : null;
    const sStage = normStage(s.stage);
    const stMeta = STAGE_META[sStage];
    const canShareSess = !isPending && s.pnl !== null;
    const inlinePicker = isEditingSess
      ? '<div class="live-mood-bar editing" style="margin-top:2px;">' + MOODS_LIVE.map((mId) => {
          const isCus = mId === CUSTOM_MOOD_ID;
          return '<button type="button" class="lm-btn' + (isCus ? ' custom-slot' : '') + (edMood === mId ? ' on' : '') + '" title="' + escAttr(moodLb(mId)) + '" onclick="replaceDayMood(\\'' + mId + '\\')">'
            + '<span class="em"' + (isCus ? ' data-custom-mood-em="1"' : '') + '>' + em(mId) + '</span></button>';
        }).join("") + '</div>'
        + '<div class="mood-desc-bar" style="margin-bottom:0;">' + renderMoodDescHtml(edMood, "day") + '</div>'
      : '';
    return '<div class="row-pill" style="flex-direction:column;align-items:stretch;gap:6px;">'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">'
      + '<span class="mono" style="font-weight:700;display:inline-flex;align-items:center;gap:5px;"><span class="led ' + (sStage === "eval" ? "lb" : sStage === "funded" ? "lg" : "ld") + '" title="' + stMeta.lb + '" aria-label="' + stMeta.lb + '"></span>' + s.start + '–' + s.end + ' <span style="color:var(--muted);">(' + s.hrs + 'h)</span></span>'
      + '<div style="display:flex;align-items:center;gap:6px;">'
      + '<strong class="mono" style="color:' + (s.pnl === null ? '#64748b' : s.pnl >= 0 ? '#047857' : '#b91c1c') + ';">' + (s.pnl === null ? '◌' : fmtSigned(s.pnl)) + '</strong>'
      + '<button type="button" class="sess-share-btn mono" ' + (canShareSess ? 'onclick="openJournalShare(\\'session\\',' + sIdx + ')"' : 'disabled title="Import CSV first to share session"') + '>' + (canShareSess ? 'Share ↗' : '🔒 CSV') + '</button>'
      + '</div>'
      + '</div>'
      + '<div class="mood-trail">' + moodChipsHtml(s.moodLog, "day", dateKey, sIdx) + '</div>'
      + inlinePicker
      + '</div>';
  }).join("");

  const sortedFills = (entry.fills || []).slice().sort((x, y) => toMins(x.t) - toMins(y.t));
  const tradesBlock = sortedFills.length
    ? '<div class="trade-sec-head mono"><span>TRADES (' + sortedFills.length + ')</span><span>EDIT OR DELETE</span></div>'
      + sortedFills.map((f) => {
          const fStage = normStage(f.stage);
          const fMeta = STAGE_META[fStage];
          const isArmed = armedTradeDelId === f.id;
          const safeId = escHtml(f.id);
          const symLabel = f.symbol ? escHtml(f.symbol) : "Trade";
          const ledCls = fStage === "eval" ? "lb" : fStage === "funded" ? "lg" : "ld";
          const pnlCol = f.pnl > 0 ? "var(--g)" : f.pnl < 0 ? "var(--r)" : "var(--ink)";
          return '<div class="trade-row' + (!f.ok ? ' bad' : '') + (isArmed ? ' armed' : '') + '">'
            + '<div class="trade-main">'
            + '<div class="trade-top">'
            + '<span class="led ' + ledCls + '" title="' + fMeta.lb + '" aria-hidden="true"></span>'
            + '<span class="trade-sym">' + symLabel + '</span>'
            + (!f.ok ? '<span class="mono" style="font-size:10px;font-weight:700;color:var(--a);white-space:nowrap;">! Off-session</span>' : '')
            + '</div>'
            + '<div class="trade-meta mono"><span>' + escHtml(f.t) + ' UTC-5</span><span>·</span><span>' + fMeta.lb + '</span></div>'
            + '</div>'
            + '<div class="trade-right">'
            + '<span class="trade-pnl num mono" style="color:' + pnlCol + ';">' + fmtSignedPrecise(f.pnl) + '</span>'
            + '<button type="button" class="trade-act-btn" onclick="openEditTradeSheet(\\'' + safeId + '\\')" aria-label="Edit ' + escAttr(f.symbol || 'trade') + '">Edit</button>'
            + '<button type="button" class="trade-act-btn del' + (isArmed ? ' armed' : '') + '" onclick="triggerDeleteTradeRow(\\'' + safeId + '\\')" aria-label="' + (isArmed ? 'Confirm delete trade' : 'Delete trade') + '">' + (isArmed ? 'Confirm?' : '×') + '</button>'
            + '</div>'
            + '</div>';
        }).join("")
    : "";

  const sessBlock = sRows
    ? (sortedFills.length ? '<div class="trade-sec-head mono" style="margin-top:4px;"><span>SESSIONS (' + entry.sessions.length + ')</span></div>' : '') + sRows
    : "";
  const dayListEl = document.getElementById("dayPillsList");
  dayListEl.innerHTML = (sessBlock + tradesBlock) || '<div class="mono" style="font-size:11px;color:var(--muted);text-align:center;padding:8px;">No sessions or trades</div>';
  document.getElementById("daySheet").classList.add("open");
  if (pinEnd) scrollTrailsToEnd(dayListEl);
}

let editTradeStage = "funded";
let armedTradeDelId = "";
let armedTradeDelTimer = null;
function clearTradeDelArm() {
  armedTradeDelId = "";
  if (armedTradeDelTimer) { clearTimeout(armedTradeDelTimer); armedTradeDelTimer = null; }
  const btn = document.getElementById("btnDelTrade");
  if (btn) {
    btn.textContent = "Delete";
    btn.style.background = "";
    btn.style.color = "var(--r)";
    btn.style.borderColor = "var(--rb)";
  }
}
function pickEditTradeStage(st) {
  editTradeStage = normStage(st);
  renderStageSeg("tradeStageSeg", editTradeStage, "pickEditTradeStage");
}
function openEditTradeSheet(fillId) {
  clearTradeDelArm();
  const a = getAcct();
  const entry = a && currentDayKey && a.days ? a.days[currentDayKey] : null;
  const fill = entry && Array.isArray(entry.fills) ? entry.fills.find((x) => x.id === fillId) : null;
  if (!fill) {
    showToast("Trade not found.");
    return;
  }
  document.getElementById("editTradeId").value = fill.id;
  document.getElementById("tradeSheetSub").textContent = (a ? (a.firm + " · " + a.label) : "") + " · " + currentDayKey;
  document.getElementById("fTradeSymbol").value = fill.symbol || "";
  document.getElementById("fTradePnl").value = String(Number(fill.pnl || 0));
  document.getElementById("fTradeDate").value = currentDayKey;
  document.getElementById("fTradeTime").value = fill.t || "09:30";
  editTradeStage = normStage(fill.stage);
  renderStageSeg("tradeStageSeg", editTradeStage, "pickEditTradeStage");
  const errEl = document.getElementById("tradeErr");
  if (errEl) { errEl.textContent = ""; errEl.style.display = "none"; }
  const saveBtn = document.getElementById("btnSaveTrade");
  if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = "Save trade"; }
  document.getElementById("tradeSheet").classList.add("open");
}
async function saveEditedTrade() {
  const fillId = (document.getElementById("editTradeId").value || "").trim();
  if (!fillId) return;
  const btn = document.getElementById("btnSaveTrade");
  const errEl = document.getElementById("tradeErr");
  if (errEl) { errEl.textContent = ""; errEl.style.display = "none"; }
  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    const symbol = (document.getElementById("fTradeSymbol").value || "").trim();
    const rawPnl = (document.getElementById("fTradePnl").value || "").trim();
    const pnl = Number(rawPnl);
    if (rawPnl === "" || !Number.isFinite(pnl)) {
      throw new Error("Enter a valid net PnL amount (e.g. 125.50 or -60).");
    }
    const tradeDate = (document.getElementById("fTradeDate").value || "").trim();
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(tradeDate)) {
      throw new Error("Select a valid trade date (YYYY-MM-DD).");
    }
    const timeUtc5 = (document.getElementById("fTradeTime").value || "").trim().slice(0, 5);
    if (!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(timeUtc5)) {
      throw new Error("Enter a valid 24h UTC-5 time (HH:MM).");
    }
    await api("/api/admin/journal/fills/" + encodeURIComponent(fillId), {
      method: "PATCH",
      body: JSON.stringify({
        symbol: symbol || null,
        pnl,
        tradeDate,
        timeUtc5,
        stage: editTradeStage
      })
    });
    clearTradeDelArm();
    document.getElementById("tradeSheet").classList.remove("open");
    const moved = tradeDate !== currentDayKey;
    if (moved) {
      const dp = tradeDate.split("-").map(Number);
      if (dp[0] && dp[1]) { viewYear = dp[0]; viewMonth = dp[1] - 1; }
    }
    await refreshFromServer(activeAccountId);
    openDaySheet(tradeDate, false);
    showToast(moved ? ("Trade moved to " + tradeDate) : "Trade updated");
  } catch (e) {
    const msg = e.message || "Could not update trade. Try again.";
    if (errEl) { errEl.textContent = msg; errEl.style.display = "block"; }
    showToast(msg);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Save trade"; }
  }
}
async function triggerDeleteTradeRow(fillId) {
  if (!fillId) return;
  if (armedTradeDelId !== fillId) {
    clearTradeDelArm();
    armedTradeDelId = fillId;
    openDaySheet(currentDayKey, false);
    armedTradeDelTimer = setTimeout(() => {
      armedTradeDelId = "";
      if (document.getElementById("daySheet").classList.contains("open")) {
        openDaySheet(currentDayKey, false);
      }
    }, 4000);
    return;
  }
  clearTradeDelArm();
  try {
    await api("/api/admin/journal/fills/" + encodeURIComponent(fillId), { method: "DELETE" });
    await refreshFromServer(activeAccountId);
    openDaySheet(currentDayKey, false);
    showToast("Trade deleted");
  } catch (e) {
    showToast(e.message || "Could not delete trade. Try again.");
  }
}
async function triggerDeleteTradeFromSheet() {
  const fillId = (document.getElementById("editTradeId").value || "").trim();
  if (!fillId) return;
  const btn = document.getElementById("btnDelTrade");
  if (armedTradeDelId !== "sheet:" + fillId) {
    clearTradeDelArm();
    armedTradeDelId = "sheet:" + fillId;
    if (btn) {
      btn.textContent = "Confirm?";
      btn.style.background = "var(--r)";
      btn.style.color = "#fff";
      btn.style.borderColor = "var(--r)";
    }
    armedTradeDelTimer = setTimeout(() => {
      clearTradeDelArm();
    }, 4000);
    return;
  }
  clearTradeDelArm();
  if (btn) btn.disabled = true;
  try {
    await api("/api/admin/journal/fills/" + encodeURIComponent(fillId), { method: "DELETE" });
    document.getElementById("tradeSheet").classList.remove("open");
    await refreshFromServer(activeAccountId);
    openDaySheet(currentDayKey, false);
    showToast("Trade deleted");
  } catch (e) {
    showToast(e.message || "Could not delete trade. Try again.");
  } finally {
    if (btn) btn.disabled = false;
  }
}

function pickImportStage(st) { selectedImportStage = normStage(st); renderStageSeg("importStageSeg", selectedImportStage, "pickImportStage"); }
function fmtUtcOffsetLabel(mins) {
  const sign = mins >= 0 ? "+" : "-";
  const abs = Math.abs(mins);
  const h = Math.floor(abs / 60), m = abs % 60;
  return "UTC" + sign + h + (m ? (":" + pad2(m)) : "");
}
function saveImportTzPref(val) {
  try { localStorage.setItem("wot_csv_tz", String(val || "local")); } catch {}
}
function renderImportTzSelect() {
  const sel = document.getElementById("importTzSelect");
  if (!sel) return;
  const localMins = -new Date().getTimezoneOffset();
  const localLbl = "Local · " + localTzLabel() + " (" + fmtUtcOffsetLabel(localMins) + ") → UTC-5";
  const opts = [
    { val: "local", label: localLbl },
    { val: "-300", label: "UTC-5 (EST / NY Standard)" },
    { val: "-240", label: "UTC-4 (EDT / NY Summer)" },
    { val: "0", label: "UTC (GMT+0)" }
  ];
  let saved = "local";
  try { saved = localStorage.getItem("wot_csv_tz") || "local"; } catch {}
  if (!opts.some((o) => o.val === saved)) saved = "local";
  sel.innerHTML = opts.map((o) => '<option value="' + o.val + '"' + (o.val === saved ? ' selected' : '') + '>' + o.label + '</option>').join("");
}
function getSelectedCsvTzOffsetMins() {
  const sel = document.getElementById("importTzSelect");
  const val = sel ? sel.value : "local";
  if (val === "local") return -new Date().getTimezoneOffset();
  const n = Number(val);
  return Number.isFinite(n) ? n : -new Date().getTimezoneOffset();
}
let latestGeneratedSyncKey = "";
function getMcpEndpointUrl() {
  return (window.location && window.location.origin ? window.location.origin : "") + "/mcp";
}
function renderMcpConfigPreview() {
  const pre = document.getElementById("mcpConfigPre");
  const ep = getMcpEndpointUrl();
  const epCode = document.getElementById("mcpEndpointCode");
  if (epCode) epCode.textContent = ep;
  if (!pre) return;
  const tok = latestGeneratedSyncKey || "YOUR_SYNC_KEY";
  const cfg = {
    mcpServers: {
      walloftrade: {
        url: ep,
        headers: {
          Authorization: "Bearer " + tok
        }
      }
    }
  };
  pre.textContent = JSON.stringify(cfg, null, 2);
}
function setImportTab(tab) {
  const valid = (tab === "ext" || tab === "csv" || tab === "mcp") ? tab : "ext";
  const map = { ext: ["tabBtnExt", "importPanelExt"], csv: ["tabBtnCsv", "importPanelCsv"], mcp: ["tabBtnMcp", "importPanelMcp"] };
  Object.keys(map).forEach((k) => {
    const on = k === valid;
    const btn = document.getElementById(map[k][0]);
    const panel = document.getElementById(map[k][1]);
    if (btn) { btn.classList.toggle("on", on); btn.setAttribute("aria-selected", on ? "true" : "false"); }
    if (panel) panel.style.display = on ? "block" : "none";
  });
  if (valid === "mcp") renderMcpConfigPreview();
}
function copyInputValue(inputId, toastMsg) {
  const inp = document.getElementById(inputId);
  if (!inp || !inp.value) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(inp.value).then(() => showToast(toastMsg || "Copied")).catch(() => {});
  } else {
    inp.select();
    document.execCommand("copy");
    showToast(toastMsg || "Copied");
  }
}
function copyMcpConfig() {
  const pre = document.getElementById("mcpConfigPre");
  if (!pre || !pre.textContent) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(pre.textContent).then(() => showToast("MCP config copied")).catch(() => {});
  }
}
async function generateSyncKey(source) {
  const btnId = source === "mcp" ? "btnGenImportMcpKey" : "btnGenImportExtKey";
  const label = source === "mcp" ? "MCP Client" : "Chrome Extension";
  const btn = document.getElementById(btnId);
  if (btn) { btn.disabled = true; btn.textContent = "..."; }
  try {
    const res = await api("/api/admin/journal/tokens", {
      method: "POST",
      body: JSON.stringify({ label })
    });
    if (res.token) {
      latestGeneratedSyncKey = res.token;
      const box = document.getElementById("importExtTokenBox");
      const inp = document.getElementById("importExtTokenInput");
      if (inp) inp.value = res.token;
      if (box) box.style.display = "block";
      renderMcpConfigPreview();
      showToast(source === "mcp" ? "Sync key inserted into MCP config" : "Sync key created — copy it now");
    }
    await loadExtTokens();
  } catch (e) {
    showToast(e.message || "Could not create sync key. Try again.");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "+ New Key"; }
  }
}
function openImportSheet(tab) {
  const a = getAcct();
  pendingCsvText = "";
  selectedImportStage = activeStage === "all" ? normStage(a && a.stage) : normStage(activeStage);
  renderStageSeg("importStageSeg", selectedImportStage, "pickImportStage");
  renderImportTzSelect();
  document.getElementById("csvIn").value = "";
  document.getElementById("csvTitle").textContent = "Choose Tradovate / Vest .csv";
  document.getElementById("csvResultBox").style.display = "none";
  document.getElementById("btnUploadCsv").disabled = true;
  document.getElementById("importAcctLabel").textContent = a ? ("TARGET: " + a.firm + " · " + a.label) : "";
  renderImportFeeHint();
  renderMcpConfigPreview();
  const hasAnyDays = a && Object.keys(a.days || {}).length > 0;
  setImportTab(tab || (hasAnyDays ? "csv" : "ext"));
  document.getElementById("importSheet").classList.add("open");
}
function handleCsvPick(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  document.getElementById("csvTitle").textContent = f.name + " ✓";
  const reader = new FileReader();
  reader.onload = () => {
    pendingCsvText = String(reader.result || "");
    document.getElementById("btnUploadCsv").disabled = !pendingCsvText.trim();
  };
  reader.readAsText(f);
}
async function uploadCsv() {
  if (!pendingCsvText.trim()) return;
  const btn = document.getElementById("btnUploadCsv");
  btn.disabled = true;
  btn.textContent = "Importing...";
  try {
    const res = await api("/api/admin/journal/import-csv", {
      method: "POST",
      body: JSON.stringify({
        accountId: activeAccountId,
        csvText: pendingCsvText,
        stage: selectedImportStage,
        csvTzOffsetMins: getSelectedCsvTzOffsetMins()
      })
    });
    activeStage = selectedImportStage;
    await refreshFromServer(activeAccountId);
    document.getElementById("importSheet").classList.remove("open");
    const feePart = res.totalFeesUsd > 0 ? (" · -$" + Number(res.totalFeesUsd).toFixed(2) + " fees") : "";
    showToast("Imported " + res.inserted + " fills" + feePart + (res.breaches ? " · " + res.breaches + " breach!" : ""));
    if (res.latestDate) {
      const p = res.latestDate.split("-").map(Number);
      viewYear = p[0]; viewMonth = p[1] - 1;
      render(false);
      openDaySheet(res.latestDate, true);
    }
  } catch (e) {
    const box = document.getElementById("csvResultBox");
    box.style.display = "block";
    box.innerHTML = '<div class="row-pill bad" style="margin:0;color:#b91c1c;">' + (e.message || "Import failed") + '</div>';
  } finally {
    btn.disabled = false;
    btn.textContent = "Import & Audit CSV";
  }
}

const DEFAULT_FUTURES_FEES = { ES: 5.76, NQ: 5.76, MES: 1.82, MNQ: 1.82, CL: 5.98, GC: 6.20 };
const FUTURES_NAMES = {
  ES: "E-mini S&P 500",
  NQ: "E-mini Nasdaq",
  MES: "Micro S&P",
  MNQ: "Micro Nasdaq",
  CL: "Crude Oil",
  GC: "Gold"
};
let draftSettings = null;

function renderImportFeeHint() {
  const el = document.getElementById("importFeeHint");
  if (!el) return;
  const on = JOURNAL_SETTINGS.autoDeductFuturesFees !== false;
  const f = JOURNAL_SETTINGS.futuresFees || DEFAULT_FUTURES_FEES;
  const preview = ["ES", "NQ", "MES", "MNQ", "CL", "GC"]
    .filter((k) => f[k] !== undefined)
    .slice(0, 4)
    .map((k) => k + " $" + Number(f[k]).toFixed(2))
    .join(" · ");
  el.innerHTML = ''
    + '<div style="min-width:0;">'
    + '<div style="font-weight:700;color:' + (on ? '#047857' : 'var(--muted)') + ';">' + (on ? '✓ Auto-deduct futures fees (all firms)' : 'Futures fee deduction OFF') + '</div>'
    + '<div class="mono" style="font-size:11px;color:var(--muted);margin-top:1px;">' + (on ? (preview + ' / contract') : 'Imports raw CSV PnL only') + '</div>'
    + '</div>'
    + '<button type="button" class="pill outline" style="padding:3px 8px;font-size:11px;flex-shrink:0;" onclick="document.getElementById(\\'importSheet\\').classList.remove(\\'open\\');openSettingsSheet();">Edit</button>';
}

let EXT_TOKENS = [];

function openSettingsSheet() {
  draftSettings = {
    autoDeductFuturesFees: JOURNAL_SETTINGS.autoDeductFuturesFees !== false,
    futuresFees: Object.assign({}, DEFAULT_FUTURES_FEES, JOURNAL_SETTINGS.futuresFees || {})
  };
  const box = document.getElementById("extNewTokenBox");
  if (box) box.style.display = "none";
  renderSettingsSheet();
  renderExtTokens();
  loadExtTokens();
  document.getElementById("settingsSheet").classList.add("open");
}

async function loadExtTokens() {
  try {
    const res = await api("/api/admin/journal/tokens");
    EXT_TOKENS = Array.isArray(res.tokens) ? res.tokens : [];
    renderExtTokens();
  } catch (e) {
    const el = document.getElementById("extTokensList");
    if (el) el.innerHTML = '<div class="mono" style="font-size:11px;color:var(--muted);">Could not load keys</div>';
  }
}

function renderExtTokens() {
  const el = document.getElementById("extTokensList");
  if (!el) return;
  if (!EXT_TOKENS.length) {
    el.innerHTML = '<div class="mono" style="font-size:11px;color:var(--muted);">No active sync keys yet.</div>';
    return;
  }
  el.innerHTML = EXT_TOKENS.map((t) => {
    const used = t.lastUsedAt ? ('Used ' + new Date(t.lastUsedAt * 1000).toLocaleDateString()) : 'Never used';
    return '<div class="rr-row" style="margin-bottom:5px;padding:5px 8px;">'
      + '<div style="min-width:0;">'
      + '<strong style="font-size:11px;">' + escHtml(t.label || 'Chrome Extension') + '</strong>'
      + '<div class="mono" style="font-size:11px;color:var(--muted);">' + used + '</div>'
      + '</div>'
      + '<button type="button" class="pill outline" style="padding:2px 7px;font-size:11px;color:#b91c1c;border-color:#fecaca;" onclick="revokeExtToken(\\'' + escHtml(t.id) + '\\')">Revoke</button>'
      + '</div>';
  }).join('');
}

async function generateExtToken() {
  const btn = document.getElementById("btnGenExtKey");
  if (btn) { btn.disabled = true; btn.textContent = "..."; }
  try {
    const res = await api("/api/admin/journal/tokens", {
      method: "POST",
      body: JSON.stringify({ label: "Chrome Extension" })
    });
    if (res.token) {
      const box = document.getElementById("extNewTokenBox");
      const inp = document.getElementById("extNewTokenInput");
      if (inp) inp.value = res.token;
      if (box) box.style.display = "block";
      showToast("Sync key created — copy it now");
    }
    await loadExtTokens();
  } catch (e) {
    showToast(e.message || "Could not create API key. Try again.");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "+ New Key"; }
  }
}

function copyJournalPromoCode(btn) {
  const code = ${JSON.stringify(WOT_PROMO_CODE)};
  const orig = btn.textContent;
  const done = () => {
    btn.textContent = "Copied";
    btn.classList.add("ok");
    showToast("Promo code " + code + " copied");
    setTimeout(() => { btn.textContent = orig; btn.classList.remove("ok"); }, 1600);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).then(done).catch(() => {});
  }
}
function copyExtToken() {
  const inp = document.getElementById("extNewTokenInput");
  if (!inp || !inp.value) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(inp.value).then(() => showToast("Sync key copied")).catch(() => {});
  } else {
    inp.select();
    document.execCommand("copy");
    showToast("Sync key copied");
  }
}

async function revokeExtToken(id) {
  try {
    await api("/api/admin/journal/tokens/" + encodeURIComponent(id), { method: "DELETE" });
    EXT_TOKENS = EXT_TOKENS.filter((t) => t.id !== id);
    renderExtTokens();
    showToast("Sync key revoked");
  } catch (e) {
    showToast(e.message || "Could not revoke API key. Refresh and try again.");
  }
}

function renderSettingsSheet() {
  if (!draftSettings) return;
  const tog = document.getElementById("btnToggleAutoFees");
  if (tog) {
    const on = Boolean(draftSettings.autoDeductFuturesFees);
    tog.className = "st-icon " + (on ? "green" : "dark");
    tog.textContent = on ? "✓" : "—";
    tog.title = on ? "Auto-deduct fees: ON" : "Auto-deduct fees: OFF";
    tog.setAttribute("aria-label", tog.title);
  }
  renderSettingsPopIconUi();
  renderSettingsCustomMoods();
  const keys = Object.keys(draftSettings.futuresFees);
  const listEl = document.getElementById("settingsFeesList");
  if (!listEl) return;
  listEl.innerHTML = keys.map((sym) => {
    const val = Number(draftSettings.futuresFees[sym] || 0).toFixed(2);
    const sub = FUTURES_NAMES[sym] || "Custom futures";
    const isDef = Object.prototype.hasOwnProperty.call(DEFAULT_FUTURES_FEES, sym);
    return '<div class="rr-row" style="margin-bottom:6px;">'
      + '<div style="min-width:0;">'
      + '<strong class="mono" style="font-size:12px;">' + sym + '</strong>'
      + '<span style="font-size:11px;color:var(--muted);margin-left:6px;">' + sub + '</span>'
      + '</div>'
      + '<div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">'
      + '<span class="mono" style="font-size:11px;color:var(--muted);">$</span>'
      + '<input type="number" step="0.01" min="0" max="200" class="mono" style="width:74px;" value="' + val + '" onchange="updateDraftFee(\\'' + sym + '\\', this.value)" />'
      + (isDef ? '' : '<button type="button" class="pill ghost" style="color:var(--r);padding:2px 4px;" aria-label="Remove fee for ' + sym + '" onclick="removeDraftFee(\\'' + sym + '\\')"><span aria-hidden="true">✕</span></button>')
      + '</div>'
      + '</div>';
  }).join("");
}

function toggleDraftAutoFees() {
  if (!draftSettings) return;
  draftSettings.autoDeductFuturesFees = !draftSettings.autoDeductFuturesFees;
  renderSettingsSheet();
}

function updateDraftFee(sym, raw) {
  if (!draftSettings) return;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return;
  draftSettings.futuresFees[sym] = Math.round(n * 100) / 100;
}

function removeDraftFee(sym) {
  if (!draftSettings) return;
  delete draftSettings.futuresFees[sym];
  renderSettingsSheet();
}

function addDraftCustomFee() {
  if (!draftSettings) return;
  const symEl = document.getElementById("newFeeSym");
  const amtEl = document.getElementById("newFeeAmt");
  const sym = (symEl.value || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  const amt = Number(amtEl.value);
  if (!sym || !Number.isFinite(amt) || amt < 0) {
    showToast("Enter symbol & cost");
    return;
  }
  draftSettings.futuresFees[sym] = Math.round(amt * 100) / 100;
  symEl.value = "";
  amtEl.value = "";
  renderSettingsSheet();
}

function resetDraftFees() {
  if (!draftSettings) return;
  draftSettings.futuresFees = Object.assign({}, DEFAULT_FUTURES_FEES);
  draftSettings.autoDeductFuturesFees = true;
  renderSettingsSheet();
  showToast("Reset to Tradeify defaults");
}

async function saveJournalSettings() {
  if (!draftSettings) return;
  const btn = document.getElementById("btnSaveSettings");
  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    const res = await api("/api/admin/journal/settings", {
      method: "POST",
      body: JSON.stringify(draftSettings)
    });
    if (res.settings) JOURNAL_SETTINGS = res.settings;
    document.getElementById("settingsSheet").classList.remove("open");
    showToast("Futures fee settings saved");
  } catch (e) {
    showToast(e.message || "Could not save settings. Check your inputs and try again.");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Save Settings"; }
  }
}

function openHoursSheet() { renderHoursList(); document.getElementById("hoursSheet").classList.add("open"); }
function renderHoursList() {
  const tz = localTzLabel();
  if (!TRADING_WINDOWS.length) {
    document.getElementById("hoursList").innerHTML = '<div class="mono" style="font-size:11px;color:var(--muted);padding:6px 0;">No allowed windows yet. Pick a session above or add custom hours.</div>';
    return;
  }
  document.getElementById("hoursList").innerHTML = TRADING_WINDOWS.map((w) =>
    '<div class="row-pill">'
    + '<div><strong>' + w.name + '</strong><div class="mono" style="font-size:11px;color:var(--muted);">UTC-5 ' + w.startUtc5 + '–' + w.endUtc5 + ' · ' + tz + ' ' + utc5ToLocalStr(w.startUtc5) + '–' + utc5ToLocalStr(w.endUtc5) + '</div></div>'
    + '<button type="button" class="pill ghost" style="color:var(--r);" aria-label="Remove trading window" onclick="removeTradingWindow(\\'' + w.id + '\\')"><span aria-hidden="true">✕</span></button>'
    + '</div>'
  ).join("");
}
async function addPresetTradingWindow(name, startUtc5, endUtc5) {
  if (TRADING_WINDOWS.some((w) => w.startUtc5 === startUtc5 && w.endUtc5 === endUtc5)) {
    showToast(name + " already added");
    return;
  }
  try {
    await api("/api/admin/journal/windows", {
      method: "POST",
      body: JSON.stringify({ name, startUtc5, endUtc5 })
    });
    await refreshFromServer(activeAccountId);
    renderHoursList();
    showToast("Added " + name + " (" + startUtc5 + "–" + endUtc5 + ")");
  } catch (e) {
    showToast(e.message || "Check start and end times (HH:MM in UTC-5) and try again.");
  }
}
async function addTradingWindow() {
  try {
    await api("/api/admin/journal/windows", {
      method: "POST",
      body: JSON.stringify({
        name: (document.getElementById("newWinName").value || "").trim() || "Window",
        startUtc5: (document.getElementById("newWinStart").value || "").trim(),
        endUtc5: (document.getElementById("newWinEnd").value || "").trim()
      })
    });
    document.getElementById("newWinName").value = "";
    await refreshFromServer(activeAccountId);
    renderHoursList();
  } catch (e) {
    showToast(e.message || "Check start and end times (HH:MM in UTC-5) and try again.");
  }
}
async function removeTradingWindow(id) {
  await api("/api/admin/journal/windows/" + encodeURIComponent(id), { method: "DELETE" });
  await refreshFromServer(activeAccountId);
  renderHoursList();
}

function renderRankPill(rk, opts) {
  if (!rk) return "";
  const m = RANK_META[rk.tier] || RANK_META.unranked;
  const scoreTxt = rk.tier === "unranked" ? (rk.daysLogged + "/" + rk.daysRequired + "d") : (rk.tier === "blown" ? "" : (rk.score !== null ? String(rk.score) : ""));
  const inner = '<span class="rk-ic">' + m.svg + '</span><span class="rk-nm">' + m.name + '</span>' + (scoreTxt ? '<span class="rk-sc mono">' + scoreTxt + '</span>' : '');
  const cls = 'rk-pill rk-' + rk.tier + (opts && opts.compact ? ' sm' : '');
  if (opts && opts.interactive) {
    return '<button type="button" class="' + cls + '" onclick="openRankSheet()" title="View rank breakdown">' + inner + '</button>';
  }
  return '<span class="' + cls + '">' + inner + '</span>';
}
function openRankSheet() {
  const a = getAcct();
  if (!a || !a.rank) return;
  const rk = a.rank;
  const m = RANK_META[rk.tier] || RANK_META.unranked;
  const b = rk.breakdown;
  document.getElementById("rkSheetTitle").textContent = a.firm + " · " + a.label;
  document.getElementById("rkSheetSub").textContent = rk.userRank && rk.userAccountCount > 1
    ? ("#" + rk.userRank + " of " + rk.userAccountCount + " ranked accounts · " + b.tradingDays + "d logged")
    : (b.tradingDays + " trading days logged");
  const heroScore = rk.tier === "unranked"
    ? (rk.daysLogged + "/" + rk.daysRequired + "d")
    : (rk.tier === "blown" ? "Blown" : (rk.score + "/100"));
  const nextLine = rk.tier === "unranked"
    ? ("Log " + Math.max(1, rk.daysRequired - rk.daysLogged) + " more trading day(s) to unlock your rank.")
    : rk.tier === "blown"
    ? m.tagline
    : rk.pointsToNext && rk.nextTierLabel
    ? (rk.pointsToNext + " pts to " + rk.nextTierLabel + " · " + m.tagline)
    : ("Top tier reached · " + m.tagline);
  const pfTxt = b.profitFactor !== null ? (b.profitFactor >= 9.99 ? "∞" : b.profitFactor.toFixed(2)) : "—";
  const hrsTxt = b.inHoursPct !== null ? (b.inHoursPct + "% in-hours") : "Neutral baseline";
  document.getElementById("rkSheetBody").innerHTML = ''
    + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:var(--soft);margin-bottom:10px;">'
      + '<div style="display:flex;flex-direction:column;gap:4px;">'
        + '<div>' + renderRankPill(rk, { interactive: false }) + '</div>'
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
    + renderCoachCardHtml(rk);
  document.getElementById("rankSheet").classList.add("open");
}
function renderCoachCardHtml(rk) {
  const c = rk && rk.coach;
  if (!c) return "";
  const escT = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const reasonsHtml = (c.reasons || []).map((r) => '<li><span class="rk-coach-dot">·</span><span>' + escT(r) + '</span></li>').join("");
  const nextLbl = rk.nextTierLabel ? ('How to reach ' + escT(rk.nextTierLabel)) : 'How to stay at the top';
  const improvHtml = (c.improvements || []).map((im) => '<li><span class="rk-coach-dot">→</span><span>' + escT(im) + '</span></li>').join("");
  return '<div class="rk-coach">'
    + '<div class="rk-coach-head">' + escT(c.headline) + '</div>'
    + (reasonsHtml ? '<div class="rk-coach-grp"><div class="rk-coach-lbl mono">Why this rank</div><ul class="rk-coach-list">' + reasonsHtml + '</ul></div>' : '')
    + (improvHtml ? '<div class="rk-coach-grp"><div class="rk-coach-lbl mono">' + nextLbl + '</div><ul class="rk-coach-list">' + improvHtml + '</ul></div>' : '')
    + '</div>';
}
function openAccountPicker() { document.getElementById("pickerSearch").value = ""; renderAccountPicker(); document.getElementById("pickerSheet").classList.add("open"); }
function renderAccountPicker() {
  const q = (document.getElementById("pickerSearch").value || "").trim().toLowerCase();
  const firms = [...new Set(ACCOUNTS.map((a) => a.firm))];
  document.getElementById("pickerList").innerHTML = firms.map((firm) => {
    const accts = ACCOUNTS
      .filter((a) => a.firm === firm && (!q || firm.toLowerCase().includes(q) || a.label.toLowerCase().includes(q)))
      .slice()
      .sort((x, y) => ((y.rank && y.rank.score !== null ? y.rank.score : -1) - (x.rank && x.rank.score !== null ? x.rank.score : -1)));
    if (!accts.length) return "";
    return '<div class="firm-group"><div class="firm-head"><span>' + firm + '</span><span class="mono">' + accts.length + '</span></div>'
      + accts.map((a) => {
          const totalPnl = Object.values(a.days || {}).filter((v) => v && v.pnl !== null).reduce((s, v) => s + Number(v.pnl || 0), 0);
          const ur = a.rank && a.rank.userRank ? ('<span class="mono" style="font-size:11px;color:var(--subtle);">#' + a.rank.userRank + '</span>') : '';
          return '<button type="button" class="acct-opt ' + (a.id === activeAccountId ? 'active' : '') + '" style="width:100%;text-align:left;font-family:inherit;" onclick="document.getElementById(\\'pickerSheet\\').classList.remove(\\'open\\');selectAccount(\\'' + a.id + '\\',true);">'
            + '<div style="display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;">' + ur + '<strong style="font-size:12.5px;">' + a.label + (a.id === activeAccountId ? ' ✓' : '') + '</strong>' + renderRankPill(a.rank, { compact: true }) + '</div>'
            + '<span class="num" style="font-weight:800;font-size:12.5px;flex-shrink:0;color:' + (totalPnl >= 0 ? '#059669' : '#dc2626') + ';">' + fmtSigned(totalPnl) + '</span></button>';
        }).join("") + '</div>';
  }).join("");
}
let editingOrigStage = null;
function syncAccountSizePresets() {
  const val = Math.round(Number(document.getElementById("fSizeUsd").value || 0));
  document.querySelectorAll("#sizePresetBar .size-chip").forEach((btn) => {
    btn.classList.toggle("on", Number(btn.getAttribute("data-size")) === val);
  });
}
function pickAccountSize(val) {
  document.getElementById("fSizeUsd").value = String(val);
  syncAccountSizePresets();
}
function openEditAccountSheet(acctId) {
  document.getElementById("pickerSheet").classList.remove("open");
  const a = acctId ? ACCOUNTS.find((x) => x.id === acctId) : null;
  const sg = (a && a.stageGoals) || { eval: 3000, funded: 4000, live: 6000 };
  const sc = (a && a.stageConsistency) || { eval: null, funded: null, live: null };
  const sd = (a && a.stageMaxDrawdown) || { eval: null, funded: null, live: null };
  editingOrigStage = a ? a.stage : null;
  document.getElementById("editAcctId").value = a ? a.id : "";
  document.getElementById("acctSheetTitle").textContent = a ? (a.label + " · Goals") : "Add Account";
  document.getElementById("fFirm").value = a ? a.firm : "";
  document.getElementById("fLabel").value = a ? a.label : "";
  document.getElementById("fPlatform").value = a ? a.platform : "tradovate";
  document.getElementById("fStage").value = a ? a.stage : "eval";
  document.getElementById("fSizeUsd").value = a && a.sizeUsd ? String(a.sizeUsd) : "25000";
  syncAccountSizePresets();
  document.getElementById("fEvalGoal").value = sg.eval;
  document.getElementById("fFundedGoal").value = sg.funded;
  document.getElementById("fLiveGoal").value = sg.live;
  document.getElementById("fEvalCons").value = sc.eval ? sc.eval : "";
  document.getElementById("fFundedCons").value = sc.funded ? sc.funded : "";
  document.getElementById("fLiveCons").value = sc.live ? sc.live : "";
  document.getElementById("fEvalMaxDd").value = sd.eval ? sd.eval : "";
  document.getElementById("fFundedMaxDd").value = sd.funded ? sd.funded : "";
  document.getElementById("fLiveMaxDd").value = sd.live ? sd.live : "";
  document.getElementById("fMaxLoss").value = a ? a.dailyMaxLoss : 300;
  const errEl = document.getElementById("acctErr");
  if (errEl) { errEl.textContent = ""; errEl.style.display = "none"; }
  document.getElementById("btnDelAcct").style.display = (a && ACCOUNTS.length > 1) ? "flex" : "none";
  const pBtn = document.getElementById("btnOpenPurgeFromAcct");
  if (pBtn) pBtn.style.display = a ? "flex" : "none";
  document.getElementById("acctSheet").classList.add("open");
}

let purgeStage = "all";
let armedPurgeKey = "";
let armedPurgeTimer = null;
function clearPurgeArm() {
  armedPurgeKey = "";
  if (armedPurgeTimer) { clearTimeout(armedPurgeTimer); armedPurgeTimer = null; }
}
function getPurgeCounts(a, st) {
  let sessions = 0, fills = 0;
  if (a && a.days) {
    Object.values(a.days).forEach((d) => {
      (d.sessions || []).forEach((s) => { if (st === "all" || normStage(s.stage) === st) sessions++; });
      (d.fills || []).forEach((f) => { if (st === "all" || normStage(f.stage) === st) fills++; });
    });
  }
  return { sessions, fills };
}
function pickPurgeStage(st) {
  purgeStage = (st === "eval" || st === "funded" || st === "live") ? st : "all";
  clearPurgeArm();
  renderPurgeSheet();
}
function openPurgeSheet() {
  purgeStage = "all";
  clearPurgeArm();
  renderPurgeSheet();
  document.getElementById("purgeSheet").classList.add("open");
}
function renderPurgeSheet() {
  const a = getAcct();
  if (!a) return;
  const counts = getPurgeCounts(a, purgeStage);
  document.getElementById("purgeAcctName").textContent = a.firm + " · " + a.label;
  document.getElementById("purgeCounts").textContent = counts.sessions + " sessions · " + counts.fills + " CSV fills";
  const stages = ["all", "eval", "funded", "live"];
  document.getElementById("purgeStageSeg").innerHTML = stages.map((st) => {
    const lbl = st === "all" ? "All" : STAGE_META[st].lb;
    return '<button type="button" class="' + (purgeStage === st ? 'on' : '') + '" onclick="pickPurgeStage(\\'' + st + '\\')">' + lbl + '</button>';
  }).join("");
  const rows = [
    { scope: "fills", title: "Delete CSV Fills", desc: "Removes imported fills & PnL only (keeps sessions)", count: counts.fills, btn: "Delete (" + counts.fills + ")" },
    { scope: "sessions", title: "Delete Sessions", desc: "Removes session hours & moods only (keeps fills)", count: counts.sessions, btn: "Delete (" + counts.sessions + ")" },
    { scope: "all", title: "Delete All Records", desc: "Wipes sessions & fills (keeps account & goals)", count: counts.sessions + counts.fills, btn: "Wipe All" }
  ];
  document.getElementById("purgeActions").innerHTML = rows.map((r) => {
    const isArmed = armedPurgeKey === r.scope;
    return '<div class="danger-row' + (isArmed ? ' armed' : '') + '">'
      + '<div style="min-width:0;"><strong style="font-size:12px;display:block;">' + r.title + '</strong>'
      + '<span style="font-size:11px;color:var(--muted);">' + r.desc + '</span></div>'
      + '<button type="button" class="btn-del' + (isArmed ? ' armed' : '') + '"' + (r.count === 0 ? ' disabled' : '')
      + ' onclick="triggerPurge(\\'' + r.scope + '\\')">' + (isArmed ? 'Tap to confirm' : r.btn) + '</button>'
      + '</div>';
  }).join("");
}
async function triggerPurge(scope) {
  if (armedPurgeKey !== scope) {
    clearPurgeArm();
    armedPurgeKey = scope;
    renderPurgeSheet();
    armedPurgeTimer = setTimeout(() => { armedPurgeKey = ""; renderPurgeSheet(); }, 4000);
    return;
  }
  clearPurgeArm();
  try {
    const res = await api("/api/admin/journal/accounts/" + encodeURIComponent(activeAccountId) + "/purge", {
      method: "POST",
      body: JSON.stringify({ scope, stage: purgeStage })
    });
    await refreshFromServer(activeAccountId);
    renderPurgeSheet();
    showToast("Deleted " + (res.deletedSessions || 0) + " sessions · " + (res.deletedFills || 0) + " fills");
  } catch (e) {
    showToast(e.message || "Could not delete records. Refresh and try again.");
  }
}
async function triggerDeleteDay() {
  if (!currentDayKey) return;
  const btn = document.getElementById("btnDelDay");
  if (armedPurgeKey !== "day") {
    clearPurgeArm();
    armedPurgeKey = "day";
    if (btn) { btn.textContent = "Confirm?"; btn.style.background = "#dc2626"; btn.style.color = "#fff"; }
    armedPurgeTimer = setTimeout(() => {
      armedPurgeKey = "";
      if (btn) { btn.textContent = "Delete Day"; btn.style.background = "#fff"; btn.style.color = "#b91c1c"; }
    }, 4000);
    return;
  }
  clearPurgeArm();
  try {
    const res = await api("/api/admin/journal/accounts/" + encodeURIComponent(activeAccountId) + "/purge", {
      method: "POST",
      body: JSON.stringify({ scope: "all", stage: "all", tradeDate: currentDayKey })
    });
    document.getElementById("daySheet").classList.remove("open");
    await refreshFromServer(activeAccountId);
    showToast("Deleted " + currentDayKey + " (" + (res.deletedSessions || 0) + "s · " + (res.deletedFills || 0) + "f)");
  } catch (e) {
    showToast(e.message || "Could not delete records. Refresh and try again.");
  }
}
async function saveAccount() {
  const btn = document.getElementById("btnSaveAcct");
  const errEl = document.getElementById("acctErr");
  if (errEl) { errEl.textContent = ""; errEl.style.display = "none"; }
  if (btn) { btn.disabled = true; btn.textContent = "Saving..."; }
  try {
    const editId = (document.getElementById("editAcctId").value || "").trim();
    const st = document.getElementById("fStage").value;
    const optNum = (elId) => {
      const raw = (document.getElementById(elId).value || "").trim();
      if (!raw) return null;
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? n : null;
    };
    const sizeUsd = Math.round(Number(document.getElementById("fSizeUsd").value || 0));
    if (!Number.isFinite(sizeUsd) || sizeUsd < 100) {
      throw new Error("Please select or enter a valid account size ($100+).");
    }
    const res = await api("/api/admin/journal/accounts", {
      method: "POST",
      body: JSON.stringify({
        id: editId || undefined,
        firm: (document.getElementById("fFirm").value || "").trim(),
        label: (document.getElementById("fLabel").value || "").trim(),
        platform: document.getElementById("fPlatform").value,
        stage: st,
        sizeUsd,
        stageGoals: {
          eval: Number(document.getElementById("fEvalGoal").value || 3000),
          funded: Number(document.getElementById("fFundedGoal").value || 4000),
          live: Number(document.getElementById("fLiveGoal").value || 6000)
        },
        stageConsistency: {
          eval: optNum("fEvalCons"),
          funded: optNum("fFundedCons"),
          live: optNum("fLiveCons")
        },
        stageMaxDrawdown: {
          eval: optNum("fEvalMaxDd"),
          funded: optNum("fFundedMaxDd"),
          live: optNum("fLiveMaxDd")
        },
        dailyMaxLoss: Number(document.getElementById("fMaxLoss").value || 300)
      })
    });
    if (!editId || (editingOrigStage && st !== editingOrigStage)) {
      activeStage = normStage(st);
      stageFoldUserToggled = false;
    }
    PNL_SHARE_CFG = null;
    document.getElementById("acctSheet").classList.remove("open");
    await refreshFromServer(res.id || activeAccountId);
    showToast("Goals saved");
  } catch (e) {
    const msg = e.message || "Failed to save";
    if (errEl) { errEl.textContent = msg; errEl.style.display = "block"; }
    showToast(msg);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "Save"; }
  }
}
async function deleteCurrentEditAccount() {
  const id = document.getElementById("editAcctId").value;
  if (!id) return;
  try {
    await api("/api/admin/journal/accounts/" + encodeURIComponent(id), { method: "DELETE" });
    document.getElementById("acctSheet").classList.remove("open");
    await refreshFromServer(null);
    showToast("Account deleted");
  } catch (e) {
    showToast(e.message || "Could not delete this account. Ensure at least one account remains.");
  }
}

// =========================================================================
// PHASE 1: Real-Time WHOOP / BLE Heart Rate Monitor (Web Bluetooth 0x180D)
// =========================================================================
let hrDevice = null;
let hrChar = null;
let hrCurrentBpm = null;
let hrDeviceName = "";
let hrSamples = [];
let hrLiveRing = [];
let sessionTelemetry = (activeSession && Array.isArray(activeSession.bpmLog)) ? activeSession.bpmLog.slice() : [];
let lastTelemetrySampleMs = 0;
let lastTelemetrySyncMs = 0;

function parseHrPacket(dv) {
  if (!dv || dv.byteLength < 2) return null;
  const flags = dv.getUint8(0);
  const is16Bit = (flags & 0x01) !== 0;
  if (is16Bit && dv.byteLength < 3) return null;
  const rawBpm = is16Bit ? dv.getUint16(1, true) : dv.getUint8(1);
  const bpm = (rawBpm >= 30 && rawBpm <= 240) ? Math.round(rawBpm) : null;
  return bpm ? { bpm } : null;
}

function recordTelemetrySample(force) {
  if (!activeSession || !hrCurrentBpm) return;
  const nowMs = Date.now();
  const tStr = getNowUtc5().timeUtc5;
  const last = sessionTelemetry[sessionTelemetry.length - 1];
  if (!force && last && last.t === tStr && (nowMs - lastTelemetrySampleMs) < 30000) return;
  const pt = { t: tStr, bpm: hrCurrentBpm };
  if (last && last.t === tStr) {
    sessionTelemetry[sessionTelemetry.length - 1] = pt;
  } else {
    sessionTelemetry.push(pt);
    if (sessionTelemetry.length > 360) sessionTelemetry.shift();
  }
  lastTelemetrySampleMs = nowMs;
  if (nowMs - lastTelemetrySyncMs >= 120000) {
    lastTelemetrySyncMs = nowMs;
    persistSessionMoods(activeSession.id, activeSession.moodLog, true);
  }
}

function hrToneClass(bpm) {
  if (bpm >= 110) return "spike";
  if (bpm >= 95) return "high";
  return "on";
}

function getLiveHrSummary() {
  if (!hrCurrentBpm) return null;
  const arr = hrSamples.length ? hrSamples : [hrCurrentBpm];
  let sum = 0, peak = 0;
  for (let i = 0; i < arr.length; i++) {
    sum += arr[i];
    if (arr[i] > peak) peak = arr[i];
  }
  const avg = arr.length ? Math.round(sum / arr.length) : 0;
  const html = '<span class="hr-dot">♥</span> ' + hrCurrentBpm + (avg ? (' · AVG ' + avg) : '');
  return { bpm: hrCurrentBpm, avg, peak, html };
}

function updateHrUi() {
  const btn = document.getElementById("hrBtn");
  if (btn) {
    if (hrCurrentBpm) {
      btn.className = "hr-pill " + hrToneClass(hrCurrentBpm) + " mono";
      btn.innerHTML = '<span class="hr-dot">♥</span> ' + hrCurrentBpm;
      btn.title = (hrDeviceName || "HR Strap") + " connected · Click to disconnect";
    } else if (hrDevice && hrDevice.gatt && hrDevice.gatt.connected) {
      btn.className = "hr-pill on mono";
      btn.innerHTML = '<span class="hr-dot">♥</span> --';
      btn.title = (hrDeviceName || "HR Strap") + " connected · Waiting for BPM";
    } else {
      btn.className = "hr-pill mono";
      btn.textContent = "♡ HR";
      btn.title = "Connect WHOOP / BLE Heart Rate Monitor";
    }
  }
  const liveTag = document.getElementById("liveHrReadout");
  if (liveTag) {
    const st = getLiveHrSummary();
    if (st) {
      liveTag.style.display = "";
      liveTag.className = "hr-live-tag " + hrToneClass(st.bpm) + " mono";
      liveTag.innerHTML = st.html;
    } else {
      liveTag.style.display = "none";
      liveTag.innerHTML = "";
    }
  }
  syncPopoutUi(false);
}

function onHrValueChanged(ev) {
  const pkt = parseHrPacket(ev && ev.target && ev.target.value);
  if (!pkt || !pkt.bpm) return;
  hrCurrentBpm = pkt.bpm;
  hrLiveRing.push({ ts: Date.now(), bpm: pkt.bpm });
  if (hrLiveRing.length > 1800) hrLiveRing.shift();
  if (activeSession) {
    hrSamples.push(pkt.bpm);
    if (hrSamples.length > 7200) hrSamples.shift();
    recordTelemetrySample(false);
  }
  updateHrUi();
}

function disconnectHr(silent) {
  try {
    if (hrChar) {
      hrChar.removeEventListener("characteristicvaluechanged", onHrValueChanged);
      hrChar.stopNotifications().catch(() => {});
    }
    if (hrDevice && hrDevice.gatt && hrDevice.gatt.connected) {
      hrDevice.gatt.disconnect();
    }
  } catch {}
  hrChar = null;
  hrDevice = null;
  hrCurrentBpm = null;
  hrDeviceName = "";
  updateHrUi();
  if (!silent) showToast("HR monitor disconnected");
}

let hrBusy = false;

async function attachHrGatt(dev) {
  hrDevice = dev;
  hrDeviceName = dev.name || "HR Strap";
  if (!dev._wotBound) {
    dev._wotBound = true;
    dev.addEventListener("gattserverdisconnected", () => {
      hrChar = null;
      hrCurrentBpm = null;
      updateHrUi();
      showToast(hrDeviceName + " disconnected");
    });
  }
  const server = await dev.gatt.connect();
  let service;
  try {
    service = await server.getPrimaryService("heart_rate");
  } catch {
    throw new Error("Turn ON 'Broadcast Heart Rate' in the WHOOP app first");
  }
  const ch = await service.getCharacteristic("heart_rate_measurement");
  hrChar = ch;
  ch.addEventListener("characteristicvaluechanged", onHrValueChanged);
  await ch.startNotifications();
  updateHrUi();
  showToast("Connected: " + hrDeviceName + " · Live BPM");
}

async function toggleHrConnect() {
  if (hrBusy) return;
  if (hrDevice && hrDevice.gatt && hrDevice.gatt.connected) {
    disconnectHr(false);
    return;
  }
  if (!navigator.bluetooth) {
    showToast("Web Bluetooth needs Chrome / Edge / Arc (or Bluefy on iOS)");
    return;
  }
  hrBusy = true;
  const btn = document.getElementById("hrBtn");
  if (btn) btn.textContent = "♡ ...";
  try {
    if (hrDevice && hrDevice.gatt) {
      try {
        await attachHrGatt(hrDevice);
        return;
      } catch {
        hrDevice = null;
      }
    }
    if (navigator.bluetooth.getDevices) {
      try {
        const known = await navigator.bluetooth.getDevices();
        const saved = known.find((d) => d && d.gatt && (d.name && /whoop|polar|garmin|wahoo|hr/i.test(d.name)));
        if (saved) {
          await Promise.race([
            attachHrGatt(saved),
            new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 2500))
          ]);
          return;
        }
      } catch {}
    }

    showToast("Pick WHOOP (ensure Broadcast HR is ON)");
    const dev = await navigator.bluetooth.requestDevice({
      filters: [
        { services: ["heart_rate"] },
        { namePrefix: "WHOOP" },
        { namePrefix: "Polar" },
        { namePrefix: "Garmin" },
        { namePrefix: "Wahoo" }
      ],
      optionalServices: ["heart_rate"]
    });
    if (btn) btn.textContent = "♡ Sync";
    await attachHrGatt(dev);
  } catch (e) {
    if (e && e.name === "NotFoundError") {
      updateHrUi();
      return;
    }
    disconnectHr(true);
    showToast((e && e.message) ? e.message : "Could not connect HR strap. Wake the sensor and try again in Chrome or Edge.");
  } finally {
    hrBusy = false;
    updateHrUi();
  }
}

// =========================================================================
// PHASE 2: CSV-Gated Daily & Per-Session Sharecards (BPM × Price Action)
// =========================================================================
let shareCtx = { scope: "day", dateKey: "", sessIdx: -1, mode: "rr", fmt: "x", theme: "light", oneR: 250 };
try { if (localStorage.getItem("wot_share_theme") === "dark") shareCtx.theme = "dark"; } catch {}

function getSavedOneR(acct) {
  const fallback = (acct && acct.dailyMaxLoss > 0) ? Math.round(acct.dailyMaxLoss) : 250;
  try {
    const raw = localStorage.getItem("wot_1r_" + (acct ? acct.id : "default"));
    const n = Number(raw);
    if (Number.isFinite(n) && n >= 1) return Math.round(n);
  } catch {}
  return fallback;
}

function saveOneR(acctId, val) {
  try {
    if (acctId && val >= 1) localStorage.setItem("wot_1r_" + acctId, String(Math.round(val)));
  } catch {}
}

function fmtR(pnl, oneR) {
  const unit = Math.max(1, Number(oneR) || 250);
  const r = pnl / unit;
  const sign = r > 0.004 ? "+" : r < -0.004 ? "-" : "";
  return sign + Math.abs(r).toFixed(2) + "R";
}

function fmtCompactR(pnl, oneR) {
  const unit = Math.max(1, Number(oneR) || 250);
  const r = pnl / unit;
  if (Math.abs(r) < 0.05) return "0R";
  const sign = r > 0 ? "+" : "-";
  return sign + Math.abs(r).toFixed(1) + "R";
}

function fitFont(ctx, text, maxW, startPx, minPx, weight, family) {
  let sz = startPx;
  while (sz > minPx) {
    ctx.font = weight + " " + sz + "px " + family;
    if (ctx.measureText(text).width <= maxW) break;
    sz -= 1;
  }
  ctx.font = weight + " " + sz + "px " + family;
  return sz;
}

function openJournalShare(scope, sessIdx) {
  const a = getAcct();
  const entry = a && currentDayKey ? a.days[currentDayKey] : null;
  if (!a || !entry || entry.pnl === null) {
    showToast("Import CSV first to unlock sharing");
    return;
  }
  if (scope === "session") {
    const s = entry.sessions && entry.sessions[sessIdx];
    if (!s || s.pnl === null) {
      showToast("Import CSV first to share this session");
      return;
    }
  }
  shareCtx.scope = scope === "session" ? "session" : "day";
  shareCtx.dateKey = currentDayKey;
  shareCtx.sessIdx = scope === "session" ? sessIdx : -1;
  shareCtx.oneR = getSavedOneR(a);

  const titleEl = document.getElementById("shareSheetTitle");
  const subEl = document.getElementById("shareSheetSub");
  const oneRInput = document.getElementById("shareOneRInput");
  if (titleEl) titleEl.textContent = shareCtx.scope === "session" ? "Share Session Card" : "Share Daily Card";
  if (subEl) {
    const s = shareCtx.scope === "session" ? entry.sessions[shareCtx.sessIdx] : null;
    subEl.textContent = s
      ? (shareCtx.dateKey + " · " + s.start + "–" + s.end + " UTC-5 · CSV AUDITED")
      : (shareCtx.dateKey + " · " + entry.sessions.length + " SESSION" + (entry.sessions.length === 1 ? "" : "S") + " · CSV AUDITED");
  }
  if (oneRInput) oneRInput.value = String(shareCtx.oneR);
  syncShareToggleUi();
  document.getElementById("shareJournalSheet").classList.add("open");
  renderJournalShareCanvas();
}

function syncShareToggleUi() {
  const isRR = shareCtx.mode === "rr";
  const isX = shareCtx.fmt === "x";
  const isDark = shareCtx.theme === "dark";
  document.getElementById("shModeRR").className = isRR ? "on" : "";
  document.getElementById("shModeUsd").className = isRR ? "" : "on";
  document.getElementById("shareRrRow").style.display = isRR ? "flex" : "none";
  document.getElementById("shFmtX").className = isX ? "on" : "";
  document.getElementById("shFmtIg").className = isX ? "" : "on";
  const lBtn = document.getElementById("shThemeLight");
  const dBtn = document.getElementById("shThemeDark");
  if (lBtn) lBtn.className = isDark ? "" : "on";
  if (dBtn) dBtn.className = isDark ? "on" : "";
}

function setShareMode(mode) {
  shareCtx.mode = mode === "usd" ? "usd" : "rr";
  syncShareToggleUi();
  renderJournalShareCanvas();
}

function setShareFmt(fmt) {
  shareCtx.fmt = fmt === "ig" ? "ig" : "x";
  syncShareToggleUi();
  renderJournalShareCanvas();
}

function setShareTheme(theme) {
  shareCtx.theme = theme === "dark" ? "dark" : "light";
  try { localStorage.setItem("wot_share_theme", shareCtx.theme); } catch {}
  syncShareToggleUi();
  renderJournalShareCanvas();
}

function onShareOneRChange(rawVal) {
  const n = Number(rawVal);
  if (!Number.isFinite(n) || n < 1) return;
  shareCtx.oneR = Math.round(n);
  const a = getAcct();
  if (a) saveOneR(a.id, shareCtx.oneR);
  renderJournalShareCanvas();
}

function drawRRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawWotLogo(ctx, x, y, size, isDark) {
  const s = size / 64;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  drawRRect(ctx, 0, 0, 64, 64, 16);
  ctx.fillStyle = isDark ? "#1e293b" : "#0f172a";
  ctx.fill();
  if (isDark) {
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(12, 31, 8, 8);
  ctx.fillRect(20, 39, 8, 8);
  ctx.fillRect(28, 25, 8, 14);
  ctx.fillRect(36, 39, 8, 8);
  ctx.fillRect(44, 17, 8, 22);
  ctx.restore();
}

function computePearsonR(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return null;
  let sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; }
  const mx = sx / n, my = sy / n;
  let num = 0, dx2 = 0, dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx, dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const den = Math.sqrt(dx2 * dy2);
  if (!Number.isFinite(den) || den < 1e-6) return null;
  return Math.max(-1, Math.min(1, num / den));
}

function interpBpmAt(series, minVal) {
  if (!series || !series.length) return null;
  if (series.length === 1) return Math.abs(series[0].m - minVal) <= 20 ? series[0].v : null;
  if (minVal <= series[0].m) return (series[0].m - minVal) <= 15 ? series[0].v : null;
  const last = series[series.length - 1];
  if (minVal >= last.m) return (minVal - last.m) <= 15 ? last.v : null;
  for (let i = 1; i < series.length; i++) {
    const a = series[i - 1], b = series[i];
    if (minVal >= a.m && minVal <= b.m) {
      const span = b.m - a.m;
      // Do not fabricate BPM values across unrecorded multi-session gaps (>45 min)
      if (span > 45) return null;
      return span <= 0 ? b.v : a.v + (b.v - a.v) * ((minVal - a.m) / span);
    }
  }
  return null;
}

function getSharePayload() {
  const a = getAcct();
  const entry = a && shareCtx.dateKey ? a.days[shareCtx.dateKey] : null;
  if (!a || !entry || entry.pnl === null) return null;
  const isSess = shareCtx.scope === "session";
  const sess = isSess ? entry.sessions[shareCtx.sessIdx] : null;
  if (isSess && (!sess || sess.pnl === null)) return null;

  const pnl = isSess ? Number(sess.pnl) : Number(entry.pnl);
  const hrs = isSess ? Number(sess.hrs) : entry.sessions.reduce((acc, x) => acc + Number(x.hrs || 0), 0);
  const stage = normStage(isSess ? sess.stage : ((entry.fills && entry.fills[0] && entry.fills[0].stage) || (entry.sessions && entry.sessions[0] && entry.sessions[0].stage) || a.stage));
  const breaches = isSess ? 0 : (entry.breaches ? entry.breaches.length : 0);

  const allFills = (entry.fills || []).slice().sort((x, y) => toMins(x.t) - toMins(y.t));
  const fills = isSess
    ? allFills.filter((f) => { const m = toMins(f.t); return m >= toMins(sess.start) && m <= toMins(sess.end); })
    : allFills;
  const wins = fills.filter((f) => Number(f.pnl || 0) > 0).length;
  const losses = fills.filter((f) => Number(f.pnl || 0) < 0).length;
  const winRate = (wins + losses) > 0 ? Math.round((wins / (wins + losses)) * 100) : null;

  const moodLog = isSess
    ? (sess.moodLog || [])
    : entry.sessions.flatMap((x) => x.moodLog || []);

  const rawBio = isSess
    ? (Array.isArray(sess.bpmLog) ? sess.bpmLog : [])
    : entry.sessions.flatMap((x) => Array.isArray(x.bpmLog) ? x.bpmLog : []);

  // BPM-only timeline merged from telemetry + mood checkpoints
  const bpmByMin = new Map();
  const ingestBpm = (pt) => {
    if (!pt || !pt.t) return;
    const m = toMins(pt.t);
    const b = Number(pt.bpm);
    if (Number.isFinite(b) && b >= 30 && b <= 240) bpmByMin.set(m, { m, t: pt.t, v: Math.round(b) });
  };
  rawBio.forEach(ingestBpm);
  moodLog.forEach(ingestBpm);

  const bpmSeries = Array.from(bpmByMin.values()).sort((x, y) => x.m - y.m);
  const avgBpm = bpmSeries.length ? Math.round(bpmSeries.reduce((s, p) => s + p.v, 0) / bpmSeries.length) : null;
  const peakBpm = bpmSeries.length ? Math.max.apply(null, bpmSeries.map((p) => p.v)) : null;

  // Calm vs. Elevated HR execution split (<90 bpm vs 90+ bpm)
  const elevThresh = 90;
  let pairedCount = 0, calmCount = 0, elevCount = 0, calmPnl = 0, elevPnl = 0;
  if (bpmSeries.length && fills.length) {
    for (let i = 0; i < fills.length; i++) {
      const bv = interpBpmAt(bpmSeries, toMins(fills[i].t));
      if (bv !== null) {
        const fp = Number(fills[i].pnl || 0);
        pairedCount++;
        if (bv < elevThresh) { calmCount++; calmPnl += fp; }
        else { elevCount++; elevPnl += fp; }
      }
    }
  }
  const calmPct = pairedCount > 0 ? Math.round((calmCount / pairedCount) * 100) : null;
  const sportEquiv = computeSportEquiv(bpmSeries, hrs, avgBpm, peakBpm);

  return {
    acct: a,
    entry,
    isSess,
    sess,
    pnl,
    hrs,
    stage,
    breaches,
    fills,
    wins,
    losses,
    winRate,
    moodLog,
    bpmSeries,
    avgBpm,
    peakBpm,
    elevThresh,
    pairedCount,
    calmCount,
    elevCount,
    calmPnl,
    elevPnl,
    calmPct,
    sportEquiv,
    sessions: entry.sessions || []
  };
}

function computeSportEquiv(bpmSeries, hrs, avgBpm, peakBpm) {
  if (!bpmSeries || !bpmSeries.length || !avgBpm || !(hrs > 0)) return null;
  const durMins = Math.max(1, Math.round(hrs * 60));
  const restBpm = 62;
  const totalBeats = Math.round(avgBpm * durMins);
  const extraBeats = Math.round(Math.max(0, avgBpm - restBpm) * durMins);
  let sport = "Archery", icon = "🎯", sportBpm = 75, isCalm = false;
  if (avgBpm < 72) { sport = "Archery"; icon = "🎯"; sportBpm = 75; isCalm = true; }
  else if (avgBpm < 84) { sport = "Golf Walk"; icon = "⛳"; sportBpm = 95; isCalm = true; }
  else if (avgBpm < 102) { sport = "Brisk Walk"; icon = "🚶"; sportBpm = 110; }
  else if (avgBpm < 118) { sport = "Light Jog"; icon = "🏃"; sportBpm = 132; }
  else { sport = "Boxing"; icon = "🥊"; sportBpm = 152; }
  const equivMins = Math.max(1, Math.round(extraBeats / Math.max(18, sportBpm - restBpm)));
  const peakSport = peakBpm >= 125 ? "Boxing" : peakBpm >= 105 ? "Light Jog" : peakBpm >= 88 ? "Brisk Walk" : "Calm";
  const rightHeadline = (isCalm && extraBeats < 1000) ? (icon + " " + sport) : (icon + " " + equivMins + "m " + sport);
  const beatsShort = totalBeats >= 1000 ? (totalBeats / 1000).toFixed(1) + "k" : String(totalBeats);
  const takeaway = isCalm
    ? ("Steady nerves · +" + extraBeats.toLocaleString("en-US") + " extra beats above rest")
    : ("Desk cardio · +" + extraBeats.toLocaleString("en-US") + " extra beats above rest");
  return { durMins, restBpm, totalBeats, beatsShort, extraBeats, sport, icon, equivMins, isCalm, peakBpm, peakSport, rightHeadline, takeaway };
}

function drawSmoothSegments(ctx, segments) {
  for (let s = 0; s < segments.length; s++) {
    const pts = segments[s];
    if (pts.length < 2) continue;
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x, pts[1].y);
      continue;
    }
    // Catmull-Rom spline converted to cubic Bezier — passes accurately through every point
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
    }
  }
}

function drawPriceActionBpmChart(ctx, x, y, w, h, data, isIg) {
  const mono = "ui-monospace, SFMono-Regular, Menlo, monospace";
  const sc = isIg ? 1.36 : 1;
  const isDark = shareCtx.theme === "dark";

  // Crisp editorial container
  drawRRect(ctx, x, y, w, h, isIg ? 24 : 18);
  ctx.fillStyle = isDark ? "#131a26" : "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = isDark ? "#202b3d" : "#e5e9f0";
  ctx.lineWidth = isIg ? 1.5 : 1.2;
  ctx.stroke();

  const fills = data.fills || [];
  const bpmSeries = data.bpmSeries || [];
  const hasBpm = bpmSeries.length > 0;
  const bpmCol = isDark ? "#818cf8" : "#4f46e5";
  const winCol = isDark ? "#10b981" : "#059669";
  const lossCol = isDark ? "#fb7185" : "#e11d48";
  const warnCol = isDark ? "#f59e0b" : "#d97706";
  const isRR = shareCtx.mode === "rr";

  const timeCandidates = [];
  const dailySessions = (!data.isSess && Array.isArray(data.sessions)) ? data.sessions : [];
  if (data.isSess && data.sess) timeCandidates.push(toMins(data.sess.start), toMins(data.sess.end));
  else if (dailySessions.length) dailySessions.forEach((s) => { if (s && s.start && s.end) timeCandidates.push(toMins(s.start), toMins(s.end)); });
  fills.forEach((f) => timeCandidates.push(toMins(f.t)));
  bpmSeries.forEach((p) => timeCandidates.push(p.m));
  (data.moodLog || []).forEach((p) => timeCandidates.push(toMins(p.t)));
  let minT = timeCandidates.length ? Math.min.apply(null, timeCandidates) : 570;
  let maxT = timeCandidates.length ? Math.max.apply(null, timeCandidates) : 690;
  if (maxT <= minT) maxT = minT + 15;
  const spanT = maxT - minT;

  const hasMoods = (data.moodLog || []).length > 0;
  const padL = Math.round(58 * sc);
  const padR = Math.round((hasBpm ? 58 : 22) * sc);
  const padTop = Math.round((hasMoods ? 72 : 52) * sc);
  const padBot = Math.round(34 * sc);
  const innerW = Math.max(40, w - padL - padR);
  const innerH = Math.max(40, h - padTop - padBot);
  const toX = (m) => x + padL + ((m - minT) / spanT) * innerW;

  // Build cumulative Price Action (PnL) points
  const pnlPts = [{ m: minT, v: 0 }];
  let cum = 0;
  if (fills.length) {
    for (let i = 0; i < fills.length; i++) {
      cum += Number(fills[i].pnl || 0);
      pnlPts.push({ m: toMins(fills[i].t), v: cum, fillPnl: Number(fills[i].pnl || 0) });
    }
    if (pnlPts[pnlPts.length - 1].m < maxT) pnlPts.push({ m: maxT, v: cum });
  } else {
    pnlPts.push({ m: maxT, v: data.pnl });
  }
  const pnlVals = pnlPts.map((p) => p.v);
  const rawMinPnl = Math.min.apply(null, pnlVals.concat([0]));
  const rawMaxPnl = Math.max.apply(null, pnlVals.concat([0]));
  const padPnl = Math.max(20, (rawMaxPnl - rawMinPnl) * 0.14);
  const minPnl = rawMinPnl === 0 ? 0 : rawMinPnl - padPnl;
  const maxPnl = rawMaxPnl === 0 ? padPnl : rawMaxPnl + padPnl;
  const spanPnl = Math.max(1, maxPnl - minPnl);
  const toYPnl = (v) => y + padTop + (1 - (v - minPnl) / spanPnl) * innerH;

  // Architectural Daily active session windows: recessed off-hours + elevated active lanes
  if (dailySessions.length) {
    ctx.save();
    drawRRect(ctx, x + padL, y + padTop, innerW, innerH, Math.round(8 * sc));
    ctx.fillStyle = isDark ? "#0b1018" : "#eef2f6";
    ctx.fill();
    ctx.clip();

    const barH = Math.round(2.5 * sc);
    const barY = y + h - padBot - barH;
    ctx.font = "700 " + Math.round(8.8 * sc) + "px " + mono;
    for (let i = 0; i < dailySessions.length; i++) {
      const s = dailySessions[i];
      if (!s || !s.start || !s.end) continue;
      const sx1 = Math.max(x + padL, toX(toMins(s.start)));
      const sx2 = Math.min(x + w - padR, toX(toMins(s.end)));
      const sw = sx2 - sx1;
      if (sw < 2) continue;
      ctx.fillStyle = isDark ? "#172030" : "#ffffff";
      ctx.fillRect(sx1, y + padTop, sw, innerH);
      ctx.strokeStyle = isDark ? "#283548" : "#dbe3ec";
      ctx.lineWidth = isIg ? 1.2 : 1;
      ctx.beginPath();
      ctx.moveTo(sx1, y + padTop);
      ctx.lineTo(sx1, y + h - padBot);
      ctx.moveTo(sx2, y + padTop);
      ctx.lineTo(sx2, y + h - padBot);
      ctx.stroke();
      ctx.fillStyle = isDark ? "#94a3b8" : "#334155";
      ctx.fillRect(sx1, barY, sw, barH);

      const fullLbl = "S" + (i + 1) + " · " + s.start + "–" + s.end;
      const shortLbl = "S" + (i + 1);
      const padPill = Math.round(10 * sc);
      const fullW = ctx.measureText(fullLbl).width + padPill;
      const shortW = ctx.measureText(shortLbl).width + padPill;
      const sLbl = fullW <= sw - Math.round(12 * sc) ? fullLbl : (shortW <= sw - Math.round(8 * sc) ? shortLbl : "");
      if (sLbl) {
        const pw = ctx.measureText(sLbl).width + padPill;
        const ph = Math.round(16 * sc);
        const px = sx1 + Math.round(6 * sc);
        const py = barY - ph - Math.round(5 * sc);
        drawRRect(ctx, px, py, pw, ph, Math.round(5 * sc));
        ctx.fillStyle = isDark ? "#0f172a" : "#f8fafc";
        ctx.fill();
        ctx.strokeStyle = isDark ? "#334155" : "#e2e8f0";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = isDark ? "#cbd5e1" : "#334155";
        ctx.fillText(sLbl, px + padPill / 2, py + Math.round(11.2 * sc));
      }
    }
    ctx.restore();
  }

  // Precompute BPM Y-scale and draw whisper-soft warm amber elevated HR zone behind curves
  const elevThresh = data.elevThresh || 90;
  let rawMinB = 0, rawMaxB = 0, toYBpm = null;
  if (hasBpm) {
    const bVals = bpmSeries.map((p) => p.v);
    rawMinB = Math.min.apply(null, bVals);
    rawMaxB = Math.max.apply(null, bVals);
    const scaleMaxB = Math.max(rawMaxB, elevThresh + 4);
    const scaleMinB = Math.min(rawMinB, elevThresh - 10);
    const padB = Math.max(4, Math.round((scaleMaxB - scaleMinB) * 0.16));
    const minB = Math.max(0, scaleMinB - padB);
    const maxB = scaleMaxB + padB;
    const spanB = Math.max(1, maxB - minB);
    toYBpm = (v) => y + padTop + (1 - (v - minB) / spanB) * innerH;

    const thY = Math.max(y + padTop, Math.min(y + h - padBot, toYBpm(elevThresh)));
    if (thY > y + padTop + 4) {
      ctx.save();
      ctx.fillStyle = isDark ? "rgba(245, 158, 11, 0.08)" : "rgba(217, 119, 6, 0.048)";
      ctx.fillRect(x + padL, y + padTop, innerW, thY - (y + padTop));
      ctx.setLineDash([Math.round(4 * sc), Math.round(4 * sc)]);
      ctx.strokeStyle = isDark ? "rgba(245, 158, 11, 0.42)" : "rgba(217, 119, 6, 0.36)";
      ctx.lineWidth = isIg ? 1.3 : 1;
      ctx.beginPath();
      ctx.moveTo(x + padL, thY);
      ctx.lineTo(x + w - padR, thY);
      ctx.stroke();
      ctx.fillStyle = isDark ? "rgba(251, 191, 36, 0.9)" : "rgba(180, 83, 9, 0.85)";
      ctx.font = "700 " + Math.round(8.8 * sc) + "px " + mono;
      ctx.textAlign = "right";
      ctx.fillText(elevThresh + "+ ELEVATED", x + w - padR - Math.round(6 * sc), thY - Math.round(5 * sc));
      ctx.textAlign = "left";
      ctx.restore();
    }
  }

  // Whisper-light horizontal gridlines
  ctx.save();
  ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.12)" : (dailySessions.length ? "rgba(203, 213, 225, 0.45)" : "#e9eef4");
  ctx.lineWidth = isIg ? 1.2 : 1;
  for (let g = 0; g < 3; g++) {
    const gy = y + padTop + (g / 2) * innerH;
    ctx.beginPath();
    ctx.moveTo(x + padL, gy);
    ctx.lineTo(x + w - padR, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Zero PnL subtle dashed baseline
  const zeroY = toYPnl(0);
  ctx.save();
  ctx.setLineDash([Math.round(4 * sc), Math.round(5 * sc)]);
  ctx.strokeStyle = isDark ? "#334155" : "#cbd5e1";
  ctx.lineWidth = isIg ? 1.4 : 1.1;
  ctx.beginPath();
  ctx.moveTo(x + padL, zeroY);
  ctx.lineTo(x + w - padR, zeroY);
  ctx.stroke();
  ctx.restore();

  // Zero-overlap mood emoji layout (1D collision avoidance + angled leader stems to exact timestamp)
  const rawMoods = (data.moodLog || []).slice().sort((a, b) => toMins(a.t) - toMins(b.t));
  const moodY = y + Math.round(56 * sc);
  const moodMinX = x + padL + Math.round(10 * sc);
  const moodMaxX = x + w - padR - Math.round(10 * sc);
  const moodMinGap = Math.round(22 * sc);
  const moodCap = Math.max(1, Math.min(10, Math.floor((moodMaxX - moodMinX) / moodMinGap) + 1));
  let moods = rawMoods;
  if (rawMoods.length > moodCap) {
    if (moodCap === 1) {
      moods = [rawMoods[0]];
    } else {
      moods = [];
      for (let i = 0; i < moodCap; i++) {
        const idx = Math.round((i * (rawMoods.length - 1)) / (moodCap - 1));
        moods.push(rawMoods[idx]);
      }
    }
  }
  const moodLayout = moods.map((pt) => {
    const ax = Math.max(moodMinX, Math.min(moodMaxX, toX(toMins(pt.t))));
    return { pt, anchorX: ax, drawX: ax };
  });
  if (moodLayout.length > 1) {
    // Centered 1D isotonic relaxation (PAVA) keeps clusters balanced around their true timestamps
    const blocks = [];
    for (let i = 0; i < moodLayout.length; i++) {
      blocks.push({ start: i, end: i, sum: moodLayout[i].anchorX - i * moodMinGap, count: 1 });
      while (blocks.length >= 2) {
        const b = blocks[blocks.length - 1];
        const a = blocks[blocks.length - 2];
        if (a.sum / a.count > b.sum / b.count) {
          a.end = b.end;
          a.sum += b.sum;
          a.count += b.count;
          blocks.pop();
        } else {
          break;
        }
      }
    }
    for (let bi = 0; bi < blocks.length; bi++) {
      const blk = blocks[bi];
      const mean = blk.sum / blk.count;
      for (let k = blk.start; k <= blk.end; k++) {
        moodLayout[k].drawX = mean + k * moodMinGap;
      }
    }
    // Clamp within [moodMinX, moodMaxX] while strictly preserving >= moodMinGap
    if (moodLayout[0].drawX < moodMinX) {
      moodLayout[0].drawX = moodMinX;
      for (let i = 1; i < moodLayout.length; i++) {
        if (moodLayout[i].drawX < moodLayout[i - 1].drawX + moodMinGap) {
          moodLayout[i].drawX = moodLayout[i - 1].drawX + moodMinGap;
        }
      }
    }
    if (moodLayout[moodLayout.length - 1].drawX > moodMaxX) {
      moodLayout[moodLayout.length - 1].drawX = moodMaxX;
      for (let i = moodLayout.length - 2; i >= 0; i--) {
        if (moodLayout[i].drawX > moodLayout[i + 1].drawX - moodMinGap) {
          moodLayout[i].drawX = moodLayout[i + 1].drawX - moodMinGap;
        }
      }
    }
  }
  if (moodLayout.length) {
    const plotBotY = y + h - padBot;
    const stemTopY = moodY + Math.round(6 * sc);
    const stemBendY = y + padTop + Math.round(4 * sc);
    ctx.save();
    ctx.strokeStyle = isDark ? "rgba(148,163,184,0.26)" : "rgba(148,163,184,0.34)";
    ctx.lineWidth = isIg ? 1.3 : 1;
    ctx.setLineDash([Math.round(3 * sc), Math.round(3.5 * sc)]);
    for (let i = 0; i < moodLayout.length; i++) {
      const item = moodLayout[i];
      ctx.beginPath();
      ctx.moveTo(item.drawX, stemTopY);
      if (Math.abs(item.drawX - item.anchorX) > 1.5) {
        ctx.lineTo(item.anchorX, stemBendY);
      }
      ctx.lineTo(item.anchorX, plotBotY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = isDark ? "rgba(148,163,184,0.48)" : "rgba(148,163,184,0.55)";
    for (let i = 0; i < moodLayout.length; i++) {
      ctx.beginPath();
      ctx.arc(moodLayout[i].anchorX, plotBotY, isIg ? 2.6 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Left Y-axis labels aligned to plotted peak, zero, and trough (R or $)
  const fmtAxisPnl = (v) => isRR ? fmtCompactR(v, shareCtx.oneR) : (v === 0 ? "$0" : fmtCompact(v));
  const topPnlY = Math.max(y + padTop + Math.round(8 * sc), toYPnl(rawMaxPnl) + Math.round(4 * sc));
  const botPnlY = Math.min(y + h - padBot, toYPnl(rawMinPnl) + Math.round(4 * sc));
  ctx.fillStyle = isDark ? "#94a3b8" : "#64748b";
  ctx.font = "600 " + Math.round(10 * sc) + "px " + mono;
  ctx.textAlign = "right";
  ctx.fillText(fmtAxisPnl(rawMaxPnl), x + padL - Math.round(10 * sc), topPnlY);
  if (rawMinPnl < 0 && rawMaxPnl > 0 && Math.abs(zeroY - topPnlY) > 15 * sc && Math.abs(zeroY - botPnlY) > 15 * sc) {
    ctx.fillStyle = isDark ? "#64748b" : "#94a3b8";
    ctx.fillText(isRR ? "0R" : "$0", x + padL - Math.round(10 * sc), zeroY + Math.round(4 * sc));
  }
  if (Math.abs(botPnlY - topPnlY) > 14 * sc) {
    ctx.fillStyle = isDark ? "#94a3b8" : "#64748b";
    ctx.fillText(fmtAxisPnl(rawMinPnl), x + padL - Math.round(10 * sc), botPnlY);
  }
  ctx.textAlign = "left";

  // Price Action translucent wash + crisp line
  const pos = data.pnl >= 0;
  const paCol = pos ? winCol : lossCol;
  const grad = ctx.createLinearGradient(0, y + padTop, 0, y + h - padBot);
  grad.addColorStop(0, pos ? (isDark ? "rgba(16,185,129,0.16)" : "rgba(5,150,105,0.11)") : (isDark ? "rgba(251,113,133,0.15)" : "rgba(225,29,72,0.10)"));
  grad.addColorStop(1, isDark ? "rgba(19,26,38,0)" : "rgba(248,250,252,0)");

  ctx.beginPath();
  ctx.moveTo(toX(pnlPts[0].m), zeroY);
  for (let i = 0; i < pnlPts.length; i++) ctx.lineTo(toX(pnlPts[i].m), toYPnl(pnlPts[i].v));
  ctx.lineTo(toX(pnlPts[pnlPts.length - 1].m), zeroY);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i < pnlPts.length; i++) {
    const px = toX(pnlPts[i].m), py = toYPnl(pnlPts[i].v);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = paCol;
  ctx.lineWidth = isIg ? 3.8 : 2.9;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();

  // Clean fill markers
  for (let i = 0; i < pnlPts.length; i++) {
    if (pnlPts[i].fillPnl === undefined) continue;
    const fx = toX(pnlPts[i].m), fy = toYPnl(pnlPts[i].v);
    ctx.beginPath();
    ctx.arc(fx, fy, isIg ? 5.2 : 3.9, 0, Math.PI * 2);
    ctx.fillStyle = pnlPts[i].fillPnl >= 0 ? winCol : lossCol;
    ctx.fill();
    ctx.strokeStyle = isDark ? "#0f141e" : "#ffffff";
    ctx.lineWidth = isIg ? 2.2 : 1.7;
    ctx.stroke();
  }

  // BPM curve on right axis in refined indigo, with thin drop-to-zero connector across >45m gaps
  if (hasBpm && toYBpm) {
    const segments = [];
    let curSeg = [];
    for (let i = 0; i < bpmSeries.length; i++) {
      const pt = { x: toX(bpmSeries[i].m), y: toYBpm(bpmSeries[i].v), m: bpmSeries[i].m };
      if (curSeg.length && (bpmSeries[i].m - bpmSeries[i - 1].m) > 45) {
        segments.push(curSeg);
        curSeg = [pt];
      } else {
        curSeg.push(pt);
      }
    }
    if (curSeg.length) segments.push(curSeg);

    // Thin dashed drop-to-zero connector when BPM drops out between sessions
    if (segments.length > 1) {
      const dropY = y + h - padBot - Math.round(2 * sc);
      ctx.save();
      ctx.beginPath();
      for (let s = 0; s < segments.length - 1; s++) {
        const endPt = segments[s][segments[s].length - 1];
        const nextPt = segments[s + 1][0];
        const stepX = Math.min(Math.round(5 * sc), Math.max(1, (nextPt.x - endPt.x) * 0.08));
        ctx.moveTo(endPt.x, endPt.y);
        ctx.lineTo(endPt.x + stepX, dropY);
        ctx.lineTo(nextPt.x - stepX, dropY);
        ctx.lineTo(nextPt.x, nextPt.y);
      }
      ctx.setLineDash([Math.round(4 * sc), Math.round(4 * sc)]);
      ctx.strokeStyle = isDark ? "rgba(148,163,184,0.42)" : "rgba(148,163,184,0.58)";
      ctx.lineWidth = isIg ? 1.7 : 1.2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    drawSmoothSegments(ctx, segments);
    ctx.strokeStyle = isDark ? "rgba(129,140,248,0.16)" : "rgba(79,70,229,0.10)";
    ctx.lineWidth = isIg ? 9 : 6.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = bpmCol;
    ctx.lineWidth = isIg ? 3.1 : 2.3;
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < bpmSeries.length; i++) {
      if (bpmSeries.length > 24 && i !== 0 && i !== bpmSeries.length - 1 && i % 3 !== 0) continue;
      const bx = toX(bpmSeries[i].m), by = toYBpm(bpmSeries[i].v);
      ctx.beginPath();
      ctx.arc(bx, by, isIg ? 3.8 : 2.9, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "#0f141e" : "#ffffff";
      ctx.fill();
      ctx.strokeStyle = bpmSeries[i].v >= elevThresh ? warnCol : bpmCol;
      ctx.lineWidth = isIg ? 2.1 : 1.7;
      ctx.stroke();
    }

    // Right Y-axis labels aligned to plotted BPM peak & trough
    const topBpmY = Math.max(y + padTop + Math.round(8 * sc), toYBpm(rawMaxB) + Math.round(4 * sc));
    const botBpmY = Math.min(y + h - padBot, toYBpm(rawMinB) + Math.round(4 * sc));
    ctx.fillStyle = bpmCol;
    ctx.font = "600 " + Math.round(10 * sc) + "px " + mono;
    ctx.fillText(rawMaxB + "bpm", x + w - padR + Math.round(9 * sc), topBpmY);
    if (Math.abs(botBpmY - topBpmY) > 14 * sc) {
      ctx.fillText(rawMinB + "bpm", x + w - padR + Math.round(9 * sc), botBpmY);
    }
  }

  // Dedicated Mood Emoji Lane cleanly above plot (spaced by moodLayout)
  if (moodLayout.length) {
    ctx.font = Math.round(13.5 * sc) + "px sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < moodLayout.length; i++) {
      ctx.fillText(em(moodLayout[i].pt), moodLayout[i].drawX, moodY);
    }
    ctx.textAlign = "left";
  }

  // Compact single-row chart header: inline dot legend on left, calm pill on right
  const headY = y + Math.round(25 * sc);
  let hx = x + Math.round(22 * sc);
  const legCol = isDark ? "#94a3b8" : "#475569";

  // Inline compact legend dots
  ctx.beginPath();
  ctx.arc(hx, headY - Math.round(3.5 * sc), Math.round(3.5 * sc), 0, Math.PI * 2);
  ctx.fillStyle = paCol;
  ctx.fill();
  hx += Math.round(8 * sc);
  ctx.fillStyle = legCol;
  ctx.font = "600 " + Math.round(10 * sc) + "px " + mono;
  const paLeg = isRR ? "PNL (R)" : "PNL ($)";
  ctx.fillText(paLeg, hx, headY);
  hx += ctx.measureText(paLeg).width + Math.round(16 * sc);
  if (hasBpm) {
    ctx.beginPath();
    ctx.arc(hx, headY - Math.round(3.5 * sc), Math.round(3.5 * sc), 0, Math.PI * 2);
    ctx.fillStyle = bpmCol;
    ctx.fill();
    hx += Math.round(8 * sc);
    ctx.fillStyle = legCol;
    ctx.fillText("BPM", hx, headY);
    hx += ctx.measureText("BPM").width + Math.round(16 * sc);
  }
  if (dailySessions.length) {
    drawRRect(ctx, hx - Math.round(3 * sc), headY - Math.round(7.5 * sc), Math.round(9 * sc), Math.round(8 * sc), Math.round(2 * sc));
    ctx.fillStyle = isDark ? "#172030" : "#ffffff";
    ctx.fill();
    ctx.strokeStyle = isDark ? "#475569" : "#94a3b8";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    hx += Math.round(10 * sc);
    ctx.fillStyle = legCol;
    ctx.fillText("SESSIONS", hx, headY);
  }

  // Calm-execution or Avg BPM pill on top-right
  let rightTag = "";
  let pillBg = isDark ? "rgba(129,140,248,0.12)" : "#eef2ff";
  let pillBrd = isDark ? "rgba(129,140,248,0.35)" : "#c7d2fe";
  let pillCol = isDark ? "#a5b4fc" : bpmCol;
  if (hasBpm && data.pairedCount > 0) {
    rightTag = data.calmCount + "/" + data.pairedCount + " CALM FILLS (<" + elevThresh + ")";
    if (data.calmCount / data.pairedCount >= 0.7) {
      pillBg = isDark ? "rgba(16,185,129,0.12)" : "#ecfdf5";
      pillBrd = isDark ? "rgba(16,185,129,0.35)" : "#a7f3d0";
      pillCol = isDark ? "#34d399" : winCol;
    } else {
      pillBg = isDark ? "rgba(245,158,11,0.12)" : "#fffbeb";
      pillBrd = isDark ? "rgba(245,158,11,0.35)" : "#fde68a";
      pillCol = isDark ? "#fbbf24" : warnCol;
    }
  } else if (hasBpm) {
    rightTag = "AVG " + data.avgBpm + " bpm";
  }
  if (rightTag) {
    ctx.font = "700 " + Math.round(10.5 * sc) + "px " + mono;
    const tw = ctx.measureText(rightTag).width + Math.round(18 * sc);
    const th = Math.round(22 * sc);
    drawRRect(ctx, x + w - tw - Math.round(16 * sc), y + Math.round(10 * sc), tw, th, 999);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.strokeStyle = pillBrd;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = pillCol;
    ctx.fillText(rightTag, x + w - tw - Math.round(7 * sc), headY);
  }

  // Bottom time axis
  const axisY = y + h - Math.round(12 * sc);
  ctx.fillStyle = isDark ? "#64748b" : "#94a3b8";
  ctx.font = "600 " + Math.round(10 * sc) + "px " + mono;
  ctx.fillText(minsToHhmm(minT), x + padL, axisY);
  const midStr = minsToHhmm(Math.round((minT + maxT) / 2));
  ctx.textAlign = "center";
  ctx.fillText(midStr, x + padL + innerW / 2, axisY);
  ctx.textAlign = "right";
  ctx.fillText(minsToHhmm(maxT) + " UTC-5", x + w - padR, axisY);
  ctx.textAlign = "left";
}

function renderJournalShareCanvas() {
  const data = getSharePayload();
  const canvas = document.getElementById("jShareCanvas");
  if (!data || !canvas) return;
  const isIg = shareCtx.fmt === "ig";
  const W = isIg ? 1080 : 1200;
  const H = isIg ? 1920 : 675;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isRR = shareCtx.mode === "rr";
  const isDark = shareCtx.theme === "dark";
  const pos = data.pnl >= 0;
  const winCol = isDark ? "#10b981" : "#059669";
  const lossCol = isDark ? "#fb7185" : "#e11d48";
  const bpmCol = isDark ? "#818cf8" : "#4f46e5";
  const warnCol = isDark ? "#f59e0b" : "#d97706";
  const inkCol = isDark ? "#f8fafc" : "#0f172a";
  const mutedCol = isDark ? "#94a3b8" : "#475569";
  const softCol = isDark ? "#64748b" : "#94a3b8";
  const dividerCol = isDark ? "#1e293b" : "#eef2f6";
  const panelBg = isDark ? "#131a26" : "#ffffff";
  const panelBrd = isDark ? "#202b3d" : "#e5e9f0";
  const scopeBg = isDark ? "#161f2e" : "#f1f5f9";
  const scopeBrd = isDark ? "#263348" : "#e2e8f0";
  const scopeTxt = isDark ? "#cbd5e1" : "#334155";
  const accent = pos ? winCol : lossCol;
  const stLabel = STAGE_META[data.stage].lb.toUpperCase();
  const heroVal = isRR ? fmtR(data.pnl, shareCtx.oneR) : fmtSigned(data.pnl);
  const subMetric = isRR ? "R-MULTIPLE · $ HIDDEN" : (fmtR(data.pnl, shareCtx.oneR) + " · 1R = $" + shareCtx.oneR);
  // Breach shown ONLY in Daily Discipline KPI (never on top header, never on session cards)
  const showDailyBreach = !data.isSess && data.breaches > 0;
  const sans = "Inter, -apple-system, BlinkMacSystemFont, sans-serif";
  const mono = "ui-monospace, SFMono-Regular, Menlo, monospace";

  // Soft cool-alabaster (Light) or deep obsidian (Dark) backdrop
  ctx.fillStyle = isDark ? "#070a10" : "#eef2f6";
  ctx.fillRect(0, 0, W, H);

  // Elevated editorial card with soft ambient shadow
  const pad = isIg ? 48 : 30;
  ctx.save();
  ctx.shadowColor = isDark ? "rgba(0, 0, 0, 0.45)" : "rgba(15, 23, 42, 0.055)";
  ctx.shadowBlur = isIg ? 40 : 30;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = isIg ? 12 : 8;
  drawRRect(ctx, pad, pad, W - pad * 2, H - pad * 2, isIg ? 36 : 24);
  ctx.fillStyle = isDark ? "#0f141e" : "#ffffff";
  ctx.fill();
  ctx.restore();

  drawRRect(ctx, pad, pad, W - pad * 2, H - pad * 2, isIg ? 36 : 24);
  ctx.strokeStyle = isDark ? "#1e293b" : "#e2e8f0";
  ctx.lineWidth = isIg ? 1.6 : 1.2;
  ctx.stroke();

  const ix = pad + (isIg ? 52 : 44);
  const iw = W - (pad + (isIg ? 52 : 44)) * 2;
  let cy = pad + (isIg ? 52 : 36);

  // Top Header Bar
  drawWotLogo(ctx, ix, cy, isIg ? 44 : 34, isDark);
  ctx.fillStyle = inkCol;
  ctx.font = "800 " + (isIg ? 28 : 22) + "px " + sans;
  ctx.fillText("walloftrade", ix + (isIg ? 58 : 44), cy + (isIg ? 31 : 24));
  ctx.fillStyle = softCol;
  ctx.font = "600 " + (isIg ? 21 : 15.5) + "px " + mono;
  ctx.fillText("@" + USER_HANDLE, ix + (isIg ? 232 : 182), cy + (isIg ? 31 : 24));

  // Top header badge is always clean CSV AUDITED ✓
  const badgeText = "CSV AUDITED ✓";
  ctx.font = "700 " + (isIg ? 18.5 : 13) + "px " + mono;
  const bw = ctx.measureText(badgeText).width + (isIg ? 34 : 26);
  const bh = isIg ? 42 : 32;
  drawRRect(ctx, ix + iw - bw, cy + 1, bw, bh, 999);
  ctx.fillStyle = isDark ? "rgba(16, 185, 129, 0.12)" : "#ecfdf5";
  ctx.fill();
  ctx.strokeStyle = isDark ? "rgba(16, 185, 129, 0.35)" : "#a7f3d0";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = isDark ? "#34d399" : winCol;
  ctx.fillText(badgeText, ix + iw - bw + (isIg ? 17 : 13), cy + (isIg ? 28 : 21.5));

  // Hairline header separator
  cy += isIg ? 64 : 50;
  ctx.beginPath();
  ctx.moveTo(ix, cy);
  ctx.lineTo(ix + iw, cy);
  ctx.strokeStyle = dividerCol;
  ctx.lineWidth = isIg ? 1.8 : 1.2;
  ctx.stroke();

  // Build KPI items
  const moodShiftVal = data.moodLog.length
    ? (em(data.moodLog[0]) + " → " + em(data.moodLog[data.moodLog.length - 1]))
    : "—";
  const winRateTile = {
    lb: "WIN RATE",
    val: data.winRate !== null ? (data.winRate + "% (" + data.wins + "W/" + data.losses + "L)") : "—",
    col: data.winRate !== null && data.winRate >= 50 ? winCol : inkCol
  };
  const bpmTile = data.avgBpm
    ? { lb: "HR (AVG / PEAK)", val: data.avgBpm + " / " + data.peakBpm + " bpm", col: bpmCol }
    : { lb: "MOOD SHIFT", val: moodShiftVal, col: inkCol };
  const calmExecTile = (data.avgBpm && data.calmPct !== null)
    ? {
        lb: "CALM EXECUTION",
        val: data.calmPct + "% (" + data.calmCount + "/" + data.pairedCount + ")",
        col: data.calmPct >= 70 ? winCol : warnCol
      }
    : (!data.avgBpm ? winRateTile : { lb: "MOOD SHIFT", val: moodShiftVal, col: inkCol });

  const kpis = data.isSess
    ? [
        { lb: "DURATION", val: data.hrs.toFixed(1) + "h", col: inkCol },
        { lb: "FILLS", val: String(data.fills.length || 0), col: inkCol },
        bpmTile,
        calmExecTile
      ]
    : [
        { lb: "DURATION", val: data.hrs.toFixed(1) + "h", col: inkCol },
        { lb: "SESSIONS", val: String(data.sessions.length), col: inkCol },
        { lb: "DISCIPLINE", val: showDailyBreach ? (data.breaches + " Breach" + (data.breaches > 1 ? "es" : "")) : "0 Breaches", col: showDailyBreach ? warnCol : winCol },
        bpmTile
      ];

  const scopePill = data.isSess
    ? ("SESSION · " + data.sess.start + "–" + data.sess.end + " UTC-5")
    : ("DAILY RECAP · " + shareCtx.dateKey);
  const metaLine = stLabel + " · " + data.acct.firm.toUpperCase();

  // Helper: Unified 2x2 hairline-divided metric block
  const drawUnifiedKpiBlock = (bx, by, bwBox, bhBox, radius, padX, lblPx, valPx, minValPx) => {
    drawRRect(ctx, bx, by, bwBox, bhBox, radius);
    ctx.fillStyle = panelBg;
    ctx.fill();
    ctx.strokeStyle = panelBrd;
    ctx.lineWidth = isIg ? 1.5 : 1.2;
    ctx.stroke();

    const midX = bx + bwBox / 2;
    const midY = by + bhBox / 2;
    ctx.beginPath();
    ctx.moveTo(midX, by + padX * 0.65);
    ctx.lineTo(midX, by + bhBox - padX * 0.65);
    ctx.moveTo(bx + padX * 0.65, midY);
    ctx.lineTo(bx + bwBox - padX * 0.65, midY);
    ctx.strokeStyle = dividerCol;
    ctx.lineWidth = isIg ? 1.4 : 1;
    ctx.stroke();

    const cellW = bwBox / 2;
    const cellH = bhBox / 2;
    for (let i = 0; i < kpis.length; i++) {
      const cx = bx + (i % 2) * cellW + padX;
      const cyCell = by + Math.floor(i / 2) * cellH;
      ctx.fillStyle = softCol;
      fitFont(ctx, kpis[i].lb, cellW - padX * 2, lblPx, lblPx - 2, "700", mono);
      ctx.fillText(kpis[i].lb, cx, cyCell + Math.round(cellH * 0.36));
      ctx.fillStyle = kpis[i].col;
      fitFont(ctx, kpis[i].val, cellW - padX * 2, valPx, minValPx, "700", sans);
      ctx.fillText(kpis[i].val, cx, cyCell + Math.round(cellH * 0.74));
    }
  };

  // Helper: Concept 1 "0 Steps, Real Cardio" Desk vs. Heart Contrast Card
  const drawSportStoryCard = (bx, by, bwBox, bhBox, sp, igMode) => {
    if (!sp) return;
    const sc = igMode ? 1.48 : 1;
    const rad = igMode ? 22 : 15;
    const padX = Math.round(13 * sc);
    drawRRect(ctx, bx, by, bwBox, bhBox, rad);
    ctx.fillStyle = panelBg;
    ctx.fill();
    ctx.strokeStyle = panelBrd;
    ctx.lineWidth = igMode ? 1.5 : 1.2;
    ctx.stroke();

    // Header kicker + total beats badge
    const topY = by + Math.round(18 * sc);
    ctx.fillStyle = softCol;
    ctx.font = "700 " + Math.round(9.2 * sc) + "px " + mono;
    ctx.fillText("HEART WORKLOAD", bx + padX, topY);
    const beatsLbl = "♥ " + sp.totalBeats.toLocaleString("en-US") + " BEATS";
    ctx.fillStyle = sp.isCalm ? winCol : lossCol;
    ctx.textAlign = "right";
    ctx.fillText(beatsLbl, bx + bwBox - padX, topY);
    ctx.textAlign = "left";

    // Contrast pair: Seated (left) ≈ Sport Equivalent (right)
    const pairY = by + Math.round(26 * sc);
    const pairH = Math.round(58 * sc);
    const innerW = bwBox - padX * 2;
    const arrowD = Math.round(22 * sc);
    const arrowGap = Math.round(7 * sc);
    const leftBoxW = Math.round((innerW - arrowD - arrowGap * 2) * 0.44);
    const rightBoxW = innerW - leftBoxW - arrowD - arrowGap * 2;
    const leftBoxX = bx + padX;
    const arrowCx = leftBoxX + leftBoxW + arrowGap + arrowD / 2;
    const arrowCy = pairY + pairH / 2;
    const rightBoxX = leftBoxX + leftBoxW + arrowGap * 2 + arrowD;
    const boxRad = igMode ? 14 : 10;
    const boxPad = Math.round(10 * sc);

    // Left box: Your Body
    drawRRect(ctx, leftBoxX, pairY, leftBoxW, pairH, boxRad);
    ctx.fillStyle = isDark ? "#161f2e" : "#f8fafc";
    ctx.fill();
    ctx.strokeStyle = dividerCol;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = softCol;
    ctx.font = "700 " + Math.round(8.2 * sc) + "px " + mono;
    ctx.fillText("YOUR BODY", leftBoxX + boxPad, pairY + Math.round(15 * sc));
    ctx.fillStyle = inkCol;
    fitFont(ctx, "🪑 Seated", leftBoxW - boxPad * 2, Math.round(13.5 * sc), Math.round(10 * sc), "800", sans);
    ctx.fillText("🪑 Seated", leftBoxX + boxPad, pairY + Math.round(34 * sc));
    ctx.fillStyle = mutedCol;
    fitFont(ctx, sp.durMins + "m · 0 steps", leftBoxW - boxPad * 2, Math.round(9.8 * sc), Math.round(8 * sc), "600", mono);
    ctx.fillText(sp.durMins + "m · 0 steps", leftBoxX + boxPad, pairY + Math.round(49 * sc));

    // Center ≈ connector badge
    ctx.beginPath();
    ctx.arc(arrowCx, arrowCy, arrowD / 2, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "#161f2e" : "#f1f5f9";
    ctx.fill();
    ctx.strokeStyle = scopeBrd;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = mutedCol;
    ctx.font = "800 " + Math.round(12 * sc) + "px " + sans;
    ctx.textAlign = "center";
    ctx.fillText("≈", arrowCx, arrowCy + Math.round(4 * sc));
    ctx.textAlign = "left";

    // Right box: Your Heart Felt
    const hlBg = sp.isCalm
      ? (isDark ? "rgba(16, 185, 129, 0.12)" : "#ecfdf5")
      : (isDark ? "rgba(251, 113, 133, 0.13)" : "#fff1f2");
    const hlBrd = sp.isCalm
      ? (isDark ? "rgba(16, 185, 129, 0.38)" : "#a7f3d0")
      : (isDark ? "rgba(251, 113, 133, 0.40)" : "#fecdd3");
    const hlValCol = sp.isCalm ? (isDark ? "#34d399" : winCol) : (isDark ? "#fda4af" : lossCol);
    drawRRect(ctx, rightBoxX, pairY, rightBoxW, pairH, boxRad);
    ctx.fillStyle = hlBg;
    ctx.fill();
    ctx.strokeStyle = hlBrd;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = mutedCol;
    ctx.font = "700 " + Math.round(8.2 * sc) + "px " + mono;
    ctx.fillText("YOUR HEART FELT", rightBoxX + boxPad, pairY + Math.round(15 * sc));
    ctx.fillStyle = hlValCol;
    fitFont(ctx, sp.rightHeadline, rightBoxW - boxPad * 2, Math.round(13.5 * sc), Math.round(10 * sc), "800", sans);
    ctx.fillText(sp.rightHeadline, rightBoxX + boxPad, pairY + Math.round(34 * sc));
    ctx.fillStyle = mutedCol;
    const peakSub = "Peak: " + sp.peakSport + " (" + sp.peakBpm + ")";
    fitFont(ctx, peakSub, rightBoxW - boxPad * 2, Math.round(9.8 * sc), Math.round(8 * sc), "600", mono);
    ctx.fillText(peakSub, rightBoxX + boxPad, pairY + Math.round(49 * sc));

    // Bottom 1-line human takeaway
    ctx.fillStyle = mutedCol;
    fitFont(ctx, sp.takeaway, innerW, Math.round(10.5 * sc), Math.round(8.5 * sc), "600", sans);
    ctx.fillText(sp.takeaway, bx + padX, by + bhBox - Math.round(11 * sc));
  };

  if (!isIg) {
    // Clean 16:9 Editorial 2-Column Layout (38% Hero + Metrics | 62% Chart)
    const contentTop = cy + 26;
    const footDivY = H - pad - 54;
    const contentBottom = footDivY - 24;
    const leftW = Math.floor(iw * 0.38);
    const rightX = ix + leftW + 28;
    const rightW = iw - leftW - 28;
    const hasSport = !!data.sportEquiv;

    // Crisp rounded scope pill + stage/firm line
    ctx.font = "700 11.5px " + mono;
    const spW = Math.min(leftW, ctx.measureText(scopePill).width + 20);
    drawRRect(ctx, ix, contentTop, spW, 25, 999);
    ctx.fillStyle = scopeBg;
    ctx.fill();
    ctx.strokeStyle = scopeBrd;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = scopeTxt;
    ctx.fillText(scopePill, ix + 10, contentTop + 16.5);

    ctx.fillStyle = softCol;
    ctx.font = "600 11.5px " + mono;
    ctx.fillText(metaLine, ix + 2, contentTop + (hasSport ? 42 : 44));

    // Hero PnL figure
    ctx.fillStyle = accent;
    fitFont(ctx, heroVal, leftW, hasSport ? 76 : 90, 48, "800", sans);
    ctx.fillText(heroVal, ix, contentTop + (hasSport ? 114 : 130));

    // Sub-metric line
    ctx.fillStyle = mutedCol;
    ctx.font = "600 12.5px " + mono;
    ctx.fillText(subMetric, ix + 2, contentTop + (hasSport ? 138 : 157));

    if (hasSport) {
      const sportH = 116;
      const sportY = contentBottom - sportH;
      const kpiH = 140;
      const kpiY = sportY - 12 - kpiH;
      drawUnifiedKpiBlock(ix, kpiY, leftW, kpiH, 16, 16, 10, 19.5, 13);
      drawSportStoryCard(ix, sportY, leftW, sportH, data.sportEquiv, false);
    } else {
      const kpiH = 192;
      const kpiY = contentBottom - kpiH;
      drawUnifiedKpiBlock(ix, kpiY, leftW, kpiH, 16, 18, 10.5, 22, 14);
    }

    // Spacious BPM × Price Action chart spanning full content height
    drawPriceActionBpmChart(ctx, rightX, contentTop, rightW, contentBottom - contentTop, data, false);

    // Minimal footer
    ctx.beginPath();
    ctx.moveTo(ix, footDivY);
    ctx.lineTo(ix + iw, footDivY);
    ctx.strokeStyle = dividerCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const fy = H - pad - 22;
    ctx.fillStyle = softCol;
    ctx.font = "600 12.5px " + mono;
    ctx.fillText("CSV-VERIFIED TELEMETRY · " + shareCtx.dateKey, ix, fy);
    const urlStr = "walloftrade.com/@" + USER_HANDLE;
    const uw = ctx.measureText(urlStr).width;
    ctx.fillStyle = inkCol;
    ctx.font = "700 12.5px " + mono;
    ctx.fillText(urlStr, ix + iw - uw, fy);
  } else {
    // Clean 9:16 IG Story Vertical Editorial Layout
    const hasSport = !!data.sportEquiv;
    cy += 34;
    ctx.font = "700 18px " + mono;
    const igScope = scopePill + "  ·  " + metaLine;
    const igSpW = Math.min(iw, ctx.measureText(igScope).width + 32);
    drawRRect(ctx, ix, cy, igSpW, 38, 999);
    ctx.fillStyle = scopeBg;
    ctx.fill();
    ctx.strokeStyle = scopeBrd;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = scopeTxt;
    ctx.fillText(igScope, ix + 16, cy + 25);

    cy += hasSport ? 138 : 144;
    ctx.fillStyle = accent;
    fitFont(ctx, heroVal, iw, hasSport ? 128 : 136, 72, "800", sans);
    ctx.fillText(heroVal, ix, cy);

    cy += 40;
    ctx.fillStyle = mutedCol;
    ctx.font = "600 20px " + mono;
    ctx.fillText(subMetric, ix, cy);

    // Unified 2x2 hairline KPI block
    cy += hasSport ? 32 : 42;
    const kpiH = hasSport ? 232 : 264;
    drawUnifiedKpiBlock(ix, cy, iw, kpiH, 24, 28, 16.5, 34, 22);
    cy += kpiH + (hasSport ? 24 : 40);

    // Concept 1 Sport Workload Contrast Card (auto-hidden when no HR strap)
    if (hasSport) {
      const sportH = 172;
      drawSportStoryCard(ix, cy, iw, sportH, data.sportEquiv, true);
      cy += sportH + 26;
    }

    // Tall, airy BPM × Price Action chart
    const chartH = hasSport ? 450 : 540;
    drawPriceActionBpmChart(ctx, ix, cy, iw, chartH, data, true);
    cy += chartH + (hasSport ? 40 : 44);

    // Unified hairline-divided Sessions card
    const listTitle = data.isSess ? "SESSION WINDOW" : ("SESSIONS TRADED (" + data.sessions.length + ")");
    ctx.fillStyle = softCol;
    ctx.font = "700 18px " + mono;
    ctx.fillText(listTitle, ix, cy);
    cy += 22;

    const rows = data.isSess ? [data.sess] : data.sessions.slice(0, 4);
    const rowH = hasSport ? 90 : 98;
    const listH = rows.length * rowH;
    drawRRect(ctx, ix, cy, iw, listH, 24);
    ctx.fillStyle = panelBg;
    ctx.fill();
    ctx.strokeStyle = panelBrd;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    for (let i = 0; i < rows.length; i++) {
      const s = rows[i];
      const ry = cy + i * rowH;
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(ix + 24, ry);
        ctx.lineTo(ix + iw - 24, ry);
        ctx.strokeStyle = dividerCol;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      drawRRect(ctx, ix + 24, ry + 20, 4, rowH - 40, 999);
      ctx.fillStyle = isDark ? "#64748b" : "#334155";
      ctx.fill();
      ctx.fillStyle = inkCol;
      ctx.font = "700 25px " + mono;
      ctx.fillText(s.start + "–" + s.end + " UTC-5", ix + 40, ry + 40);
      ctx.fillStyle = mutedCol;
      ctx.font = "600 18px " + mono;
      ctx.fillText(Number(s.hrs || 0).toFixed(1) + "h · " + STAGE_META[normStage(s.stage)].lb.toUpperCase(), ix + 40, ry + 70);

      if (s.pnl !== null) {
        const sv = isRR ? fmtR(Number(s.pnl), shareCtx.oneR) : fmtSigned(Number(s.pnl));
        ctx.font = "800 30px " + sans;
        ctx.fillStyle = Number(s.pnl) >= 0 ? winCol : lossCol;
        const sw = ctx.measureText(sv).width;
        ctx.fillText(sv, ix + iw - sw - 28, ry + 56);
      }
    }

    const footDivY = H - pad - 88;
    ctx.beginPath();
    ctx.moveTo(ix, footDivY);
    ctx.lineTo(ix + iw, footDivY);
    ctx.strokeStyle = dividerCol;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const fy = H - pad - 40;
    ctx.fillStyle = softCol;
    ctx.font = "600 20px " + mono;
    ctx.fillText("CSV-VERIFIED TELEMETRY", ix, fy);
    const urlStr = "walloftrade.com/@" + USER_HANDLE;
    const uw = ctx.measureText(urlStr).width;
    ctx.fillStyle = inkCol;
    ctx.font = "700 20px " + mono;
    ctx.fillText(urlStr, ix + iw - uw, fy);
  }
}

function downloadJournalSharePng() {
  const canvas = document.getElementById("jShareCanvas");
  if (!canvas) return;
  const link = document.createElement("a");
  const tag = shareCtx.scope === "session" ? ("session-" + (shareCtx.sessIdx + 1)) : "daily";
  link.download = "walloftrade-" + shareCtx.dateKey + "-" + tag + "-" + shareCtx.mode + "-" + shareCtx.fmt + "-" + shareCtx.theme + ".png";
  link.href = canvas.toDataURL("image/png");
  link.click();
  showToast("Saved PNG card");
}

function postJournalShareToX() {
  const data = getSharePayload();
  if (!data) return;
  const val = shareCtx.mode === "rr" ? fmtR(data.pnl, shareCtx.oneR) : fmtSigned(data.pnl);
  const label = data.isSess ? ("Session (" + data.sess.start + "–" + data.sess.end + " UTC-5)") : ("Daily Recap (" + shareCtx.dateKey + ")");
  const sportPart = data.sportEquiv ? (" · Seated " + data.sportEquiv.durMins + "m ≈ " + data.sportEquiv.rightHeadline) : "";
  const bioPart = data.avgBpm
    ? (" · Avg " + data.avgBpm + " BPM" + (data.pairedCount > 0 ? (" (" + data.calmCount + "/" + data.pairedCount + " calm <" + data.elevThresh + ")") : "") + sportPart)
    : "";
  const statusPart = data.isSess
    ? "CSV audited"
    : (data.breaches === 0 ? "0 breaches · CSV audited" : (data.breaches + " breach" + (data.breaches > 1 ? "es" : "") + " flagged"));
  const text = label + ": " + val + " · " + data.hrs.toFixed(1) + "h" + bioPart + " · " + statusPart + "\\nhttps://walloftrade.com/@" + USER_HANDLE;
  window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(text), "_blank", "noopener");
  showToast("Opened X composer · attach downloaded PNG");
}

// Floating Pop-out Session Widget (Document Picture-in-Picture + popup fallback)
let popWin = null;
let _popToastTimer = null;
let popBpmTf = "5m";

function getPopCustomIcon() {
  try { return localStorage.getItem("wot_pop_custom_icon") || ""; } catch { return ""; }
}
function getPopIconMode() {
  try {
    const m = localStorage.getItem("wot_pop_icon_mode");
    return (m === "custom" && getPopCustomIcon()) ? "custom" : "official";
  } catch { return "official"; }
}
function officialLogoSvgHtml(sz) {
  const s = sz || 22;
  const r = Math.round(s * 0.27);
  return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 64 64" style="border-radius:' + r + 'px;flex-shrink:0;display:block;">' +
    '<rect width="64" height="64" rx="16" fill="#0a0a0b"/>' +
    '<rect x="12" y="31" width="8" height="8" fill="#ffffff"/>' +
    '<rect x="20" y="39" width="8" height="8" fill="#ffffff"/>' +
    '<rect x="28" y="25" width="8" height="14" fill="#ffffff"/>' +
    '<rect x="36" y="39" width="8" height="8" fill="#ffffff"/>' +
    '<rect x="44" y="17" width="8" height="22" fill="#ffffff"/>' +
  '</svg>';
}
function activePopIconHtml(sz) {
  const s = sz || 22;
  const r = Math.round(s * 0.27);
  if (getPopIconMode() === "custom") {
    const url = getPopCustomIcon();
    if (url) {
      return '<img src="' + url + '" width="' + s + '" height="' + s + '" alt="Icon" style="width:' + s + 'px;height:' + s + 'px;border-radius:' + r + 'px;object-fit:cover;display:block;flex-shrink:0;" />';
    }
  }
  return officialLogoSvgHtml(s);
}
function renderSettingsPopIconUi() {
  const prev = document.getElementById("settingsPopIconPreview");
  const sub = document.getElementById("settingsPopIconSub");
  const bOff = document.getElementById("setIconOff");
  const bCus = document.getElementById("setIconCus");
  const mode = getPopIconMode();
  if (prev) prev.innerHTML = activePopIconHtml(24);
  if (sub) sub.textContent = mode === "custom" ? "Custom uploaded icon" : "Official walloftrade";
  if (bOff) bOff.className = mode === "official" ? "on" : "";
  if (bCus) bCus.className = mode === "custom" ? "on" : "";
}
function syncPopoutIconUi() {
  renderSettingsPopIconUi();
  if (!popWin || popWin.closed) return;
  const d = popWin.document;
  const mode = getPopIconMode();
  const iconBtn = d.getElementById("pIconBtn");
  if (iconBtn) iconBtn.innerHTML = activePopIconHtml(22);
  const fav = d.getElementById("pFavicon");
  if (fav) {
    if (mode === "custom" && getPopCustomIcon()) {
      fav.setAttribute("type", "image/png");
      fav.setAttribute("href", getPopCustomIcon());
    } else {
      fav.setAttribute("type", "image/svg+xml");
      fav.setAttribute("href", "/favicon.svg");
    }
  }
  const bOff = d.getElementById("pIconOff");
  const bCus = d.getElementById("pIconCus");
  if (bOff) bOff.classList.toggle("on", mode === "official");
  if (bCus) bCus.classList.toggle("on", mode === "custom");
}
function setPopIconMode(mode) {
  const next = (mode === "custom" && getPopCustomIcon()) ? "custom" : "official";
  try { localStorage.setItem("wot_pop_icon_mode", next); } catch {}
  syncPopoutIconUi();
  const msg = next === "custom" ? "Popup icon: Custom" : "Popup icon: Official";
  showToast(msg);
  flashPopToast(msg);
}
function triggerPopIconCustom() {
  if (getPopCustomIcon()) {
    setPopIconMode("custom");
    return;
  }
  const inp = document.getElementById("settingsPopIconInput");
  if (inp) inp.click();
}
function handlePopIconUpload(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 96;
        const c = document.createElement("canvas");
        c.width = size; c.height = size;
        const ctx = c.getContext("2d");
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - side) / 2);
        const sy = Math.max(0, (img.height - side) / 2);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        const dataUrl = c.toDataURL("image/png");
        localStorage.setItem("wot_pop_custom_icon", dataUrl);
        localStorage.setItem("wot_pop_icon_mode", "custom");
        syncPopoutIconUi();
        showToast("Custom popup icon saved");
        flashPopToast("Custom icon saved");
      } catch {
        showToast("Could not process icon. Try a smaller PNG or JPG image.");
      }
    };
    img.onerror = () => showToast("Unsupported image file. Choose a PNG, JPG, or WebP image.");
    img.src = String(reader.result || "");
  };
  reader.readAsDataURL(file);
}

function updatePopBtnUi() {
  const btn = document.getElementById("popBtn");
  if (!btn) return;
  const isOpen = !!(popWin && !popWin.closed);
  btn.classList.toggle("on", isOpen);
  btn.title = isOpen ? "Close floating session window" : "Pop out floating session window";
}

function flashPopToast(msg) {
  if (!popWin || popWin.closed) return;
  const el = popWin.document.getElementById("pToast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(_popToastTimer);
  _popToastTimer = setTimeout(() => {
    if (popWin && !popWin.closed) {
      const t = popWin.document.getElementById("pToast");
      if (t) t.classList.remove("show");
    }
  }, 1600);
}

function renderPopBpmChart(d) {
  const svg = d.getElementById("pBpmSvg");
  const statsEl = d.getElementById("pBpmStats");
  const zoneEl = d.getElementById("pBpmZone");
  if (!svg) return;

  const nowMs = Date.now();
  const spanMap = { "1m": 60000, "5m": 300000, "15m": 900000, "all": 0 };
  const spanMs = spanMap[popBpmTf] || 0;
  const pts = spanMs > 0
    ? hrLiveRing.filter((p) => p.ts >= nowMs - spanMs)
    : hrLiveRing.slice();

  if (!pts.length && hrCurrentBpm && hrCurrentBpm > 0) {
    pts.push({ ts: nowMs, bpm: hrCurrentBpm });
  }

  if (!pts.length) {
    if (statsEl) statsEl.textContent = "AVG -- · PEAK -- · MIN --";
    if (zoneEl) { zoneEl.textContent = "OFFLINE"; zoneEl.className = "zpill mono"; }
    svg.innerHTML =
      '<line x1="8" y1="24" x2="312" y2="24" stroke="#e4e4e7" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<line x1="8" y1="50" x2="312" y2="50" stroke="#f1f5f9" stroke-width="1"/>' +
      '<text x="160" y="40" text-anchor="middle" fill="#a1a1aa" font-size="10" font-family="ui-monospace,Menlo,monospace">Connect WHOOP / BLE strap for live BPM</text>';
    return;
  }

  let sum = 0, minV = 999, maxV = 0;
  for (let i = 0; i < pts.length; i++) {
    const b = pts[i].bpm;
    sum += b;
    if (b < minV) minV = b;
    if (b > maxV) maxV = b;
  }
  const avgV = Math.round(sum / pts.length);
  const curBpm = hrCurrentBpm || pts[pts.length - 1].bpm;
  if (statsEl) statsEl.textContent = "AVG " + avgV + " · PEAK " + maxV + " · MIN " + minV;

  if (zoneEl) {
    if (curBpm >= 110) { zoneEl.textContent = "SPIKE 110+"; zoneEl.className = "zpill spike mono"; }
    else if (curBpm >= 95) { zoneEl.textContent = "ELEVATED 95+"; zoneEl.className = "zpill high mono"; }
    else { zoneEl.textContent = "CALM <95"; zoneEl.className = "zpill ok mono"; }
  }

  const W = 320, H = 68, padL = 6, padR = 30, padT = 8, padB = 14;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yLo = Math.max(40, Math.min(minV - 5, 62));
  const yHi = Math.max(maxV + 5, 96);
  const ySpan = Math.max(10, yHi - yLo);
  const yOf = (v) => padT + (1 - (v - yLo) / ySpan) * plotH;

  const tEnd = nowMs;
  const tStart = spanMs > 0 ? (tEnd - spanMs) : (pts.length > 1 ? pts[0].ts : (tEnd - 60000));
  const tSpan = Math.max(1000, tEnd - tStart);
  const xOf = (ts) => padL + Math.max(0, Math.min(1, (ts - tStart) / tSpan)) * plotW;

  const strokeCol = curBpm >= 110 ? "#dc2626" : curBpm >= 95 ? "#d97706" : "#059669";
  const fillCol = curBpm >= 110 ? "rgba(220,38,38,0.12)" : curBpm >= 95 ? "rgba(217,119,6,0.12)" : "rgba(5,150,105,0.12)";

  const parts = [];
  const y95 = yOf(95);
  if (y95 >= padT && y95 <= padT + plotH) {
    parts.push('<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + Math.max(0, y95 - padT).toFixed(1) + '" fill="rgba(245,158,11,0.06)"/>');
    parts.push('<line x1="' + padL + '" y1="' + y95.toFixed(1) + '" x2="' + (padL + plotW) + '" y2="' + y95.toFixed(1) + '" stroke="rgba(217,119,6,0.45)" stroke-width="1" stroke-dasharray="3 3"/>');
    parts.push('<text x="' + (W - 2) + '" y="' + (y95 + 3).toFixed(1) + '" text-anchor="end" fill="#b45309" font-size="8" font-family="ui-monospace,Menlo,monospace" font-weight="700">95</text>');
  }
  parts.push('<line x1="' + padL + '" y1="' + (padT + plotH).toFixed(1) + '" x2="' + (padL + plotW) + '" y2="' + (padT + plotH).toFixed(1) + '" stroke="#e4e4e7" stroke-width="1"/>');

  const coords = pts.map((p) => ({ x: xOf(p.ts), y: yOf(p.bpm) }));
  if (coords.length === 1) {
    const cx = (padL + plotW).toFixed(1), cy = coords[0].y.toFixed(1);
    parts.push('<line x1="' + padL + '" y1="' + cy + '" x2="' + cx + '" y2="' + cy + '" stroke="' + strokeCol + '" stroke-width="2" stroke-dasharray="3 3" opacity="0.55"/>');
    parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="3.5" fill="' + strokeCol + '" stroke="#fff" stroke-width="1.5"/>');
  } else {
    const linePts = coords.map((c) => c.x.toFixed(1) + "," + c.y.toFixed(1)).join(" ");
    const baseY = (padT + plotH).toFixed(1);
    const areaPts = coords[0].x.toFixed(1) + "," + baseY + " " + linePts + " " + coords[coords.length - 1].x.toFixed(1) + "," + baseY;
    parts.push('<polygon points="' + areaPts + '" fill="' + fillCol + '"/>');
    parts.push('<polyline points="' + linePts + '" fill="none" stroke="' + strokeCol + '" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>');
    const last = coords[coords.length - 1];
    parts.push('<circle cx="' + last.x.toFixed(1) + '" cy="' + last.y.toFixed(1) + '" r="4.5" fill="' + strokeCol + '" opacity="0.22"/>');
    parts.push('<circle cx="' + last.x.toFixed(1) + '" cy="' + last.y.toFixed(1) + '" r="2.8" fill="' + strokeCol + '" stroke="#fff" stroke-width="1.3"/>');
  }

  parts.push('<text x="' + (W - 2) + '" y="' + (padT + 6) + '" text-anchor="end" fill="#71717a" font-size="8" font-family="ui-monospace,Menlo,monospace">' + Math.round(yHi) + '</text>');
  parts.push('<text x="' + (W - 2) + '" y="' + (padT + plotH) + '" text-anchor="end" fill="#a1a1aa" font-size="8" font-family="ui-monospace,Menlo,monospace">' + Math.round(yLo) + '</text>');

  const leftLbl = spanMs > 0 ? ("-" + popBpmTf.toUpperCase()) : (pts.length > 1 ? fmtDurMins(Math.max(1, (tEnd - tStart) / 60000)) + " ago" : "START");
  parts.push('<text x="' + padL + '" y="' + (H - 2) + '" fill="#a1a1aa" font-size="8" font-family="ui-monospace,Menlo,monospace">' + leftLbl + '</text>');
  parts.push('<text x="' + (padL + plotW) + '" y="' + (H - 2) + '" text-anchor="end" fill="#71717a" font-size="8" font-family="ui-monospace,Menlo,monospace" font-weight="700">LIVE</text>');

  svg.innerHTML = parts.join("");
}

function initPopoutDoc(win) {
  const d = win.document;
  d.title = "walloftrade · Live Session";
  const css = [
    "*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}",
    "body{font-family:-apple-system,BlinkMacSystemFont,'Inter','Segoe UI',sans-serif;background:#f4f4f6;color:#0a0a0b;padding:10px;user-select:none;overflow-x:hidden;overflow-y:auto;font-size:12px;-webkit-font-smoothing:antialiased}",
    ".mono{font-family:ui-monospace,'SF Mono',Menlo,Monaco,Consolas,monospace;font-variant-numeric:tabular-nums}",
    ".stack{display:flex;flex-direction:column;gap:8px}",
    ".hdr{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 2px 4px}",
    ".brand{display:flex;align-items:center;gap:7px;min-width:0}",
    ".icon-pick{border:none;background:transparent;padding:0;border-radius:7px;cursor:pointer;display:inline-flex;flex-shrink:0;transition:transform .08s,box-shadow .12s}",
    ".icon-pick:hover{box-shadow:0 0 0 2px #d4d4d8}",
    ".icon-pick:active{transform:scale(0.94)}",
    ".icon-bar{display:none;align-items:center;justify-content:space-between;gap:6px;padding:6px 9px;border-radius:10px;background:#ffffff;border:1px solid #e5e7eb;font-size:11px}",
    ".icon-bar.open{display:flex}",
    ".up-btn{border:1px solid #e4e4e7;background:#fafafa;color:#18181b;border-radius:6px;padding:3px 7px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}",
    ".up-btn:hover{border-color:#0a0a0b;background:#fff}",
    ".bname{font-size:13px;font-weight:800;letter-spacing:-0.025em;color:#0a0a0b}",
    ".st-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 6px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:0.04em;background:#e4e4e7;color:#52525b}",
    ".st-pill.live{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}",
    ".ldot{width:6px;height:6px;border-radius:999px;background:#10b981;display:inline-block;animation:hp 1.4s ease-in-out infinite}",
    ".clk-box{display:flex;align-items:center;gap:5px;flex-shrink:0}",
    ".clk{font-size:13.5px;font-weight:800;letter-spacing:-0.02em;color:#0a0a0b}",
    ".sec{font-size:11px;font-weight:700;color:#71717a}",
    ".mkt{font-size:11px;font-weight:800;padding:2px 6px;border-radius:6px;background:#ffffff;border:1px solid #e4e4e7;color:#3f3f46;letter-spacing:0.04em}",
    ".card{background:#ffffff;border:1px solid #e5e7eb;border-radius:13px;padding:9px 11px;box-shadow:0 1px 4px rgba(0,0,0,.03)}",
    ".card.live{border-color:#10b981;background:linear-gradient(180deg,#f0fdf4 0%,#ffffff 65%)}",
    ".row{display:flex;align-items:center;justify-content:space-between;gap:8px}",
    ".live-l{display:flex;align-items:center;gap:6px;flex-wrap:wrap}",
    ".tmr{font-size:17px;font-weight:800;letter-spacing:-0.03em;color:#0a0a0b}",
    ".rb{font-size:11px;font-weight:800;padding:2px 6px;border-radius:999px;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;text-transform:uppercase}",
    ".rb.off{background:#fffbeb;color:#b45309;border-color:#fde68a}",
    ".idle-wrap{display:flex;flex-direction:column;gap:2px;min-width:0}",
    ".idle-txt{font-size:11.5px;font-weight:700;color:#52525b;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".idle-txt.in{color:#047857}",
    ".idle-sub{font-size:11px;color:#71717a}",
    ".btn{border:none;border-radius:9px;padding:6px 11px;font-size:11px;font-weight:700;cursor:pointer;line-height:1.15;flex-shrink:0;font-family:inherit}",
    ".btn-start{background:#0a0a0b;color:#fff}",
    ".btn-start:hover{background:#27272a}",
    ".btn-stop{background:#dc2626;color:#fff}",
    ".btn-stop:hover{background:#b91c1c}",
    ".hr-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px}",
    ".hr-btn{display:inline-flex;align-items:baseline;gap:5px;padding:3px 9px;border-radius:999px;border:1px solid #e4e4e7;background:#fafafa;color:#52525b;cursor:pointer;line-height:1.15;font-family:inherit;transition:border-color .12s}",
    ".hr-btn:hover{border-color:#0a0a0b}",
    ".hr-btn.on{background:#ecfdf5;border-color:#a7f3d0;color:#047857}",
    ".hr-btn.high{background:#fffbeb;border-color:#fde68a;color:#b45309}",
    ".hr-btn.spike{background:#fef2f2;border-color:#fecaca;color:#b91c1c}",
    ".hr-num{font-size:17px;font-weight:800;letter-spacing:-0.03em}",
    ".hr-unit{font-size:11px;font-weight:700;opacity:.8}",
    "@keyframes hp{0%,100%{transform:scale(1)}50%{transform:scale(1.22)}}",
    "@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}",
    ".hd{display:inline-block;animation:hp 1s ease-in-out infinite;font-size:13px}",
    ".tf-seg{display:inline-flex;background:#f4f4f5;padding:2px;border-radius:7px;gap:2px}",
    ".tf-btn{border:none;background:transparent;padding:2.5px 6px;border-radius:5px;font-size:11px;font-weight:800;color:#71717a;cursor:pointer;font-family:inherit}",
    ".tf-btn.on{background:#0a0a0b;color:#ffffff}",
    ".hr-sub{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px}",
    ".hr-stats{font-size:11px;font-weight:700;color:#71717a}",
    ".zpill{font-size:11px;font-weight:800;padding:1.5px 6px;border-radius:999px;background:#f4f4f5;color:#71717a;letter-spacing:0.04em}",
    ".zpill.ok{background:#ecfdf5;color:#047857}",
    ".zpill.high{background:#fffbeb;color:#b45309}",
    ".zpill.spike{background:#fef2f2;color:#b91c1c}",
    ".bpm-svg{width:100%;height:68px;display:block;overflow:visible}",
    ".mood-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:5px}",
    ".mood-lbl{font-size:11px;font-weight:800;letter-spacing:0.05em;color:#71717a}",
    ".trail{display:flex;align-items:center;gap:4px;overflow-x:auto;padding-bottom:2px;min-height:22px;scrollbar-width:none}",
    ".trail::-webkit-scrollbar{display:none}",
    ".chip{display:inline-flex;align-items:center;gap:3px;padding:2.5px 7px;border-radius:999px;background:#fafafa;border:1px solid #e4e4e7;font-size:11px;font-weight:600;color:#27272a;white-space:nowrap}",
    ".chip-empty{font-size:11px;color:#a1a1aa;font-style:italic}",
    ".moods{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;margin-top:6px}",
    ".mb{display:grid;place-items:center;padding:7px 2px;border-radius:10px;border:1px solid #e4e4e7;background:#fafafa;cursor:pointer;transition:transform .08s,border-color .12s,background .12s;font-family:inherit}",
    ".mb:hover{border-color:#0a0a0b;background:#ffffff}",
    ".mb:active{transform:scale(0.95)}",
    ".mb.custom-slot{border-style:dashed}",
    ".mb.last{background:#0a0a0b;border-color:#0a0a0b;border-style:solid !important}",
    ".mb-e{font-size:17px;line-height:1}",
    ".mood-desc-bar{display:flex;align-items:center;justify-content:center;min-height:26px;margin-top:6px}",
    ".mood-desc-txt{font-size:11px;font-weight:700;color:#71717a;text-align:center}",
    ".mood-desc-edit{display:inline-flex;align-items:center;justify-content:center;gap:5px}",
    ".mood-desc-em{width:32px;height:24px;border:1px solid #e4e4e7;border-radius:7px;text-align:center;font-size:13px;background:#fff;color:#0a0a0b;font-family:inherit;padding:0;}",
    ".mood-desc-lb{width:136px;height:24px;border:1px solid #e4e4e7;border-radius:7px;text-align:center;font-size:11px;font-weight:700;background:#fff;color:#0a0a0b;font-family:inherit;padding:0 7px;}",
    ".mood-desc-em:focus,.mood-desc-lb:focus{border-color:#0a0a0b}",
    ".mood-desc-ok{height:24px;padding:0 8px;border:none;border-radius:7px;background:#0a0a0b;color:#fff;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}",
    ".toast{position:fixed;left:50%;bottom:8px;transform:translateX(-50%) translateY(8px);background:#0a0a0b;color:#fff;font-size:11px;font-weight:700;padding:5px 11px;border-radius:999px;opacity:0;pointer-events:none;transition:opacity .15s,transform .15s;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.22)}",
    ".toast.show{opacity:1;transform:translateX(-50%) translateY(0)}"
  ].join("");
  d.head.innerHTML = '<link id="pFavicon" rel="icon" type="image/svg+xml" href="/favicon.svg" />';
  const st = d.createElement("style");
  st.textContent = css;
  d.head.appendChild(st);

  const curIconMode = getPopIconMode();

  const tfButtonsHtml = ["1m", "5m", "15m", "all"].map((tf) =>
    '<button type="button" class="tf-btn mono' + (popBpmTf === tf ? ' on' : '') + '" data-tf="' + tf + '">' + tf.toUpperCase() + '</button>'
  ).join("");

  d.body.innerHTML =
    '<div class="stack">' +
      '<div class="hdr">' +
        '<div class="brand">' +
          '<button type="button" class="icon-pick" id="pIconBtn" title="Switch icon (Official / Custom)">' + activePopIconHtml(22) + '</button>' +
          '<span class="bname">walloftrade</span>' +
          '<span class="st-pill mono" id="pStatusPill">IDLE</span>' +
        '</div>' +
        '<div class="clk-box">' +
          '<span class="clk mono" id="pClk">--:--</span>' +
          '<span class="sec mono" id="pSec">:00</span>' +
          '<span class="mkt mono" id="pMkt">--</span>' +
        '</div>' +
      '</div>' +
      '<div class="icon-bar" id="pIconBar">' +
        '<span class="mono" style="font-size:11px;font-weight:800;color:#71717a;">ICON</span>' +
        '<div style="display:flex;align-items:center;gap:5px;">' +
          '<div class="tf-seg">' +
            '<button type="button" class="tf-btn mono' + (curIconMode === 'official' ? ' on' : '') + '" id="pIconOff">Official</button>' +
            '<button type="button" class="tf-btn mono' + (curIconMode === 'custom' ? ' on' : '') + '" id="pIconCus">Custom</button>' +
          '</div>' +
          '<button type="button" class="up-btn mono" id="pIconUpBtn">Upload…</button>' +
          '<input type="file" id="pIconFile" accept="image/*" style="display:none" />' +
        '</div>' +
      '</div>' +
      '<div class="card" id="pSessCard">' +
        '<div class="row" id="pLiveRow" style="display:none">' +
          '<div class="live-l">' +
            '<span class="ldot"></span>' +
            '<span class="tmr mono" id="pTimer">00:00</span>' +
            '<span class="rb mono" id="pRule">IN RULE</span>' +
          '</div>' +
          '<button type="button" class="btn btn-stop" id="pStopBtn">■ Stop</button>' +
        '</div>' +
        '<div class="row" id="pIdleRow">' +
          '<div class="idle-wrap">' +
            '<div class="idle-txt" id="pIdleTxt">Ready</div>' +
            '<div class="idle-sub mono" id="pIdleSub">UTC-5 discipline rule</div>' +
          '</div>' +
          '<button type="button" class="btn btn-start" id="pStartBtn">● Start</button>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="hr-top">' +
          '<button type="button" class="hr-btn mono" id="pHrBtn" title="Toggle WHOOP / BLE Heart Rate">♡ Connect HR</button>' +
          '<div class="tf-seg" id="pTfSeg">' + tfButtonsHtml + '</div>' +
        '</div>' +
        '<div class="hr-sub">' +
          '<span class="hr-stats mono" id="pBpmStats">AVG -- · PEAK -- · MIN --</span>' +
          '<span class="zpill mono" id="pBpmZone">OFFLINE</span>' +
        '</div>' +
        '<svg class="bpm-svg" id="pBpmSvg" viewBox="0 0 320 68" preserveAspectRatio="none"></svg>' +
      '</div>' +
      '<div class="card" id="pMoodCard" style="display:none">' +
        '<div class="mood-head">' +
          '<span class="mood-lbl mono">MOOD CHECKPOINT</span>' +
          '<span class="mood-lbl mono" id="pMoodCount">0 LOGGED</span>' +
        '</div>' +
        '<div class="trail" id="pTrail"></div>' +
        '<div class="moods" id="pMoods"></div>' +
        '<div class="mood-desc-bar" id="pMoodDesc"></div>' +
      '</div>' +
    '</div>' +
    '<div class="toast" id="pToast" role="status" aria-live="polite" aria-atomic="true"></div>';

  const iconBtn = d.getElementById("pIconBtn");
  const iconBar = d.getElementById("pIconBar");
  const iconFile = d.getElementById("pIconFile");
  if (iconBtn && iconBar) iconBtn.addEventListener("click", () => {
    iconBar.classList.toggle("open");
  });
  const iconOffBtn = d.getElementById("pIconOff");
  if (iconOffBtn) iconOffBtn.addEventListener("click", () => {
    setPopIconMode("official");
    if (iconBar) iconBar.classList.remove("open");
  });
  const iconCusBtn = d.getElementById("pIconCus");
  if (iconCusBtn) iconCusBtn.addEventListener("click", () => {
    if (getPopCustomIcon()) {
      setPopIconMode("custom");
      if (iconBar) iconBar.classList.remove("open");
    } else if (iconFile) {
      iconFile.click();
    }
  });
  const iconUpBtn = d.getElementById("pIconUpBtn");
  if (iconUpBtn && iconFile) iconUpBtn.addEventListener("click", () => iconFile.click());
  if (iconFile) iconFile.addEventListener("change", () => {
    if (iconFile.files && iconFile.files[0]) {
      handlePopIconUpload(iconFile.files[0]);
      iconFile.value = "";
      if (iconBar) iconBar.classList.remove("open");
    }
  });
  syncPopoutIconUi();

  const hrBtn = d.getElementById("pHrBtn");
  if (hrBtn) hrBtn.addEventListener("click", () => {
    try { window.focus(); } catch {}
    toggleHrConnect();
  });

  d.querySelectorAll("[data-tf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tf = btn.getAttribute("data-tf");
      if (!tf) return;
      popBpmTf = tf;
      d.querySelectorAll("[data-tf]").forEach((b) => b.classList.toggle("on", b.getAttribute("data-tf") === popBpmTf));
      renderPopBpmChart(d);
    });
  });

  const startBtn = d.getElementById("pStartBtn");
  if (startBtn) startBtn.addEventListener("click", () => {
    try { win.resizeTo(376, 386); } catch {}
    confirmStartSession();
    flashPopToast("Session started");
  });

  const stopBtn = d.getElementById("pStopBtn");
  if (stopBtn) stopBtn.addEventListener("click", () => {
    try { window.focus(); } catch {}
    openStopSheet();
  });

  const moodsBox = d.getElementById("pMoods");
  if (moodsBox) moodsBox.addEventListener("click", (ev) => {
    const btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
    if (!btn) return;
    const mId = btn.getAttribute("data-mood");
    if (!mId || !activeSession) return;
    tapLiveMood(mId);
    flashPopToast(em(mId) + " " + moodLb(mId) + " logged");
  });
  const moodDesc = d.getElementById("pMoodDesc");
  const readPopCustom = () => {
    const emEl = d.getElementById("pCmEm");
    const lbEl = d.getElementById("pCmLb");
    return { em: emEl ? emEl.value : "", lb: lbEl ? lbEl.value : "" };
  };
  if (moodDesc) {
    moodDesc.addEventListener("input", () => {
      const v = readPopCustom();
      updateCustomMoodInline(v.em, v.lb, "pop", false);
    });
    moodDesc.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        const v = readPopCustom();
        updateCustomMoodInline(v.em, v.lb, "pop", true);
      }
    });
    moodDesc.addEventListener("click", (ev) => {
      const ok = ev.target && ev.target.closest ? ev.target.closest('[data-cm-ok="1"]') : null;
      if (!ok) return;
      const v = readPopCustom();
      updateCustomMoodInline(v.em, v.lb, "pop", true);
    });
  }
  renderPopMoodButtons();
}

function renderPopMoodButtons() {
  if (!popWin || popWin.closed) return;
  const d = popWin.document;
  const moodsBox = d.getElementById("pMoods");
  if (!moodsBox) return;
  const log = activeSession ? (activeSession.moodLog || []) : [];
  const lastMood = log.length ? log[log.length - 1].m : "";
  moodsBox.innerHTML = MOODS_LIVE.map((mId) => {
    const isCus = mId === CUSTOM_MOOD_ID;
    return '<button type="button" class="mb' + (isCus ? ' custom-slot' : '') + (mId === lastMood ? ' last' : '') + '" data-mood="' + mId + '" title="' + escAttr(moodLb(mId)) + '">' +
      '<span class="mb-e"' + (isCus ? ' data-custom-mood-em="1"' : '') + '>' + em(mId) + '</span></button>';
  }).join("");
  const descEl = d.getElementById("pMoodDesc");
  if (!descEl) return;
  if (lastMood === CUSTOM_MOOD_ID) {
    if (d.activeElement && descEl.contains(d.activeElement)) return;
    descEl.innerHTML = '<div class="mood-desc-edit">' +
      '<input class="mood-desc-em" id="pCmEm" value="' + escAttr(CUSTOM_MOOD.em) + '" maxlength="4" aria-label="Custom icon" />' +
      '<input class="mood-desc-lb" id="pCmLb" value="' + escAttr(CUSTOM_MOOD.lb) + '" placeholder="Custom description" maxlength="16" aria-label="Custom mood description" />' +
      '<button type="button" class="mood-desc-ok" data-cm-ok="1" aria-label="Save custom mood"><span aria-hidden="true">✓</span></button>' +
      '</div>';
  } else {
    descEl.innerHTML = '<span class="mood-desc-txt">' + escAttr(lastMood ? moodLb(lastMood) : "Tap a mood icon") + '</span>';
  }
}

function syncPopoutUi(onlyTick) {
  if (!popWin) return;
  if (popWin.closed) {
    popWin = null;
    updatePopBtnUi();
    return;
  }
  const d = popWin.document;
  const nowD = new Date(Date.now() - 5 * 3600 * 1000);
  const hhmm = pad2(nowD.getUTCHours()) + ":" + pad2(nowD.getUTCMinutes());
  const clkEl = d.getElementById("pClk");
  const secEl = d.getElementById("pSec");
  if (clkEl) clkEl.textContent = hhmm;
  if (secEl) secEl.textContent = ":" + pad2(nowD.getUTCSeconds());

  if (activeSession) {
    const tEl = d.getElementById("pTimer");
    if (tEl) {
      const s = Math.max(0, Math.floor((Date.now() - activeSession.startedTs) / 1000));
      const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
      tEl.textContent = (hh > 0 ? pad2(hh) + ":" : "") + pad2(mm) + ":" + pad2(ss);
    }
  }
  if (onlyTick) {
    if (hrLiveRing.length > 0 || (hrCurrentBpm && hrCurrentBpm > 0)) {
      renderPopBpmChart(d);
    }
    return;
  }

  const curOff = clockToFuturesOffset(toMins(hhmm));
  const mktEl = d.getElementById("pMkt");
  if (mktEl) {
    const ms = getMarketSession(curOff);
    mktEl.textContent = ms ? ms.label.toUpperCase() : "--";
  }

  const hrBtn = d.getElementById("pHrBtn");
  if (hrBtn) {
    if (hrCurrentBpm && hrCurrentBpm > 0) {
      const tone = hrToneClass(hrCurrentBpm);
      hrBtn.className = "hr-btn mono " + tone;
      hrBtn.innerHTML = '<span class="hd">♥</span><span class="hr-num">' + hrCurrentBpm + '</span><span class="hr-unit">BPM</span>';
      hrBtn.title = (hrDeviceName || "BLE HR") + " connected — click to disconnect";
    } else if (hrDevice && hrDevice.gatt && hrDevice.gatt.connected) {
      hrBtn.className = "hr-btn mono on";
      hrBtn.innerHTML = '<span class="hd">♥</span><span class="hr-unit">SYNC…</span>';
      hrBtn.title = "Waiting for BPM — click to disconnect";
    } else {
      hrBtn.className = "hr-btn mono";
      hrBtn.innerHTML = '<span>♡</span><span class="hr-unit" style="font-size:11px;opacity:1;">Connect HR</span>';
      hrBtn.title = "Connect WHOOP / BLE Heart Rate Monitor";
    }
  }
  renderPopBpmChart(d);

  const statusPill = d.getElementById("pStatusPill");
  const sessCard = d.getElementById("pSessCard");
  const liveRow = d.getElementById("pLiveRow");
  const idleRow = d.getElementById("pIdleRow");
  const moodCard = d.getElementById("pMoodCard");
  const trailEl = d.getElementById("pTrail");
  const moodCntEl = d.getElementById("pMoodCount");

  if (activeSession) {
    if (statusPill) { statusPill.className = "st-pill live mono"; statusPill.innerHTML = '<span class="ldot"></span>LIVE'; }
    if (sessCard) sessCard.className = "card live";
    if (liveRow) liveRow.style.display = "flex";
    if (idleRow) idleRow.style.display = "none";
    if (moodCard) moodCard.style.display = "block";

    const ruleEl = d.getElementById("pRule");
    if (ruleEl) {
      const startOff = clockToFuturesOffset(toMins(activeSession.startUtc5 || hhmm));
      const rw = getActiveRuleWindow(startOff);
      if (rw && rw.win) {
        ruleEl.textContent = rw.win.name.toUpperCase();
        ruleEl.className = "rb mono";
      } else {
        ruleEl.textContent = "OFF-HOURS";
        ruleEl.className = "rb mono off";
      }
    }

    const log = activeSession.moodLog || [];
    if (moodCntEl) moodCntEl.textContent = log.length + " LOGGED";
    renderPopMoodButtons();

    if (trailEl) {
      if (log.length) {
        const recent = log.slice(-6).reverse();
        trailEl.innerHTML = recent.map((entry) => {
          const bpmTxt = entry.bpm ? " · " + entry.bpm + "♡" : "";
          return '<span class="chip mono">' + em(entry) + ' ' + moodLb(entry) + ' ' + (entry.t || "") + bpmTxt + '</span>';
        }).join("");
      } else {
        trailEl.innerHTML = '<span class="chip-empty">Tap a mood below to log UTC-5 + BPM</span>';
      }
    }
  } else {
    if (statusPill) { statusPill.className = "st-pill mono"; statusPill.textContent = "IDLE"; }
    if (sessCard) sessCard.className = "card";
    if (liveRow) liveRow.style.display = "none";
    if (idleRow) idleRow.style.display = "flex";
    if (moodCard) moodCard.style.display = "none";

    const idleTxt = d.getElementById("pIdleTxt");
    const idleSub = d.getElementById("pIdleSub");
    if (idleTxt) {
      const rw = getActiveRuleWindow(curOff);
      if (rw && rw.win) {
        idleTxt.textContent = "IN RULE · " + rw.win.name;
        idleTxt.className = "idle-txt in";
        if (idleSub) idleSub.textContent = rw.win.startUtc5 + "–" + rw.win.endUtc5 + " UTC-5 · " + fmtDurMins(rw.minsLeft) + " left";
      } else {
        const nw = getNextRuleWindow(curOff);
        idleTxt.textContent = "Outside Rule";
        idleTxt.className = "idle-txt";
        if (idleSub) idleSub.textContent = nw && nw.win ? "Next: " + nw.win.name + " " + nw.win.startUtc5 + " (in " + fmtDurMins(nw.wait) + ")" : "Set allowed windows in Hours";
      }
    }
  }
}

async function toggleSessionPopout() {
  if (popWin && !popWin.closed) {
    try { popWin.close(); } catch {}
    popWin = null;
    updatePopBtnUi();
    return;
  }
  const popH = activeSession ? 386 : 272;
  const hasPip = typeof window.documentPictureInPicture !== "undefined" && typeof window.documentPictureInPicture.requestWindow === "function";
  if (hasPip) {
    try {
      popWin = await window.documentPictureInPicture.requestWindow({ width: 376, height: popH });
    } catch (e) {
      popWin = null;
    }
  }
  if (!popWin) {
    popWin = window.open("", "wot_session_pop", "popup=yes,width=376,height=" + popH + ",resizable=yes");
  }
  if (!popWin) {
    showToast("Allow pop-ups to open the floating session window");
    return;
  }
  initPopoutDoc(popWin);
  const onPopClose = () => {
    popWin = null;
    updatePopBtnUi();
  };
  popWin.addEventListener("pagehide", onPopClose);
  popWin.addEventListener("unload", onPopClose);
  updatePopBtnUi();
  syncPopoutUi(false);
}

window.addEventListener("pagehide", () => {
  if (popWin && !popWin.closed) {
    try { popWin.close(); } catch {}
  }
});

// Live UTC-5 clock & session timer tick
let _lastClockMin = "";
setInterval(() => {
  const nowD = new Date(Date.now() - 5 * 3600 * 1000);
  const hhmm = pad2(nowD.getUTCHours()) + ":" + pad2(nowD.getUTCMinutes());
  const secEl = document.getElementById("utc5Sec");
  if (secEl) secEl.textContent = ":" + pad2(nowD.getUTCSeconds());
  if (hhmm !== _lastClockMin) {
    _lastClockMin = hhmm;
    const clkEl = document.getElementById("utc5Clock");
    if (clkEl) clkEl.textContent = hhmm;
    const locEl = document.getElementById("localClockSub");
    if (locEl) locEl.textContent = localTzLabel() + " " + getNowLocalStr();
  }
  if (activeSession) {
    const el = document.getElementById("liveTimerVal");
    if (el) {
      const s = Math.max(0, Math.floor((Date.now() - activeSession.startedTs) / 1000));
      const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
      el.textContent = (hh > 0 ? pad2(hh) + ":" : "") + pad2(mm) + ":" + pad2(ss);
    }
  }
  syncPopoutUi(true);
}, 1000);
setInterval(() => {
  render(false);
}, 30000);

const _initB5 = document.getElementById("btn5d");
const _initB7 = document.getElementById("btn7d");
if (_initB5) _initB5.className = calMode === "5d" ? "on" : "";
if (_initB7) _initB7.className = calMode === "7d" ? "on" : "";
render(true);

let PNL_SHARE_CFG = null;
let DRAFT_PNL_VIS = 'public';
let DRAFT_PNL_ACCT_ID = null;
let DRAFT_PNL_STAGE = null;
let DRAFT_PNL_UNIT = 'usd';
let DRAFT_PNL_DISC = false;

function escPnlHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function loadPnlShareConfig(accountId) {
  const msg = document.getElementById('pnlShareMsg');
  if (msg) { msg.style.color = 'var(--muted)'; msg.textContent = 'Loading account link…'; }
  try {
    const qs = accountId ? ('?accountId=' + encodeURIComponent(accountId)) : '';
    const r = await fetch('/api/admin/journal/pnl-share' + qs);
    const d = await r.json();
    if (!r.ok || !d.ok || !d.config) throw new Error(d.error || 'Failed to load share settings');
    PNL_SHARE_CFG = d.config;
    DRAFT_PNL_ACCT_ID = d.config.activeAccountId || null;
    DRAFT_PNL_VIS = d.config.visibility || 'public';
    DRAFT_PNL_STAGE = d.config.stageBadge || null;
    DRAFT_PNL_UNIT = d.config.displayUnit === 'rr' ? 'rr' : 'usd';
    DRAFT_PNL_DISC = Boolean(d.config.showDiscipline);
    if (msg) msg.textContent = '';
    renderPnlShareSheet(true);
  } catch (err) {
    if (msg) { msg.style.color = 'var(--r)'; msg.textContent = err.message || 'Could not load share settings.'; }
  }
}

async function openPnlShareSheet() {
  const sheet = document.getElementById('pnlShareSheet');
  if (!sheet) return;
  sheet.classList.add('open');
  const cur = typeof getAcct === 'function' ? getAcct() : null;
  await loadPnlShareConfig(cur ? cur.id : undefined);
}

async function switchPnlShareAccount(accountId) {
  if (!accountId) return;
  await loadPnlShareConfig(accountId);
}

function renderPnlShareSheet(resetTitle) {
  if (!PNL_SHARE_CFG) return;
  const sel = document.getElementById('pnlShareAcctSelect');
  const list = PNL_SHARE_CFG.accounts || [];
  const activeAcct = list.find(function (a) { return a.id === DRAFT_PNL_ACCT_ID; }) || null;
  if (sel) {
    if (!list.length) {
      sel.innerHTML = '<option value="">No journal accounts yet</option>';
      sel.disabled = true;
    } else {
      sel.disabled = false;
      sel.innerHTML = list.map(function (a) {
        const selected = a.id === DRAFT_PNL_ACCT_ID ? ' selected' : '';
        return '<option value="' + escPnlHtml(a.id) + '"' + selected + '>' + escPnlHtml(a.firm + ' · ' + a.label + ' (' + String(a.stage || '').toUpperCase() + ')') + '</option>';
      }).join('');
    }
  }

  const shareUrl = PNL_SHARE_CFG.shareId ? (location.origin + '/pnl/' + PNL_SHARE_CFG.shareId) : '';
  const urlInput = document.getElementById('pnlShareUrlInput');
  const openLink = document.getElementById('pnlShareOpenLink');
  const titleInput = document.getElementById('pnlShareTitleInput');
  if (urlInput) urlInput.value = shareUrl || 'Add an account first';
  if (openLink) openLink.href = shareUrl || '#';
  if (titleInput && (resetTitle || document.activeElement !== titleInput)) {
    titleInput.value = PNL_SHARE_CFG.title || '';
  }

  const autoLabel = activeAcct ? ('Auto (' + String(activeAcct.stage || 'funded').toUpperCase() + ')') : 'Auto';
  const stageOptions = [
    { id: 'auto', label: autoLabel },
    { id: 'eval', label: 'Eval' },
    { id: 'funded', label: 'Funded' },
    { id: 'payout_generated', label: 'Payout Generated' },
    { id: 'live', label: 'Live' },
    { id: 'hidden', label: 'Hidden' }
  ];
  const stageRow = document.getElementById('pnlShareStageRow');
  if (stageRow) {
    const curStage = DRAFT_PNL_STAGE || 'auto';
    stageRow.innerHTML = stageOptions.map(function (opt) {
      const on = curStage === opt.id;
      return '<button type="button" class="pnl-stage-pill' + (on ? ' on' : '') + '" onclick="setDraftPnlStage(\\'' + opt.id + '\\')">' + escPnlHtml(opt.label) + '</button>';
    }).join('');
  }

  const unitOptions = [
    { id: 'usd', label: '$ USD', desc: 'Show exact dollar PnL' },
    { id: 'rr', label: 'R Multiple', desc: 'Show RR only · hides $' }
  ];
  const unitGrid = document.getElementById('pnlShareUnitGrid');
  if (unitGrid) {
    unitGrid.innerHTML = unitOptions.map(function (opt) {
      const on = DRAFT_PNL_UNIT === opt.id;
      return '<button type="button" class="pnl-vis-btn' + (on ? ' on' : '') + '" onclick="setDraftPnlUnit(\\'' + opt.id + '\\')">'
        + '<div class="pv-t">' + escPnlHtml(opt.label) + '</div>'
        + '<div class="pv-d mono">' + escPnlHtml(opt.desc) + '</div>'
        + '</button>';
    }).join('');
  }
  const rRow = document.getElementById('pnlShareRRow');
  const rInput = document.getElementById('pnlShareRInput');
  const rHint = document.getElementById('pnlShareRHint');
  const defaultR = PNL_SHARE_CFG.dailyMaxLossUsd && Number(PNL_SHARE_CFG.dailyMaxLossUsd) > 0 ? Number(PNL_SHARE_CFG.dailyMaxLossUsd) : 100;
  if (rRow) rRow.style.display = DRAFT_PNL_UNIT === 'rr' ? 'flex' : 'none';
  if (rInput) {
    rInput.placeholder = String(defaultR);
    if (resetTitle || document.activeElement !== rInput) {
      rInput.value = PNL_SHARE_CFG.rUnitUsd && Number(PNL_SHARE_CFG.rUnitUsd) > 0 ? String(PNL_SHARE_CFG.rUnitUsd) : '';
    }
  }
  if (rHint) {
    rHint.textContent = (PNL_SHARE_CFG.dailyMaxLossUsd && Number(PNL_SHARE_CFG.dailyMaxLossUsd) > 0)
      ? ('Blank = daily max loss ($' + defaultR + ') · hides $')
      : 'Blank = $100 default · hides $';
  }

  const discCheck = document.getElementById('pnlShareDiscCheck');
  const discRow = document.getElementById('pnlShareDiscRow');
  if (discCheck) discCheck.checked = Boolean(DRAFT_PNL_DISC);
  if (discRow) discRow.classList.toggle('on', Boolean(DRAFT_PNL_DISC));

  const visOptions = [
    { id: 'public', label: 'Public', desc: 'Anyone with link' },
    { id: 'view_once', label: 'View Once', desc: '1 guest view, then sign in' },
    { id: 'members', label: 'Members Only', desc: 'Free signed-in account' },
    { id: 'private', label: 'Private', desc: 'Owner only (locked)' }
  ];
  const visGrid = document.getElementById('pnlShareVisGrid');
  if (visGrid) {
    visGrid.innerHTML = visOptions.map(function (opt) {
      const on = DRAFT_PNL_VIS === opt.id;
      return '<button type="button" class="pnl-vis-btn' + (on ? ' on' : '') + '" onclick="setDraftPnlVis(\\'' + opt.id + '\\')">'
        + '<div class="pv-t">' + escPnlHtml(opt.label) + '</div>'
        + '<div class="pv-d mono">' + escPnlHtml(opt.desc) + '</div>'
        + '</button>';
    }).join('');
  }
  const visHint = document.getElementById('pnlShareVisHint');
  if (visHint) {
    visHint.style.display = (DRAFT_PNL_VIS === 'public' && list.length > 1) ? 'block' : 'none';
  }
}

function setDraftPnlStage(val) {
  DRAFT_PNL_STAGE = val === 'auto' ? null : val;
  renderPnlShareSheet(false);
}

function setDraftPnlUnit(unit) {
  DRAFT_PNL_UNIT = unit === 'rr' ? 'rr' : 'usd';
  renderPnlShareSheet(false);
}

function setDraftPnlDiscipline(checked) {
  DRAFT_PNL_DISC = Boolean(checked);
  renderPnlShareSheet(false);
}

function setDraftPnlVis(vis) {
  DRAFT_PNL_VIS = vis;
  renderPnlShareSheet(false);
}

async function copyPnlShareUrl() {
  const input = document.getElementById('pnlShareUrlInput');
  const msg = document.getElementById('pnlShareMsg');
  if (!input || !input.value || input.value.indexOf('/pnl/') === -1) return;
  try {
    await navigator.clipboard.writeText(input.value);
    if (msg) { msg.style.color = 'var(--g)'; msg.textContent = 'Account link copied to clipboard.'; }
  } catch {
    input.select();
    document.execCommand('copy');
    if (msg) { msg.style.color = 'var(--g)'; msg.textContent = 'Account link copied.'; }
  }
}

async function rotatePnlShareLink() {
  if (!DRAFT_PNL_ACCT_ID) return;
  const _rBtn = document.getElementById('pnlRotateBtn');
  if (!window._pnlRotateArmed) {
    window._pnlRotateArmed = true;
    if (_rBtn) _rBtn.textContent = 'Tap again to rotate';
    showToast('Tap Rotate again within 4s to replace the current link.');
    clearTimeout(window._pnlRotateTimer);
    window._pnlRotateTimer = setTimeout(() => { window._pnlRotateArmed = false; if (_rBtn) _rBtn.textContent = 'Rotate link'; }, 4000);
    return;
  }
  window._pnlRotateArmed = false;
  clearTimeout(window._pnlRotateTimer);
  if (_rBtn) _rBtn.textContent = 'Rotate link';
  const msg = document.getElementById('pnlShareMsg');
  if (msg) { msg.style.color = 'var(--muted)'; msg.textContent = 'Rotating link…'; }
  try {
    const r = await fetch('/api/admin/journal/pnl-share/rotate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: DRAFT_PNL_ACCT_ID })
    });
    const d = await r.json();
    if (!r.ok || !d.ok || !d.shareId) throw new Error(d.error || 'Could not rotate link');
    if (PNL_SHARE_CFG) PNL_SHARE_CFG.shareId = d.shareId;
    renderPnlShareSheet(false);
    if (msg) { msg.style.color = 'var(--g)'; msg.textContent = 'New link generated. Old URL invalidated.'; }
  } catch (err) {
    if (msg) { msg.style.color = 'var(--r)'; msg.textContent = err.message || 'Rotate failed.'; }
  }
}

async function savePnlShareConfig() {
  if (!DRAFT_PNL_ACCT_ID) return;
  const btn = document.getElementById('pnlShareSaveBtn');
  const msg = document.getElementById('pnlShareMsg');
  const titleInput = document.getElementById('pnlShareTitleInput');
  const rInput = document.getElementById('pnlShareRInput');
  let rUnitUsd = null;
  if (rInput && rInput.value.trim() !== '') {
    const parsed = Number(rInput.value.trim());
    if (!Number.isFinite(parsed) || parsed <= 0) {
      if (msg) { msg.style.color = 'var(--r)'; msg.textContent = '1R risk unit must be a positive number.'; }
      return;
    }
    rUnitUsd = parsed;
  }
  if (btn) btn.disabled = true;
  if (msg) { msg.style.color = 'var(--muted)'; msg.textContent = 'Saving…'; }
  try {
    const r = await fetch('/api/admin/journal/pnl-share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountId: DRAFT_PNL_ACCT_ID,
        visibility: DRAFT_PNL_VIS,
        title: titleInput ? titleInput.value : null,
        stageBadge: DRAFT_PNL_STAGE,
        displayUnit: DRAFT_PNL_UNIT,
        rUnitUsd: rUnitUsd,
        showDiscipline: DRAFT_PNL_DISC
      })
    });
    const d = await r.json();
    if (!r.ok || !d.ok || !d.config) throw new Error(d.error || 'Failed to save');
    PNL_SHARE_CFG = d.config;
    DRAFT_PNL_ACCT_ID = d.config.activeAccountId || DRAFT_PNL_ACCT_ID;
    DRAFT_PNL_VIS = d.config.visibility;
    DRAFT_PNL_STAGE = d.config.stageBadge || null;
    DRAFT_PNL_UNIT = d.config.displayUnit === 'rr' ? 'rr' : 'usd';
    DRAFT_PNL_DISC = Boolean(d.config.showDiscipline);
    renderPnlShareSheet(true);
    if (msg) { msg.style.color = 'var(--g)'; msg.textContent = 'Saved for this account.'; }
  } catch (err) {
    if (msg) { msg.style.color = 'var(--r)'; msg.textContent = err.message || 'Save failed.'; }
  } finally {
    if (btn) btn.disabled = false;
  }
}
</script>
</body>
</html>`;
}
