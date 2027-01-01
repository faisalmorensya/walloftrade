#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const repoRoot = process.cwd();
const tscBin = path.join(repoRoot, "node_modules", ".bin", "tsc");

if (!fs.existsSync(tscBin)) {
  console.error("Missing TypeScript binary at", tscBin, "- run npm install first.");
  process.exit(1);
}

console.log("1/2 Type-checking with tsc --noEmit...");
execFileSync(tscBin, ["--noEmit"], { cwd: repoRoot, stdio: "inherit" });

const baseTmp = fs.existsSync("/tmp") ? "/tmp" : os.tmpdir();
const tmpDir = fs.mkdtempSync(path.join(baseTmp, "wot-ssr-verify-"));
const require = createRequire(import.meta.url);

try {
  console.log("2/2 Compiling SSR modules and validating inline <script> syntax...");
  execFileSync(
    tscBin,
    [
      "--outDir",
      tmpDir,
      "--module",
      "commonjs",
      "--target",
      "ES2022",
      "--lib",
      "ES2022",
      "--types",
      "@cloudflare/workers-types",
      "--moduleResolution",
      "node",
      "--esModuleInterop",
      "--skipLibCheck",
      "--noEmit",
      "false",
      "src/journal_ui.ts",
      "src/pnl_ui.ts",
      "src/ui.ts",
    ],
    { cwd: repoRoot, stdio: "inherit" }
  );

  const journalUi = require(path.join(tmpDir, "journal_ui.js"));
  const pnlUi = require(path.join(tmpDir, "pnl_ui.js"));
  const ui = require(path.join(tmpDir, "ui.js"));

  const sampleTrader = {
    id: "tr_1",
    handle: "demo",
    email_hash: "hash",
    visibility: "public",
    created_at: 1700000000,
    x_user_id: null,
    x_verified: 0,
    pro_status: "free",
    polar_customer_id: null,
    polar_subscription_id: null,
    pro_expires_at: null,
    hl_address: null,
    hl_verified_at: null,
    wall_activity_enabled: 0,
    wall_activity_show_pnl: 0,
  };

  const sampleJournalBoot = {
    todayUtc5: "2026-01-15",
    month: "2026-01",
    activeAccountId: "acct_1",
    accounts: [
      {
        id: "acct_1",
        name: "Eval 50k",
        firm: "Topstep",
        stage: "eval",
        account_size_cents: 5000000,
        goal_cents: 300000,
        is_default: 1,
        archived: 0,
        pnl_share_id: null,
        pnl_share_visibility: "private",
        pnl_share_title: null,
        pnl_unit: "usd",
        pnl_r_cents: null,
        pnl_show_discipline: 0,
      },
    ],
    windows: [],
    entries: [],
    activeSession: null,
    recentSessions: [],
    fees: [],
    summary: {
      totalPnlCents: 0,
      winDays: 0,
      lossDays: 0,
      flatDays: 0,
      loggedDays: 0,
      inWindowFills: 0,
      outOfWindowFills: 0,
    },
  };

  const samplePnlDto = {
    shareId: "share_1",
    title: "Demo Calendar",
    accountName: "Eval 50k",
    stageBadge: "eval",
    visibility: "public",
    displayUnit: "usd",
    showDiscipline: false,
    tradingWindows: [],
    todayUtc5: "2026-01-15",
    activeSession: null,
    accounts: [
      {
        id: "acct_1",
        name: "Eval 50k",
        firm: "Topstep",
        stage: "eval",
        accountSizeCents: 5000000,
        goalCents: 300000,
        pnlUnit: "usd",
        pnlRCents: null,
        rank: null,
        days: {},
      },
    ],
  };

  const cases = [
    {
      name: "journal_ui:renderAdminJournalHtml",
      html: journalUi.renderAdminJournalHtml(sampleJournalBoot, "demo", "ADMIN"),
    },
    {
      name: "pnl_ui:renderPublicPnlHtml",
      html: pnlUi.renderPublicPnlHtml(samplePnlDto, {
        appUrl: "https://walloftrade.com",
        isOwner: true,
        isSignedIn: true,
      }),
    },
    {
      name: "ui:renderLandingHtml",
      html: ui.renderLandingHtml(
        "https://walloftrade.com",
        { totalCents: 1250000, totalCount: 3, recent: [] },
        "demo"
      ),
    },
    {
      name: "ui:renderPromosHtml",
      html: ui.renderPromosHtml("https://walloftrade.com", "demo"),
    },
    {
      name: "ui:renderAuthPage(start)",
      html: ui.renderAuthPage("start", true),
    },
    {
      name: "ui:renderAuthPage(signin)",
      html: ui.renderAuthPage("signin", true),
    },
    {
      name: "ui:renderVerifyPageHtml",
      html: ui.renderVerifyPageHtml(sampleTrader),
    },
    {
      name: "ui:renderProfileHtml(owner)",
      html: ui.renderProfileHtml(
        sampleTrader,
        [],
        true,
        [],
        "https://walloftrade.com",
        false,
        undefined,
        [],
        true
      ),
    },
    {
      name: "ui:renderProfileHtml(visitor)",
      html: ui.renderProfileHtml(
        sampleTrader,
        [],
        false,
        [],
        "https://walloftrade.com",
        false,
        undefined,
        [],
        false
      ),
    },
  ];

  const scriptRe = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let totalScripts = 0;

  for (const c of cases) {
    let idx = 0;
    let match;
    scriptRe.lastIndex = 0;
    while ((match = scriptRe.exec(c.html)) !== null) {
      idx += 1;
      totalScripts += 1;
      const body = match[1];
      try {
        new vm.Script(body, { filename: `${c.name}#script-${idx}.js` });
      } catch (err) {
        console.error(`\nFAIL ${c.name} (script #${idx}):`, err.message);
        process.exit(1);
      }
    }
    if (idx === 0) {
      console.error(`\nFAIL ${c.name}: expected at least one inline <script> tag, found 0.`);
      process.exit(1);
    }
    console.log(`  OK ${c.name} (${idx} inline script${idx === 1 ? "" : "s"})`);
  }

  console.log(`\nPASS: TypeScript type-check and ${totalScripts} inline <script> blocks validated.`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
