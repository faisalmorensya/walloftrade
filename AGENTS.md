# AGENTS.md — WallOfTrade

Project guidelines, recent architecture notes, and verification rules for coding agents working in this repository.

## Project Overview

**WallOfTrade** is an open-source Cloudflare Workers + D1 TypeScript application combining:
- **Trading Journal (`/journal`)**: Multi-tenant trading discipline & session journal with UTC-5 window auditing, stage tracking (`eval`, `funded`, `live`, `blown`), customizable account sizes (presets: `5k`, `10k`, `25k`, `50k`, `100k`, `150k` plus manual entry), mood/BPM telemetry, and shareable read-only PnL calendar links (`/pnl/<id>`).
- **Verified Prop-Firm Payout Wall (`/@handle`)**: Public/private trader walls with cryptographic payout verification, Hyperliquid wallet claims, and trader ranks.
- **Chrome Auto-Sync Extension (`extension/`)**: Manifest V3 extension auto-syncing closed trades from TradingView (Paper, Tradovate, TopstepX, Tradeify) and Vest Markets via personal Sync Keys (`wot_...`).
- **MCP Server (`/mcp`)**: Remote Model Context Protocol server (`src/mcp.ts`, `src/mcp_auth.ts`) supporting 15 tools for querying/logging trades, managing accounts/sessions, listing/verifying payouts, and email-verified device-code onboarding (`wot_register_start`, `wot_register_poll`).

## Repository Map

- `src/index.ts` — Main Worker router and API endpoints
- `src/journal.ts` — Journal domain logic, CSV parsing, futures fee deduction, session/fill auditing, API token management
- `src/journal_ui.ts` — SSR HTML/CSS/vanilla JS for `/journal` (Quiet Minimalist 440px shell, onboarding card, Log & Sync modal sheet)
- `src/pnl_ui.ts` — Read-only anonymous PnL calendar viewer (`/pnl/<id>`)
- `src/mcp.ts` & `src/mcp_auth.ts` — MCP JSON-RPC handler and device-code registration flow
- `src/ui.ts`, `src/ranks.ts`, `src/share.ts`, `src/og.ts`, `src/footer_art.ts` — Public pages, rank badges, share cards, and Open Graph images
- `src/auth.ts`, `src/billing.ts`, `src/verify.ts`, `src/x_oauth.ts`, `src/types.ts` — Auth, Polar billing, verification, X OAuth, shared types
- `extension/` — WallOfTrade Sync Chrome extension (MV3)
- `schema.sql` — Complete schema for fresh local D1 installs (`npm run db:local`)
- `migrations/` — Incremental remote D1 migrations (`migration_002.sql` through `migration_019.sql`)
- `wrangler.example.toml` — Sanitized Cloudflare Workers config template (`wrangler.toml` is gitignored)
- `.agents/skills/` — Discoverable workspace skills (`wot-ui-craft`, `d1-migration`, `verify-ssr`)

## Recent Project Decisions & Notes

1. **Journal Onboarding & Unified Log/Sync Flow**:
   - Empty accounts (`0` logged days) render `#emptyOnboard` above the calendar with three clear paths: **Chrome extension** (recommended), **Import CSV**, and **AI & MCP**.
   - Topbar uses a non-wrapping `+ Log` button opening `#importSheet` with a 3-tab `role="tablist"` (**Extension** | **CSV** | **MCP**) and inline Sync Key generation (`POST /api/admin/journal/tokens`).
2. **Account Size Presets & Editing**:
   - Account creation and editing support selectable size presets (`5k`, `10k`, `25k`, `50k`, `100k`, `150k`) alongside manual custom input.
3. **Cumulative Journal & Public PnL Stats**:
   - Account KPIs (stage strip `All / Eval / Funded / Live`, `NET / PF / WIN / BEST / TRADES`, discipline metrics, private hero PnL, sparkline, goal progress, drawdown, and account picker PnL) stay **cumulative across all trading days** and never reset on a new month; only the calendar grid switches months.
4. **Open-Source Hygiene**:
   - All standalone design wireframe/mockup HTML files have been removed from the root.
   - All incremental SQL migrations live in `migrations/` (kept public for self-hosters; keep them strictly DDL without secrets).
   - `wrangler.toml` is gitignored and untracked; always update `wrangler.example.toml` when adding new bindings or vars.

## Database & Migration Rules

- Follow the `d1-migration` skill (`.agents/skills/d1-migration/SKILL.md`) whenever changing the schema: update both a new `migrations/migration_0XX.sql` (+ `db:migrate:0XX` script in `package.json`) and `schema.sql`.
- Never commit production IDs, secrets, emails, or real API keys in SQL files or `wrangler.example.toml`.

## Design & UI Rules

- Always read and follow the `wot-ui-craft` skill (`.agents/skills/wot-ui-craft/SKILL.md`) before modifying any UI (`src/journal_ui.ts`, `src/pnl_ui.ts`, `src/ui.ts`, `extension/popup.html`).
- Preserve the locked **Quiet Minimalist** light theme and **440px mobile-first centered shell**.
- **Public / Private Parity**: Any visual or layout change to shared account UI on `/pnl/<id>` (`src/pnl_ui.ts`) must be applied consistently to `/journal` (`src/journal_ui.ts`), and vice versa. Keep the 24h market session bar colorized (`Asia` indigo, `LDN` amber, `NY` blue) without conflicting status dots on the account header or session label.

## Verification & Release Workflow

- **Always run the `verify-ssr` skill check** after TypeScript or SSR UI template edits (`src/journal_ui.ts`, `src/ui.ts`, `src/pnl_ui.ts`):
  ```bash
  node .agents/skills/verify-ssr/scripts/verify_ssr.mjs
  ```
  (Runs `./node_modules/.bin/tsc --noEmit` and validates every rendered inline `<script>` block with Node's `vm.Script`.)
- **Always commit, push, and deploy after verified code edits** (unless the user explicitly asks to hold off):
  1. Stage only the relevant modified files and `git commit` with a concise message and the co-author trailer:
     ```text
     Co-authored-by: Antigravity <antigravity@google.com>
     ```
  2. `git push origin main`.
  3. Run `npm run deploy` to deploy the Worker to `walloftrade.com` (whenever Worker code under `src/` changed).
