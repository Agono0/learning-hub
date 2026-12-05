# 22.18 Schema migrations and the database a person already has

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-1001..1008 and REL-1801..1808. Grounded in `packages/db/src/migrations/runner.ts` (the `Migration` and `MigrationReport` shapes, `createMigrationContext` with `hasTable`, `hasColumn`, `addColumn`, `createIndex`, and the module comment that `schema.ts` is the source of truth and every step must be idempotent), `packages/db/src/migrations/` (39 files, `001-baseline.ts` through `037-arena-session-drill-of.ts`, plus `index.ts` and `runner.ts`), `packages/db/src/push.ts` (the `db:push` script prints the table count and `SELECT coalesce(max(id), 0) AS version FROM schema_migrations`), `packages/db/src/schema.ts:1387` (`schemaMigrations`), `packages/db/src/schema-ddl.ts` (tables, then migrations, then indexes, then views), and `packages/db/tests/migrations.test.ts` (a runner test and per-migration idempotence tests). This file also corrects a finding recorded earlier in this folder: `packages/db/src/seed.ts` does exist, and REL-1802 now says so.

### REL-2001 One runner, two drivers, one rule

- **Parent / sub-features:** REL-1001, area 22. Children REL-2002 (recording), REL-2004 (fresh versus upgraded).
- **What it does:** A database is brought up to date by one runner that behaves the same on Node and in the native webview, and the schema file, not the migration, decides what a column is.
- **Rules and edge cases:**
  - 1. The same runner runs on better-sqlite3 on Node and on the sqlite-wasm shim in the webview, and it takes the raw handle rather than a driver-specific object.
  - 2. `schema.ts` is the source of truth: a migration may only bring an existing database up to what the schema already declares, never add a column the schema does not have.
  - 3. Every step is idempotent, because a fresh database already has the newest columns from `drizzle-kit push` while an existing one does not.
  - 4. A step uses the context helpers (`addColumn`, `createIndex`, `hasTable`, `hasColumn`) rather than raw SQL, so the "if missing" check is not retyped per migration.
  - 5. A migration is a small file named `NNN-kebab-name.ts`, exporting one migration with a zero-padded increasing `id`.
  - 6. The registry in `migrations/index.ts` is the only list, and the runner reads it; a file not registered never runs.
  - 7. A migration never touches a table that holds another person's data in a way that changes what it means, only its shape, and a backfill is a separate, stated step.
  - 8. A test runs the registry against an in-memory database and asserts every step applies without error.
- **Data:** `schema_migrations` (exists, declared at `packages/db/src/schema.ts:1390`).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/migrations/runner.ts` (exists).
- **Dependencies:** REL-1001.
- **Acceptance:**
  - [ ] One runner serves both drivers.
  - [ ] A step never adds a column absent from `schema.ts`.
  - [ ] Steps use the idempotent helpers.
  - [ ] An unregistered file never runs.
- **Test plan:** the registry-applies test; a raw-SQL-in-a-step lint check; a schema-versus-migration column test.
- **Sources:** `packages/db/src/migrations/runner.ts:1` (module comment), `:55` (`MigrationReport`), `packages/db/src/schema.ts:1387`.
- **Baseline:** `[x]` the runner exists with these rules written in it.
- **Arabic and RTL:** Not applicable; migration code carries no user-facing text.

### REL-2002 A step that ran is recorded, and a step that failed is not

- **Parent / sub-features:** REL-2001. Children REL-2003 (ordering).
- **What it does:** Each applied step is recorded once per database, in order, inside a transaction, and a failing step leaves the database as it was.
- **Rules and edge cases:**
  - 1. The runner reads the highest recorded id and applies only the steps above it, so a step never runs twice on the same database.
  - 2. Steps run in id order inside one transaction per run, and a failure rolls the run back.
  - 3. A failed step is not recorded, so the next run retries it rather than skipping it.
  - 4. The report says which ids and names were applied just now and the highest id now recorded, which is what `db:push` prints.
  - 5. A database with no `schema_migrations` table gets one created by the runner, and a database already at the newest id applies nothing and reports zero.
  - 6. A step that is a no-op on a fresh database (the column already exists) is still recorded, so the version number matches the registry.
  - 7. The recorded name is the migration's name, so a reader can tell what a version number means without opening the file.
  - 8. A test asserts a failing step rolls back and is not recorded, and a second test asserts a re-run applies nothing.
- **Data:** `schema_migrations` (exists): id, name and the applied time.
- **API and events:** none.
- **UI:** the `db:push` output line.
- **Repo placement:** `packages/db/src/migrations/runner.ts` (exists).
- **Dependencies:** REL-2001.
- **Acceptance:**
  - [ ] A step applies once per database.
  - [ ] A failure rolls back and is not recorded.
  - [ ] The report names what was applied and the new version.
  - [ ] A no-op step is still recorded.
- **Test plan:** the failing-step rollback test (exists in `migrations.test.ts`); a re-run-zero test; a version-matches-registry test.
- **Sources:** `packages/db/src/migrations/runner.ts` (`runMigrations`), `packages/db/tests/migrations.test.ts:82` (rollback case).
- **Baseline:** `[x]` behaviour and tests exist.
- **Arabic and RTL:** Not applicable.

### REL-2003 Ids are ordered and unique, and a bad registry fails before it runs

- **Parent / sub-features:** REL-2002. Children REL-2005 (views).
- **What it does:** The registry is checked for order and duplicates before any step runs, so a copy-pasted id cannot silently skip a migration.
- **Rules and edge cases:**
  - 1. Ids are strictly increasing in registry order, and `assertMigrationOrder` rejects a registry that is not.
  - 2. Two steps with the same id are rejected, and the error names the id.
  - 3. A new migration takes the next free id, and no id is ever reused for a different step, even after a revert.
  - 4. A gap in the sequence is allowed and recorded, so a deleted draft does not force a renumber.
  - 5. The check runs on the shipped registry as a test, so a bad merge fails the unit job rather than a person's database.
  - 6. A migration file that exists but is not exported from the registry is caught by a test that compares files to registered ids.
  - 7. The registry test also asserts each step has a name and an `up` function.
  - 8. A test builds a registry with ids 1 and 1 and asserts the rejection, and another asserts a well-formed registry passes.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/migrations/index.ts` (exists).
- **Dependencies:** REL-2002.
- **Acceptance:**
  - [ ] Unordered or duplicate ids are rejected.
  - [ ] Ids are never reused.
  - [ ] A file missing from the registry fails a test.
  - [ ] The registry test asserts name and `up`.
- **Test plan:** the duplicate-id rejection (exists); a well-formed registry test (exists); a files-versus-registry test (`new`).
- **Sources:** `packages/db/tests/migrations.test.ts:98` (`rejects unordered or duplicate ids`), `:104` (`ships a well-formed registry`).
- **Baseline:** `[~]` the order and duplicate checks exist and are tested; the files-versus-registry check does not.
- **Arabic and RTL:** Not applicable.

### REL-2004 A fresh database and an upgraded one must reach the same shape

- **Parent / sub-features:** REL-2001, REL-1001.
- **What it does:** A database created today and a database created a year ago end up with the same columns and indexes, and a difference is found by a check rather than by a person noticing.
- **Rules and edge cases:**
  - 1. A fresh database is created from `schema.ts` by `drizzle-kit push`, which already includes every column.
  - 2. An existing database is brought up by the runner, which adds what is missing.
  - 3. The two paths must agree on columns, indexes and views, and the check compares them rather than assuming.
  - 4. The comparison runs in the unit job: one in-memory database created fresh, one created from an older shape and migrated, then a diff of `table_info` and `index_list` per table.
  - 5. A difference fails the job and names the table and column.
  - 6. The comparison covers the tables the app reads on first run, and the list is generated from the schema rather than typed.
  - 7. A table added to the schema without a migration is caught by the same check, because the older shape will lack it.
  - 8. A test builds the two databases and asserts an empty diff, and a second test removes one migration from the registry and asserts a non-empty diff.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/tests/migrations.test.ts` (`new` case) and `packages/db/tests/dual-driver.test.ts` (exists, different purpose).
- **Dependencies:** REL-2001, REL-2003.
- **Acceptance:**
  - [ ] Fresh and upgraded shapes are compared automatically.
  - [ ] A difference names the table and column.
  - [ ] A missing migration is caught.
  - [ ] The table list comes from the schema.
- **Test plan:** the empty-diff test; the removed-migration test.
- **Sources:** `packages/db/src/migrations/runner.ts:1` (the two creation paths), `packages/db/src/schema-ddl.ts:12`, `packages/db/tests/migrations.test.ts:53` (the fresh-database no-op case).
- **Baseline:** `[~]` the individual cases are tested; no whole-shape comparison exists.
- **Arabic and RTL:** Not applicable.

### REL-2005 Views and full-text tables that a schema push cannot handle

- **Parent / sub-features:** REL-2003, REL-1007.
- **What it does:** The migration path creates and keeps the database views and the full-text table, which the schema push tool cannot, and the order of operations is stated.
- **Rules and edge cases:**
  - 1. `db:push` uses the runtime DDL and the runner rather than `drizzle-kit push`, because the push tool crashes when SQLite views (`v_true_retention`, `v_daily_reviews`, `v_xp_daily`) or the FTS5 table (`fts_search`) already exist.
  - 2. The order is tables, then migrations, then indexes, then views, because a new index may depend on a migrated column.
  - 3. A view is created with `IF NOT EXISTS` and is never dropped by a migration, so a view that changed shape is replaced by a new definition step rather than a silent drop.
  - 4. The FTS table and its triggers are created idempotently, and a migration that adds a column to a searched table also states whether the FTS row needs rebuilding.
  - 5. A rebuild is a stated step with a duration expectation, not something that happens on a boot path without notice.
  - 6. A test creates a database twice through the same path and asserts no error and no duplicate object, which is what the push-tool crash looked like.
  - 7. The push script prints the table count and the migration version, so a person can see which state a database is in.
  - 8. A test asserts the view and FTS objects exist after `db:push` and after a second run.
- **Data:** none.
- **API and events:** none.
- **UI:** the `db:push` output line.
- **Repo placement:** `packages/db/src/push.ts` (exists), `packages/db/src/schema-ddl.ts` (exists).
- **Dependencies:** REL-2003, REL-1007.
- **Acceptance:**
  - [ ] `db:push` does not use the push tool for an existing database.
  - [ ] The order is tables, migrations, indexes, views.
  - [ ] A view change is a new definition step.
  - [ ] An FTS rebuild is stated, never silent.
- **Test plan:** the double-create test; a view-exists-after-push test; an FTS-exists-after-push test.
- **Sources:** `packages/db/src/push.ts:1` (the comment naming the views and `fts_search`), `packages/db/src/schema-ddl.ts:12`, `:170`.
- **Baseline:** `[x]` the path exists; the double-create and object tests are not written.
- **Arabic and RTL:** Not applicable; FTS tokenisation for Arabic is REL-801..808.

### REL-2006 The upgrade a person actually experiences

- **Parent / sub-features:** REL-2005, REL-601.
- **What it does:** A person opening the app after an update gets a working database, and if the upgrade fails they get a stated message and a way back rather than a blank screen.
- **Rules and edge cases:**
  - 1. The upgrade runs before the first screen reads data, and no screen reads a table the migration has not reached.
  - 2. A failed upgrade shows one screen with a plain sentence, a retry, and the route to the backup from REL-601.
  - 3. The app does not delete a database to fix an upgrade, and no path recreates the file in place without the person's confirmation.
  - 4. A backup taken before an upgrade is the restore point, and the app takes one before a version jump that crosses more than a stated number of migrations (`proposal`: 5) where a backup file already exists to write.
  - 5. The upgrade reports its outcome once, with the version it reached, and does not show the same message on every launch.
  - 6. An upgrade that fails twice does not retry silently a third time on the boot path, and the person chooses.
  - 7. The screen states that local data is on the device and that a reinstall would lose it unless restored from the backup.
  - 8. A test runs the boot path with a migration that throws and asserts the failure screen, the retry, and that the database file is unchanged.
- **Data:** none beyond `schema_migrations`.
- **API and events:** none.
- **UI:** the upgrade failure screen.
- **Repo placement:** `apps/web/src/` (new work) and `packages/db/src/push.ts` (exists).
- **Dependencies:** REL-2005, REL-601.
- **Acceptance:**
  - [ ] The upgrade completes before data is read.
  - [ ] A failure shows one screen with a retry and the backup route.
  - [ ] The database is never recreated to fix an upgrade.
  - [ ] A repeated failure asks the person.
- **Test plan:** the throwing-migration boot test; a file-unchanged test; a one-message-per-outcome test.
- **Sources:** `packages/db/src/push.ts`, `packages/db/src/backup.ts` (backup and restore exist as functions; no pre-upgrade call is wired), REL-601.
- **Baseline:** `[ ]` no failure screen and no pre-upgrade backup call.
- **Arabic and RTL:** The failure screen is written in both languages and states the backup route in the same sentence.

### REL-2007 A migration that changes meaning, not just shape

- **Parent / sub-features:** REL-2006, REL-1004.
- **What it does:** The file states the cases where a migration needs a copy step or a rename, and the shape such a step must not take, so nobody writes a destructive one.
- **Rules and edge cases:**
  - 1. A rename is a new column, a copy, and a stated period where both exist, never a drop and re-add in one step.
  - 2. A drop is allowed only for a column the app no longer reads anywhere, and the step states where the check was made.
  - 3. A backfill runs in batches with a stated batch size and is resumable, because a local database on a phone can be interrupted.
  - 4. A backfill never runs on the boot path when it can be deferred, and a deferred backfill is recorded as pending rather than assumed done.
  - 5. A table rename keeps the sync table list and the tombstones consistent, per REL-1004, and a rename test asserts a synced row still matches after the change.
  - 6. There are no down migrations, and the way back is the backup from REL-601, which is stated in the file and on the failure screen.
  - 7. A step that would rewrite a row a person wrote (their notes, their journal) is not allowed to change its text, only its location.
  - 8. A test applies a copy-then-drop sequence to a database with three rows and asserts all three survive with the new column populated.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/migrations/` (`new` steps as needed).
- **Dependencies:** REL-2006, REL-1004.
- **Acceptance:**
  - [ ] A rename keeps both columns for a stated period.
  - [ ] A backfill is batched and resumable.
  - [ ] A rename keeps sync stable and is tested.
  - [ ] No down migrations, and the backup is the way back.
- **Test plan:** the copy-then-drop three-row test; a rename-sync test; a resumable-backfill test with an interrupted batch.
- **Sources:** `packages/db/src/migrations/runner.ts` (no `down` in the `Migration` interface), REL-1004.
- **Baseline:** `[~]` the interface has no `down`, so the absence is real; the rename and backfill rules are not written down.
- **Arabic and RTL:** Not applicable; no user-facing text.

### REL-2008 What the migration tests do not cover

- **Parent / sub-features:** REL-2007.
- **What it does:** The file states what the current tests prove and what they do not, so nobody reads a green unit job as proof that a shipped database upgrades cleanly.
- **Rules and edge cases:**
  - 1. The tests prove the runner applies steps once, in order, rolls back a failure, and that individual steps are idempotent on fresh and existing tables.
  - 2. They do not run against a copy of a database shipped with a real app version, and the file says so.
  - 3. They do not prove a chain from the oldest supported version to the newest; each step is tested mostly against a table built for that test.
  - 4. They do not cover the webview driver for every step, only that the runner is driver-agnostic, per the dual-driver test.
  - 5. They do not measure how long a migration takes on a large local database, and no timing is claimed.
  - 6. They do not cover a database with Arabic full-text content and a rebuild, which is the case most likely to be slow.
  - 7. The file names the two tests that would close the largest gaps: a shipped-database copy per release, and a full chain run with timing.
  - 8. A test asserts that a stated list of "steps without a shipped-database test" is either empty or matches the registry, so the gap cannot grow silently.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/tests/migrations.test.ts` (`new` case).
- **Dependencies:** REL-2007.
- **Acceptance:**
  - [ ] The proven behaviours and the gaps are both stated.
  - [ ] No timing is claimed.
  - [ ] The two closing tests are named.
  - [ ] The gap list is checked against the registry.
- **Test plan:** a gap-list-versus-registry test; a review that no timing claim appears in the file.
- **Sources:** `packages/db/tests/migrations.test.ts` (what exists), `packages/db/tests/dual-driver.test.ts` (driver coverage).
- **Baseline:** `[~]` the tests exist; the gap statement does not.
- **Arabic and RTL:** Not applicable.
