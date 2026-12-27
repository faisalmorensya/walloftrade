<p align="left">
  <img src="./icon.svg" alt="WallOfTrade" width="52" height="52" />
</p>

# WallOfTrade

Open-source trading journal, verified prop-firm payout wall, Chrome auto-sync extension, and MCP server running on Cloudflare Workers + D1.

## How Journaling Works

Every trade fill in WallOfTrade is tied to a trading account (firm, stage, size, and goal) and audited against your UTC-5 trading sessions and discipline windows.

You can log trades in **three ways**:

### 1. Chrome Extension (Auto-Sync)

The Manifest V3 extension in [`extension/`](./extension) automatically captures closed trades in real time and posts them to your journal using a personal Sync Key (`wot_...`).

**Supported platforms:**
- **TradingView** — Paper Trading, Tradovate, TopstepX, Tradeify, and other connected brokers
- **Vest Markets** — closed perpetual/spot fills

**Install locally:**
1. Clone this repository (or download the `extension/` folder).
2. Open `chrome://extensions` in Chrome, Brave, or Arc.
3. Turn on **Developer mode** (top right), click **Load unpacked**, and select the `extension/` folder.
4. Open `/journal`, click **+ Log → Extension → + New Key**, and copy your Sync Key.
5. Click the **WallOfTrade Sync** icon in your browser toolbar, paste the key, and choose the target account.

Full extension details are in [`extension/README.md`](./extension/README.md).

### 2. Bulk CSV Import

Export your fills CSV from **Tradovate** or **Vest Markets**, click **+ Log → CSV** in `/journal`, select the target stage and timestamp timezone, and upload the file. WallOfTrade parses round-turn fills, optionally deducts configured futures fees, and audits each fill against your session windows.

### 3. MCP Server

Connect Claude, Cursor, or any Model Context Protocol (MCP) client directly to the `/mcp` endpoint on your deployment domain (copy the ready-to-paste JSON from **+ Log → MCP** inside `/journal`).

```json
{
  "mcpServers": {
    "walloftrade": {
      "url": "<APP_URL>/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_SYNC_KEY"
      }
    }
  }
}
```

Generate a Sync Key inside `/journal` (**+ Log → MCP → + New Key** or **Settings → Sync Keys**). New users can also register directly from an MCP client using `wot_register_start` and `wot_register_poll`.

**Available MCP tools:**
- `wot_list_accounts`, `wot_get_account_summary`, `wot_upsert_account`
- `wot_get_daily_entries`, `wot_get_fills`, `wot_get_sessions`
- `wot_get_session`, `wot_start_session`, `wot_stop_session`
- `wot_log_fills`
- `wot_list_payouts`, `wot_verify_payout_tx`, `wot_verify_payout_eml`
- `wot_register_start`, `wot_register_poll`

## Repository Layout

- `src/` — Cloudflare Worker backend, SSR journal UI (`journal_ui.ts`), MCP server (`mcp.ts`), public trader walls, and payout verification
- `extension/` — WallOfTrade Sync Chrome extension (Manifest V3)
- `schema.sql` & `migrations/` — Cloudflare D1 SQLite schema and incremental migrations
- `wrangler.example.toml` — Cloudflare Workers configuration template (copy to `wrangler.toml`)

## Local Development

```bash
cp wrangler.example.toml wrangler.toml
npm install
npm run db:local
npm run dev
```

Type-check the project:

```bash
npm run typecheck
```

## License

[MIT](./LICENSE)
