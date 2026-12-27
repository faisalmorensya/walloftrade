---
name: d1-migration
description: >-
  Runbook for adding or modifying Cloudflare D1 SQLite database schema in WallOfTrade.
  Use this skill whenever adding tables, columns, constraints, or indexes, or updating
  schema.sql, migrations/, or wrangler bindings.
---

# WallOfTrade D1 Database Migration

Follow this checklist whenever changing the D1 schema so incremental remote upgrades and fresh local installs never drift out of sync.

## Steps

1. **Determine the next migration number**:
   List `migrations/` and increment the highest 3-digit number (e.g., `migration_019.sql` → `migration_020.sql`).
   ```bash
   ls migrations/
   ```

2. **Create `migrations/migration_0XX.sql`**:
   - Start with a brief `-- Migration 0XX: <summary>` comment.
   - Write strictly DDL statements (`CREATE TABLE`, `ALTER TABLE`, `CREATE INDEX`, etc.) compatible with SQLite / Cloudflare D1.
   - **Never** include production IDs, secrets, emails, real API keys, or user data.

3. **Update `schema.sql`**:
   - Mirror the exact same table/column/index/constraint change in `schema.sql` so fresh `npm run db:local` installs produce the same schema as running all migrations.

4. **Register the migration script in `package.json`**:
   - Add a matching entry under `"scripts"`:
     ```json
     "db:migrate:0XX": "wrangler d1 execute walloftrade-db --remote --file=./migrations/migration_0XX.sql"
     ```

5. **Keep `wrangler.example.toml` in sync (if bindings/vars changed)**:
   - `wrangler.toml` is gitignored. If you added a new binding or environment variable, add a sanitized placeholder entry to `wrangler.example.toml`.

6. **Update TypeScript row/DTO types**:
   - Update affected interfaces in `src/types.ts`, `src/journal.ts`, or `src/index.ts`.

## Verification

1. Type-check the worker:
   ```bash
   ./node_modules/.bin/tsc --noEmit
   ```
2. Validate the fresh schema locally (optional if local D1 is initialized):
   ```bash
   npm run db:local
   ```
3. **Safety guardrail**: Never execute `npm run db:migrate:0XX` (`--remote`) or `npm run deploy` unless the user explicitly asks to apply remote migrations or deploy.
