import { Env, PayoutRow } from "./types";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function formatUsd(cents: number): string {
  return "$" + (cents / 100).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

export async function generateAndCacheCard(
  payout: PayoutRow, handle: string, activeCount: number, blownCount: number, env: Env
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
  <text x="114" y="519" font-family="ui-monospace,Menlo,monospace" font-size="19" font-weight="700" fill="#0a0a0b">${activeCount} Active · ${blownCount} Blown</text>
  <text x="1086" y="518" text-anchor="end" font-family="ui-monospace,Menlo,monospace" font-size="22" fill="#64748b">walloftrade.com/p/${esc(payout.id)}</text>
</svg>`;
  const key = `cards/${payout.id}.svg`;
  await env.BUCKET.put(key, svg, { httpMetadata: { contentType: "image/svg+xml", cacheControl: "public, max-age=31536000, immutable" } });
  return key;
}
