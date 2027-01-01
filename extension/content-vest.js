(() => {
  const SOURCE = "vest_markets";
  let scanTimer = null;
  let lastDigest = "";

  function cleanText(el) {
    return (el?.textContent || "").replace(/\s+/g, " ").trim();
  }

  function parsePnlText(raw) {
    if (!raw) return null;
    const s = raw.replace(/\u2212/g, "-").trim();
    if (!/[\d]/.test(s)) return null;
    const neg = s.startsWith("-") || (s.startsWith("(") && s.endsWith(")"));
    const numStr = s.replace(/[^0-9.]/g, "");
    if (!numStr) return null;
    const val = Number(numStr);
    if (!Number.isFinite(val)) return null;
    return neg ? -val : val;
  }

  function looksLikeTimestamp(raw) {
    if (!raw) return false;
    return (
      /\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(raw) ||
      /\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(raw) ||
      /\b\d{1,2}:\d{2}(:\d{2})?\b/.test(raw)
    );
  }

  function looksLikeMarket(raw) {
    if (!raw) return false;
    const s = raw.trim();
    if (s.length < 2 || s.length > 24) return false;
    if (/^(long|short|buy|sell|open|closed|filled|market|limit|on|off|cross|isolated|\d+x)$/i.test(s)) return false;
    return /^[A-Z0-9._:/-]{2,24}$/i.test(s) && /[A-Z]/i.test(s);
  }

  function cleanMarketToken(raw) {
    if (!raw) return "";
    const s = raw.replace(/\s+/g, " ").trim();
    if (!s) return "";
    // Handle Vest Market cells where child spans concatenate without whitespace (e.g. "BTC-PERPOn Short 25x")
    const perpMatch = s.match(/^([A-Z0-9]+(?:-[A-Z0-9]+)*-PERP)(?=$|[\sA-Z])/i);
    if (perpMatch) return perpMatch[1].toUpperCase();
    const firstToken = s.split(/\s+/)[0] || "";
    if (looksLikeMarket(firstToken)) return firstToken.toUpperCase();
    return "";
  }

  function extractMarketSymbol(cell) {
    if (!cell) return "";
    try {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const text = (node.nodeValue || "").trim();
        if (!text) continue;
        const tok = cleanMarketToken(text);
        if (tok) return tok;
      }
    } catch {
      // fall through to cleanText
    }
    return cleanMarketToken(cleanText(cell));
  }

  function extractFromTable(table) {
    const headerCells = Array.from(table.querySelectorAll("thead th, [role='columnheader']"));
    const headers = headerCells.map((h) => cleanText(h).toLowerCase());

    const isOpenPositionsTable = headers.some(
      (h) =>
        h.includes("unrealized") ||
        h.includes("open pnl") ||
        h.includes("open p&l") ||
        h.includes("liq") ||
        h.includes("mark price") ||
        h.includes("margin") ||
        h.includes("leverage") ||
        h.includes("tp/sl")
    );
    if (isOpenPositionsTable) return [];

    const findIdx = (patterns, exclude = []) =>
      headers.findIndex(
        (h) =>
          patterns.some((p) => h.includes(p)) &&
          !exclude.some((ex) => h.includes(ex))
      );

    const pnlIdx = findIdx(["realized", "pnl", "p&l", "profit"], ["unrealized", "open"]);
    const symIdx = findIdx(["market", "pair", "symbol", "asset", "contract"]);
    const feeIdx = findIdx(["fee", "commission"]);
    const qtyIdx = findIdx(["size", "qty", "quantity", "amount"]);
    const timeIdx = findIdx(["time", "date", "closed", "timestamp"]);
    const sideIdx = findIdx(["side", "direction", "type"]);

    // Require at least a PnL-like header or explicit dollar cell to avoid scraping orderbook/positions
    const rows = Array.from(
      table.querySelectorAll("tbody tr, [role='row']:not(:first-child)")
    );
    const out = [];

    for (const row of rows) {
      const cells = Array.from(row.querySelectorAll("td, [role='gridcell']"));
      if (cells.length < 3) continue;
      const vals = cells.map(cleanText);

      let pnl = pnlIdx >= 0 ? parsePnlText(vals[pnlIdx]) : null;
      if (pnl === null && pnlIdx < 0) {
        // Only match if table has a realized/history cue in headers
        const hasHistoryHeader = headers.some((h) =>
          h.includes("realized") || (h.includes("time") && (h.includes("pnl") || h.includes("profit")))
        );
        if (!hasHistoryHeader) continue;
        for (let i = vals.length - 1; i >= 0; i--) {
          if (/^[+-]?\$|^\(\$?[0-9]|USDC$|USD$/i.test(vals[i])) {
            const candidate = parsePnlText(vals[i]);
            if (candidate !== null) {
              pnl = candidate;
              break;
            }
          }
        }
      }
      if (pnl === null || pnl === 0) continue;

      let symbol = symIdx >= 0 ? extractMarketSymbol(cells[symIdx]) : "";
      if (!symbol) {
        for (let i = 0; i < cells.length; i++) {
          const candidate = extractMarketSymbol(cells[i]);
          if (candidate) {
            symbol = candidate;
            break;
          }
        }
      }

      let closedAt = timeIdx >= 0 ? vals[timeIdx] : "";
      if (!closedAt) closedAt = vals.find((v) => looksLikeTimestamp(v)) || "";
      // Never synthesize Date.now() — open positions lack a real close timestamp and would duplicate every scan
      if (!closedAt) continue;

      const fee = feeIdx >= 0 ? parsePnlText(vals[feeIdx]) : undefined;
      const qty = qtyIdx >= 0 ? vals[qtyIdx] : undefined;
      let side = sideIdx >= 0 ? vals[sideIdx] : undefined;
      if (!side && symIdx >= 0) {
        const sideMatch = vals[symIdx].match(/\b(long|short)\b/i);
        if (sideMatch) side = sideMatch[1];
      }

      out.push({
        symbol: symbol.slice(0, 24),
        pnl,
        fee: fee !== null && fee !== undefined ? Math.abs(fee) : undefined,
        qty,
        closedAt,
        side,
      });
    }

    return out;
  }

  function scanVestMarkets() {
    const tables = Array.from(document.querySelectorAll('table, [role="grid"]'));
    const seen = new Set();
    const fills = [];

    for (const t of tables) {
      for (const f of extractFromTable(t)) {
        const key = `${f.symbol}|${f.pnl}|${f.closedAt}|${f.side || ""}`;
        if (!seen.has(key)) {
          seen.add(key);
          fills.push(f);
        }
      }
    }
    return fills;
  }

  const THROTTLE_MS = 4000;
  let lastScanRunMs = 0;
  let scanInFlight = false;

  function teardown() {
    if (scanTimer) {
      clearTimeout(scanTimer);
      scanTimer = null;
    }
    try {
      observer.disconnect();
      window.removeEventListener("pagehide", teardown);
    } catch {
      // ignore
    }
  }

  function isContextValid() {
    try {
      return Boolean(typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id);
    } catch {
      return false;
    }
  }

  async function runAutoScan() {
    if (scanInFlight) return;
    if (!isContextValid()) {
      teardown();
      return;
    }
    scanInFlight = true;
    lastScanRunMs = Date.now();
    try {
      const fills = scanVestMarkets();
      if (!fills.length) return;
      const digest = JSON.stringify(fills.slice(0, 50));
      if (digest === lastDigest) return;
      const res = await chrome.runtime.sendMessage({
        type: "WOT_SYNC_FILLS",
        source: SOURCE,
        fills,
        manual: false,
      });
      if (res && res.ok) lastDigest = digest;
    } catch {
      if (!isContextValid()) teardown();
    } finally {
      scanInFlight = false;
    }
  }

  function scheduleScan() {
    if (!isContextValid()) {
      teardown();
      return;
    }
    if (scanTimer) return;
    const elapsed = Date.now() - lastScanRunMs;
    const delay = elapsed >= THROTTLE_MS ? 800 : THROTTLE_MS - elapsed;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      runAutoScan().catch(() => {});
    }, delay);
  }

  window.addEventListener("pagehide", teardown);

  const observer = new MutationObserver(() => {
    scheduleScan();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === "WOT_GET_VEST_STATUS") {
      const fills = scanVestMarkets();
      sendResponse({
        ok: true,
        closedCount: fills.length,
        preview: fills.slice(0, 3),
      });
      return true;
    }
    if (msg && msg.type === "WOT_MANUAL_SCAN") {
      const fills = scanVestMarkets();
      if (!fills.length) {
        sendResponse({
          ok: false,
          error: "No closed trades with Realized PnL found on Vest Markets. Open your Trade History tab first.",
        });
        return true;
      }
      chrome.runtime
        .sendMessage({
          type: "WOT_SYNC_FILLS",
          source: SOURCE,
          fills,
          manual: true,
        })
        .then(sendResponse)
        .catch((e) => sendResponse({ ok: false, error: e?.message || "Sync failed" }));
      return true;
    }
    return false;
  });
})();
