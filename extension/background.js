const DEFAULT_API_BASE = "https://walloftrade.com";
const ALARM_NAME = "wot_outbox_retry";
const MAX_OUTBOX = 300;
const MAX_SEEN = 800;
const MAX_RETRY_ATTEMPTS = 12;
const MAX_OUTBOX_AGE_MS = 24 * 3600 * 1000;
const CHUNK_SIZE = 100;

let activeFlushPromise = null;

async function getConfig() {
  const data = await chrome.storage.local.get([
    "apiBase",
    "syncKey",
    "tvAccountId",
    "vestAccountId",
    "autoSync",
    "seenHashes",
    "syncOutbox",
    "lastSync",
  ]);
  return {
    apiBase: (data.apiBase || DEFAULT_API_BASE).replace(/\/+$/, ""),
    syncKey: data.syncKey || "",
    tvAccountId: data.tvAccountId || "",
    vestAccountId: data.vestAccountId || "",
    autoSync: data.autoSync !== false,
    seenHashes: Array.isArray(data.seenHashes) ? data.seenHashes : [],
    syncOutbox: Array.isArray(data.syncOutbox) ? data.syncOutbox : [],
    lastSync: data.lastSync || null,
  };
}

function normalizeClosedSec(closedAt) {
  if (typeof closedAt === "number" && Number.isFinite(closedAt) && closedAt > 1e8) {
    return closedAt < 1e12 ? Math.floor(closedAt) : Math.floor(closedAt / 1000);
  }
  if (typeof closedAt === "string" && closedAt.trim()) {
    const parsed = Date.parse(closedAt);
    if (Number.isFinite(parsed)) return Math.floor(parsed / 1000);
    return closedAt.trim();
  }
  return "";
}

function fillFingerprint(accountId, source, f) {
  const extId = String(f.externalId || "").trim();
  if (extId.startsWith("net:")) {
    return `${accountId}|${source}|${extId}`;
  }
  return [
    accountId,
    source,
    extId,
    String(f.symbol || "").trim().toUpperCase(),
    String(Math.round(Number(f.pnl || 0) * 100)),
    String(normalizeClosedSec(f.closedAt)),
    String(f.side || "").trim().toLowerCase(),
  ].join("|");
}

async function setBadge(text, color) {
  try {
    await chrome.action.setBadgeText({ text });
    if (color) await chrome.action.setBadgeBackgroundColor({ color });
    if (text) {
      setTimeout(() => {
        chrome.action.setBadgeText({ text: "" }).catch(() => {});
      }, 8000);
    }
  } catch {
    // ignore badge errors
  }
}

async function scheduleRetryAlarm(hasPending) {
  try {
    if (!chrome.alarms) return;
    if (hasPending) {
      await chrome.alarms.create(ALARM_NAME, { delayInMinutes: 1 });
    } else {
      await chrome.alarms.clear(ALARM_NAME);
    }
  } catch {
    // ignore alarm errors
  }
}

async function extFetch(path, method, body, syncKeyOverride, apiBaseOverride) {
  const cfg = await getConfig();
  const key = (syncKeyOverride ?? cfg.syncKey).trim();
  const base = (apiBaseOverride ?? cfg.apiBase).replace(/\/+$/, "");
  if (!key) return { ok: false, status: 401, retryable: false, error: "Enter your WallOfTrade Sync Key first." };

  const init = {
    method: method || "GET",
    headers: {
      Authorization: `Bearer ${key}`,
    },
  };
  if (body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${base}${path}`, init);
  } catch (e) {
    return {
      ok: false,
      status: 0,
      retryable: true,
      error: e?.message || "Network error",
    };
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    const retryable = res.status === 408 || res.status === 429 || res.status >= 500;
    return {
      ok: false,
      status: res.status,
      retryable,
      error: data.error || `HTTP ${res.status}`,
    };
  }
  return { ...data, status: res.status };
}

function backoffMs(attempts) {
  return Math.min(5 * 60 * 1000, 30 * 1000 * Math.pow(2, Math.max(0, attempts - 1)));
}

async function enqueueFills(source, fills, manual) {
  const cfg = await getConfig();
  if (!cfg.syncKey) {
    return { ok: false, error: "Sync Key not configured." };
  }
  if (!manual && !cfg.autoSync) {
    return { ok: true, skippedAll: true, inserted: 0, skipped: 0 };
  }

  const accountId =
    source === "vest_markets" ? cfg.vestAccountId : cfg.tvAccountId;

  if (!accountId) {
    if (!manual) {
      return { ok: true, skippedAll: true, inserted: 0, skipped: 0 };
    }
    return {
      ok: false,
      error:
        source === "vest_markets"
          ? "Select a Vest Markets account in the extension popup first."
          : "Select a TradingView account in the extension popup first.",
    };
  }

  const seenSet = new Set(cfg.seenHashes);
  const outbox = cfg.syncOutbox.slice();
  const outboxFpSet = new Set(outbox.map((item) => item.fp));
  const tzOffsetMins = -new Date().getTimezoneOffset();
  const now = Date.now();

  let added = 0;
  for (const f of fills.slice(0, 200)) {
    if (!f || typeof f !== "object") continue;
    const fp = fillFingerprint(accountId, source, f);
    if (!manual && seenSet.has(fp)) continue;
    if (outboxFpSet.has(fp)) {
      // If manual retry requested, reset backoff so it flushes immediately
      if (manual) {
        const existing = outbox.find((it) => it.fp === fp);
        if (existing) existing.nextRetryAt = 0;
      }
      continue;
    }
    outbox.push({
      fp,
      accountId,
      source,
      tzOffsetMins,
      fill: f,
      queuedAt: now,
      attempts: 0,
      nextRetryAt: 0,
    });
    outboxFpSet.add(fp);
    added++;
  }

  if (!added && !manual) {
    // Still flush if there are ready items already waiting in outbox
    const hasReady = outbox.some((it) => (it.nextRetryAt || 0) <= now);
    if (!hasReady) {
      return { ok: true, inserted: 0, skipped: fills.length, cached: true };
    }
  }

  const trimmedOutbox = outbox.slice(-MAX_OUTBOX);
  await chrome.storage.local.set({ syncOutbox: trimmedOutbox });
  return flushOutbox(manual);
}

async function flushOutbox(forceAll) {
  if (activeFlushPromise) {
    return activeFlushPromise;
  }
  activeFlushPromise = runFlush(Boolean(forceAll)).finally(() => {
    activeFlushPromise = null;
  });
  return activeFlushPromise;
}

async function runFlush(forceAll) {
  const cfg = await getConfig();
  if (!cfg.syncKey) {
    await scheduleRetryAlarm(false);
    return { ok: false, error: "Sync Key not configured." };
  }

  const now = Date.now();
  // Drop expired / max-retry items so storage stays bounded
  let outbox = cfg.syncOutbox.filter(
    (it) =>
      it &&
      it.accountId &&
      it.fill &&
      now - (it.queuedAt || now) <= MAX_OUTBOX_AGE_MS &&
      (it.attempts || 0) < MAX_RETRY_ATTEMPTS
  );

  if (!outbox.length) {
    if (cfg.syncOutbox.length) {
      await chrome.storage.local.set({ syncOutbox: [] });
    }
    await scheduleRetryAlarm(false);
    return { ok: true, inserted: 0, skipped: 0, pending: 0 };
  }

  const ready = outbox.filter((it) => forceAll || (it.nextRetryAt || 0) <= now);
  if (!ready.length) {
    await scheduleRetryAlarm(true);
    return { ok: true, inserted: 0, skipped: 0, pending: outbox.length };
  }

  // Group ready items by (accountId, source, tzOffsetMins)
  const groups = new Map();
  for (const item of ready) {
    const gk = `${item.accountId}|${item.source}|${item.tzOffsetMins ?? 0}`;
    if (!groups.has(gk)) groups.set(gk, []);
    groups.get(gk).push(item);
  }

  const seenSet = new Set(cfg.seenHashes);
  const doneFps = new Set();
  const dropFps = new Set();
  const retryUpdates = new Map();

  let totalInserted = 0;
  let totalSkipped = 0;
  let latestDate = null;
  let lastSource = ready[0].source;
  let lastError = null;

  for (const items of groups.values()) {
    for (let i = 0; i < items.length; i += CHUNK_SIZE) {
      const chunk = items.slice(i, i + CHUNK_SIZE);
      const first = chunk[0];
      lastSource = first.source;

      const data = await extFetch("/api/ext/fills", "POST", {
        accountId: first.accountId,
        source: first.source,
        tzOffsetMins: first.tzOffsetMins,
        fills: chunk.map((c) => c.fill),
      });

      if (data && data.ok) {
        totalInserted += data.inserted || 0;
        totalSkipped += data.skipped || 0;
        if (data.latestDate && (!latestDate || data.latestDate > latestDate)) {
          latestDate = data.latestDate;
        }
        for (const c of chunk) {
          doneFps.add(c.fp);
          seenSet.add(c.fp);
        }
      } else {
        lastError = data?.error || "Sync failed";
        if (data && data.retryable === false && data.status !== 401) {
          // Permanent 4xx validation error (e.g. deleted account / bad payload): drop so it never loops
          for (const c of chunk) dropFps.add(c.fp);
        } else {
          // Transient error or 401: keep queued with exponential backoff
          const failNow = Date.now();
          for (const c of chunk) {
            const nextAttempts = (c.attempts || 0) + 1;
            retryUpdates.set(c.fp, {
              attempts: nextAttempts,
              nextRetryAt: failNow + backoffMs(nextAttempts),
            });
          }
        }
      }
    }
  }

  // Re-read latest storage before writing so items enqueued mid-flight are never overwritten
  const latestData = await chrome.storage.local.get(["syncOutbox", "seenHashes"]);
  const latestOutbox = Array.isArray(latestData.syncOutbox) ? latestData.syncOutbox : outbox;
  if (Array.isArray(latestData.seenHashes)) {
    for (const h of latestData.seenHashes) seenSet.add(h);
  }

  const nextOutbox = [];
  const nextFpSeen = new Set();
  for (const item of latestOutbox) {
    if (!item || !item.fp || nextFpSeen.has(item.fp)) continue;
    if (doneFps.has(item.fp) || dropFps.has(item.fp)) continue;
    if (now - (item.queuedAt || now) > MAX_OUTBOX_AGE_MS) continue;
    const upd = retryUpdates.get(item.fp);
    if (upd) {
      if (upd.attempts < MAX_RETRY_ATTEMPTS) {
        nextOutbox.push({ ...item, ...upd });
        nextFpSeen.add(item.fp);
      }
    } else {
      nextOutbox.push(item);
      nextFpSeen.add(item.fp);
    }
  }

  const nextSeen = Array.from(seenSet).slice(-MAX_SEEN);
  const nowTs = Date.now();
  const ok = !lastError || doneFps.size > 0;
  const lastSync = ok
    ? {
        ts: nowTs,
        source: lastSource,
        ok: true,
        inserted: totalInserted,
        skipped: totalSkipped,
        pending: nextOutbox.length,
        latestDate,
      }
    : {
        ts: nowTs,
        source: lastSource,
        ok: false,
        pending: nextOutbox.length,
        error: lastError,
      };

  await chrome.storage.local.set({
    syncOutbox: nextOutbox.slice(-MAX_OUTBOX),
    seenHashes: nextSeen,
    lastSync,
  });

  await scheduleRetryAlarm(nextOutbox.length > 0);

  if (totalInserted > 0) {
    await setBadge(`+${totalInserted}`, "#10b981");
  } else if (lastError) {
    await setBadge("!", "#dc2626");
  }

  if (!ok) {
    return { ok: false, error: lastError, pending: nextOutbox.length };
  }
  return { ok: true, ...lastSync };
}

if (chrome.alarms && chrome.alarms.onAlarm) {
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm && alarm.name === ALARM_NAME) {
      flushOutbox(false).catch(() => {});
    }
  });
}

if (chrome.runtime && chrome.runtime.onStartup) {
  chrome.runtime.onStartup.addListener(() => {
    flushOutbox(false).catch(() => {});
  });
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== "object") return false;

  if (msg.type === "WOT_FETCH_ACCOUNTS") {
    extFetch("/api/ext/accounts", "GET", undefined, msg.syncKey, msg.apiBase)
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: e?.message || "Network error" }));
    return true;
  }

  if (msg.type === "WOT_GET_SESSION") {
    extFetch("/api/ext/session", "GET")
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: e?.message || "Network error" }));
    return true;
  }

  if (msg.type === "WOT_START_SESSION") {
    extFetch("/api/ext/session/start", "POST", msg.payload || {})
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: e?.message || "Start failed" }));
    return true;
  }

  if (msg.type === "WOT_UPDATE_SESSION_MOODS") {
    extFetch("/api/ext/session/mood", "POST", msg.payload || {})
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: e?.message || "Update failed" }));
    return true;
  }

  if (msg.type === "WOT_STOP_SESSION") {
    extFetch("/api/ext/session/stop", "POST", msg.payload || {})
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: e?.message || "Stop failed" }));
    return true;
  }

  if (msg.type === "WOT_SYNC_FILLS") {
    const fills = Array.isArray(msg.fills) ? msg.fills : [];
    enqueueFills(msg.source || "tradingview", fills, Boolean(msg.manual))
      .then(sendResponse)
      .catch((e) => sendResponse({ ok: false, error: e?.message || "Sync failed" }));
    return true;
  }

  return false;
});
