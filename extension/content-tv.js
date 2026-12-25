(() => {
  const SOURCE = "tradingview";
  const THROTTLE_MS = 4000;
  const HEARTBEAT_MS = 20000;
  const NET_FRESH_MS = 5 * 60 * 1000;
  const SETTLE_MS = 3500;
  const MAX_NET_RECORDS = 300;

  let scanTimer = null;
  let heartbeatTimer = null;
  let panelWaitTimer = null;
  let lastScanRunMs = 0;
  let scanInFlight = false;
  let lastDigest = "";
  let observedPanel = null;
  let lastNetActivityMs = 0;
  const netRecords = new Map(); // key -> normalized record from net-tv.js

  // Standard futures point values ($ per 1.00 price point)
  const FUTURES_POINT_VALUES = {
    MNQ: 2,
    NQ: 20,
    MES: 5,
    ES: 50,
    MYM: 0.5,
    YM: 5,
    M2K: 5,
    RTY: 50,
    MGC: 10,
    GC: 100,
    MCL: 100,
    CL: 1000,
    QM: 500,
    SIL: 1000,
    SI: 5000,
    MHG: 2500,
    HG: 25000,
    NG: 10000,
    QG: 2500,
    ZB: 1000,
    ZN: 1000,
    ZF: 1000,
    ZT: 2000,
    M6E: 12500,
    "6E": 125000,
    M6B: 6250,
    "6B": 62500,
    "6J": 12500000,
    "6A": 100000,
    "6C": 100000,
  };

  function getPointValue(symbol) {
    if (!symbol) return 1;
    const clean = symbol.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const rootMatch = clean.match(/^([A-Z0-9]+?)(?:[FGHJKMNQUVXZ]\d{1,4})$/);
    const root = rootMatch ? rootMatch[1] : clean;
    if (FUTURES_POINT_VALUES[root]) return FUTURES_POINT_VALUES[root];
    const keys = Object.keys(FUTURES_POINT_VALUES).sort((a, b) => b.length - a.length);
    for (const k of keys) {
      if (clean.startsWith(k)) return FUTURES_POINT_VALUES[k];
    }
    return 1;
  }

  function cleanText(el) {
    return (el?.textContent || "").replace(/\s+/g, " ").trim();
  }

  function parseNumber(raw) {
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

  function parseTimeMs(raw) {
    if (!raw) return 0;
    const m = raw.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (m) {
      return new Date(
        Number(m[1]),
        Number(m[2]) - 1,
        Number(m[3]),
        Number(m[4]),
        Number(m[5]),
        Number(m[6] || 0)
      ).getTime();
    }
    const parsed = Date.parse(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function detectBrokerName() {
    const el = document.querySelector(
      '[data-name="bottom-widgetbar-content"] [class*="title"], [class*="brokerName"], [data-name="broker-title"]'
    );
    const txt = cleanText(el);
    if (txt && txt.length < 30) return txt;
    const bodyTxt = cleanText(
      document.querySelector('[data-name="bottom-widgetbar-content"]') || document.body
    );
    if (/tradovate/i.test(bodyTxt)) return "Tradovate";
    if (/paper trading/i.test(bodyTxt)) return "Paper Trading";
    if (/topstep/i.test(bodyTxt)) return "TopstepX";
    return "TradingView";
  }

  function cleanSymbol(raw) {
    if (!raw) return "";
    // Strip leading numeric badge text like "100 MNQH7" or "500 ESH7"
    const tokens = raw.trim().split(/\s+/).filter(Boolean);
    const ticker = tokens.find((t) => /[A-Z]/i.test(t)) || tokens[tokens.length - 1] || "";
    return ticker.replace(/[^A-Za-z0-9._:/-]/g, "").slice(0, 24);
  }

  function getHeaderAndRows(table) {
    let headerCells = Array.from(
      table.querySelectorAll("thead th, thead td, tr:first-child th, [role='columnheader']")
    );
    let rows = Array.from(
      table.querySelectorAll("tbody tr, [role='row']")
    );

    // Exclude header row from [role='row'] list
    if (rows.length && headerCells.length) {
      rows = rows.filter((r) => !r.querySelector("th, [role='columnheader']"));
    }

    // Handle TradingView split header/body tables (thead in one table, tbody in sibling)
    if (headerCells.length && !rows.length && table.parentElement) {
      const siblingRows = Array.from(table.parentElement.querySelectorAll("tbody tr, [role='row']"))
        .filter((r) => !r.querySelector("th, [role='columnheader']"));
      if (siblingRows.length) rows = siblingRows;
    }

    return { headerCells, rows };
  }

  const CARRY_STORAGE_KEY = "tvCarryOpenLegs";
  const DISMISSED_STORAGE_KEY = "tvDismissedLegKeys";
  const CARRY_TTL_MS = 36 * 3600 * 1000;

  let carryLegsByAccount = {};
  let dismissedByAccount = {};
  let storageLoaded = false;

  async function loadLegState() {
    if (!isContextValid()) return;
    try {
      const data = await chrome.storage.local.get([CARRY_STORAGE_KEY, DISMISSED_STORAGE_KEY]);
      carryLegsByAccount =
        data[CARRY_STORAGE_KEY] && typeof data[CARRY_STORAGE_KEY] === "object"
          ? data[CARRY_STORAGE_KEY]
          : {};
      dismissedByAccount =
        data[DISMISSED_STORAGE_KEY] && typeof data[DISMISSED_STORAGE_KEY] === "object"
          ? data[DISMISSED_STORAGE_KEY]
          : {};
      storageLoaded = true;
    } catch {
      // ignore storage errors
    }
  }

  async function saveCarryLegs(accountKey, legs) {
    if (!isContextValid()) return;
    try {
      const next = { ...carryLegsByAccount };
      if (legs && legs.length) {
        next[accountKey] = legs.slice(-50);
      } else {
        delete next[accountKey];
      }
      const prevJson = JSON.stringify(carryLegsByAccount[accountKey] || []);
      const nextJson = JSON.stringify(next[accountKey] || []);
      if (prevJson === nextJson) return;
      carryLegsByAccount = next;
      await chrome.storage.local.set({ [CARRY_STORAGE_KEY]: next });
    } catch {
      // ignore storage errors
    }
  }

  async function dismissLegKeys(accountKey, keys) {
    if (!isContextValid() || !keys || !keys.length) return;
    try {
      await loadLegState();
      const prev = Array.isArray(dismissedByAccount[accountKey])
        ? dismissedByAccount[accountKey]
        : [];
      const merged = Array.from(new Set([...prev, ...keys])).slice(-150);
      dismissedByAccount = { ...dismissedByAccount, [accountKey]: merged };

      const keySet = new Set(merged);
      const prevCarry = Array.isArray(carryLegsByAccount[accountKey])
        ? carryLegsByAccount[accountKey]
        : [];
      const nextCarry = prevCarry.filter((l) => !keySet.has(l.legKey));
      const nextCarryMap = { ...carryLegsByAccount };
      if (nextCarry.length) nextCarryMap[accountKey] = nextCarry;
      else delete nextCarryMap[accountKey];
      carryLegsByAccount = nextCarryMap;

      await chrome.storage.local.set({
        [DISMISSED_STORAGE_KEY]: dismissedByAccount,
        [CARRY_STORAGE_KEY]: carryLegsByAccount,
      });
    } catch {
      // ignore storage errors
    }
  }

  function makeLegKey(leg) {
    return `${leg.symbol}|${leg.side}|${leg.qty}|${leg.price}|${leg.timeStr || ""}`;
  }

  function findBrokerPanel(seedTable) {
    if (seedTable) {
      let cur = seedTable.parentElement;
      for (let i = 0; i < 16 && cur && cur !== document.body; i++) {
        const txt = cleanText(cur);
        if (/\bPositions\b/i.test(txt) && /\bOrders\b/i.test(txt)) {
          return cur;
        }
        cur = cur.parentElement;
      }
    }
    return (
      document.querySelector(
        '[data-name="bottom-widgetbar-content"], [data-name*="account-manager"], [class*="accountManager"], [id*="bottom-area"]'
      ) || document.body
    );
  }

  function detectBrokerAccountKey(broker, panel) {
    const root = panel || findBrokerPanel(null);
    const txt = cleanText(root).slice(0, 800);
    const m = txt.match(/\b([A-Z]{2,}[A-Z0-9_-]*\d{4,})\b/);
    return `${broker}:${m ? m[1] : "default"}`;
  }

  function detectBrokerFlatState(panel) {
    const root = panel || findBrokerPanel(null);
    if (!root) return null;

    // 1. Inspect the "Positions" tab (walk up to its tab/button wrapper so sibling count badges are included)
    let positionsCount = null;
    const candidates = Array.from(
      root.querySelectorAll('button, [role="tab"], [data-name], [class*="tab"], span, div')
    );
    for (const el of candidates) {
      if (el.children.length > 3) continue;
      const raw = cleanText(el);
      if (!/^positions\b/i.test(raw) || raw.length > 24) continue;
      const tabWrapper = el.closest('button, [role="tab"], [class*="tab"]') || el;
      const t = cleanText(tabWrapper);
      if (t.length > 28) continue;
      const numMatch = t.match(/^positions\s*\(?(\d+)\)?$/i);
      if (numMatch) {
        positionsCount = Number(numMatch[1]);
        break;
      }
      if (/^positions$/i.test(t)) {
        positionsCount = 0;
        break;
      }
    }
    if (positionsCount !== null && positionsCount > 0) return false;

    // 2. Check Profit / Open P&L in broker header
    const headerTxt = cleanText(root).slice(0, 900);
    const profitMatch = headerTxt.match(
      /\b(?:Profit|Open P&L|Unrealized P&L)\s*[:\s]\s*([+\-\u2212]?\$?[\d,]+(?:\.\d+)?)/i
    );
    if (profitMatch) {
      const val = parseNumber(profitMatch[1]);
      if (val !== null && Math.abs(val) > 1e-6) return false;
      if (val === 0) return true;
    }

    if (positionsCount === 0) return true;
    return null;
  }

  function extractFromTable(table, ctx) {
    const { headerCells, rows } = getHeaderAndRows(table);
    const headers = headerCells.map((h) => cleanText(h).toLowerCase());
    if (!headers.length) {
      return {
        mode: null,
        fills: [],
        filledLegs: 0,
        openLegs: 0,
        remainingLegs: [],
        rowCount: 0,
        headers: [],
      };
    }

    // Reject open-positions tables (Positions tab), which never have Order Status / Avg Fill / Order ID columns.
    // TradingView's Orders tab includes "Take Profit" / "Stop Loss" columns for bracket orders,
    // so never reject an Orders table as an Open Positions table.
    const hasOrderCols = headers.some(
      (h) =>
        h.includes("status") ||
        h.includes("avg fill") ||
        h.includes("filled qty") ||
        h.includes("order id") ||
        h.includes("placing time") ||
        h.includes("update time")
    );
    const isOpenPositionsTable =
      !hasOrderCols &&
      (Boolean(table.closest('[data-name*="position" i], [id*="position" i]')) ||
        headers.some(
          (h) =>
            h.includes("unrealized") ||
            h.includes("open p&l") ||
            h.includes("open pnl") ||
            h.includes("last price") ||
            h.includes("mark price") ||
            h.includes("liq") ||
            h.includes("take profit") ||
            h.includes("stop loss") ||
            h.includes("market value") ||
            h.includes("margin")
        ));
    if (isOpenPositionsTable) {
      return {
        mode: null,
        fills: [],
        filledLegs: 0,
        openLegs: 0,
        remainingLegs: [],
        rowCount: rows.length,
        headers,
      };
    }

    const findIdx = (patterns, exclude = []) =>
      headers.findIndex(
        (h) =>
          patterns.some((p) => h.includes(p)) &&
          !exclude.some((ex) => h.includes(ex))
      );

    const pnlIdx = findIdx(["realized", "p&l", "pnl", "profit", "net p"], ["unrealized", "open"]);
    const symIdx = findIdx(["symbol", "ticker", "instrument", "contract"]);
    const sideIdx = findIdx(["side", "action", "dir"]);
    const filledQtyIdx = findIdx(["filled qty"]);
    const qtyIdx = filledQtyIdx >= 0 ? filledQtyIdx : findIdx(["qty", "quantity", "size", "units", "contracts"]);
    const avgFillIdx = findIdx(["avg fill price", "fill price", "avg price"]);
    const priceIdx = avgFillIdx >= 0 ? avgFillIdx : findIdx(["price"]);
    const feeIdx = findIdx(["commission", "fee"]);
    const timeIdx = findIdx(["update time", "closing time", "close time", "filled time", "time", "date"]);
    const statusIdx = findIdx(["status", "state"]);

    // Mode A: Direct P&L / History table (e.g. Paper Trading History)
    // Require a real timestamp column so open Positions tables are never scraped as closed fills.
    if (pnlIdx >= 0 && timeIdx >= 0) {
      const fills = [];
      for (const row of rows) {
        if (row.querySelector('button[title*="Close" i], button[aria-label*="Close" i], button[data-name*="close-position" i]')) {
          continue;
        }
        const cells = Array.from(row.querySelectorAll("td, [role='gridcell'], [role='cell']"));
        if (cells.length < 3) continue;
        const vals = cells.map(cleanText);
        if (statusIdx >= 0 && vals[statusIdx]) {
          const st = vals[statusIdx].toLowerCase();
          if (st.includes("cancel") || st.includes("reject") || st.includes("working") || st.includes("open")) {
            continue;
          }
        }
        const closedAt = (vals[timeIdx] || "").trim();
        if (!closedAt) continue;
        const pnl = parseNumber(vals[pnlIdx]);
        if (pnl === null || pnl === 0) continue;
        const symbol = symIdx >= 0 ? cleanSymbol(vals[symIdx]) : "";
        const qty = qtyIdx >= 0 ? vals[qtyIdx] : undefined;
        const fee = feeIdx >= 0 ? parseNumber(vals[feeIdx]) : undefined;
        const side = sideIdx >= 0 ? vals[sideIdx] : undefined;
        fills.push({
          symbol: symbol.slice(0, 24),
          pnl,
          fee: fee !== null && fee !== undefined ? Math.abs(fee) : undefined,
          qty,
          closedAt,
          side,
          captureMode: "dom",
        });
      }
      if (fills.length) {
        return {
          mode: "History",
          fills,
          filledLegs: fills.length,
          openLegs: 0,
          remainingLegs: [],
          rowCount: rows.length,
          headers,
        };
      }
    }

    // Mode B: Orders table (e.g. Tradovate "Orders" tab with Buy/Sell legs & Avg Fill Price)
    if (symIdx >= 0 && sideIdx >= 0 && priceIdx >= 0) {
      const dismissedSet = ctx?.dismissedSet || new Set();
      const carryLegs = Array.isArray(ctx?.carryLegs) ? ctx.carryLegs : [];
      const domLegs = [];
      const domKeySet = new Set();

      for (let idx = 0; idx < rows.length; idx++) {
        const cells = Array.from(rows[idx].querySelectorAll("td, [role='gridcell'], [role='cell']"));
        if (cells.length < 4) continue;
        const vals = cells.map(cleanText);

        const rawStatus = statusIdx >= 0 ? (vals[statusIdx] || "").toLowerCase() : "";
        const filledQtyVal = filledQtyIdx >= 0 ? parseNumber(vals[filledQtyIdx]) : null;
        const avgPriceVal = avgFillIdx >= 0 ? parseNumber(vals[avgFillIdx]) : parseNumber(vals[priceIdx]);

        // If Status text is visible, obey it strictly.
        // If Status column is hidden or scrolled off-screen (empty string),
        // treat the order as filled when Filled Qty > 0 and Avg Fill Price is populated.
        if (rawStatus) {
          if (!rawStatus.includes("fill")) continue;
        } else {
          if (filledQtyIdx >= 0 && (!filledQtyVal || filledQtyVal <= 0)) continue;
          if (avgPriceVal === null) continue;
        }

        const symbol = cleanSymbol(vals[symIdx] || "");
        const sideRaw = (vals[sideIdx] || "").toLowerCase();
        const side = sideRaw.includes("buy") || sideRaw.includes("long")
          ? "Buy"
          : sideRaw.includes("sell") || sideRaw.includes("short")
          ? "Sell"
          : "";
        const qty = Math.abs((filledQtyVal && filledQtyVal > 0 ? filledQtyVal : parseNumber(vals[qtyIdx])) || 1);
        const price = avgPriceVal;
        const timeStr = timeIdx >= 0 ? (vals[timeIdx] || "") : "";
        if (!symbol || !side || !qty || price === null) continue;

        const leg = {
          domIndex: idx,
          symbol,
          side,
          qty,
          price,
          timeStr,
          timeMs: parseTimeMs(timeStr),
        };
        leg.legKey = makeLegKey(leg);
        if (dismissedSet.has(leg.legKey)) continue;
        domKeySet.add(leg.legKey);
        domLegs.push(leg);
      }

      // Merge persisted open legs from prior sessions/rollovers not already in the DOM
      const now = Date.now();
      const mergedCarry = [];
      for (const cl of carryLegs) {
        if (!cl || !cl.legKey) continue;
        if (dismissedSet.has(cl.legKey) || domKeySet.has(cl.legKey)) continue;
        if (cl.savedAt && now - cl.savedAt > CARRY_TTL_MS) continue;
        mergedCarry.push({
          domIndex: 100000,
          symbol: cl.symbol,
          side: cl.side,
          qty: cl.qty,
          price: cl.price,
          timeStr: cl.timeStr || "",
          timeMs: cl.timeMs || 0,
          legKey: cl.legKey,
          fromCarry: true,
        });
      }

      const legs = [...mergedCarry, ...domLegs];

      if (!legs.length) {
        return {
          mode: "Orders",
          fills: [],
          filledLegs: 0,
          openLegs: 0,
          remainingLegs: [],
          rowCount: rows.length,
          headers,
        };
      }

      // TradingView Orders table is newest-first; sort oldest-first for FIFO matching
      legs.sort((a, b) => {
        if (a.timeMs && b.timeMs && a.timeMs !== b.timeMs) return a.timeMs - b.timeMs;
        if (Boolean(a.fromCarry) !== Boolean(b.fromCarry)) return a.fromCarry ? -1 : 1;
        return b.domIndex - a.domIndex;
      });

      const queues = new Map();
      const rawFills = [];

      for (const leg of legs) {
        if (!queues.has(leg.symbol)) queues.set(leg.symbol, []);
        const q = queues.get(leg.symbol);
        let remaining = leg.qty;
        const pv = getPointValue(leg.symbol);

        while (remaining > 0 && q.length > 0 && q[0].side !== leg.side) {
          const openLeg = q[0];
          const matchedQty = Math.min(remaining, openLeg.qty);
          const diff =
            openLeg.side === "Buy"
              ? leg.price - openLeg.price
              : openLeg.price - leg.price;
          const pnl = Math.round(diff * matchedQty * pv * 100) / 100;

          const openSec = openLeg.timeMs ? Math.floor(openLeg.timeMs / 1000) : (openLeg.timeStr || openLeg.price);
          const closeSec = leg.timeMs ? Math.floor(leg.timeMs / 1000) : (leg.timeStr || leg.price);
          rawFills.push({
            externalId: `dom:${leg.symbol}-${openSec}-${closeSec}-${openLeg.price}-${leg.price}-${matchedQty}`,
            symbol: leg.symbol,
            pnl,
            qty: matchedQty,
            closedAt: leg.timeMs || leg.timeStr || "",
            openMs: openLeg.timeMs || 0,
            closeMs: leg.timeMs || 0,
            side: openLeg.side === "Buy" ? "Long" : "Short",
          });

          openLeg.qty -= matchedQty;
          remaining -= matchedQty;
          if (openLeg.qty <= 1e-9) q.shift();
        }

        if (remaining > 1e-9) {
          q.push({
            symbol: leg.symbol,
            side: leg.side,
            qty: remaining,
            price: leg.price,
            timeStr: leg.timeStr,
            timeMs: leg.timeMs || 0,
            legKey: leg.legKey,
            savedAt: now,
          });
        }
      }

      // Merge multi-contract legs from the same trade (same symbol + side + same entry or exit within 2s)
      const groups = [];
      for (const f of rawFills) {
        const match = groups.find(
          (g) =>
            g[0].symbol === f.symbol &&
            g[0].side === f.side &&
            g.some(
              (m) =>
                (m.openMs && f.openMs && Math.abs(m.openMs - f.openMs) <= 2000) ||
                (m.closeMs && f.closeMs && Math.abs(m.closeMs - f.closeMs) <= 2000)
            )
        );
        if (match) match.push(f);
        else groups.push([f]);
      }

      const fills = groups.map((g) => {
        if (g.length === 1) {
          const f = g[0];
          return {
            externalId: f.externalId,
            symbol: f.symbol,
            pnl: f.pnl,
            qty: f.qty,
            closedAt: f.closedAt,
            closeMs: f.closeMs,
            side: f.side,
            captureMode: "dom",
          };
        }
        const latest = g.reduce((best, f) => (f.closeMs >= best.closeMs ? f : best), g[0]);
        const sumPnl = Math.round(g.reduce((acc, f) => acc + f.pnl, 0) * 100) / 100;
        const sumQty = g.reduce((acc, f) => acc + f.qty, 0);
        const ids = g.map((f) => f.externalId).sort().join("|");
        return {
          externalId: `grp-${ids}`,
          symbol: g[0].symbol,
          pnl: sumPnl,
          qty: sumQty,
          closedAt: latest.closedAt,
          closeMs: latest.closeMs,
          side: g[0].side,
          captureMode: "dom",
        };
      });

      let openLegs = 0;
      const remainingLegs = [];
      for (const q of queues.values()) {
        for (const item of q) {
          openLegs += item.qty;
          remainingLegs.push(item);
        }
      }

      return {
        mode: "Orders",
        fills,
        filledLegs: legs.length,
        openLegs: Math.round(openLegs * 100) / 100,
        remainingLegs,
        rowCount: rows.length,
        headers,
      };
    }

    return {
      mode: null,
      fills: [],
      filledLegs: 0,
      openLegs: 0,
      remainingLegs: [],
      rowCount: rows.length,
      headers,
    };
  }

  function scanTradingView() {
    const containers = Array.from(
      document.querySelectorAll(
        'table, [role="grid"], [role="table"]'
      )
    );

    let seedTable = null;
    for (const c of containers) {
      const { headerCells } = getHeaderAndRows(c);
      const hdr = headerCells.map((h) => cleanText(h).toLowerCase()).join("|");
      if (hdr.includes("symbol") && (hdr.includes("side") || hdr.includes("status") || hdr.includes("avg fill"))) {
        seedTable = c;
        break;
      }
    }

    const brokerPanel = findBrokerPanel(seedTable);
    const broker = detectBrokerName();
    const accountKey = detectBrokerAccountKey(broker, brokerPanel);
    const brokerFlat = detectBrokerFlatState(brokerPanel);
    const dismissedSet = new Set(
      Array.isArray(dismissedByAccount[accountKey]) ? dismissedByAccount[accountKey] : []
    );
    const carryLegs = Array.isArray(carryLegsByAccount[accountKey])
      ? carryLegsByAccount[accountKey]
      : [];

    const seen = new Set();
    const fills = [];
    const remainingLegs = [];
    let detectedMode = null;
    let filledLegs = 0;
    let rawOpenLegs = 0;
    let maxRows = 0;
    let sampleHeaders = "";

    for (const c of containers) {
      const res = extractFromTable(c, { dismissedSet, carryLegs });
      if (res.rowCount > maxRows) {
        maxRows = res.rowCount;
        if (res.headers.length) sampleHeaders = res.headers.slice(0, 6).join("|");
      }
      if (res.mode && !detectedMode) detectedMode = res.mode;
      filledLegs += res.filledLegs;
      rawOpenLegs += res.openLegs;
      if (res.remainingLegs && res.remainingLegs.length) {
        remainingLegs.push(...res.remainingLegs);
      }
      for (const f of res.fills) {
        const key = `${f.externalId || ""}|${f.symbol}|${f.pnl}|${f.closedAt}|${f.side || ""}`;
        if (!seen.has(key)) {
          seen.add(key);
          fills.push(f);
        }
      }
    }

    const isUnpaired = brokerFlat === true && rawOpenLegs > 0;
    const openLegs = isUnpaired ? 0 : Math.round(rawOpenLegs * 100) / 100;
    const unpairedLegs = isUnpaired ? Math.round(rawOpenLegs * 100) / 100 : 0;

    // Persist genuinely open legs across session rollovers/reloads;
    // clear persisted carry legs once matched or confirmed flat.
    if (detectedMode === "Orders") {
      if (!isUnpaired && remainingLegs.length > 0) {
        saveCarryLegs(accountKey, remainingLegs);
      } else if (remainingLegs.length === 0 || isUnpaired) {
        saveCarryLegs(accountKey, []);
      }
    }

    const legItems = remainingLegs.map((l) => ({
      legKey: l.legKey,
      symbol: l.symbol,
      side: l.side,
      qty: l.qty,
      price: l.price,
    }));

    return {
      broker,
      accountKey,
      brokerFlat,
      mode: detectedMode,
      filledLegs,
      openLegs,
      unpairedLegs,
      unpairedItems: isUnpaired ? legItems : [],
      openItems: !isUnpaired ? legItems : [],
      fills,
      debug: { tables: containers.length, maxRows, sampleHeaders },
    };
  }

  function rememberNetRecord(r) {
    if (!r || !r.symbol || !r.tsMs) return;
    const key = r.id ? `${r.kind}:${r.id}` : `${r.kind}:${r.symbol}:${r.side || ""}:${r.qty}:${r.price ?? r.pnl}:${Math.floor(r.tsMs / 1000)}`;
    if (netRecords.has(key)) netRecords.delete(key);
    netRecords.set(key, r);
    while (netRecords.size > MAX_NET_RECORDS) {
      const oldest = netRecords.keys().next().value;
      if (oldest === undefined) break;
      netRecords.delete(oldest);
    }
  }

  function buildNetworkFills() {
    if (!netRecords.size) return [];
    const directFills = [];
    const legs = [];

    for (const r of netRecords.values()) {
      if (r.kind === "fill" && typeof r.pnl === "number" && r.pnl !== 0) {
        directFills.push({
          externalId: r.id ? `net:${r.id}` : `net:${r.symbol}-${Math.floor(r.tsMs / 1000)}-${Math.round(r.pnl * 100)}`,
          symbol: r.symbol,
          pnl: r.pnl,
          fee: r.fee,
          qty: r.qty || 1,
          closedAt: r.tsMs,
          side: r.side,
          captureMode: "net",
        });
      } else if (r.kind === "leg" && r.side && typeof r.price === "number" && r.qty > 0) {
        legs.push({ ...r });
      }
    }

    if (!legs.length) return directFills;

    legs.sort((a, b) => a.tsMs - b.tsMs);
    const queues = new Map();
    const matched = [];

    for (const leg of legs) {
      if (!queues.has(leg.symbol)) queues.set(leg.symbol, []);
      const q = queues.get(leg.symbol);
      let remaining = leg.qty;
      const pv = getPointValue(leg.symbol);

      while (remaining > 0 && q.length > 0 && q[0].side !== leg.side) {
        const openLeg = q[0];
        const qty = Math.min(remaining, openLeg.qty);
        const diff = openLeg.side === "Buy" ? leg.price - openLeg.price : openLeg.price - leg.price;
        const pnl = Math.round(diff * qty * pv * 100) / 100;
        const openId = openLeg.orderId || openLeg.id || Math.floor(openLeg.tsMs / 1000);
        const closeId = leg.orderId || leg.id || Math.floor(leg.tsMs / 1000);

        matched.push({
          externalId: `net:${leg.symbol}-${openId}-${closeId}-${qty}`,
          symbol: leg.symbol,
          pnl,
          fee: leg.fee,
          qty,
          closedAt: leg.tsMs,
          side: openLeg.side === "Buy" ? "Long" : "Short",
          captureMode: "net",
        });

        openLeg.qty -= qty;
        remaining -= qty;
        if (openLeg.qty <= 1e-9) q.shift();
      }

      if (remaining > 1e-9) {
        q.push({ ...leg, qty: remaining });
      }
    }

    return [...directFills, ...matched];
  }

  function stripInternalFields(fills) {
    return fills.map((f) => ({
      externalId: f.externalId,
      symbol: f.symbol,
      pnl: f.pnl,
      fee: f.fee,
      qty: f.qty,
      closedAt: f.closedAt,
      side: f.side,
      captureMode: f.captureMode,
    }));
  }

  function sendSyncMessage(fills, manual) {
    return new Promise((resolve) => {
      if (!isContextValid()) {
        teardown();
        resolve({ ok: false, error: "Extension context invalidated" });
        return;
      }
      try {
        chrome.runtime
          .sendMessage({
            type: "WOT_SYNC_FILLS",
            source: SOURCE,
            fills: stripInternalFields(fills),
            manual: Boolean(manual),
          })
          .then((res) => resolve(res || { ok: false, error: "Empty response" }))
          .catch((e) => resolve({ ok: false, error: e?.message || "Sync failed" }));
      } catch {
        teardown();
        resolve({ ok: false, error: "Extension context invalidated" });
      }
    });
  }

  function onNetMessage(event) {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.__wotTvNet !== true || !Array.isArray(data.records)) return;
    lastNetActivityMs = Date.now();
    for (let i = 0; i < data.records.length; i++) {
      rememberNetRecord(data.records[i]);
    }
    scheduleScan();
  }

  function onVisibilityChange() {
    if (document.visibilityState === "visible") {
      scheduleScan();
    }
  }

  function teardown() {
    if (scanTimer) {
      clearTimeout(scanTimer);
      scanTimer = null;
    }
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    if (panelWaitTimer) {
      clearInterval(panelWaitTimer);
      panelWaitTimer = null;
    }
    try {
      observer.disconnect();
    } catch {
      // ignore
    }
    observedPanel = null;
    try {
      window.removeEventListener("message", onNetMessage);
      document.removeEventListener("visibilitychange", onVisibilityChange);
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
      if (!storageLoaded) await loadLegState();

      // Single active capture path: prefer fresh network fills to avoid DOM/net races
      const netActive = lastNetActivityMs > 0 && Date.now() - lastNetActivityMs < NET_FRESH_MS;
      const netFills = netActive ? buildNetworkFills() : [];

      let fillsToSend = [];
      if (netFills.length > 0) {
        fillsToSend = netFills;
      } else if (!netActive) {
        const scan = scanTradingView();
        const now = Date.now();
        // Wait for DOM fills to settle (3.5s or broker flat) so partial multi-contract fills don't mutate grp- IDs
        fillsToSend = scan.fills.filter((f) => {
          if (scan.brokerFlat === true) return true;
          if (!f.closeMs) return true;
          return now - f.closeMs >= SETTLE_MS;
        });
      }

      if (!fillsToSend.length) return;
      const digest = JSON.stringify(
        fillsToSend.slice(0, 60).map((f) => [f.externalId || "", f.symbol, f.pnl, f.closedAt])
      );
      if (digest === lastDigest) return;

      const res = await sendSyncMessage(fillsToSend, false);
      // Ack-gated: only advance lastDigest when background confirms persistence/sync
      if (res && res.ok) {
        lastDigest = digest;
      }
    } finally {
      scanInFlight = false;
    }
  }

  // Leading+trailing throttle: never starved by continuous live price ticks
  function scheduleScan() {
    if (!isContextValid()) {
      teardown();
      return;
    }
    if (scanTimer) return;
    const elapsed = Date.now() - lastScanRunMs;
    const delay = elapsed >= THROTTLE_MS ? 600 : THROTTLE_MS - elapsed;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      runAutoScan().catch(() => {});
    }, delay);
  }

  const observer = new MutationObserver(() => {
    scheduleScan();
  });

  function attachScopedObserver() {
    if (!isContextValid()) {
      teardown();
      return true;
    }
    const panel = document.querySelector(
      '[data-name="bottom-widgetbar-content"], [data-name*="account-manager"], [class*="accountManager"], [id*="bottom-area"]'
    );
    if (!panel) return false;
    if (observedPanel === panel) return true;
    try {
      observer.disconnect();
      observer.observe(panel, { childList: true, subtree: true });
      observedPanel = panel;
      return true;
    } catch {
      return false;
    }
  }

  // Scope observer strictly to broker panel; poll lightly until TradingView mounts it
  if (!attachScopedObserver()) {
    let waitTicks = 0;
    panelWaitTimer = setInterval(() => {
      waitTicks++;
      if (attachScopedObserver() || waitTicks >= 30) {
        clearInterval(panelWaitTimer);
        panelWaitTimer = null;
      }
    }, 2000);
  }

  // Lightweight visible-only heartbeat (20s) catches silent panel re-mounts or missed ticks
  heartbeatTimer = setInterval(() => {
    if (!isContextValid()) {
      teardown();
      return;
    }
    if (document.visibilityState !== "visible") return;
    if (!observedPanel || !document.contains(observedPanel)) {
      attachScopedObserver();
    }
    runAutoScan().catch(() => {});
  }, HEARTBEAT_MS);

  window.addEventListener("message", onNetMessage);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", teardown);

  loadLegState();

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg !== "object") return false;

    if (msg.type === "WOT_GET_TV_STATUS") {
      loadLegState()
        .then(() => {
          const scan = scanTradingView();
          const netFills = buildNetworkFills();
          const useNet = netFills.length > 0 && scan.fills.length === 0;
          const activeFills = useNet ? netFills : scan.fills;
          sendResponse({
            ok: true,
            source: SOURCE,
            captureMode: lastNetActivityMs > 0 ? "net" : "dom",
            broker: scan.broker,
            accountKey: scan.accountKey,
            brokerFlat: scan.brokerFlat,
            mode: useNet ? "Network" : scan.mode,
            filledLegs: scan.filledLegs,
            openLegs: scan.openLegs,
            openItems: scan.openItems,
            unpairedLegs: scan.unpairedLegs,
            unpairedItems: scan.unpairedItems,
            closedCount: activeFills.length,
            preview: activeFills.slice(0, 5),
            debug: scan.debug,
          });
        })
        .catch(() => sendResponse({ ok: false }));
      return true;
    }

    if (msg.type === "WOT_DISMISS_UNPAIRED") {
      const accountKey = msg.accountKey || detectBrokerAccountKey(detectBrokerName());
      const keys = Array.isArray(msg.legKeys) ? msg.legKeys : [];
      dismissLegKeys(accountKey, keys)
        .then(() => sendResponse({ ok: true }))
        .catch((e) => sendResponse({ ok: false, error: e?.message || "Dismiss failed" }));
      return true;
    }

    if (msg.type === "WOT_MANUAL_SCAN") {
      loadLegState()
        .then(async () => {
          const netFills = buildNetworkFills();
          const scan = scanTradingView();
          const fills = netFills.length > 0 ? netFills : scan.fills;
          if (!fills.length) {
            const hint =
              scan.unpairedLegs > 0
                ? `${scan.unpairedLegs} unpaired leg (missing entry) — dismiss or import CSV.`
                : scan.openLegs > 0
                ? `Open position (${scan.openLegs} ct) — syncs once closed.`
                : scan.mode === "Orders"
                ? "No closed trades in Orders yet."
                : "Open Orders (Filled) or History tab to sync.";
            sendResponse({ ok: false, severity: "warn", error: hint });
            return;
          }
          const res = await sendSyncMessage(fills, true);
          sendResponse(res);
        })
        .catch((e) => sendResponse({ ok: false, error: e?.message || "Sync failed" }));
      return true;
    }

    return false;
  });
})();
