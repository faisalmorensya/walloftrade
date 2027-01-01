---
name: wot-ui-craft
description: >-
  WallOfTrade Design System and UI craft standards (Quiet Minimalist light theme,
  440px mobile-first shell, spacing, typography, copy, accessibility, and motion).
  Use this skill before creating, editing, or refactoring any UI in
  src/journal_ui.ts, src/pnl_ui.ts, src/ui.ts, or extension/popup.html.
---

# WallOfTrade Design System & UI Craft

Practical UI/UX standards applied across WallOfTrade (`src/journal_ui.ts`, `src/pnl_ui.ts`, `src/ui.ts`, `extension/popup.html`). Follow these rules on every screen refactor or new component.

## 1. Locked Theme & Shell

- **Aesthetic**: Quiet Minimalist light theme — calm, high-contrast, low-chrome, data-first.
- **Shell**: `440px` mobile-first centered layout. Every control in the topbar, cards, and bottom sheets must fit cleanly inside `440px` without horizontal overflow or unintended 2-line button wrapping.
- **Core Tokens**:
  - `--bg: #fbfbfa` (page canvas)
  - `--surface: #ffffff` (cards, inputs, active tabs)
  - `--soft: #f5f5f3` (subtle inset surfaces, empty states, step cards)
  - `--soft-hover: #ecece9` (hover fill on soft surfaces)
  - `--line: #efefed` (hairline dividers)
  - `--border: #e7e7e4` (card and control borders)
  - `--ink: #191919` (primary text & active solid pills)
  - `--muted: #5c5c5c` (secondary copy, >= 4.5:1 contrast on `#ffffff` and `#f5f5f3`)
  - `--subtle: #666666` (tertiary metadata & captions)
  - Semantic accents: profit green (`--g`, `--gbg`, `--gb`), loss red (`--r`, `--rbg`, `--rb`), info/lock blue (`--bs`, `--bb`), warning amber.

## 2. Hierarchy, Spacing & Visual Polish (Refactoring UI & Better UI)

- **Establish hierarchy with weight and contrast before size**: Use `--ink` + `600/700` weight for primary values and `--muted` for supporting descriptions rather than inflating font sizes.
- **Spacing scale**: Stick to `4 / 6 / 8 / 10 / 12 / 14 / 16px` increments. Keep tighter spacing inside a group (`4–8px`) and wider spacing between distinct groups (`12–16px`).
- **One primary action per view or sheet**: Avoid competing filled buttons. Pair one primary CTA (`.cta` / solid `--ink`) with outline or ghost secondary actions (`.pill.outline`, `.pill.ghost`, `.cta.sec`).
- **Clear interactive affordance (clickable vs static text)**: Never render clickable buttons (`Share`, `Goals`, `Hours`, `Journal`, `Today`, icon buttons, or collapsible rows like `Stage journey`) as borderless transparent gray text that blends into static labels. Give every interactive button a visible `1px solid var(--border)` surface (`#fff` on soft cards, `var(--surface)` or `var(--soft)` on white) with `--ink` text, and give inline text links a subtle underline so clickable elements are unmistakable without hovering.
- **Optical alignment & radii**: Nest border radii cleanly (`12px` outer card → `10px` inner rows → `6–8px` badges/buttons). Use subtle 1px borders (`var(--border)`) and crisp minimal elevation (`0 1px 2px rgba(0,0,0,.06)` on active segmented tabs) instead of heavy drop shadows.
- **Hover states**: Always wrap hover rules in `@media (hover: hover)` so touch devices do not get sticky hover highlights.
- **Public / Private Journal Parity**: Whenever editing shared UI elements (account header, account switcher trigger, rank pill placement, 24h market session card, stage indicators, or calendar styling) in `src/pnl_ui.ts` (`/pnl/<id>`) or `src/journal_ui.ts` (`/journal`), apply the matching design update to **both** screens in the same change so public and private account views stay visually consistent.
- **Color & Dot Semantics**: Keep the 24h market session timeline colorized by session (`Asia` indigo, `LDN` amber, `NY` blue) on both public and private views, without extra leading status dots next to the session name or account stage subtitle—reserve colored dots strictly for stage legend tabs (`Eval` / `Funded` / `Live`) ↔ calendar stage pips and active live session pills.

## 3. Layout & Resilience (Better Layout)

- **Prevent flex/grid blowouts**: Put `min-width: 0` on text containers inside flex rows, and `flex-shrink: 0` + `white-space: nowrap` on compact action pills, badges, and chevrons (e.g., topbar `+ Log` button).
- **Touch targets**: Interactive rows and primary controls should maintain at least `38–48px` height (`min-height: 44–48px` for primary selectable rows like onboarding cards).
- **Empty states should guide, not dead-end**: Never show a blank grid or `0` metrics without a clear, scannable next action tailored to the user's current state (e.g., `#emptyOnboard` showing Extension, CSV, and MCP paths when an account has 0 logged days, then auto-hiding once data exists).

## 4. Typography & Numeric Clarity (Better Typography)

- **Tabular numbers**: Always apply `.num` (`font-variant-numeric: tabular-nums`) and/or `.mono` to PnL figures, clocks, percentages, win/loss ratios, and step numbers so columns and live updates never jitter.
- **Readable line heights**: Use tight line-height (`1.15–1.25`) for large KPIs and headings, and `1.35–1.45` for descriptions and setup steps.
- **Inline code**: Style technical identifiers (`extension/`, `chrome://extensions`, `/mcp`) in monospace with subtle surface fill and 1px border so users can scan steps effortlessly.

## 5. Interface Copy (Better Writing)

- **Verb-first, concrete labels**: Prefer `+ Log`, `Import CSV`, `Copy config`, `Revoke`, and `Setup guide` over vague labels.
- **Sentence case**: Use sentence case for headings, buttons, and descriptions; reserve uppercase `.mono` strictly for compact micro-labels (`11px`, `letter-spacing: .04em`) like `SYNC KEY` or `TAG FILLS TO STAGE`.
- **State what happens next**: Empty states, lock banners, and confirmation toasts should tell the trader the exact next step (e.g., `"Sync or import fills first to share daily or session cards"`).

## 6. Accessibility (Better Accessibility)

- **Semantic controls & ARIA**:
  - Use native `<button type="button">` for actions (never clickable `<div>`s).
  - Use `role="dialog" aria-modal="true"` with `aria-labelledby` on modal sheets.
  - Use `role="tablist"`, `role="tab"` (`aria-selected`, `aria-controls`), and `role="tabpanel"` (`aria-labelledby`) for tabbed sheets.
  - Hide decorative icons/chevrons with `aria-hidden="true"` and provide `aria-label` on icon-only buttons.
- **Keyboard focus**: Every interactive control must have a clear `:focus-visible` outline (`2px solid var(--ink); outline-offset: 2px`).
- **Contrast**: Keep body and secondary text at WCAG AA (`>= 4.5:1`) against its actual background (`#ffffff` or `#f5f5f3`).
- **Live feedback**: Surface async status updates (key created, copied, imported, errors) through the polite live region (`#toast` with `role="status" aria-live="polite"`).

## 7. Motion Restraint (Better Motion)

- Keep transitions fast and functional (`0.12s` on `background`, `border-color`, `color`, `opacity`).
- Avoid decorative bounce, parallax, or slow animations that delay rapid trade logging.

## Verification

After editing any SSR UI module (`src/journal_ui.ts`, `src/pnl_ui.ts`, `src/ui.ts`), run the `verify-ssr` skill check:

```bash
node .agents/skills/verify-ssr/scripts/verify_ssr.mjs
```
