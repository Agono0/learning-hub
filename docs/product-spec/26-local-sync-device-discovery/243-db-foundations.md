# Device sync: db foundations (transactions, schema, runtime DDL, seed, row limits)

**Status:** reachable - `packages/db/src/limits.ts` exists and the import graph reaches it; `packages/db/tests/schema-ddl-partial-index.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/{transaction.ts,schema.ts,schema-ddl.ts,seed.ts,limits.ts}` (read this session).

### DISC-1086 Transaction helpers contract

- **What it does:** `packages/db/src/transaction.ts` (45 lines) is the standard transaction atomicity helpers.
- **Repo placement:** `packages/db/src/transaction.ts`.
- **Rules:**
  - Transactions are strictly synchronous across better-sqlite3 and the sqlite-wasm shim (both share drizzle's sync session); passing an async function throws TypeError, so all asynchronous work must precede withTransaction; uses BEGIN IMMEDIATE to acquire the write lock up front, preventing lock-upgrade deadlocks under concurrent multi-process access.
- **Acceptance:**
  - [ ] Async transaction bodies throw.
  - [ ] Writes take BEGIN IMMEDIATE.
- **Baseline:** [x] Implemented: `packages/db/src/transaction.ts` shipped.
- **Dependencies:** drizzle-orm/better-sqlite3.
- **Notes:** The atomicity rule every write path inherits.

### DISC-1087 SQLite schema contract

- **What it does:** `packages/db/src/schema.ts` (2741 lines) is the complete SQLite schema in Drizzle ORM.
- **Repo placement:** `packages/db/src/schema.ts`.
- **Rules:**
  - Dates are ISO-8601 strings; JSON payloads use text mode json; append-only event tables are never mutated: stats derive via SQL views.
- **Acceptance:**
  - [ ] Event tables have no update paths.
  - [ ] Stats come from views.
- **Baseline:** [x] Implemented: `packages/db/src/schema.ts` shipped.
- **Dependencies:** drizzle-orm; `@learning-hub/core` types.
- **Notes:** The single schema both drivers share.

### DISC-1088 Runtime DDL contract

- **What it does:** `packages/db/src/schema-ddl.ts` (175 lines) generates runtime DDL from schema.ts so both drivers create any missing table on open without drizzle-kit push (a Node CLI that cannot run in the native webview and that users forget after updating).
- **Repo placement:** `packages/db/src/schema-ddl.ts`.
- **Rules:**
  - Statements regenerate from the drizzle schema via getTableConfig, the same source drizzle-kit uses, so DDL can never drift from schema.ts; everything is IF NOT EXISTS; apply order is tables, then migrations (adding missing columns), then indexes, because a new index may reference a column only a migration adds.
- **Acceptance:**
  - [ ] DDL derives from the schema, never hand-written.
  - [ ] Apply order is tables, migrations, indexes.
- **Baseline:** [x] Implemented: `packages/db/src/schema-ddl.ts` shipped.
- **Dependencies:** drizzle-orm getTableConfig.
- **Cross-references:** Duplicate of PLAT-1269 (canonical) for the same subject.
- **Notes:** Drift-proof by construction.

### DISC-1089 Seed data contract

- **What it does:** `packages/db/src/seed.ts` (824 lines) is the seed data loader.
- **Repo placement:** `packages/db/src/seed.ts`.
- **Rules:**
  - Idempotent: missing curated rows are added, existing rows are never touched, so user favorites and added quotes survive re-seeding; quote policy: famous widely-documented quotes only, and popular-but-loose attributions say so in the context field.
- **Acceptance:**
  - [ ] Re-seeding never touches existing rows.
  - [ ] Loose attributions are labeled.
- **Baseline:** [x] Implemented: `packages/db/src/seed.ts` shipped.
- **Dependencies:** `./index`; schema tables.
- **Notes:** Attribution honesty is a recorded content rule.

### DISC-1090 Row limit guard contract

- **What it does:** `packages/db/src/limits.ts` (16 lines) is the row-limit guard for repository queries.
- **Repo placement:** `packages/db/src/limits.ts`.
- **Rules:**
  - SQLite treats LIMIT -1 as no limit and binds NaN/undefined as NULL (also no limit), so unvalidated caller input could turn a bounded list into a full-table read; `rowLimit` always returns a finite integer in [0, max], with MAX_ROW_LIMIT 10,000 and non-finite or negative input falling back.
- **Acceptance:**
  - [ ] No query path accepts an unbounded limit.
- **Baseline:** [x] Implemented: `packages/db/src/limits.ts` shipped.
- **Dependencies:** None.
- **Cross-references:** Duplicate of PLAT-1267 (canonical) for the same module; PLAT-1044 covers the test file.
- **Notes:** Small guard, large blast radius.
