# 26. Sync storage: database runtime substrate as implemented

**Status:** reachable - `packages/db/src/index.ts` exists and the import graph reaches it; `packages/db/tests/link-index-resolution.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries document the database runtime every sync guarantee in this folder stands on: connection pragmas, idempotent schema setup, views, the migration runner and the row-limit guard. Every baseline below was read in code.

### DISC-367 Connection pragma contract

- **Parent / sub-features:** DISC-000; durability context for DISC-358 and DISC-360.
- **What it does:** Every raw SQLite handle opened through `packages/db/src/index.ts` gets the same five pragmas. They define the durability and concurrency envelope the sync engine relies on: WAL journaling, balanced synchronous level, a bounded busy wait, automatic WAL checkpointing and enforced foreign keys.
- **Rules and edge cases:**
  1. The pragma set is exactly `journal_mode = WAL`, `synchronous = NORMAL`, `busy_timeout = 5000`, `wal_autocheckpoint = 1000`, `foreign_keys = ON`; `journal_mode` is the only file-writing pragma.
  2. Read-only handles skip `journal_mode` entirely, so opening a database read-only never mutates the file.
  3. On shared-nothing wasm VFSes (for example opfs-sahpool) `journal_mode = WAL` silently degrades to DELETE; the code accepts this because a single connection makes rollback journaling sufficient, and the degradation is documented in a code comment, not discovered later.
  4. `busy_timeout = 5000` bounds lock waits; a longer stall surfaces as an error the caller sees, never a silent hang.
  5. `foreign_keys = ON` is per-connection in SQLite, so every handle factory must apply it; the merge engine's cascade behavior depends on it.
- **Data:** connection state only; no schema change.
- **API and events:** applied inside the raw handle factories (`createBetterSqlite3Raw`, wasm equivalents); no routes.
- **UI:** no direct surface.
- **Repo placement:** `packages/db/src/index.ts` (`applyPragmas` near line 287).
- **Dependencies:** DISC-363, DISC-364, DISC-358.
- **Acceptance:**
  - [ ] A dump of `PRAGMA journal_mode`, `synchronous`, `busy_timeout`, `wal_autocheckpoint` and `foreign_keys` on any app handle matches rule 1.
  - [ ] Opening read-only never changes the database file's bytes.
  - [ ] A competing writer stall errors after about 5 seconds.
  - [ ] A foreign-key violation is rejected on any handle.
- **Test plan:** pragma assertion test per driver; read-only open test with file hashing; contention test with two writers.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/index.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-368 Idempotent schema, migrations and views

- **Parent / sub-features:** DISC-367; backup boundaries in DISC-354.
- **What it does:** Opening the app database always converges it to the current shape: `ensureSchemaTables`, `runMigrations` over the ordered migration list, `ensureSchemaIndexes` and `ensureViews` run on every open. The same functions back `npm run db:push`, which exists because `drizzle-kit push` crashes when the app's views or FTS5 table already exist.
- **Rules and edge cases:**
  1. Schema setup is idempotent: running it on a current database changes nothing, and `db:push` reports the resulting table count and migration version, for example `[db:push] Schema ready at <path> (N tables, migration v37)`.
  2. The migration list is ordered and the last shipped migration is `037-arena-session-drill-of.ts`; per the lane rule, new migration numbers in entries are placeholders assigned at implementation.
  3. Migration state lives in `schema_migrations` (max id is the reported version); the table is on the merge skip list (DISC-355) so a sync payload never rewrites another device's migration history.
  4. Three views regenerate with `CREATE VIEW IF NOT EXISTS` on open: `v_true_retention` (retention over reviews in state 2+, excluding undone reviews via `revlog_undos`), `v_daily_reviews` (per-day counts, correct count, average milliseconds, same undo exclusion) and `v_xp_daily` (per-day XP sums from `xp_events`).
  5. The FTS5 table `fts_search` is part of the idempotent setup, which is exactly the case that breaks `drizzle-kit push`; any schema tool change must preserve this property.
- **Data:** tables created per `packages/db/src/schema-ddl.ts`; migrations in `packages/db/src/migrations/`; views as listed; no schema change from these entries.
- **API and events:** `initDb`, `getDb`, `setDb`, `getRawDb`, the `db` proxy export, and the `db:push` script (`packages/db/src/push.ts`).
- **UI:** no direct surface.
- **Repo placement:** `packages/db/src/index.ts` (open path near line 216, `ensureViews` line 230), `packages/db/src/migrations/runner.ts`, `packages/db/src/push.ts`.
- **Dependencies:** DISC-355, DISC-367; research `sqlite-storage-guarantees-20.md` (background only).
- **Acceptance:**
  - [ ] Opening a current database twice produces identical schema and data.
  - [ ] `db:push` succeeds on a database that already has the views and FTS table.
  - [ ] A fresh database reaches the same table count and migration version as an upgraded one.
  - [ ] Undone reviews never count in either retention view.
  - [ ] `schema_migrations` never appears in an exported backup's table set (DISC-355).
- **Test plan:** open-twice idempotency test; fresh-versus-upgraded schema diff test; view correctness fixtures with undo rows.
- **Sources:** code as read at 37105ab (verified); lane brief names `../research/sqlite-storage-guarantees-20.md` for background (file itself not opened for this entry).
- **Baseline:** [x] `packages/db/src/index.ts`, `packages/db/src/push.ts`, `packages/db/src/migrations/`.
- **Arabic and RTL:** FTS content keeps original script and direction.

### DISC-369 Row-limit guard for repository queries

- **Parent / sub-features:** DISC-000; used by every list surface that sync or channel code exposes.
- **What it does:** `rowLimit` clamps caller-supplied limits for repository queries. It exists because SQLite treats `LIMIT -1` as "no limit" and binds `NaN` or `undefined` as NULL (also no limit), so unvalidated input from a CLI flag, an MCP argument or a query string could otherwise turn a bounded list into a full-table read.
- **Rules and edge cases:**
  1. The absolute ceiling is `MAX_ROW_LIMIT = 10,000`; no caller can exceed it.
  2. Non-number, non-finite or negative input falls back to the caller's `fallback` (default 50), itself clamped to the ceiling.
  3. Valid input floors to an integer and clamps to the ceiling; zero is a legal limit and returns zero rows.
  4. Every repository list function that accepts an external limit routes through this guard; bypassing it is a review finding.
- **Data:** none; pure function.
- **API and events:** consumed by repositories and the CLI/MCP argument paths; no routes of its own.
- **UI:** no direct surface.
- **Repo placement:** `packages/db/src/limits.ts` (whole file, 16 lines, verified at 37105ab).
- **Dependencies:** DISC-348; PLAT-696 (CLI scripting contract stability), PLAT-718 (MCP server security review).
- **Acceptance:**
  - [ ] `rowLimit(-1)` returns the fallback, not "no limit".
  - [ ] `rowLimit(NaN)` and `rowLimit(undefined)` return the fallback.
  - [ ] `rowLimit(999999)` returns 10,000.
  - [ ] `rowLimit(0)` returns 0.
  - [ ] `rowLimit(12.9)` returns 12.
- **Test plan:** unit tests for the boundary table in the acceptance list; repository audit for unguarded limit parameters.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/limits.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-370 Database handle lifecycle and driver selection

- **Parent / sub-features:** DISC-367; wasm substrate in DISC-363..366.
- **What it does:** `initDb` picks a driver (native better-sqlite3 by default, sqlite-wasm when asked), resolves the path, applies pragmas, converges schema and views, and registers the instance behind the `db` proxy. `getRawDb` hands out the raw handle the merge and backup engines use. The native addon loads bundler-opaque so browser bundles never pull it in.
- **Rules and edge cases:**
  1. The native better-sqlite3 addon loads through a runtime `createRequire`, deliberately opaque to bundlers; its failure error tells browser or worker callers to use `initDb({ driver: "sqlite-wasm", path | bytes })` instead.
  2. Path resolution goes through `resolveDbPath(opts.path)` with explicit paths short-circuiting; parent directories are created recursively before open.
  3. The wasm driver opens from a path or from raw bytes (`opts.bytes`), which is how a browser restores a synced database file without a filesystem.
  4. Read-only opens skip the file-writing pragma (DISC-367 rule 2) and exist for inspection tooling.
  5. The exported `db` is a proxy that forwards to the registered instance, so modules import once and still get the right driver after `initDb` or `setDb`.
  6. A second `initDb` without need is a bug surface: tests use `setDb` explicitly to swap instances.
- **Data:** none beyond connection state; no schema change.
- **API and events:** `initDb`, `getDb`, `setDb`, `getRawDb`, `db`, `resolveDbPath`, `resolveImagesDir` exported from `packages/db/src/index.ts`.
- **UI:** no direct surface.
- **Repo placement:** `packages/db/src/index.ts` (loader near line 255, factories near lines 295-330, lifecycle near lines 403-480), `packages/db/src/paths.ts`.
- **Dependencies:** DISC-363, DISC-365, DISC-367, DISC-368.
- **Acceptance:**
  - [ ] Importing the package in a browser bundle never includes the native addon.
  - [ ] The native-load failure message names the wasm alternative.
  - [ ] Opening from bytes yields a working database equal to the file original.
  - [ ] A missing parent directory is created, not an error.
  - [ ] `getDb` after `setDb` returns the swapped instance through the proxy.
- **Test plan:** bundler test asserting the addon's absence from the browser artifact; bytes-restore round trip; proxy swap test.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/index.ts`.
- **Arabic and RTL:** paths may contain Arabic; no transformation applied.
