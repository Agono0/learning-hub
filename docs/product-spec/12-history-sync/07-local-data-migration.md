# 12.07 Local data migration

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/db/tests/link-index-resolution.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/migrations/runner.ts` (idempotent steps, `schema_migrations` record, ordered ids, one transaction, `MigrationReport`), `packages/db/src/migrations/index.ts` (ids 001 to 037 present), `packages/db/src/index.ts` (fresh databases created from `schema.ts`, then versioned migrations for existing ones) and `apps/web/src/hub/schema-ddl.ts` (runtime DDL in the webview). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

The runner's own header states the rule this area rests on: `schema.ts` is the source of truth, and a migration only brings an existing database up to what the schema already declares. What follows states the guarantees a learner can rely on, the failure paths, and what happens when the app is older than the database.

### HIS-130 Migration guarantees

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-130.1 to HIS-130.3
- **What it does:** States the four properties every migration must have, so a reviewer can reject a step that breaks one of them without arguing about style.
- **Rules and edge cases:**
  1. Idempotent: every step is written with the runner helpers (`hasTable`, `hasColumn`, `addColumn`, `createIndex`) or an equivalent `IF NOT EXISTS`, so running it twice is harmless.
  2. Ordered: ids are zero-padded and strictly increasing; the runner applies every id above the recorded version, in order, and never applies an id twice.
  3. Atomic: each run happens inside one transaction; a failure rolls the whole run back, so the recorded version always matches the applied state.
  4. Recorded: each applied step writes its id and name to `schema_migrations`, and the run returns a `MigrationReport` with `applied` and the resulting `version`.
  5. A migration never invents a column that `schema.ts` does not declare. A step that needs a new column adds it to the schema first, in the same commit.
  6. A migration never drops a column or a table in this area. Data loss needs its own entry with a stated backup and a stated undo, and none exists yet.
  7. A step never reads the network and never depends on a device time, a locale or the current user.
  8. Both drivers run the same steps: better-sqlite3 on Node and sqlite-wasm in the webview worker, through the same `MigrationContext`.
  9. A fresh database skips the steps, because the schema already has the columns; the runner records the current version for it so the next upgrade starts from the right place.
  10. A step's name is short kebab-case and describes the change (`arena-session-modifier`), never a ticket number, so the list stays readable in a bug report.
- **Data:** `schema_migrations` (id, name, applied_at) as the runner writes it.
- **API and events:** `runMigrations(handle)` returning `MigrationReport`; no route.
- **UI:** none. The version appears in the diagnostics screen.
- **Repo placement:** `packages/db/src/migrations/runner.ts` (unchanged contract), `packages/db/src/migrations/index.ts`.
- **Dependencies:** HIS-132, HIS-137.
- **Acceptance:**
  - [ ] Running twice on the same database reports zero applied the second time.
  - [ ] A step that throws leaves the version unchanged and no partial column.
  - [ ] A fresh database records the current version and applies nothing.
  - [ ] A lint test fails a migration that names a column not in `schema.ts`.
- **Test plan:** runner tests over an in-memory database for each property; the lint test over the migration list.
- **Sources:** none external. The properties come from the runner's header comment.
- **Baseline:** [x] Idempotent helpers, ordered ids, `schema_migrations` and a transaction exist. [ ] No lint test tying steps to `schema.ts`, no stated no-drop rule, no diagnostics surface.
- **Arabic and RTL:** None. Migration names and ids are developer text and never rendered in the learner UI.

### HIS-131 A migration that fails

- **Parent / sub-features:** parent HIS-130, children HIS-131.1 to HIS-131.3
- **What it does:** States what the learner sees and what the app does when a migration throws, because a failed upgrade that silently continues is the worst outcome in this area.
- **Rules and edge cases:**
  1. A failed run rolls back and the app does not open the database in a half-migrated state. The startup path stops at the failure screen rather than continuing with an older schema.
  2. The failure screen states three things: the app version, the database version it tried to reach, and a retry action. It does not show a stack trace to the learner.
  3. The error is written to a local diagnostic record with the migration id, the driver, the SQLite error code and message, capped at 2 KB, so a support report can carry it.
  4. Retry runs the same migration again. Because steps are idempotent, a retry after a partial failure inside a rolled-back run is safe.
  5. If the same migration fails three times, the app offers export of the database file and a "start fresh" path that moves the existing file aside rather than deleting it.
  6. "Start fresh" never deletes the file: it renames it with a timestamp suffix and states the path in the confirmation, so the data is recoverable by hand.
  7. A failure caused by a full disk is distinguished from a failure caused by a bad statement, using the SQLite error code, because the learner's action differs.
  8. The failure path does not attempt to repair or patch data. Guessing at a repair is out of scope for this entry.
  9. A failed migration never blocks export of notes as plain text or markdown, which uses a separate read path with its own minimal query.
  10. Crash loops are bounded: the app counts consecutive failed starts in a small file outside the database, and after three it opens the failure screen directly instead of retrying on every launch.
- **Data:** diagnostic record table or file; the consecutive-failure counter lives outside the database by necessity.
- **API and events:** startup path in `packages/db/src/index.ts`; error surface in `apps/web/src/`.
- **UI:** failure screen with version numbers, retry, export and start fresh.
- **Repo placement:** `packages/db/src/index.ts` (startup), `apps/web/src/` (screen), `packages/core/src/` (export path reuse).
- **Dependencies:** HIS-130, HIS-051 (backup), HIS-136 (export format).
- **Acceptance:**
  - [ ] A thrown migration leaves the database at the previous version and shows the failure screen.
  - [ ] Retry after a fixed migration succeeds on the same file.
  - [ ] Start fresh renames the file and the old file is still readable by hand.
  - [ ] Three consecutive failures open the screen without another attempt.
- **Test plan:** runner tests with a deliberately throwing migration; manual test of the failure screen and of start fresh on a copy of a real database.
- **Sources:** none external.
- **Baseline:** [ ] No failure screen, no diagnostic record, no start fresh path. The runner throws and the caller decides.
- **Arabic and RTL:** The failure screen is localized, with version numbers in Western digits and the file path left in Latin inside a `dir="ltr"` span.

### HIS-132 Schema drift between the two drivers

- **Parent / sub-features:** parent HIS-130, children HIS-132.1 to HIS-132.3
- **What it does:** States how a Node-created database and a webview-created database are kept identical, since they are built by different code paths from the same schema.
- **Rules and edge cases:**
  1. Node creates tables with `drizzle-kit push`; the webview creates them at runtime from `schema.ts` through `apps/web/src/hub/schema-ddl.ts`. Both must produce the same columns, types and defaults.
  2. A test compares the two generated definitions for every table and fails on any difference in column name, type, nullability or default.
  3. A database created by either path reports the same `schema_migrations` version after the first run.
  4. A column that exists in one path and not the other is a test failure, not a migration, because a migration cannot fix a fresh database.
  5. Defaults are compared as SQL expressions, not as evaluated values, so `'{}'` and `''` are not treated as equal.
  6. Indexes are compared by name, table, columns and uniqueness.
  7. A drift check runs in CI on every change to `schema.ts`, so drift is caught before it reaches a device.
  8. The check is not run at app startup; startup must stay cheap.
  9. A table that exists only in the webview (none today) must be declared in a list with a reason, and the list is checked to be empty by default.
  10. A schema change that requires both a new column and a backfill ships the column in `schema.ts`, the migration in `migrations/`, and the backfill as a migration step, in one commit.
- **Data:** no new table.
- **API and events:** none; a test target `packages/db/tests/schema-drift.test.ts` (new).
- **UI:** none.
- **Repo placement:** `packages/db/tests/schema-drift.test.ts` (new), `apps/web/src/hub/schema-ddl.ts`, `packages/db/src/schema.ts`.
- **Dependencies:** HIS-130, HIS-137.
- **Acceptance:**
  - [ ] The drift test fails when a column is removed from one path.
  - [ ] Defaults differing only in quoting are not reported as drift.
  - [ ] Both paths report the same migration version on a fresh database.
- **Test plan:** the drift test itself, plus a manual check that it fails on a deliberately broken schema.
- **Sources:** none external.
- **Baseline:** [~] Two creation paths exist and the runner header names the problem. [ ] No drift test, no index comparison, no CI gate.
- **Arabic and RTL:** None. Test and schema text only.

### HIS-133 Data version versus app version

- **Parent / sub-features:** parent HIS-130, children HIS-133.1 to HIS-133.3
- **What it does:** Separates the app version, the schema version and the data payload version, so an upgrade question has one answer per number.
- **Rules and edge cases:**
  1. The app version identifies the build. The schema version is the highest `schema_migrations` id. The data payload version is the format version of exported files and synced payloads.
  2. A migration changes the schema version. A change to exported file shape changes the payload version. Neither implies the other.
  3. The schema version is readable from the database and shown in diagnostics with the app version beside it.
  4. The payload version is written into every export file and every sync payload, and a reader refuses a payload version it does not know rather than guessing.
  5. A payload reader accepts the current version and every older version it has a converter for; it refuses newer versions with `payload-too-new`.
  6. Converters are pure functions from one payload version to the next, applied in order, and are tested with a fixture file per version.
  7. A sync payload version is negotiated per connection: the sender states it, and a mismatch that cannot be converted fails the sync with `payload-incompatible` rather than dropping items.
  8. The schema version is never sent in a sync payload, because two devices on different schema versions can still exchange data at the same payload version.
  9. A build refuses to open a database whose schema version is higher than it knows (HIS-134), which is the only place the app version and the schema version are compared.
  10. All three numbers appear in the diagnostics screen and in a support export, so a report does not need a follow-up question.
- **Data:** no new table. Payload version is a field in the export envelope.
- **API and events:** export and sync envelope field `payloadVersion`; diagnostics read.
- **UI:** diagnostics shows app, schema and payload versions in three labelled rows.
- **Repo placement:** export in `packages/core/src/`, sync in `packages/db/src/sync.ts`, diagnostics in `apps/web/src/`.
- **Dependencies:** HIS-130, HIS-134, HIS-136.
- **Acceptance:**
  - [ ] An export file with an unknown newer payload version is refused with `payload-too-new`.
  - [ ] A converter chain from version 1 to the current version round-trips a fixture.
  - [ ] A schema bump without a payload change does not change the payload version.
- **Test plan:** unit tests per converter with fixtures; manual diagnostics check.
- **Sources:** none external.
- **Baseline:** [~] A schema version is recorded and exports carry an envelope. [ ] No payload version negotiation, no converter chain, no diagnostics rows.
- **Arabic and RTL:** Version numbers stay Western digits; the labels are localized and the rows are ordinary LTR-wrapped values inside an RTL layout.

### HIS-134 An older app opening a newer database

- **Parent / sub-features:** parent HIS-130, children HIS-134.1 to HIS-134.3
- **What it does:** States what happens when a learner installs an older build over data a newer build wrote, which is the one case where continuing would corrupt data silently.
- **Rules and edge cases:**
  1. The app reads the schema version before opening any write path. If it is higher than the build knows, the app refuses to open the database for writing.
  2. The refusal screen names both versions and offers: update the app, or export the data read-only.
  3. Read-only mode uses only queries the older build understands and never runs a migration. It is enough to export notes and decks.
  4. The app never downgrades the schema. There is no reverse migration path, and a build must not delete columns to match itself.
  5. The refusal is decided from a single integer comparison, not from a table probe, so it cannot be skipped by a missing table.
  6. A database whose version is higher by more than one step is refused the same way, with the same message, because the reason is identical.
  7. The refusal is not an error dialog the learner can dismiss into the app. It is a full screen until the app is updated or the data exported.
  8. The check runs before the service worker serves a cached shell, so an old shell cannot hide the refusal.
  9. An export taken in read-only mode carries the payload version the older build knows, and states in the file that it was exported from a newer schema.
  10. Nothing in the refusal path deletes or moves the database file.
- **Data:** no new table. The comparison reads the schema version only.
- **API and events:** startup guard in `packages/db/src/index.ts`; export path reuse.
- **UI:** refusal screen with update and export actions.
- **Repo placement:** `packages/db/src/index.ts`, `apps/web/src/` (screen), service worker ordering in `apps/web/public/sw.js`.
- **Dependencies:** HIS-130, HIS-133, HIS-136.
- **Acceptance:**
  - [ ] A database one version ahead is refused and the screen shows both numbers.
  - [ ] No migration runs in read-only mode, proven by a version check after export.
  - [ ] The export from read-only mode opens in the newer build.
- **Test plan:** unit test with a hand-built database at a higher version; manual test of the screen and export.
- **Sources:** none external.
- **Baseline:** [ ] No version guard exists. The startup path runs migrations and proceeds.
- **Arabic and RTL:** The screen is localized; version numbers and the app store link stay LTR.

### HIS-135 Long backfills

- **Parent / sub-features:** parent HIS-130, children HIS-135.1 to HIS-135.3
- **What it does:** States how a migration that must touch every row stays bounded and resumable, because a backfill on a large deck database can otherwise look like a freeze.
- **Rules and edge cases:**
  1. A backfill that touches more than 5 000 rows (proposal) runs in chunks of 500 inside the migration step, committing between chunks, with its own progress marker so a restart continues.
  2. The progress marker is a row in a dedicated table, not a column on the data table, so the marker never leaks into exports.
  3. A chunked backfill is resumable: a crash after chunk 6 of 20 continues at chunk 7 and never redoes chunk 6, because the marker is committed with each chunk.
  4. A backfill step reports progress to the UI through a local event, and the UI shows "preparing your data, 40 percent" instead of a spinner.
  5. The migration is not considered complete until the marker shows all chunks done; the schema version is written only after that.
  6. A backfill never runs inside a transaction that spans chunks, because a long write transaction blocks every read on the device.
  7. A backfill is written so that running a chunk twice is harmless, which is the idempotency rule applied per chunk.
  8. The chunk size is a constant in the step, not a setting, so two devices with the same data take the same path.
  9. If a chunk fails, the run stops at that chunk and the failure path in HIS-131 applies; the marker keeps the last good chunk.
  10. A backfill that needs a value the old rows cannot supply writes a stated default and records how many rows took the default, so a later support question has a number.
- **Data:** `migration_progress` (migration_id, chunk, total_chunks, updated_at, defaulted_rows).
- **API and events:** chunked step helper in `packages/db/src/migrations/runner.ts` (new helper); local event `migration.progress`.
- **UI:** startup progress line with a percent and no cancel action, because cancelling mid-backfill leaves work half done.
- **Repo placement:** `packages/db/src/migrations/runner.ts` (new helper), `packages/db/src/migrations/` (steps), startup UI in `apps/web/src/`.
- **Dependencies:** HIS-130, HIS-131.
- **Acceptance:**
  - [ ] A 20 chunk backfill interrupted at chunk 6 resumes at 7.
  - [ ] Re-running a chunk does not double-apply its effect.
  - [ ] The schema version is not written until all chunks are done.
  - [ ] The defaulted row count is recorded and readable.
- **Test plan:** runner test with a fixture of 10 000 rows and a forced interruption; unit test for chunk idempotency.
- **Sources:** none external. The 5 000 row threshold and 500 chunk size are proposals.
- **Baseline:** [ ] No chunked helper and no progress marker exist. Migrations run as single steps.
- **Arabic and RTL:** The progress line uses locale digits and a localized percent form; nothing else is direction sensitive.

### HIS-136 Moving local data between devices

- **Parent / sub-features:** parent HIS-130, children HIS-136.1 to HIS-136.3
- **What it does:** States what an export contains and what an import accepts, so moving data to a new phone does not quietly drop a table.
- **Rules and edge cases:**
  1. An export contains every learner-owned table listed in a single manifest constant, and a test fails if a new table is added to `schema.ts` without being classified as learner-owned or derived.
  2. Derived tables (search indexes, FTS shadows, caches) are not exported; they are rebuilt on import.
  3. The export envelope carries `payloadVersion`, the schema version, the export time and a per-table row count.
  4. Import validates the envelope, converts older payload versions, and refuses a newer one with `payload-too-new` (HIS-133).
  5. Import is all or nothing: it runs in one transaction per table group, and a failure rolls back the whole import rather than leaving a partial restore.
  6. Import into a non-empty database asks once, and the answer is stated plainly: replace local data, or merge by row id with local winning on ties.
  7. Row counts in the envelope are compared with imported counts, and a mismatch fails the import with the table name.
  8. Imported rows keep their original ids, so links between notes, decks and channels survive.
  9. Settings that describe a device rather than a learner (device id, push endpoint, cache state) are not exported and are not imported.
  10. An import never runs a migration; it targets the current schema and relies on converters for older payloads.
- **Data:** the export manifest constant; no new table.
- **API and events:** `exportAll`, `importAll` in `packages/core/src/` (new), used by the backup route in `apps/web/src/server/handlers/backup/`.
- **UI:** export and import actions in settings with the replace or merge choice.
- **Repo placement:** `packages/core/src/` (new export module), `packages/web` settings UI, `packages/db/src/schema.ts` (manifest constant beside tables).
- **Dependencies:** HIS-050 (backup), HIS-133, HIS-137.
- **Acceptance:**
  - [ ] A new unclassified table fails the manifest test.
  - [ ] An import with one bad table rolls back entirely.
  - [ ] A row count mismatch fails with the table name.
  - [ ] Ids survive a round trip, proven by reopening a linked note.
- **Test plan:** round-trip tests per table group; a forced failure test mid-import.
- **Sources:** none external.
- **Baseline:** [~] A backup route and `mergeBackup` exist for whole-snapshot merge. [ ] No table classification, no envelope counts, no all-or-nothing import, no merge by row id choice.
- **Arabic and RTL:** Table and content names follow `dir="auto"`; the replace or merge choice is a two-option control with the destructive option at the logical end.

### HIS-137 Migration test harness

- **Parent / sub-features:** parent HIS-130, children HIS-137.1 to HIS-137.3
- **What it does:** States the tests every migration must come with, so a step that works on the developer's database and breaks on a real one is caught before release.
- **Rules and edge cases:**
  1. Every migration ships with a fixture database at the version before it, built by running the earlier migrations from empty, and a test that runs the new step on that fixture.
  2. A full-chain test runs every migration from empty to the current version and asserts the resulting schema matches `schema.ts` (HIS-132).
  3. A test asserts that running the whole chain twice changes nothing on the second run.
  4. A fixture is a checked-in SQL dump, not a binary database file, so it reviews in a diff.
  5. Fixtures contain the edge rows that break naive steps: a null in a column that gains a default, a row with the oldest id, a row with a very long text value, and a row with Arabic text.
  6. A test asserts that a migration does not change any row's learner-owned content, comparing a checksum of content columns before and after.
  7. The suite runs on both drivers where CI allows, and a driver that cannot run is reported as skipped, never as passed.
  8. A new migration without a fixture fails the suite with a message naming the expected file path.
  9. Test runtime stays under 60 seconds (proposal) for the whole chain, so it can run on every push.
  10. A migration that needs a specific data shape documents it in a comment at the top of the step and the fixture proves it.
- **Data:** fixtures under `packages/db/tests/fixtures/` (new directory).
- **API and events:** test suite `packages/db/tests/migrations.test.ts` (new).
- **UI:** none.
- **Repo placement:** `packages/db/tests/migrations.test.ts`, `packages/db/tests/fixtures/`.
- **Dependencies:** HIS-130, HIS-132, HIS-135.
- **Acceptance:**
  - [ ] The chain test passes from empty and twice in a row.
  - [ ] A missing fixture fails the suite with the expected path.
  - [ ] The content checksum test catches a step that rewrites a learner note.
  - [ ] The suite runs in under the stated time on CI.
- **Test plan:** the suite itself, plus a deliberately broken migration to prove each assertion fires.
- **Sources:** none external.
- **Baseline:** [~] A chain test exists. `packages/db/tests/l9-migration-upgrade.test.ts` runs a fresh database through the whole chain in order, a database already at a later id through exactly the missing ids and nothing else, and an already-migrated database through nothing twice; 22 tests in `packages/db/tests` call `runMigrations`. [ ] Missing: a shared fixture directory of older database files, which is the other half of this entry.
- **Arabic and RTL:** Fixtures include Arabic text with bidi controls and Arabic-Indic digits so a migration that normalizes or truncates text is caught.
