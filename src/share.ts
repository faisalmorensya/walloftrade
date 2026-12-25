export interface ShareCardCol {
  label: string;
  value: string;
}

export interface ShareCardPromo {
  firm: string;
  code: string;
  discount?: string;
  url?: string;
}

export interface ShareCardPayload {
  kind: "lifetime" | "single";
  handle: string;
  xVerified: boolean;
  amountWhole: string;
  amountFrac: string;
  headerSub: string;
  eyebrow?: string;
  badgeText: string;
  cols: [ShareCardCol, ShareCardCol, ShareCardCol];
  footerCenter: string;
  footerRight: string;
  shareUrl: string;
  tweetText: string;
  filename: string;
  isPrivate: boolean;
  promos?: ShareCardPromo[];
  defaultPromoIndex?: number;
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export function renderShareSheetHtml(payload: ShareCardPayload): string {
  const title = payload.kind === "lifetime" ? "Share Lifetime Card" : "Share Payout Card";
  const payloadJson = safeJsonForScript(payload);

  return `<div class="sheet-bg" id="shareSheet" onclick="if(event.target===this)this.classList.remove('open')">
  <div class="sheet" role="dialog" aria-modal="true" aria-label="${escHtml(title)}">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <strong style="font-size:15px;">${escHtml(title)}</strong>
      <button type="button" class="pill ghost" onclick="document.getElementById('shareSheet').classList.remove('open')">Close</button>
    </div>

    <div class="seg" style="margin-bottom:10px;">
      <button id="shLight" class="on" type="button" onclick="setShareTheme('light')">Swiss White</button>
      <button id="shDark" type="button" onclick="setShareTheme('dark')">Obsidian Dark</button>
    </div>

    ${
      payload.promos && payload.promos.length
        ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-radius:10px;background:var(--soft);margin-bottom:12px;">
             <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;cursor:pointer;margin:0;">
               <input type="checkbox" id="shPromoToggle" checked onchange="toggleSharePromo(this.checked)" style="accent-color:#191919;width:15px;height:15px;cursor:pointer;"/>
               <span>Include discount code</span>
             </label>
             ${
               payload.promos.length > 1
                 ? `<select id="shPromoSelect" onchange="selectSharePromo(this.value)" class="mono" style="font-size:11px;font-weight:600;border:none;border-radius:7px;padding:5px 8px;background:#fff;color:var(--ink);max-width:165px;">${payload.promos
                     .map(
                       (p, idx) =>
                         `<option value="${idx}"${idx === (payload.defaultPromoIndex || 0) ? " selected" : ""}>${escHtml(p.firm)} · ${escHtml(p.code)}</option>`
                     )
                     .join("")}</select>`
                 : `<span class="mono" style="font-size:11px;font-weight:600;color:var(--g);background:var(--gbg);border:1px solid var(--gb);border-radius:6px;padding:3px 8px;">${escHtml(payload.promos[0].code)}</span>`
             }
           </div>`
        : ""
    }

    <canvas id="shareCanvas" width="2400" height="1260" style="width:100%;height:auto;border-radius:12px;border:1px solid var(--line);display:block;margin-bottom:14px;background:var(--soft);"></canvas>

    <button class="cta" id="btnShareDl" type="button" onclick="downloadSharePng()">Download PNG (2× Retina)</button>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
      <button class="cta sec" id="btnShareCopyImg" type="button" style="margin-top:0;" onclick="copySharePng()">Copy Image</button>
      <button class="cta sec" id="btnShareX" type="button" style="margin-top:0;" onclick="postShareX()">Post on X ↗</button>
    </div>
    <button class="cta sec" id="btnShareLink" type="button" onclick="copyShareLink()">Copy Verification Link</button>

    ${
      payload.isPrivate
        ? `<div style="margin-top:10px;font-size:11.5px;color:var(--a);background:var(--abg);border:1px solid var(--ab);border-radius:10px;padding:9px 11px;line-height:1.45;">
             <strong>Private wall:</strong> Anyone visiting the link needs an active invite pass. The PNG image is safe to share anywhere.
           </div>`
        : ""
    }
    <div id="shareMsg" style="margin-top:10px;font-size:12px;color:var(--g);text-align:center;min-height:16px;" role="status" aria-live="polite"></div>
  </div>
</div>
<script>
(function () {
  const CARD = ${payloadJson};
  let currentTheme = "light";
  let showPromo = Boolean(CARD.promos && CARD.promos.length);
  let promoIndex = CARD.defaultPromoIndex || 0;
  function activePromo() {
    if (!showPromo || !CARD.promos || !CARD.promos.length) return null;
    return CARD.promos[promoIndex] || CARD.promos[0] || null;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawTracked(ctx, text, x, y, spacing) {
    let cx = x;
    for (let i = 0; i < text.length; i++) {
      ctx.fillText(text[i], cx, y);
      cx += ctx.measureText(text[i]).width + spacing;
    }
    return cx - x;
  }

  function measureTracked(ctx, text, spacing) {
    let w = 0;
    for (let i = 0; i < text.length; i++) {
      w += ctx.measureText(text[i]).width + (i < text.length - 1 ? spacing : 0);
    }
    return w;
  }

  function fitText(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let out = text;
    while (out.length > 3 && ctx.measureText(out + "…").width > maxW) {
      out = out.slice(0, -1);
    }
    return out + "…";
  }

  // Crisp geometric X brand mark (no jagged Unicode math fonts)
  function drawXMark(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    const s = size / 24;
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(18.244, 2.25);
    ctx.lineTo(21.552, 2.25);
    ctx.lineTo(14.325, 10.51);
    ctx.lineTo(22.827, 21.75);
    ctx.lineTo(16.17, 21.75);
    ctx.lineTo(10.956, 14.933);
    ctx.lineTo(4.99, 21.75);
    ctx.lineTo(1.68, 21.75);
    ctx.lineTo(9.41, 12.915);
    ctx.lineTo(1.254, 2.25);
    ctx.lineTo(8.08, 2.25);
    ctx.lineTo(12.793, 8.481);
    ctx.closePath();
    ctx.fill();

    // Inner diagonal cutout
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.moveTo(6.95, 4.1);
    ctx.lineTo(17.1, 19.9);
    ctx.lineTo(15.25, 19.9);
    ctx.lineTo(5.1, 4.1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Draw X mark on an offscreen mini-canvas or with background fill so destination-out doesn't punch the card
  function drawXBadge(ctx, x, y, boxSize, isDark) {
    roundRectPath(ctx, x, y, boxSize, boxSize, 5);
    ctx.fillStyle = isDark ? "#f4f4f5" : "#0a0a0b";
    ctx.fill();

    const pad = 4;
    const size = boxSize - pad * 2;
    const s = size / 24;
    ctx.save();
    ctx.translate(x + pad, y + pad);
    ctx.scale(s, s);

    // Outer X silhouette
    ctx.fillStyle = isDark ? "#0a0a0b" : "#ffffff";
    ctx.beginPath();
    ctx.moveTo(18.244, 2.25);
    ctx.lineTo(21.552, 2.25);
    ctx.lineTo(14.325, 10.51);
    ctx.lineTo(22.827, 21.75);
    ctx.lineTo(16.17, 21.75);
    ctx.lineTo(10.956, 14.933);
    ctx.lineTo(4.99, 21.75);
    ctx.lineTo(1.68, 21.75);
    ctx.lineTo(9.41, 12.915);
    ctx.lineTo(1.254, 2.25);
    ctx.lineTo(8.08, 2.25);
    ctx.lineTo(12.793, 8.481);
    ctx.closePath();
    ctx.fill();

    // Clean inner diagonal bar in badge background color
    ctx.fillStyle = isDark ? "#f4f4f5" : "#0a0a0b";
    ctx.beginPath();
    ctx.moveTo(6.8, 4.05);
    ctx.lineTo(17.2, 19.95);
    ctx.lineTo(15.45, 19.95);
    ctx.lineTo(5.05, 4.05);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawShareCard(theme) {
    const canvas = document.getElementById("shareCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const isDark = theme === "dark";

    const SANS = '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif';
    const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

    ctx.save();
    ctx.setTransform(2, 0, 0, 2, 0, 0);

    // 1. Security-paper background + architectural micro-grid
    ctx.fillStyle = isDark ? "#09090b" : "#f4f4f6";
    ctx.fillRect(0, 0, 1200, 630);

    const grid = 32;
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.035)" : "rgba(10,10,11,0.042)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 16; x < 1200; x += grid) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, 630);
    }
    for (let y = 16; y < 630; y += grid) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(1200, y + 0.5);
    }
    ctx.stroke();

    // Subtle + crosshairs every 4 cells
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.10)" : "rgba(10,10,11,0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 16; x < 1200; x += grid * 4) {
      for (let y = 16; y < 630; y += grid * 4) {
        ctx.moveTo(x - 4, y + 0.5);
        ctx.lineTo(x + 5, y + 0.5);
        ctx.moveTo(x + 0.5, y - 4);
        ctx.lineTo(x + 0.5, y + 5);
      }
    }
    ctx.stroke();

    // 2. Elevated Certificate Card
    const cx = 80, cy = 68, cw = 1040, ch = 494, cr = 24;
    ctx.save();
    ctx.shadowColor = isDark ? "rgba(0,0,0,0.58)" : "rgba(10,10,11,0.085)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 14;
    roundRectPath(ctx, cx, cy, cw, ch, cr);
    ctx.fillStyle = isDark ? "#111113" : "#ffffff";
    ctx.fill();
    ctx.restore();

    // Clip card interior for footer band
    const footH = 92;
    const footY = cy + ch - footH;
    ctx.save();
    roundRectPath(ctx, cx, cy, cw, ch, cr);
    ctx.clip();

    ctx.fillStyle = isDark ? "#0c0c0e" : "#fafafa";
    ctx.fillRect(cx, footY, cw, footH);

    ctx.strokeStyle = isDark ? "#27272a" : "#e4e4e7";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, footY + 0.5);
    ctx.lineTo(cx + cw, footY + 0.5);
    ctx.stroke();
    ctx.restore();

    // Card outer border
    roundRectPath(ctx, cx + 0.5, cy + 0.5, cw - 1, ch - 1, cr);
    ctx.strokeStyle = isDark ? "#27272a" : "#e4e4e7";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 3. Header: Brand icon + walloftrade | OFFICIAL SUBTITLE
    const hx = cx + 48;
    const hy = cy + 38;
    roundRectPath(ctx, hx, hy, 40, 40, 10);
    ctx.fillStyle = isDark ? "#18181b" : "#0a0a0b";
    ctx.fill();
    if (isDark) {
      ctx.strokeStyle = "#3f3f46";
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // 5-column ascending pixel-W mark (matches /favicon.svg 1:1)
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(40 / 64, 40 / 64);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(12, 31, 8, 8);
    ctx.fillRect(20, 39, 8, 8);
    ctx.fillRect(28, 25, 8, 14);
    ctx.fillRect(36, 39, 8, 8);
    ctx.fillRect(44, 17, 8, 22);
    ctx.restore();

    // Wordmark
    ctx.textAlign = "left";
    ctx.font = "700 25px " + SANS;
    ctx.fillStyle = isDark ? "#ffffff" : "#0a0a0b";
    ctx.textBaseline = "middle";
    ctx.fillText("walloftrade", hx + 54, hy + 21);

    const wmWidth = ctx.measureText("walloftrade").width;
    const divX = hx + 54 + wmWidth + 18;
    ctx.strokeStyle = isDark ? "#27272a" : "#e4e4e7";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(divX, hy + 7);
    ctx.lineTo(divX, hy + 33);
    ctx.stroke();

    ctx.font = "600 12px " + MONO;
    ctx.fillStyle = "#71717a";
    drawTracked(ctx, CARD.headerSub, divX + 18, hy + 21, 1.7);

    // Top-right Verified Pill
    ctx.font = "700 11.5px " + MONO;
    const badgeLabel = CARD.badgeText.toUpperCase();
    const badgeTextW = measureTracked(ctx, badgeLabel, 0.85);
    const pillW = badgeTextW + 46;
    const pillH = 36;
    const pillX = cx + cw - 48 - pillW;
    const pillY = hy + 2;

    roundRectPath(ctx, pillX, pillY, pillW, pillH, 18);
    ctx.fillStyle = isDark ? "#052e16" : "#ecfdf5";
    ctx.fill();
    ctx.strokeStyle = isDark ? "#065f46" : "#a7f3d0";
    ctx.lineWidth = 1.25;
    ctx.stroke();

    const pLedX = pillX + 18, pLedY = pillY + pillH / 2;
    const pGlow = ctx.createRadialGradient(pLedX, pLedY, 1, pLedX, pLedY, 8);
    pGlow.addColorStop(0, "rgba(16,185,129,0.7)");
    pGlow.addColorStop(1, "rgba(16,185,129,0)");
    ctx.fillStyle = pGlow;
    ctx.beginPath();
    ctx.arc(pLedX, pLedY, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(pLedX, pLedY, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isDark ? "#34d399" : "#047857";
    drawTracked(ctx, badgeLabel, pillX + 30, pillY + pillH / 2 + 0.5, 0.85);

    // 4. Centerpiece Hero Amount
    const amountY = CARD.eyebrow ? cy + 206 : cy + 194;
    if (CARD.eyebrow) {
      ctx.font = "600 12px " + MONO;
      ctx.fillStyle = "#71717a";
      drawTracked(ctx, CARD.eyebrow, hx, cy + 132, 1.8);
    }

    ctx.textBaseline = "alphabetic";
    ctx.font = "800 88px " + SANS;
    ctx.fillStyle = isDark ? "#ffffff" : "#0a0a0b";
    ctx.fillText(CARD.amountWhole, hx, amountY);
    let amountEndX = hx + ctx.measureText(CARD.amountWhole).width;

    if (CARD.amountFrac) {
      ctx.font = "700 48px " + SANS;
      ctx.fillStyle = isDark ? "#71717a" : "#a1a1aa";
      ctx.fillText(CARD.amountFrac, amountEndX + 2, amountY);
      amountEndX += 2 + ctx.measureText(CARD.amountFrac).width;
    }

    // Optional Prop-Firm Discount Code Ticket (right-aligned in hero whitespace)
    const promo = activePromo();
    if (promo) {
      const promoTop = (promo.firm + (promo.discount ? " · " + promo.discount : " DISCOUNT")).toUpperCase();
      const codePrefix = "CODE: ";
      const codeVal = promo.code.toUpperCase();

      ctx.font = "600 11px " + MONO;
      const topW = measureTracked(ctx, promoTop, 1.1);
      ctx.font = "700 20px " + MONO;
      const botW = ctx.measureText(codePrefix + codeVal).width;

      const availW = (cx + cw - 48) - (amountEndX + 28);
      const boxW = Math.min(availW, Math.max(220, Math.max(topW, botW) + 44));
      if (boxW >= 180) {
        const boxH = 74;
        const boxX = cx + cw - 48 - boxW;
        const boxY = amountY - 64;

        ctx.save();
        roundRectPath(ctx, boxX, boxY, boxW, boxH, 14);
        ctx.fillStyle = isDark ? "#18181b" : "#fafafa";
        ctx.fill();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = isDark ? "#3f3f46" : "#d4d4d8";
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        const padX = 20;
        const innerMax = boxW - padX * 2;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = "600 10.5px " + MONO;
        ctx.fillStyle = "#71717a";
        drawTracked(ctx, fitText(ctx, promoTop, innerMax), boxX + padX, boxY + 15, 0.9);

        ctx.textBaseline = "alphabetic";
        ctx.font = "600 13px " + MONO;
        ctx.fillStyle = "#71717a";
        ctx.fillText(codePrefix, boxX + padX, boxY + 54);
        const prefW = ctx.measureText(codePrefix).width;

        ctx.font = "800 20px " + MONO;
        ctx.fillStyle = isDark ? "#34d399" : "#047857";
        ctx.fillText(fitText(ctx, codeVal, innerMax - prefW), boxX + padX + prefW, boxY + 55);
      }
    }

    // 5. Evenly Spaced 3-Column Wire-Receipt Metadata Strip
    const metaTop = cy + 286;
    const colPositions = [hx, hx + 308, hx + 632];
    const colMaxW = [270, 290, 310];

    for (let i = 0; i < 3; i++) {
      const col = CARD.cols[i];
      const colX = colPositions[i];
      if (i > 0) {
        ctx.strokeStyle = isDark ? "#27272a" : "#e4e4e7";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(colX - 28, metaTop - 6);
        ctx.lineTo(colX - 28, metaTop + 48);
        ctx.stroke();
      }
      ctx.textBaseline = "top";
      ctx.font = "600 11.5px " + MONO;
      ctx.fillStyle = "#71717a";
      drawTracked(ctx, col.label.toUpperCase(), colX, metaTop, 1.4);

      ctx.font = "600 20px " + SANS;
      ctx.fillStyle = isDark ? "#f4f4f5" : "#0a0a0b";
      ctx.fillText(fitText(ctx, col.value, colMaxW[i]), colX, metaTop + 23);
    }

    // 6. Balanced 2-Side Footer Bar (Zero Collisions)
    // Left: Avatar + 2-line Signatory Block (X Verified vs Walloftrade ID)
    const fMidY = footY + footH / 2;
    const avR = 20;
    const avCx = hx + avR;

    ctx.beginPath();
    ctx.arc(avCx, fMidY, avR, 0, Math.PI * 2);
    if (CARD.xVerified) {
      ctx.fillStyle = isDark ? "#27272a" : "#0a0a0b";
      ctx.fill();
    } else {
      ctx.fillStyle = isDark ? "#18181b" : "#f4f4f5";
      ctx.fill();
      ctx.strokeStyle = isDark ? "#3f3f46" : "#d4d4d8";
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = "700 16px " + SANS;
    ctx.fillStyle = CARD.xVerified ? "#ffffff" : isDark ? "#e4e4e7" : "#0a0a0b";
    ctx.fillText((CARD.handle[0] || "T").toUpperCase(), avCx, fMidY + 0.5);

    const textX = hx + avR * 2 + 14;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "700 18px " + SANS;
    ctx.fillStyle = isDark ? "#ffffff" : "#0a0a0b";
    const handleStr = "@" + CARD.handle;
    ctx.fillText(handleStr, textX, fMidY - 2);

    if (CARD.xVerified) {
      const handleW = ctx.measureText(handleStr).width;
      drawXBadge(ctx, textX + handleW + 9, fMidY - 17, 19, isDark);

      // Emerald LED + X ACCOUNT VERIFIED
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.arc(textX + 3.5, fMidY + 13, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.textBaseline = "middle";
      ctx.font = "700 10.5px " + MONO;
      ctx.fillStyle = isDark ? "#34d399" : "#047857";
      drawTracked(ctx, "X ACCOUNT VERIFIED", textX + 12, fMidY + 13.5, 1.1);
    } else {
      ctx.textBaseline = "middle";
      ctx.font = "600 10.5px " + MONO;
      ctx.fillStyle = "#71717a";
      drawTracked(ctx, "WALLOFTRADE ID", textX, fMidY + 13.5, 1.1);
    }

    // Right: Stacked Verification URL + Zero PII / SHA-256
    const rightX = cx + cw - 48;
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.font = "700 14.5px " + MONO;
    ctx.fillStyle = isDark ? "#f4f4f5" : "#0a0a0b";
    ctx.fillText(CARD.footerRight, rightX, fMidY - 2);

    ctx.textBaseline = "middle";
    ctx.font = "500 11.5px " + MONO;
    ctx.fillStyle = "#71717a";
    ctx.fillText(CARD.footerCenter, rightX, fMidY + 14);

    ctx.restore();
  }

  function showShareMsg(msg, isErr) {
    const el = document.getElementById("shareMsg");
    if (!el) return;
    el.style.color = isErr ? "#ef4444" : "#10b981";
    el.textContent = msg;
  }

  window.openShareSheet = function () {
    const sheet = document.getElementById("shareSheet");
    if (!sheet) return;
    sheet.classList.add("open");
    showShareMsg("", false);
    drawShareCard(currentTheme);
  };

  window.setShareTheme = function (theme) {
    currentTheme = theme;
    const l = document.getElementById("shLight");
    const d = document.getElementById("shDark");
    if (l) l.classList.toggle("on", theme === "light");
    if (d) d.classList.toggle("on", theme === "dark");
    drawShareCard(theme);
  };

  window.toggleSharePromo = function (checked) {
    showPromo = Boolean(checked);
    const sel = document.getElementById("shPromoSelect");
    if (sel) sel.disabled = !showPromo;
    drawShareCard(currentTheme);
  };

  window.selectSharePromo = function (idx) {
    promoIndex = Number(idx) || 0;
    drawShareCard(currentTheme);
  };

  window.downloadSharePng = function () {
    const canvas = document.getElementById("shareCanvas");
    if (!canvas) return;
    drawShareCard(currentTheme);
    const suffix = currentTheme === "dark" ? "-dark" : "";
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = CARD.filename + suffix + ".png";
    a.click();
    showShareMsg("✓ Saved 2× Retina PNG", false);
  };

  window.copySharePng = async function () {
    const canvas = document.getElementById("shareCanvas");
    if (!canvas) return;
    drawShareCard(currentTheme);
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
      window.downloadSharePng();
      showShareMsg("Clipboard image not supported here — downloaded PNG instead.", false);
      return;
    }
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Could not encode PNG");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      showShareMsg("✓ Image copied — paste directly into X, Discord, or Telegram", false);
    } catch {
      window.downloadSharePng();
      showShareMsg("Browser blocked clipboard image — downloaded PNG instead.", false);
    }
  };

  window.postShareX = function () {
    const promo = activePromo();
    let text = CARD.tweetText;
    if (promo) {
      const perk = promo.discount ? " (" + promo.discount + ")" : "";
      const link = promo.url ? " — " + promo.url : "";
      text += "\\n\\nUse code " + promo.code + perk + " on " + promo.firm + link;
    }
    const url = "https://x.com/intent/tweet?text=" + encodeURIComponent(text);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  window.copyShareLink = async function () {
    try {
      await navigator.clipboard.writeText(CARD.shareUrl);
      showShareMsg("✓ Verification link copied", false);
    } catch {
      showShareMsg(CARD.shareUrl, false);
    }
  };
})();
</script>`;
}
