(() => {
  if (window.__wotTvNetInstalled) return;
  window.__wotTvNetInstalled = true;

  // Strict pre-filters so market-data ticks, charts, telemetry, and static assets are never touched.
  const IGNORE_URL_RE =
    /(?:\.(?:js|css|png|jpg|jpeg|svg|gif|webp|woff2?|ico|wasm)(?:\?|$)|\/socket\.io|charting_library|\/quotes\b|\/history\?symbol=|\/marks\b|\/timescale|telemetry|analytics|snowplow|sentry|\/ping\b|\/heartbeat\b)/i;
  const BROKER_HTTP_RE =
    /(?:\/executions\b|\/orders\b|\/positions\b|\/order\/list|\/fill\/list|\/executionreport|\/account\/.*(?:order|exec|fill|trade)|tradovateapi\.com|topstep|projectx|paper[-_]?trading|\/broker\/)/i;
  const BROKER_WS_RE =
    /(?:tradovateapi\.com|\/broker|topstep|projectx)/i;

  const MAX_JSON_BYTES = 2 * 1024 * 1024;
  const MAX_SEEN = 300;
  const seenKeys = new Set();

  function rememberKey(key) {
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    if (seenKeys.size > MAX_SEEN) {
      const oldest = seenKeys.values().next().value;
      if (oldest !== undefined) seenKeys.delete(oldest);
    }
    return true;
  }

  function toUrlString(input) {
    try {
      if (typeof input === "string") return input;
      if (input && typeof input.url === "string") return input.url;
    } catch {
      // ignore
    }
    return "";
  }

  function shouldInspectHttp(url) {
    if (!url || IGNORE_URL_RE.test(url)) return false;
    return BROKER_HTTP_RE.test(url);
  }

  function shouldInspectWs(url) {
    if (!url || IGNORE_URL_RE.test(url)) return false;
    return BROKER_WS_RE.test(url);
  }

  function normSide(v) {
    if (v === 1 || v === "1") return "Buy";
    if (v === -1 || v === "-1" || v === 2 || v === "2") return "Sell";
    const s = String(v || "").trim().toLowerCase();
    if (!s) return "";
    if (s === "buy" || s === "b" || s === "long" || s === "bid") return "Buy";
    if (s === "sell" || s === "s" || s === "short" || s === "ask") return "Sell";
    return "";
  }

  function normTsMs(v) {
    if (typeof v === "number" && Number.isFinite(v) && v > 1e8) {
      return v < 1e12 ? Math.round(v * 1000) : Math.round(v);
    }
    if (typeof v === "string" && v.trim()) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 1e8) {
        return n < 1e12 ? Math.round(n * 1000) : Math.round(n);
      }
      const parsed = Date.parse(v);
      if (Number.isFinite(parsed) && parsed > 1e11) return parsed;
    }
    return 0;
  }

  function numOrNull(v) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number(v.replace(/[^0-9eE.+-]/g, ""));
      if (Number.isFinite(n)) return n;
    }
    return null;
  }

  function normalizeItem(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;

    // Require status to look filled if status field is present
    const rawStatus = String(
      obj.status ?? obj.ordStatus ?? obj.state ?? obj.orderStatus ?? ""
    ).toLowerCase();
    if (
      rawStatus &&
      !rawStatus.includes("fill") &&
      rawStatus !== "executed" &&
      rawStatus !== "closed" &&
      rawStatus !== "2"
    ) {
      return null;
    }

    const symRaw =
      obj.instrument ??
      obj.symbol ??
      obj.contractName ??
      obj.ticker ??
      obj.tradableInstrument ??
      "";
    const symbol = String(symRaw)
      .trim()
      .replace(/^.*:/, "")
      .replace(/[^A-Za-z0-9._/-]/g, "")
      .slice(0, 24);
    if (!symbol || !/[A-Z]/i.test(symbol)) return null;

    const tsMs = normTsMs(
      obj.time ??
        obj.timestamp ??
        obj.executionTime ??
        obj.updateTime ??
        obj.filledTime ??
        obj.closeTime ??
        obj.transactTime ??
        obj.date
    );
    if (!tsMs) return null;

    const idRaw =
      obj.executionId ??
      obj.execId ??
      obj.fillId ??
      obj.tradeId ??
      obj.orderId ??
      obj.id ??
      "";
    const id = idRaw !== "" && idRaw !== null && idRaw !== undefined ? String(idRaw).slice(0, 64) : "";
    const orderIdRaw = obj.orderId ?? obj.parentId ?? id;
    const orderId = orderIdRaw ? String(orderIdRaw).slice(0, 64) : "";

    const realizedPnl = numOrNull(
      obj.realizedPl ??
        obj.realizedPnL ??
        obj.realizedPnl ??
        obj.closedPnl ??
        obj.netProfit ??
        obj.profitLoss
    );
    const fee = numOrNull(obj.commission ?? obj.fee ?? obj.fees);
    const side = normSide(obj.side ?? obj.action ?? obj.dir ?? obj.direction);
    const qty = numOrNull(
      obj.filledQty ?? obj.qty ?? obj.quantity ?? obj.lastQty ?? obj.size ?? obj.contracts
    );
    const price = numOrNull(
      obj.avgPrice ?? obj.avgFillPrice ?? obj.fillPrice ?? obj.price ?? obj.lastPx
    );

    // Must be either a direct realized PnL record OR a filled execution leg (side + price + qty)
    if (realizedPnl !== null) {
      if (realizedPnl === 0) return null;
      return {
        kind: "fill",
        id,
        orderId,
        symbol,
        side: side || undefined,
        qty: qty !== null && qty > 0 ? Math.abs(qty) : 1,
        pnl: Math.round(realizedPnl * 100) / 100,
        fee: fee !== null ? Math.abs(Math.round(fee * 100) / 100) : undefined,
        tsMs,
      };
    }

    if (!side || price === null || qty === null || qty <= 0) return null;
    // Skip records that look like open working orders without an execution/fill signal
    if (!rawStatus && obj.avgPrice === undefined && obj.avgFillPrice === undefined && obj.fillPrice === undefined && obj.executionId === undefined && obj.execId === undefined) {
      return null;
    }

    return {
      kind: "leg",
      id: id || `${symbol}|${side}|${qty}|${price}|${Math.floor(tsMs / 1000)}`,
      orderId,
      symbol,
      side,
      qty: Math.abs(qty),
      price,
      fee: fee !== null ? Math.abs(Math.round(fee * 100) / 100) : undefined,
      tsMs,
    };
  }

  function collectRecords(payload, out, depth) {
    if (!payload || depth > 4 || out.length >= 200) return;
    if (Array.isArray(payload)) {
      for (let i = 0; i < payload.length && out.length < 200; i++) {
        const rec = normalizeItem(payload[i]);
        if (rec) out.push(rec);
        else if (payload[i] && typeof payload[i] === "object") {
          collectRecords(payload[i], out, depth + 1);
        }
      }
      return;
    }
    if (typeof payload === "object") {
      const rec = normalizeItem(payload);
      if (rec) {
        out.push(rec);
        return;
      }
      const keys = ["d", "data", "executions", "orders", "fills", "items", "result", "e"];
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (payload[k] && typeof payload[k] === "object") {
          collectRecords(payload[k], out, depth + 1);
        }
      }
    }
  }

  function emitPayload(payload, url) {
    try {
      const extracted = [];
      collectRecords(payload, extracted, 0);
      if (!extracted.length) return;

      const fresh = [];
      for (let i = 0; i < extracted.length; i++) {
        const r = extracted[i];
        const key = `${r.kind}|${r.id}|${r.symbol}|${r.qty}|${r.price ?? r.pnl}|${Math.floor(r.tsMs / 1000)}`;
        if (rememberKey(key)) fresh.push(r);
      }
      if (!fresh.length) return;

      window.postMessage(
        {
          __wotTvNet: true,
          url: String(url || "").slice(0, 160),
          ts: Date.now(),
          records: fresh,
        },
        window.location.origin
      );
    } catch {
      // Never disrupt host page
    }
  }

  // 1. Passive fetch wrapper (zero delay, returns original promise untouched)
  if (typeof window.fetch === "function") {
    const origFetch = window.fetch;
    window.fetch = function wotFetch(input, init) {
      const url = toUrlString(input);
      const p = origFetch.apply(this, arguments);
      if (shouldInspectHttp(url)) {
        p.then((res) => {
          try {
            if (!res || !res.ok) return;
            const ct = (res.headers && res.headers.get("content-type")) || "";
            if (!ct.toLowerCase().includes("json")) return;
            const cl = Number((res.headers && res.headers.get("content-length")) || 0);
            if (cl > MAX_JSON_BYTES) return;
            res
              .clone()
              .json()
              .then((data) => emitPayload(data, url))
              .catch(() => {});
          } catch {
            // ignore
          }
        }).catch(() => {});
      }
      return p;
    };
  }

  // 2. Passive XHR wrapper (WeakMap avoids leaking references on XHR instances)
  if (typeof window.XMLHttpRequest === "function") {
    const xhrUrls = new WeakMap();
    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function wotOpen(method, url) {
      try {
        const u = toUrlString(url);
        if (shouldInspectHttp(u)) xhrUrls.set(this, u);
        else xhrUrls.delete(this);
      } catch {
        // ignore
      }
      return origOpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function wotSend() {
      try {
        const u = xhrUrls.get(this);
        if (u) {
          this.addEventListener(
            "load",
            function onLoad() {
              try {
                if (this.status < 200 || this.status >= 300) return;
                if (this.responseType === "json" && this.response) {
                  emitPayload(this.response, u);
                  return;
                }
                if (
                  (!this.responseType || this.responseType === "text") &&
                  typeof this.responseText === "string" &&
                  this.responseText.length > 2 &&
                  this.responseText.length <= MAX_JSON_BYTES
                ) {
                  const trimmed = this.responseText.trimStart();
                  if (trimmed[0] === "{" || trimmed[0] === "[") {
                    emitPayload(JSON.parse(trimmed), u);
                  }
                }
              } catch {
                // ignore
              }
            },
            { once: true }
          );
        }
      } catch {
        // ignore
      }
      return origSend.apply(this, arguments);
    };
  }

  // 3. Broker-only WebSocket tap (explicitly skips TradingView market-data sockets)
  if (typeof window.WebSocket === "function") {
    const OrigWS = window.WebSocket;
    function WotWebSocket(url, protocols) {
      const ws =
        protocols !== undefined ? new OrigWS(url, protocols) : new OrigWS(url);
      try {
        const u = toUrlString(url);
        if (shouldInspectWs(u)) {
          ws.addEventListener("message", (ev) => {
            try {
              if (typeof ev.data !== "string" || ev.data.length > MAX_JSON_BYTES) return;
              // Handle SockJS/Tradovate "a[...]" frames and plain JSON frames
              let raw = ev.data;
              if (raw.startsWith("a[")) {
                const frames = JSON.parse(raw.slice(1));
                if (Array.isArray(frames)) {
                  for (let i = 0; i < frames.length; i++) {
                    const f = frames[i];
                    if (typeof f === "string" && (f[0] === "{" || f[0] === "[")) {
                      emitPayload(JSON.parse(f), u);
                    } else if (f && typeof f === "object") {
                      emitPayload(f, u);
                    }
                  }
                }
                return;
              }
              if (raw[0] === "{" || raw[0] === "[") {
                emitPayload(JSON.parse(raw), u);
              }
            } catch {
              // ignore
            }
          });
        }
      } catch {
        // ignore
      }
      return ws;
    }
    WotWebSocket.prototype = OrigWS.prototype;
    Object.setPrototypeOf(WotWebSocket, OrigWS);
    window.WebSocket = WotWebSocket;
  }
})();
