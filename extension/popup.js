const syncKeyInput = document.getElementById("syncKeyInput");
const btnConnect = document.getElementById("btnConnect");
const btnToggleKey = document.getElementById("btnToggleKey");
const keyDrawer = document.getElementById("keyDrawer");
const handleBadge = document.getElementById("handleBadge");
const sessionCard = document.getElementById("sessionCard");
const tvChip = document.getElementById("tvChip");
const syncTitle = document.getElementById("syncTitle");
const tvSelect = document.getElementById("tvAccountSelect");
const vestSelect = document.getElementById("vestAccountSelect");
const fillsMini = document.getElementById("fillsMini");
const btnAutoSync = document.getElementById("btnAutoSync");
const btnSyncNow = document.getElementById("btnSyncNow");
const footStatus = document.getElementById("footStatus");

const MOODS = [
  { id: "focused", em: "🎯", title: "Focused" },
  { id: "calm", em: "😌", title: "Calm" },
  { id: "anxious", em: "😬", title: "Anxious" },
  { id: "tilted", em: "😤", title: "Tilted" },
];

let isLinked = false;
let autoSync = true;
let selectedMood = "focused";
let activeSession = null;
let timerInterval = null;
let sessionBusy = false;

function pad2(n) {
  return String(n).padStart(2, "0");
}

function fmtUtc5Hhmm(ts) {
  const d = new Date((ts || Date.now()) - 5 * 3600 * 1000);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

function nowUtc5Hhmm() {
  return fmtUtc5Hhmm(Date.now());
}

function fmtUsd(val) {
  const n = Number(val || 0);
  const sign = n > 0 ? "+" : n < 0 ? "-" : "";
  return `${sign}$${Math.abs(n).toFixed(2)}`;
}

function fmtTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}:${pad2(s % 60)}`;
}

function setFoot(msg, kind) {
  footStatus.className = "foot-status mono" + (kind ? " " + kind : "");
  footStatus.innerHTML = `<span>${msg}</span><span>UTC-5</span>`;
}

function renderAutoSync() {
  btnAutoSync.textContent = autoSync ? "Auto: ON" : "Auto: OFF";
  btnAutoSync.className = "pill mono" + (autoSync ? " on" : "");
}

function populateAccountSelect(selectEl, accounts, selectedId, offLabel) {
  selectEl.innerHTML = "";
  const offOpt = document.createElement("option");
  offOpt.value = "";
  offOpt.textContent = offLabel;
  if (!selectedId) offOpt.selected = true;
  selectEl.appendChild(offOpt);

  for (const a of accounts) {
    const opt = document.createElement("option");
    opt.value = a.id;
    opt.textContent = `${a.firm} · ${a.label} (${a.stage})`;
    if (a.id === selectedId) opt.selected = true;
    selectEl.appendChild(opt);
  }
}

function isVestUrl(url) {
  return Boolean(url && (url.includes("vestmarkets.com") || url.includes("vest.exchange")));
}

function renderSessionCard() {
  const isLive = Boolean(activeSession && activeSession.id);
  const elapsedSec = isLive ? Math.floor((Date.now() - activeSession.startedTs) / 1000) : 0;

  const moodHtml = MOODS.map(
    (m) =>
      `<button type="button" class="mood-btn ${selectedMood === m.id ? "sel" : ""}" data-mood="${m.id}" title="${m.title}">${m.em}</button>`
  ).join("");

  if (!isLive) {
    sessionCard.className = "card";
    sessionCard.innerHTML = `
      <div class="card-top">
        <span class="sec-lbl mono">SESSION</span>
        <span class="mono" style="font-size:10px;color:var(--muted);">${isLinked ? "Synced with web" : "Link key"}</span>
      </div>
      <div class="mood-bar">${moodHtml}</div>
      <button type="button" id="btnStartSession" class="btn green" ${!isLinked || sessionBusy ? "disabled" : ""}>
        ${sessionBusy ? "Starting…" : "▶ Start Session"}
      </button>
    `;
  } else {
    sessionCard.className = "card live";
    sessionCard.innerHTML = `
      <div class="card-top">
        <span class="sec-lbl mono"><span class="live-dot"></span>LIVE SESSION</span>
        <span class="mono" style="font-size:10px;color:#a1a1aa;">Started ${activeSession.startUtc5}</span>
      </div>
      <div class="timer-row mono">
        <span class="timer" id="liveTimer">${fmtTimer(elapsedSec)}</span>
        <span class="start-meta">Live on web</span>
      </div>
      <div class="mood-bar">${moodHtml}</div>
      <div class="btn-row">
        <button type="button" id="btnLogMood" class="btn ghost-dark" ${sessionBusy ? "disabled" : ""}>+ Log Mood</button>
        <button type="button" id="btnStopSession" class="btn red" ${sessionBusy ? "disabled" : ""}>
          ${sessionBusy ? "Stopping…" : "■ Stop & Sync"}
        </button>
      </div>
    `;
  }

  sessionCard.querySelectorAll("[data-mood]").forEach((el) => {
    el.addEventListener("click", () => {
      selectedMood = el.getAttribute("data-mood") || "focused";
      renderSessionCard();
    });
  });

  const btnStart = document.getElementById("btnStartSession");
  if (btnStart) btnStart.addEventListener("click", handleStartSession);

  const btnLog = document.getElementById("btnLogMood");
  if (btnLog) btnLog.addEventListener("click", handleLogMood);

  const btnStop = document.getElementById("btnStopSession");
  if (btnStop) btnStop.addEventListener("click", handleStopSession);
}

function startTimerLoop() {
  clearInterval(timerInterval);
  if (!activeSession || !activeSession.id) return;
  timerInterval = setInterval(() => {
    const el = document.getElementById("liveTimer");
    if (el && activeSession) {
      el.textContent = fmtTimer((Date.now() - activeSession.startedTs) / 1000);
    }
  }, 1000);
}

async function loadActiveSession() {
  const res = await chrome.runtime.sendMessage({ type: "WOT_GET_SESSION" });
  if (res && res.ok) {
    activeSession = res.session || null;
    renderSessionCard();
    startTimerLoop();
  }
}

async function handleStartSession() {
  sessionBusy = true;
  renderSessionCard();
  try {
    const res = await chrome.runtime.sendMessage({
      type: "WOT_START_SESSION",
      payload: { startMood: selectedMood },
    });
    if (!res || !res.ok) {
      setFoot(res?.error || "Could not start session.", "err");
      return;
    }
    activeSession = res.session;
    startTimerLoop();
    setFoot("● Session started on web", "ok");
  } catch (e) {
    setFoot(e?.message || "Start failed.", "err");
  } finally {
    sessionBusy = false;
    renderSessionCard();
  }
}

async function handleLogMood() {
  if (!activeSession || !activeSession.id) return;
  sessionBusy = true;
  renderSessionCard();
  try {
    const moodLog = Array.isArray(activeSession.moodLog) ? activeSession.moodLog.slice() : [];
    moodLog.push({ t: nowUtc5Hhmm(), mood: selectedMood });
    const res = await chrome.runtime.sendMessage({
      type: "WOT_UPDATE_SESSION_MOODS",
      payload: { sessionId: activeSession.id, moodLog },
    });
    if (!res || !res.ok) {
      setFoot(res?.error || "Failed to log mood.", "err");
      return;
    }
    activeSession.moodLog = res.moodLog || moodLog;
    setFoot(`✓ Logged ${selectedMood}`, "ok");
  } catch (e) {
    setFoot(e?.message || "Mood log failed.", "err");
  } finally {
    sessionBusy = false;
    renderSessionCard();
  }
}

async function handleStopSession() {
  if (!activeSession || !activeSession.id) return;
  sessionBusy = true;
  renderSessionCard();
  try {
    const res = await chrome.runtime.sendMessage({
      type: "WOT_STOP_SESSION",
      payload: {
        sessionId: activeSession.id,
        endMood: selectedMood,
        moodLog: activeSession.moodLog || [],
      },
    });
    if (!res || !res.ok) {
      setFoot(res?.error || "Failed to stop session.", "err");
      return;
    }
    activeSession = null;
    clearInterval(timerInterval);
    const syncRes = await runManualTvSync(true);
    if (syncRes && syncRes.ok) {
      setFoot(`✓ Stopped & synced (+${syncRes.inserted || 0} new)`, "ok");
    } else {
      setFoot("✓ Session stopped & saved.", "ok");
    }
  } catch (e) {
    setFoot(e?.message || "Stop failed.", "err");
  } finally {
    sessionBusy = false;
    renderSessionCard();
  }
}

async function inspectActiveTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id && isVestUrl(tab.url)) {
      if (syncTitle) syncTitle.textContent = "VEST MARKETS SYNC";
      if (!vestSelect.value) {
        tvChip.className = "tv-chip mono";
        tvChip.textContent = "○ Vest sync off";
        fillsMini.style.display = "none";
        return;
      }
      const res = await chrome.tabs.sendMessage(tab.id, { type: "WOT_GET_VEST_STATUS" });
      if (!res || !res.ok) {
        tvChip.className = "tv-chip mono";
        tvChip.textContent = "○ Refresh Vest tab";
        fillsMini.style.display = "none";
        return;
      }
      if (res.closedCount > 0) {
        tvChip.className = "tv-chip live mono";
        tvChip.textContent = `● Vest (${res.closedCount})`;
        fillsMini.innerHTML = (res.preview || [])
          .slice(0, 3)
          .map((t) => {
            const cls = t.pnl >= 0 ? "pos" : "neg";
            return (
              `<div class="fill-row">` +
              `<span>${t.symbol || "TRADE"}${t.side ? " · " + t.side : ""}</span>` +
              `<span class="${cls}">${fmtUsd(t.pnl)}</span>` +
              `</div>`
            );
          })
          .join("");
        fillsMini.style.display = "flex";
      } else {
        tvChip.className = "tv-chip mono";
        tvChip.textContent = "○ Vest History (0)";
        fillsMini.style.display = "none";
      }
      return;
    }

    if (syncTitle) syncTitle.textContent = "TRADINGVIEW SYNC";
    if (!tab || !tab.id || !tab.url || !tab.url.includes("tradingview.com")) {
      tvChip.className = "tv-chip mono";
      tvChip.textContent = "○ Open TV or Vest";
      fillsMini.style.display = "none";
      return;
    }

    const res = await chrome.tabs.sendMessage(tab.id, { type: "WOT_GET_TV_STATUS" });
    if (!res || !res.ok) {
      tvChip.className = "tv-chip mono";
      tvChip.textContent = "○ Refresh TV tab";
      fillsMini.style.display = "none";
      return;
    }

    const label = res.mode ? `${res.broker} · ${res.mode}` : res.broker;
    if (res.closedCount > 0) {
      tvChip.className = "tv-chip live mono";
      tvChip.textContent = `● ${label} (${res.closedCount})`;
      fillsMini.innerHTML = (res.preview || [])
        .slice(0, 3)
        .map((t) => {
          const cls = t.pnl >= 0 ? "pos" : "neg";
          return (
            `<div class="fill-row">` +
            `<span>${t.symbol || "TRADE"} · ${t.side || ""} (${t.qty || 1})</span>` +
            `<span class="${cls}">${fmtUsd(t.pnl)}</span>` +
            `</div>`
          );
        })
        .join("");
      fillsMini.style.display = "flex";
    } else if (res.unpairedLegs > 0) {
      tvChip.className = "tv-chip warn mono";
      tvChip.textContent = `● ${res.unpairedLegs} unpaired leg${res.unpairedLegs === 1 ? "" : "s"}`;
      const items = Array.isArray(res.unpairedItems) ? res.unpairedItems : [];
      const summary = items
        .slice(0, 2)
        .map((it) => `${it.symbol} ${it.side} (${it.qty}) @ ${it.price}`)
        .join(", ");
      fillsMini.innerHTML =
        `<div class="fill-row warn">` +
        `<span>${summary || "Missing entry leg"}</span>` +
        `<button type="button" id="btnDismissUnpaired" class="mini-btn mono">Dismiss</button>` +
        `</div>`;
      fillsMini.style.display = "flex";
      const btnDismiss = document.getElementById("btnDismissUnpaired");
      if (btnDismiss) {
        btnDismiss.addEventListener("click", async () => {
          btnDismiss.disabled = true;
          const legKeys = items.map((it) => it.legKey).filter(Boolean);
          await chrome.tabs.sendMessage(tab.id, {
            type: "WOT_DISMISS_UNPAIRED",
            accountKey: res.accountKey,
            legKeys,
          });
          setFoot("✓ Unpaired leg dismissed.", "ok");
          await inspectActiveTab();
        });
      }
    } else if (res.openLegs > 0) {
      tvChip.className = "tv-chip warn mono";
      tvChip.textContent = `● ${res.openLegs} open (waiting)`;
      const items = Array.isArray(res.openItems) ? res.openItems : [];
      if (items.length) {
        const summary = items
          .slice(0, 2)
          .map((it) => `${it.symbol} ${it.side} (${it.qty}) @ ${it.price}`)
          .join(", ");
        fillsMini.innerHTML =
          `<div class="fill-row warn">` +
          `<span>${summary}</span>` +
          `<button type="button" id="btnDismissOpen" class="mini-btn mono">Ignore</button>` +
          `</div>`;
        fillsMini.style.display = "flex";
        const btnDismiss = document.getElementById("btnDismissOpen");
        if (btnDismiss) {
          btnDismiss.addEventListener("click", async () => {
            btnDismiss.disabled = true;
            const legKeys = items.map((it) => it.legKey).filter(Boolean);
            await chrome.tabs.sendMessage(tab.id, {
              type: "WOT_DISMISS_UNPAIRED",
              accountKey: res.accountKey,
              legKeys,
            });
            setFoot("✓ Leg ignored.", "ok");
            await inspectActiveTab();
          });
        }
      } else {
        fillsMini.style.display = "none";
      }
    } else {
      tvChip.className = "tv-chip mono";
      tvChip.textContent = `○ ${label} (0)`;
      fillsMini.style.display = "none";
    }
  } catch {
    tvChip.className = "tv-chip mono";
    tvChip.textContent = "○ Refresh TV tab";
    fillsMini.style.display = "none";
  }
}

async function runManualTvSync(silentError) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) {
      if (!silentError) setFoot("No active TradingView tab.", "warn");
      return null;
    }
    const res = await chrome.tabs.sendMessage(tab.id, { type: "WOT_MANUAL_SCAN" });
    if (!res || !res.ok) {
      const level = res?.severity === "warn" ? "warn" : "err";
      if (!silentError) setFoot(res?.error || "Open Orders (Filled) or History tab.", level);
      return res;
    }
    const when = fmtUtc5Hhmm(Date.now());
    const ins = res.inserted || 0;
    const skip = res.skipped || 0;
    const msg = ins > 0
      ? `✓ ${when} · +${ins} new trade${ins === 1 ? "" : "s"} synced`
      : `✓ ${when} · Up to date (${skip} synced)`;
    setFoot(msg, "ok");
    await inspectActiveTab();
    return res;
  } catch {
    if (!silentError) setFoot("Reload TradingView or Vest tab once to connect.", "warn");
    return null;
  }
}

async function connectAndLoad(saveKey) {
  const key = syncKeyInput.value.trim();
  if (!key) {
    setFoot("Paste Sync Key above.", "err");
    return;
  }
  btnConnect.disabled = true;
  btnConnect.textContent = "…";
  try {
    const res = await chrome.runtime.sendMessage({
      type: "WOT_FETCH_ACCOUNTS",
      syncKey: key,
    });
    if (!res || !res.ok) {
      setFoot(res?.error || "Connection failed.", "err");
      return;
    }
    const stored = await chrome.storage.local.get(["tvAccountId", "vestAccountId"]);
    const accounts = res.accounts || [];
    const tvAccounts = accounts.filter((a) => a.platform !== "vest_markets");
    const vestAccounts = accounts.filter((a) => a.platform !== "tradovate");

    const hasStoredTv = stored.tvAccountId !== undefined;
    const validStoredTv =
      stored.tvAccountId && tvAccounts.some((a) => a.id === stored.tvAccountId)
        ? stored.tvAccountId
        : "";
    const defaultTv = hasStoredTv
      ? validStoredTv
      : (tvAccounts[0] || {}).id || "";

    // Vest auto-sync is explicit opt-in (defaults to Off) so opening Vest to export CSV never auto-writes unexpectedly
    const defaultVest =
      stored.vestAccountId && vestAccounts.some((a) => a.id === stored.vestAccountId)
        ? stored.vestAccountId
        : "";

    populateAccountSelect(tvSelect, tvAccounts, defaultTv, "Off (don't sync)");
    populateAccountSelect(vestSelect, vestAccounts, defaultVest, "Off (CSV / MCP only)");
    handleBadge.textContent = "@" + (res.handle || "linked");
    isLinked = true;
    keyDrawer.style.display = "none";

    if (saveKey) {
      await chrome.storage.local.set({
        syncKey: key,
        tvAccountId: tvSelect.value,
        vestAccountId: vestSelect.value,
      });
    } else if (stored.vestAccountId && !defaultVest) {
      await chrome.storage.local.set({ vestAccountId: "" });
    }
    setFoot(`Connected · ${accounts.length} account${accounts.length === 1 ? "" : "s"}`, "ok");
    await loadActiveSession();
    await inspectActiveTab();
  } catch (e) {
    setFoot(e?.message || "Connection error.", "err");
  } finally {
    btnConnect.disabled = false;
    btnConnect.textContent = "Save";
  }
}

btnToggleKey.addEventListener("click", () => {
  keyDrawer.style.display = keyDrawer.style.display === "none" ? "block" : "none";
});

btnConnect.addEventListener("click", () => connectAndLoad(true));

tvSelect.addEventListener("change", () => {
  chrome.storage.local.set({ tvAccountId: tvSelect.value });
});

vestSelect.addEventListener("change", () => {
  chrome.storage.local.set({ vestAccountId: vestSelect.value });
  inspectActiveTab();
});

btnAutoSync.addEventListener("click", async () => {
  autoSync = !autoSync;
  renderAutoSync();
  await chrome.storage.local.set({ autoSync });
});

btnSyncNow.addEventListener("click", async () => {
  btnSyncNow.disabled = true;
  btnSyncNow.textContent = "Syncing…";
  try {
    await runManualTvSync(false);
  } finally {
    btnSyncNow.disabled = false;
    btnSyncNow.textContent = "Sync Now";
  }
});

async function init() {
  renderSessionCard();
  const data = await chrome.storage.local.get([
    "syncKey",
    "tvAccountId",
    "vestAccountId",
    "autoSync",
    "lastSync",
  ]);
  autoSync = data.autoSync !== false;
  renderAutoSync();

  if (data.syncKey) {
    syncKeyInput.value = data.syncKey;
    await connectAndLoad(false);
  }

  if (data.lastSync && data.lastSync.ok) {
    const ls = data.lastSync;
    const when = fmtUtc5Hhmm(ls.ts);
    setFoot(`✓ ${when} · +${ls.inserted} new, ${ls.skipped} dupes`, "ok");
  }

  await inspectActiveTab();
}

init();
