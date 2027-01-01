---
name: verify-ssr
description: >-
  Type-checks the Cloudflare Worker TypeScript project and parses every inline
  <script> tag rendered by src/journal_ui.ts, src/pnl_ui.ts, and src/ui.ts using
  Node's vm.Script. Use this skill after editing any SSR HTML template or TypeScript
  file in WallOfTrade to verify there are no type errors or broken inline scripts.
---

# Verify TypeScript & SSR Inline Scripts

WallOfTrade renders HTML pages with large inline `<script>` blocks inside TypeScript template literals (`src/journal_ui.ts`, `src/pnl_ui.ts`, `src/ui.ts`). TypeScript does not validate JavaScript syntax inside template strings, so a single unescaped quote or broken brace can break an entire page at runtime.

## Run Verification

Run the bundled verification script from the repository root:

```bash
node .agents/skills/verify-ssr/scripts/verify_ssr.mjs
```

### What It Checks

1. Runs `./node_modules/.bin/tsc --noEmit` across the whole project.
2. Compiles the SSR modules into a temporary folder under `/tmp`.
3. Renders every SSR template that contains inline `<script>` blocks:
   - `src/journal_ui.ts`: `renderAdminJournalHtml`
   - `src/pnl_ui.ts`: `renderPublicPnlHtml`
   - `src/ui.ts`: `renderLandingHtml`, `renderAuthPage("start")`, `renderAuthPage("signin")`, `renderVerifyPageHtml`, `renderProfileHtml` (owner and visitor views)
4. Extracts every inline `<script>` body and compiles it with Node's `vm.Script` to guarantee valid JavaScript syntax.
5. Cleans up its temporary directory and exits with code `0` on success or `1` with the exact failing template and syntax error.

## Ship After Verification Passes

Once `verify_ssr.mjs` exits `0` for completed code edits (unless the user explicitly asks not to commit/deploy):

1. Stage the modified files and commit with a concise message and the co-author trailer (`Co-authored-by: Antigravity <antigravity@google.com>`):
   ```bash
   git add <files> && git commit -m "<summary>" -m "Co-authored-by: Antigravity <antigravity@google.com>"
   ```
2. Push to main (`git push origin main`).
3. Deploy the Cloudflare Worker (`npm run deploy`) whenever `src/` files changed.

## Adding New SSR Views

If you add a new exported SSR HTML renderer containing a `<script>` tag, add a fixture call for it in [verify_ssr.mjs](./scripts/verify_ssr.mjs) so future edits remain covered.
