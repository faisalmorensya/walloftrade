# WallOfTrade Chrome Extension (TradingView + Vest Markets)

Automatically sync closed trades from **TradingView** (Paper Trading, Tradovate, TopstepX, Tradeify, etc.) and **Vest Markets** directly into your WallOfTrade journal.

## 1. Deploy Backend Changes

Run the D1 migration and deploy the Worker:

```bash
npm run db:migrate:014
npm run deploy
```

## 2. Generate a Sync Key

1. Open your WallOfTrade Journal (`/journal`).
2. Click the **Settings (⚙)** icon in the top bar.
3. Under **CHROME EXTENSION SYNC KEY**, click **+ New Key** and copy the `wot_...` key.

## 3. Load the Extension in Chrome

1. Open Chrome's Extensions manager (`Extensions` -> `Manage Extensions`).
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this `extension/` folder.
4. Click the **WallOfTrade Sync** extension icon, paste your `wot_...` Sync Key, click **Connect**, and choose your target TradingView and Vest Markets journal accounts.

## How It Works

- On **TradingView**, keep the bottom Trading Panel **History** / **Account Manager** tab open; new closed trades are detected automatically and deduplicated by `fill_hash`.
- On **Vest Markets**, keep your **Trade History** tab open; realized PnL rows are synced automatically.
- Use **Sync Active Tab Now** in the popup anytime for an immediate manual scan.
