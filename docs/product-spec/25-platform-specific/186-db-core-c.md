# Platform persistence: db core C (migration runner, registry, review engine, wasm shim, wasm drizzle)

**Status:** reachable - `packages/db/src/driver/sqlite-wasm-drizzle.ts` exists and the import graph reaches it; `packages/db/tests/sqlite-wasm-driver.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/migrations/{runner,index}.ts`, `packages/db/src/review-service.ts`, and `packages/db/src/driver/sqlite-wasm{,-drizzle}.ts` (read this session).

### PLAT-1341 Migration runner contract

- **What it does:** migrations/runner.ts (158 lines) is the versioned, idempotent schema migration runner for both drivers (better-sqlite3 on Node, sqlite-wasm in the native apps' webview worker).
- **Repo placement:** `packages/db/src/migrations/runner.ts` over the RawSqliteHandle.
- **Rules:**
  - Tables are created from schema.ts by two tools (drizzle-kit push on Node, runtime DDL in the webview), so a fresh database already has the newest columns and every migration step must be idempotent: add this column if missing, create this index if not exists.
  - Each applied migration is recorded in schema_migrations; steps run once per database, in order, inside a transaction.
  - The one rule: schema.ts is the source of truth; a migration only brings existing databases up to what schema.ts already declares and never invents a column the schema does not have.
  - MigrationContext hands every step idempotent helpers: hasTable, hasColumn, addColumn (returns true when added), and createIndex with an optional unique flag; identifiers quote safely (double quotes doubled).
  - The report lists exactly which migrations applied this run plus the highest recorded version.
- **Acceptance:**
  - [ ] Running the runner twice applies nothing the second time.
  - [ ] A migration never adds a column schema.ts does not declare.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/runner.ts` shipped.
- **Dependencies:** DISC-467, DISC-478, PLAT-1336.
- **Cross-references:** Duplicate of DISC-478 (canonical) for the same subject.
- **Notes:** Idempotent steps are what let one runner serve a fresh webview database and a two-year-old Node database with the same code.

### PLAT-1342 Migration registry contract

- **What it does:** migrations/index.ts (93 lines) is the ordered migration registry: 37 shipped migrations (001 baseline through 037 arena-session-drill-of).
- **Repo placement:** `packages/db/src/migrations/index.ts` exporting the MIGRATIONS array.
- **Rules:**
  - To change existing databases: edit schema.ts first, then add NNN-short-name.ts whose steps use only the idempotent helpers, then append it to MIGRATIONS.
  - Never reorder, renumber, or edit a migration that has shipped.
  - The header points at the repo's AGENTS.md "Change the database" section, recorded here as a descriptive fact about the repo's own conventions.
  - New migrations are numbered at implementation time (next free number after 037).
- **Acceptance:**
  - [ ] MIGRATIONS ids are zero-padded and strictly increasing.
  - [ ] A shipped migration file never changes content.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/index.ts` shipped.
- **Dependencies:** PLAT-1341, PLAT-1340, DISC-467.
- **Notes:** Append-only registry: history is the audit trail for every database in the wild.

### PLAT-1343 Canonical review engine contract

- **What it does:** review-service.ts (432 lines) is the canonical spaced-repetition review engine shared across the web UI, matching games, the MCP server, and the terminal CLI.
- **Repo placement:** `packages/db/src/review-service.ts` over cards, decks, revlog, streaks, and userSettings with ts-fsrs DefaultScheduler and core recordActivity, outcomeFrom, cardRowToFsrs, fsrsToCardRow, parseFsrsWeights, and eventBus.
- **Rules:**
  - Every review commits in one atomic synchronous transaction: card update, revlog row, streak update, XP through awardXp, and Elo through applySkillResponse (PLAT-1334) commit or roll back together.
  - ReviewResult reports the card before and after, the revlog row, the streak, XP earned, and the Elo delta.
  - updateStreakInTx preserves current and best streaks safely (the header marks this the DEF-001 fix, recorded descriptively): it reads the single streaks row, applies core recordActivity, and updates or inserts, defaulting freezes to 2.
  - Schedulers cache by (desiredRetention, weights) with retention clamped to 0.5 to 0.97 and weights keyed by their 4-decimal rendering, so identical configs share one FSRS-6 scheduler.
  - ReviewOptions.afterReviews runs inside the same transaction after all rows apply and before commit: an arena settlement whose rewards depend on review outcomes hooks here, and a throw aborts the whole batch.
  - CardNotFoundError maps to 404 and ValidationError to 400 at the route layer.
- **Acceptance:**
  - [ ] A throw inside afterReviews rolls back every review row in the batch.
  - [ ] A review for a missing card raises CardNotFoundError.
  - [ ] Two reviews with equal retention and weights share a scheduler instance.
- **Baseline:** [x] Implemented: `packages/db/src/review-service.ts` shipped.
- **Dependencies:** PLAT-1283, PLAT-1334, PLAT-1282, DISC-449.
- **Notes:** The header also cites Feature 10, Addon 10, DEF-001, and DEF-005 as the repo's internal feature references, recorded descriptively. The single-grading-path doctrine is DISC-733's family.

### PLAT-1344 sqlite-wasm driver shim contract

- **What it does:** driver/sqlite-wasm.ts (585 lines) is a better-sqlite3-compatible shim over the sqlite.org wasm build, so the repo's synchronous drizzle code runs unchanged in browsers and native webviews.
- **Repo placement:** `packages/db/src/driver/sqlite-wasm.ts` over @sqlite.org/sqlite-wasm (oo1 API).
- **Rules:**
  - It reproduces exactly the Database and Statement surface drizzle-orm/better-sqlite3 consumes: prepare, exec, pragma, transaction with default, deferred, immediate, and exclusive variants, close, inTransaction; and get, all, run (changes plus lastInsertRowid), iterate, raw, bind, reset.
  - run() converts sqlite3_changes64 and sqlite3_last_insert_rowid from BigInt to Number when safe, matching better-sqlite3's default non-safeIntegers behavior; oversized values stay BigInt.
  - Transactions mirror better-sqlite3's implementation verbatim: BEGIN variants with COMMIT and ROLLBACK, savepoint fallback when nested, and the promise-returning guard.
  - Binding parity: null, number, string, and bigint bind as-is; Buffer binds as BLOB; boolean binds as 0 or 1; BLOBs read back as Uint8Array converted to Buffer.
  - VFS is never hardcoded: real database images pass as Uint8Array bytes via sqlite3_deserialize in Node (the in-memory emscripten FS never touches the host filesystem); the browser passes vfs opfs-sahpool for real persistence; WAL silently degrades to DELETE on shared-nothing VFSes.
- **Acceptance:**
  - [ ] The stock drizzle better-sqlite3 driver accepts the shim with no session customization.
  - [ ] A transaction nested inside another uses a savepoint.
- **Baseline:** [x] Implemented: `packages/db/src/driver/sqlite-wasm.ts` shipped.
- **Dependencies:** DISC-836, PLAT-1254, DISC-834.
- **Notes:** The header marks this a de-risk spike that proved the approach; the caveat about WAL degrading on opfs-sahpool is pinned there as a known platform fact.

### PLAT-1345 Wasm drizzle instance contract

- **What it does:** driver/sqlite-wasm-drizzle.ts (41 lines) builds the drizzle instance on top of the wasm shim with no custom session.
- **Repo placement:** `packages/db/src/driver/sqlite-wasm-drizzle.ts` wrapping createWasmLearningHubDb.
- **Rules:**
  - The proven approach: drizzle-orm/better-sqlite3 consumes only client.prepare (run, all, get, and raw forms, with nested-transaction savepoints going through session.run) and client.transaction (drizzle calls the variant named by config.behavior, defaulting to deferred); the shim implements both exactly.
  - The stock drizzle factory accepts the shim structurally; the only concession is a TypeScript cast because the parameter is typed as the native class while nothing checks the prototype at runtime.
  - The returned type mirrors the app's LearningHubDB shape with $client exposing the wasm database.
- **Acceptance:**
  - [ ] A repo query runs identically over the wasm-backed instance.
  - [ ] Nested writes inside a wasm transaction use savepoints and commit atomically.
- **Baseline:** [x] Implemented: `packages/db/src/driver/sqlite-wasm-drizzle.ts` shipped.
- **Dependencies:** PLAT-1344, DISC-836, PLAT-1265.
- **Notes:** Forty-one lines is the entire glue: the shim does the work, this file just hands it to drizzle.
