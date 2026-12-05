# Platform contracts: database package (backup, merge, limits, transactions, paths, DDL)

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/{backup.ts,sync.ts,limits.ts,transaction.ts,paths.ts,schema-ddl.ts}` (read this session).

### PLAT-1265 Whole-database backup contract

- **What it does:** packages/db/src/backup.ts (311 lines) implements whole-database backup and restore: a plain-JSON envelope that round-trips every schema table.
- **Repo placement:** `packages/db/src/backup.ts` (backupAll, restoreAll).
- **Rules:**
  - backupAll dumps every table into `{ version, exportedAt, tables }` with raw SQLite rows: DB column names, booleans as 0/1, JSON columns as stored TEXT.
  - restoreAll validates the envelope with zod, then truncates and reinserts everything inside one transaction with PRAGMA defer_foreign_keys.
  - Rows insert with explicit ids, so append-only event tables keep their ids.
- **Acceptance:**
  - [ ] A backup round-trips byte-identical row content.
  - [ ] A malformed envelope rejects at zod validation.
- **Baseline:** [x] Implemented: `packages/db/src/backup.ts` shipped.
- **Dependencies:** DISC-460, DISC-461.
- **Cross-references:** Duplicate of PLAT-1331 (canonical) for the same subject.
- **Notes:** Raw rows, not a friendly export: the format's job is exact restoration, not readability.

### PLAT-1266 Smart merge sync contract

- **What it does:** packages/db/src/sync.ts (1252 lines) implements non-destructive multi-device Smart Merge (mergeBackup) and the device-local Cloud Sync configuration repository.
- **Repo placement:** `packages/db/src/sync.ts` (the header names the repo's own Hard Rule #8 as the source of the union-merge guarantee).
- **Rules:**
  - Append-only event tables (revlog, revlog_undos, xp_events, elo_events, friction_events, course_exam_attempts) union-merge strictly: zero rows are ever deleted or overwritten.
  - Concurrent offline reviews on the same card union into revlog and replay chronologically through rescheduleCardHistory, producing the exact FSRS-6 memory state from the combined log.
  - Colliding autoincrement ids created offline remap cleanly.
- **Acceptance:**
  - [ ] A two-device merge preserves every event row.
  - [ ] Replayed FSRS state matches a single-device history with the same reviews.
- **Baseline:** [x] Implemented: `packages/db/src/sync.ts` shipped.
- **Dependencies:** DISC-449, DISC-330, LSYN-006.
- **Cross-references:** Duplicate of DISC-835 (canonical) for the same subject under a spelling variant. DISC-1081 covers the same subject.
- **Notes:** This is the merge guarantee (DISC-449) implemented: the replay rule is why two offline devices converge to identical memory state.

### PLAT-1267 Row limit guard contract

- **What it does:** packages/db/src/limits.ts (16 lines) is the row-limit guard for repository queries: rowLimit always returns a finite integer in [0, max].
- **Repo placement:** `packages/db/src/limits.ts` (MAX_ROW_LIMIT 10,000, rowLimit).
- **Rules:**
  - SQLite treats LIMIT -1 as no limit and binds NaN/undefined as NULL (also no limit), so unvalidated caller input can turn a bounded list into a full-table read.
  - Non-finite or negative input falls back to the fallback (default 50); the cap is MAX_ROW_LIMIT.
- **Acceptance:**
  - [ ] -1, NaN, and undefined inputs produce the fallback, not an unbounded query.
- **Baseline:** [x] Implemented: `packages/db/src/limits.ts` shipped.
- **Dependencies:** DISC-742.
- **Cross-references:** DISC-1090 is a duplicate entry for the same module (this entry is canonical, recorded in the duplicate-reconciliation pass). PLAT-1044 pins the test file.
- **Notes:** Sixteen lines that close a whole injection class: every repo query goes through this guard.

### PLAT-1268 Transaction and path contract

- **What it does:** packages/db/src/transaction.ts (45 lines) and paths.ts (35 lines) pin transaction atomicity helpers and database path resolution.
- **Repo placement:** `packages/db/src/{transaction,paths}.ts` (withTransaction, resolveDbPath).
- **Rules:**
  - Transactions are strictly synchronous on both drivers (better-sqlite3 and the sqlite-wasm shim share the sync session); an async function throws TypeError, so all async work precedes withTransaction.
  - Transactions use BEGIN IMMEDIATE to acquire the write lock up front, preventing lock-upgrade deadlocks under concurrent multi-process access.
  - resolveDbPath: an explicit argument wins (workers inject a Tauri-provided path), then LEARNING_HUB_DB, then walking up from cwd to the repo root's data/learning-hub.db.
- **Acceptance:**
  - [ ] An async transaction function throws before starting.
  - [ ] Path resolution follows the pinned priority.
- **Baseline:** [x] Implemented: `packages/db/src/{transaction,paths}.ts` shipped.
- **Dependencies:** PLAT-1265, PLAT-1251.
- **Notes:** The sync-only rule looks restrictive and is the opposite: it is what makes the same transaction code correct in Node and in the webview.

### PLAT-1269 Runtime DDL contract

- **What it does:** packages/db/src/schema-ddl.ts (175 lines) generates runtime DDL from schema.ts so both drivers create any missing table on open, without drizzle-kit push.
- **Repo placement:** `packages/db/src/schema-ddl.ts` (ensureSchema path in ./index applies tables, then migrations, then indexes).
- **Rules:**
  - CREATE TABLE and INDEX statements regenerate from the drizzle schema via getTableConfig, the same source drizzle-kit uses, so DDL can never drift from schema.ts.
  - Everything is IF NOT EXISTS: a no-op on an up-to-date database.
  - drizzle-kit push cannot run in the native apps' webview and users forget it after updating; runtime DDL closes both gaps.
- **Acceptance:**
  - [ ] Opening an empty database yields the full schema.
  - [ ] Opening an up-to-date database changes nothing.
- **Baseline:** [x] Implemented: `packages/db/src/schema-ddl.ts` shipped.
- **Dependencies:** DISC-467, DISC-478.
- **Cross-references:** DISC-1088 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The apply order (tables, then migration column adds, then indexes) exists because a new index may reference a migrated column.
