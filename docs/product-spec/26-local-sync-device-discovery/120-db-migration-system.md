# Database migration system contracts

Grounded in `packages/db/src/migrations/{runner,index}.ts` and `packages/db/tests/{search,sp-views-migration}.test.ts` (headers and bodies read this session).

### DISC-478 Migration runner contract

- **What it does:** src/migrations/runner.ts runs versioned, idempotent schema migrations through one runner shared by both drivers (better-sqlite3 on Node, sqlite-wasm in the webview worker).
- **Repo placement:** `packages/db/src/migrations/runner.ts`.
- **Rules:**
  - Every migration step must be idempotent, "add this column IF it is missing", "create this index IF NOT EXISTS", because fresh databases already have the newest columns: Node gets them from `drizzle-kit push`, and the webview from runtime DDL, both straight out of schema.ts.
  - The runner records each applied migration in `schema_migrations`, so steps run once per database, in order, inside a transaction.
  - `schema.ts` is the one rule: a migration only brings existing databases up to what schema.ts already declares, and never invents a column the schema does not have.
  - The runner returns a `MigrationReport` (applied ids and names, plus the highest recorded version), so upgrades are auditable.
  - A failing migration aborts its transaction and records nothing, leaving the database at its previous version.
- **Acceptance:**
  - [ ] Running the runner twice applies zero migrations the second time.
  - [ ] A migration's steps all succeed against a database that already has the target columns.
  - [ ] A mid-migration failure leaves `schema_migrations` unchanged.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/runner.ts` shipped.
- **Dependencies:** DISC-374, DISC-467.
- **Cross-references:** PLAT-1341 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Idempotency is forced by the two creation paths; a non-idempotent migration breaks fresh installs, which never need it.

### DISC-479 Migration registry rules

- **What it does:** src/migrations/index.ts is the ordered migration registry and the documented procedure for changing existing databases.
- **Repo placement:** `packages/db/src/migrations/index.ts`.
- **Rules:**
  - The change procedure is fixed: edit schema.ts first (the source of truth; fresh databases get it directly), then add `NNN-short-name.ts` whose steps bring older databases up to that schema using only the idempotent helpers, then append it to `MIGRATIONS`.
  - Never reorder, renumber, or edit a migration that has shipped; history is immutable once a database could have applied it.
  - The registry ends at migration 037 today; spec references to future migrations say "new migration, number assigned at implementation".
  - Migration ids are zero-padded, strictly increasing numbers with short kebab-case names.
  - The index imports every migration module explicitly; a migration that exists but is not registered does not run, and that is a defect the registry makes visible.
- **Acceptance:**
  - [ ] `MIGRATIONS` is strictly increasing by id with no gaps in application order.
  - [ ] A shipped migration's file hash does not change in a later commit.
  - [ ] Every file in the migrations directory appears in the registry.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/index.ts` shipped, 001 through 037 registered.
- **Dependencies:** DISC-478, DISC-467.
- **Notes:** Immutability of shipped migrations is what makes "the database at version N" a meaningful statement.

### DISC-480 Migration context helpers

- **What it does:** src/migrations/runner.ts's `MigrationContext` hands every migration step a set of idempotent helpers over one raw connection.
- **Repo placement:** `packages/db/src/migrations/runner.ts` (`createMigrationContext`).
- **Rules:**
  - `hasTable` and `hasColumn` answer existence against sqlite_master and `table_info`; `hasColumn` on a missing table returns false, never throws.
  - `addColumn` issues `ALTER TABLE ADD COLUMN` only when the table exists and the column is missing, returns whether it added, and takes the definition verbatim (for example `"INTEGER NOT NULL DEFAULT 0"`).
  - `createIndex` issues `CREATE [UNIQUE] INDEX IF NOT EXISTS` and skips silently when the table is missing.
  - Identifiers quote with doubled internal quotes (`"weird""name"`); no interpolation of unquoted identifiers anywhere.
  - Steps receive the raw connection for anything the helpers do not cover, and raw use still owes the idempotency rule.
- **Acceptance:**
  - [ ] `addColumn` on an existing column returns false and issues no SQL.
  - [ ] `createIndex` on a missing table is a no-op.
  - [ ] An identifier containing a double quote quotes safely.
- **Baseline:** [x] Implemented: `packages/db/src/migrations/runner.ts` shipped.
- **Dependencies:** DISC-478.
- **Notes:** The helper return values (`true` when added) let migrations log what they actually did, which the report surfaces.

### DISC-481 FTS5 search migration and fallback

- **What it does:** tests/search.test.ts pins the FTS5 global search (M5): migration 003 creates shadow tables and triggers on a real database, triggers keep them synced, and `searchAll` falls back to LIKE when FTS5 is absent.
- **Repo placement:** `packages/db/tests/search.test.ts` plus `src/migrations/003-fts-search.ts`.
- **Rules:**
  - The migration creates FTS5 shadow tables over the searchable entities (notes, cards, decks) plus triggers that keep the shadow index in sync on insert, update, and delete.
  - Search answers through FTS5 when available and falls back to LIKE when FTS5 is absent (a build without the FTS5 module); the fallback is a tested path, not a dead branch.
  - Trigger sync is tested against a real `initDb` database: editing a row must change what search returns without any manual reindex.
  - The FTS migrations extend the same family (003 fts-search, 018 fts-omni, 035 task-fts) and follow the same shadow-table-plus-triggers shape.
  - Search results come from the shadow index joined back to live rows; a result never references a deleted row.
- **Acceptance:**
  - [ ] Editing a note changes its search hits with no reindex call.
  - [ ] The LIKE fallback returns the same rows for a simple term.
  - [ ] A deleted deck disappears from results immediately.
- **Baseline:** [x] Implemented: `packages/db/tests/search.test.ts` shipped.
- **Dependencies:** DISC-478, DISC-479, DISC-387.
- **Notes:** The fallback keeps search working on minimal SQLite builds; FTS5 is an accelerator, not a requirement.

### DISC-482 SP views migration contract

- **What it does:** tests/sp-views-migration.test.ts pins migration 032 (S3-02, batch B): the eight batch-B tables, their indexes, idempotency, and an SP-shaped usage check.
- **Repo placement:** `packages/db/tests/sp-views-migration.test.ts`.
- **Rules:**
  - The migration creates the eight batch-B tables with their indexes; the test reads live table and index lists and compares.
  - Idempotency is pinned two ways: a double `up`, and a re-run through the runner, both no-ops (same doctrine as DISC-467).
  - The usage check is SP-shaped, not synthetic: per-day time log rows, counter logs keyed by day, and a unique metric day constraint are exercised the way the app uses them.
  - The test imports the migration modules directly (031 and 032 together), keeping it independent of registry timing.
  - Unique constraints (metric per day) are asserted by attempting the violating insert and expecting failure.
- **Acceptance:**
  - [ ] All eight tables and their indexes exist after `up`.
  - [ ] A duplicate metric-day insert is rejected by the constraint.
  - [ ] Double application changes nothing.
- **Baseline:** [x] Implemented: `packages/db/tests/sp-views-migration.test.ts` shipped.
- **Dependencies:** DISC-478, DISC-479, DISC-385.
- **Notes:** Testing the shape the app actually writes (per-day rows) catches constraint mistakes a column-list check would miss.
