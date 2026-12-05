# Core contracts: db internals (row limits, transactions, merge, driver-agnostic client)

**Status:** reachable - `packages/db/src/index.ts` exists and the import graph reaches it; `packages/db/tests/link-index-resolution.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/{limits,transaction,sync,index}.ts` (read this session).

### DISC-833 Row-limit guard contract

- **What it does:** limits.ts (16 lines) is the rowLimit guard every repository list query routes caller-supplied limits through.
- **Repo placement:** `packages/db/src/limits.ts`, a single pure function plus the MAX_ROW_LIMIT constant (10,000).
- **Rules:**
  - SQLite treats LIMIT -1 as no limit and binds NaN and undefined as NULL (also no limit), so unvalidated input (a CLI flag, MCP argument, or query string) could turn a bounded list into a full-table read; rowLimit exists to make that impossible.
  - rowLimit always returns a finite integer in the range 0 to max: non-finite or negative input falls back to the fallback (default 50), and any value above max clamps.
  - Fractional limits floor to an integer.
- **Acceptance:**
  - [ ] rowLimit(-1), rowLimit(NaN), and rowLimit(undefined) each return the fallback.
  - [ ] rowLimit(100000) returns 10,000.
- **Baseline:** [x] Implemented: `packages/db/src/limits.ts` shipped.
- **Dependencies:** PLAT-1031.
- **Notes:** Sixteen lines is the whole file; the guard works because every repo calls it, which PLAT-1031 audits.

### DISC-834 Transaction helper contract

- **What it does:** transaction.ts (45 lines) is the withTransaction helper every multi-row write in packages/db runs through.
- **Repo placement:** `packages/db/src/transaction.ts` over drizzle-orm/better-sqlite3.
- **Rules:**
  - Transactions are strictly synchronous on both drivers (better-sqlite3 and the sqlite-wasm shim share drizzle's sync session); passing an async function throws TypeError, and the NonPromise type makes an async callback a compile-time error.
  - All asynchronous work must precede withTransaction; nothing awaited inside.
  - Every transaction opens with behavior immediate (BEGIN IMMEDIATE), acquiring the write lock up front to prevent SQLite lock-upgrade deadlocks under concurrent multi-process access.
  - Return commits; a thrown exception rolls back. writeTransaction is an alias with identical semantics.
- **Acceptance:**
  - [ ] An async callback fails at compile time, and at runtime if forced.
  - [ ] A callback that throws leaves the database unchanged.
- **Baseline:** [x] Implemented: `packages/db/src/transaction.ts` shipped.
- **Dependencies:** DISC-449.
- **Cross-references:** DISC-463 pins the test file.
- **Notes:** DISC-449 records the merge guarantees; this module is the mechanism those guarantees lean on.

### DISC-835 Smart-merge sync contract

- **What it does:** sync.ts (1252 lines) is the non-destructive multi-device mergeBackup plus the device-local cloud sync configuration repository.
- **Repo placement:** `packages/db/src/sync.ts` over raw SQLite handles with core rescheduleCardHistory and the backup module's topologicalOrder, backupFileSchema, and normalizeBackupValue.
- **Rules:**
  - Append-only event tables (revlog, revlog_undos, xp_events, elo_events, friction_events, course_exam_attempts) strictly union-merge: zero rows are ever deleted or overwritten (the header cites the repo's Hard Rule #8, recorded descriptively).
  - Concurrent offline reviews on the same card union into revlog and replay chronologically through rescheduleCardHistory, producing the exact FSRS-6 memory state from the combined log.
  - Colliding autoincrement ids created independently offline remap through topological parent-to-child foreign-key idMap translation.
  - Device-local secrets (sync_configs, the AI API key and headers in user_settings, the online_identity key pair) never leave the device and are never wiped by incoming payloads.
  - MergeResult reports tablesProcessed, inserted, updated, tombstoned, and rescheduledCards so every merge is auditable.
- **Acceptance:**
  - [ ] Merging two devices' revlogs yields the union, and the rescheduled card state equals a from-scratch replay of that union.
  - [ ] An incoming payload cannot overwrite the local AI key or identity key pair.
- **Baseline:** [x] Implemented: `packages/db/src/sync.ts` shipped.
- **Dependencies:** DISC-449, DISC-461, DISC-825, PLAT-1304.
- **Cross-references:** PLAT-1266 and DISC-1081 are a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The four numbered guarantees in the header are the merge contract; DISC-449 anchors them as doctrine.

### DISC-836 Driver-agnostic database client contract

- **What it does:** index.ts (519 lines) is the database client: the same schema and service code runs on two interchangeable raw SQLite handles, better-sqlite3 (Node) and sqlite-wasm (browser and worker).
- **Repo placement:** `packages/db/src/index.ts` over drizzle-orm/better-sqlite3 with paths, migrations, and schema-ddl.
- **Rules:**
  - Both handles satisfy the structural RawSqliteHandle contract (prepare, transaction) and wrap with the stock drizzle driver, so the drizzle code path is identical on both; the wasm shim loads lazily so Node consumers never touch the wasm glue.
  - On open, every instance gets ensureSchema, ensureCascadeForeignKeys, and ensureViews applied.
  - The db export is a lazy Proxy resolving the active instance on first property access: Node auto-inits better-sqlite3 synchronously (zero-config); a browser or worker must await initDb with the sqlite-wasm driver first.
  - The active instance caches on globalThis so dev hot-reloads reuse it instead of leaking connections.
  - better-sqlite3 stays in the Next.js serverExternalPackages allowlist so the bundler never rewrites the native driver.
- **Acceptance:**
  - [ ] The same repo function runs unchanged against both drivers.
  - [ ] A second import after a hot reload reuses the cached instance.
- **Baseline:** [x] Implemented: `packages/db/src/index.ts` shipped.
- **Dependencies:** DISC-467, DISC-478, PLAT-1265.
- **Notes:** One structural contract, two drivers: that is what lets the browser, the worker, and the server share all 69 repository modules verbatim.
