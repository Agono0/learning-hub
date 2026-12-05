# 12.04 Backup, restore and recovery

**Status:** reachable - `apps/web/src/server/handlers/backup/bounded-json.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Baseline read at commit 37105ab: `packages/db/src/backup.ts` (`BACKUP_VERSION = 1`, `backupAll`, `restoreAll`, `backupFileSchema`, `KNOWN_TABLES`, `DEVICE_LOCAL_TABLES`, `AI_ENDPOINT_COLUMNS`, `topologicalOrder`, `normalizeBackupValue`), `apps/web/src/server/handlers/backup/route.ts` (GET download, POST with `mode=merge` or `mode=replace`, 64 MiB streamed cap, encrypted envelope with passphrase) and `apps/web/src/server/handlers/backup/bounded-json.ts`. Backups exist and are real; everything about verification, rotation, preview, scheduling and recovery guarantees below is new.

### HIS-050 A backup contains everything needed to rebuild

- **Parent / sub-features:** parent HIS-000, children HIS-050.1 to HIS-050.2
- **What it does:** Defines what a backup must contain to count as disaster recovery on a clean device, and what it deliberately leaves out.
- **Rules and edge cases:**
  1. Included: every table in `KNOWN_TABLES`, all settings except device-local ones, all cards and scheduling state, all notes and pages, all database rows.
  2. Included: assets (images, audio, files) either as bytes or as hashed references with a fetch path, because a backup without media is not disaster recovery.
  3. Excluded and stated: `sync_configs`, `ai_api_key`, `ai_headers`, `online_identity` private key. A restored device must reconnect sync and re-enter its key by design.
  4. Excluded and stated: device ids, undo stacks, presence, caches and the collaboration offline queue.
  5. The backup manifest lists every included table with row counts and every asset with its hash and size, so a restore can prove completeness.
  6. A backup that had to skip a table (corrupt read) records the skip in the manifest and the file is labelled partial.
  7. The UI states the three exclusions in one sentence each on the backup page, before the download button.
- **Data:** `backup_manifests(id, created_at, app_version, backup_version, table_counts_json, asset_count, asset_bytes, partial, skipped_json)` local; the manifest also travels inside the file.
- **API and events:** `GET /api/backup` (existing) gains the manifest; event `backup.created`.
- **UI:** backup page with the manifest summary and the exclusion sentences.
- **Repo placement:** `packages/db/src/backup.ts` (extend `backupAll`), handler `apps/web/src/server/handlers/backup/route.ts`.
- **Dependencies:** HIS-051, HIS-055.
- **Acceptance:**
  - [ ] A restore on a clean database reproduces every included table's row count.
  - [ ] Assets restore or resolve by hash.
  - [ ] Exclusions are stated on the page and present in the manifest.
  - [ ] A skipped table marks the file partial.
- **Test plan:** clean-device restore fixture test; asset resolution test; manifest assertion.
- **Sources:** `../research/remnote-inventory-03-import-export.md` (native export excludes media and settings, so it is not disaster recovery).
- **Baseline:** [x] `backupAll` covers known tables and strips device-local tables and AI secrets. [ ] No assets, no manifest, no partial labelling.
- **Arabic and RTL:** The exclusion sentences are translated with the same meaning. File names and hashes stay Latin.

### HIS-051 Backup file version and restore chain

- **Parent / sub-features:** parent HIS-050, children HIS-051.1
- **What it does:** Lets an old backup file restore into a newer build through a migration chain, and refuses a newer file with a clear message.
- **Rules and edge cases:**
  1. `BACKUP_VERSION` increments on any schema change that adds, removes or renames a table or column.
  2. `restoreAll` and `mergeBackup` accept the current version and every older version through an ordered chain of migrations.
  3. A file with a newer version is refused with `unsupported_version` and nothing is written.
  4. Every previous version has a fixture file under `packages/db/tests/fixtures/backup/` and a test that restores it.
  5. A migration step that cannot be applied automatically reports the specific step and the table, rather than failing with a parse error.
  6. The chain never mutates the input file; it produces a normalized envelope for the current version.
- **Data:** `BACKUP_VERSION` and the migration chain module `packages/db/src/backup-migrations.ts` (new).
- **API and events:** `unsupported_version` error on the backup route.
- **UI:** restore dialog shows the file's version and the app's version before restoring.
- **Dependencies:** HIS-044, HIS-050.
- **Acceptance:**
  - [ ] One fixture per previous version restores and matches expected counts.
  - [ ] A newer file is refused and the database is unchanged.
  - [ ] A failed step names the step and the table.
- **Test plan:** fixture restore tests; refusal test with hash comparison; chain unit tests.
- **Sources:** repo `backup.ts` version constant.
- **Baseline:** [~] `BACKUP_VERSION = 1` exists and `normalizeBackupValue` normalizes values. No chain, no fixtures.
- **Arabic and RTL:** The version line in the dialog is translated; numbers stay Latin.

### HIS-052 Restore is atomic

- **Parent / sub-features:** parent HIS-050, children HIS-052.1
- **What it does:** Guarantees that a failed restore leaves the existing data exactly as it was, with no half-imported tables.
- **Rules and edge cases:**
  1. `restoreAll` runs in one transaction with deferred foreign keys, matching `mergeBackup`.
  2. Any error rolls back everything, including asset writes staged during the restore.
  3. Assets are staged to a temporary location and moved into place only after the transaction commits.
  4. A crash during restore leaves the database in its previous state on next open, because the transaction never committed.
  5. The restore result reports either success with counts or failure with the error code and the unchanged statement.
  6. A restore that would replace data always writes a safety backup first (HIS-075) and refuses to continue if that backup fails.
- **Data:** no new tables; temporary asset staging directory.
- **API and events:** restore route returns `{ok, counts}` or an error with `unchanged: true`.
- **UI:** failure dialog stating that nothing changed.
- **Dependencies:** HIS-050, HIS-075.
- **Acceptance:**
  - [ ] Injected failure at table 5 leaves the database hash unchanged.
  - [ ] A crash simulation leaves the previous state on reopen.
  - [ ] A failed safety backup aborts the restore.
- **Test plan:** failure injection tests; crash simulation with a copied database; safety-backup test.
- **Sources:** repo `backup.ts` transaction and `mergeBackup` pattern.
- **Baseline:** [~] `restoreAll` exists and `mergeBackup` uses one transaction. No asset staging, no safety backup requirement.
- **Arabic and RTL:** The failure dialog is translated.

### HIS-053 Restore preview

- **Parent / sub-features:** parent HIS-050, children HIS-053.1
- **What it does:** Shows what a restore will do before it does it: counts per table, items added, replaced and removed, and the file's date and version.
- **Rules and edge cases:**
  1. The preview computes counts by comparing the file against the current database, per table: rows in both, only local, only file.
  2. It names the biggest five changes by table so the user sees what will shift.
  3. It states the mode: replace (local-only rows are deleted) or merge (local-only rows are kept).
  4. It shows the file's creation date, app version and whether it is partial (HIS-050 rule 6).
  5. The confirm button is disabled until the preview finishes, and a preview failure blocks the restore.
  6. The preview never writes; it is a read-only computation over the file and a snapshot of counts.
- **Data:** none persisted.
- **API and events:** `POST /api/backup/preview` returning counts.
- **UI:** preview panel inside the restore dialog.
- **Dependencies:** HIS-050, HIS-052.
- **Acceptance:**
  - [ ] Counts match an actual restore of the same file.
  - [ ] Replace versus merge difference is stated with the deletion consequence.
  - [ ] A partial file shows its marker in the preview.
- **Test plan:** preview versus restore comparison test; UI check for both modes.
- **Sources:** none external.
- **Baseline:** [ ] No preview. `restoreAll` writes immediately.
- **Arabic and RTL:** Counts use locale numerals.

### HIS-054 Scheduled local backups with rotation

- **Parent / sub-features:** parent HIS-050, children HIS-054.1
- **What it does:** Writes a backup on a schedule to a local folder and keeps the last N, so a bad week does not mean no backup.
- **Rules and edge cases:**
  1. Schedule options: daily at a chosen hour, weekly on a chosen day, and on app close if more than 24 hours since the last backup.
  2. Default keeps 7 files (proposal), configurable from 3 to 30.
  3. File names carry a sortable timestamp and the app version, and a new backup never overwrites an old one.
  4. The job runs only when the app is open (web) or the desktop app is running; a missed run is recorded as missed and does not run in a burst later.
  5. Rotation deletes the oldest only after the new file is written and verified (HIS-055).
  6. A failed backup notifies once after 3 consecutive failures (proposal).
  7. The schedule states that local backups do not survive a disk failure and points to the user's own copy.
- **Data:** `backup_schedules(id, frequency, hour, weekday, keep, last_run_at, last_status, created_at)` and a settings row for the folder.
- **API and events:** `PUT /api/backup/schedule`; events `backup.run.succeeded`, `backup.run.failed`.
- **UI:** schedule settings with folder choice (desktop) or download folder (web), last status.
- **Dependencies:** HIS-050, HIS-055.
- **Acceptance:**
  - [ ] Rotation keeps exactly N files.
  - [ ] A missed run is recorded as missed.
  - [ ] The new file is verified before the old one is deleted.
  - [ ] Notification fires only after 3 consecutive failures.
- **Test plan:** fake-clock scheduler test; rotation test with 10 runs; failure test.
- **Sources:** none external.
- **Baseline:** [ ] No scheduled backups.
- **Arabic and RTL:** The schedule description is translated; file names use Latin timestamps.

### HIS-055 Backup verification

- **Parent / sub-features:** parent HIS-050, children HIS-055.1
- **What it does:** Proves a backup file is complete and readable before the user relies on it, both at creation and in CI.
- **Rules and edge cases:**
  1. Every backup file carries a SHA-256 checksum over its canonical JSON and the manifest from HIS-050.
  2. Creation verifies by re-reading the file it wrote and comparing the checksum and table counts.
  3. A verification failure marks the file `invalid` and the backup page says so, rather than showing a green check.
  4. CI restores a fixture backup into a temporary database on every pull request touching `packages/db`, and fails on any count mismatch.
  5. A monthly job restores the newest real backup into a temporary database and reports the result on the backup page (proposal).
  6. Verification never modifies the file.
- **Data:** `backup_manifests` gains `checksum` and `verified_at`.
- **API and events:** `POST /api/backup/verify` with a file id or path; event `backup.verified`.
- **UI:** verification state per file, restore test result line.
- **Dependencies:** HIS-050, HIS-052.
- **Acceptance:**
  - [ ] A truncated file fails verification with a specific error.
  - [ ] CI restore test fails on a count mismatch.
  - [ ] Verification leaves the file byte-identical.
- **Test plan:** truncation and mutation tests; CI fixture test; file hash assertion.
- **Sources:** none external.
- **Baseline:** [ ] No checksum or verification.
- **Arabic and RTL:** The state labels are translated.

### HIS-060 Bounded list queries

- **Parent / sub-features:** parent HIS-000, children HIS-060.1
- **What it does:** Makes every list in the app bounded, so no screen can request an unbounded result and stall the device.
- **Rules and edge cases:**
  1. Every list endpoint takes a limit and a cursor, and applies a server-side maximum.
  2. The existing `MAX_ROW_LIMIT = 10000` stays as the hard cap for row queries and is named in one constant module.
  3. Defaults: 50 for UI lists, 200 for export streams, 1,000 for internal sync batches (proposal).
  4. A request over the cap is clamped, and the response states the effective limit so the client can page correctly.
  5. A list that cannot page (an aggregate) must return a count query separately, not a truncated array pretending to be complete.
  6. A test enumerates every route with a list response and asserts a limit parameter is accepted.
- **Data:** `packages/db/src/limits.ts` (existing) holds the constants.
- **API and events:** none new; routes gain `limit` and `cursor`.
- **UI:** paging controls on lists that can exceed a page.
- **Dependencies:** HIS-061.
- **Acceptance:**
  - [ ] Over-cap requests are clamped and the response states the effective limit.
  - [ ] Every list route accepts a limit, checked by a route inventory test.
  - [ ] Aggregates never return a truncated array.
- **Test plan:** route inventory test; clamp test; aggregate shape test.
- **Sources:** repo `packages/db/src/limits.ts`.
- **Baseline:** [~] `MAX_ROW_LIMIT = 10000` exists and `rowLimit` caps some queries. No cursor paging on most lists.
- **Arabic and RTL:** No direction-specific behavior.

### HIS-061 Large lists render with virtualization

- **Parent / sub-features:** parent HIS-060, children HIS-061.1
- **What it does:** Keeps a 10,000 row table scrollable at 60 fps by rendering only what is visible, with a stated limit where virtualization stops.
- **Rules and edge cases:**
  1. Lists over 100 rows (proposal) render with the existing windowing approach (`use-windowed-list.ts` is the starting point per the area 02 baseline).
  2. The virtualizer uses fixed row heights where possible and measures where not, and the scrollbar reflects the full count.
  3. Keyboard navigation works across the boundary: arrow keys move into rows not yet rendered and scroll them into view.
  4. Find in page and screen-reader navigation work on the loaded window; the UI says "N of M rows loaded" when not all rows are in the DOM.
  5. A table over the hard cap (HIS-060) shows the cap notice with a link to export instead of silently truncating.
  6. A test measures frame time while scrolling 5,000 rows and fails above 16 ms average (proposal).
- **Data:** none new.
- **API and events:** none new.
- **UI:** virtualized tables and lists, loaded-count indicator.
- **Dependencies:** HIS-060, area 16 performance budget.
- **Acceptance:**
  - [ ] Scrolling 5,000 rows stays under the frame budget in the test.
  - [ ] Keyboard navigation reaches unrendered rows.
  - [ ] The loaded-count indicator appears when rows are missing from the DOM.
- **Test plan:** performance test; keyboard test; indicator check.
- **Sources:** none external.
- **Baseline:** [~] A windowing hook exists per the area 02 baseline. Not applied to every large list.
- **Arabic and RTL:** Horizontal scrolling mirrors under RTL and the virtualizer uses logical offsets.

### HIS-070 Local recovery snapshots

- **Parent / sub-features:** parent HIS-000, children HIS-070.1
- **What it does:** Keeps a device-local copy of recent state so an accidental delete or a corrupt database on one device can be recovered without a sync partner or a cloud provider.
- **Rules and edge cases:**
  1. A local snapshot is written every 15 minutes while the app is in use and on every clean close (proposal).
  2. Snapshots are kept for 7 days (proposal) and capped at 500 MB, oldest dropped first.
  3. Snapshots stay on the device and are excluded from sync and from any backup sent to a provider; the settings page says this plainly.
  4. A snapshot restore never overwrites silently: it opens the compare view (HIS-021) first.
  5. The UI states that local snapshots are not a full backup and links to HIS-050.
  6. A snapshot is verified by checksum at write time and skipped with a log entry when verification fails.
  7. Snapshots are deleted when the user clears local data, and the clear-data dialog says how many exist.
- **Data:** `local_snapshots(id, path, bytes, checksum, created_at, verified)` local; files under the app data directory.
- **API and events:** `GET /api/recovery/snapshots`, `POST /api/recovery/snapshots/:id/restore`; events `recovery.snapshot.created`.
- **UI:** recovery page listing snapshots with size and age, compare before restore.
- **Dependencies:** HIS-021, HIS-074, HIS-050.
- **Acceptance:**
  - [ ] Snapshots are created on the timer and on clean close.
  - [ ] They are absent from any sync payload, checked by a payload test.
  - [ ] Restore opens compare first.
  - [ ] Clear-data states the snapshot count.
- **Test plan:** fake-clock creation test; payload exclusion test; restore flow test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (device-local snapshots described).
- **Baseline:** [ ] No local recovery snapshots.
- **Arabic and RTL:** Times and sizes use locale formatting.

### HIS-071 Snapshot scope is stated

- **Parent / sub-features:** parent HIS-070, children HIS-071.1
- **What it does:** Says exactly what a recovery snapshot covers, because a recovery feature that silently covers only some data types is worse than none.
- **Rules and edge cases:**
  1. Scope: pages and blocks, notes, cards and scheduling, database rows, settings, comments. Assets are covered by reference only, with a size line in the snapshot.
  2. Out of scope and stated: device keys, sync credentials, AI keys, presence, queues.
  3. The recovery page lists the scope in one short table with included and excluded rows.
  4. A restore result states which in-scope tables were restored and which assets could not be resolved.
  5. The scope table is generated from the same constant the snapshot writer uses, so they cannot drift.
- **Data:** `RECOVERY_SCOPE` constant (new) in `packages/core/src/recovery/scope.ts`.
- **API and events:** none.
- **UI:** scope table on the recovery page.
- **Dependencies:** HIS-070.
- **Acceptance:**
  - [ ] The scope table matches the writer constant, checked by a test.
  - [ ] A restore result lists unresolved assets.
- **Test plan:** constant comparison test; restore fixture with a missing asset.
- **Sources:** none external.
- **Baseline:** [ ] No scope statement because no snapshots exist.
- **Arabic and RTL:** The table is translated and mirrors.

### HIS-072 Recent activity list

- **Parent / sub-features:** parent HIS-070, children HIS-072.1
- **What it does:** Shows the last synced changes with who, what and when, linking each to the item's own history, as a separate surface from per-page history.
- **Rules and edge cases:**
  1. The list shows the last 100 changes across devices with actor, action and target, newest first.
  2. It is distinct from HIS-029: HIS-029 is the audit log with permissions, while this list is a change feed focused on "what changed on my other devices".
  3. Each row links to the item's history view when the user can read the item.
  4. It filters to local device changes, remote changes, or both.
  5. It never includes content bodies, only titles and action labels.
  6. The list is device-local and built from sync results, so a device that has not synced shows its own changes only.
- **Data:** derived from `activity_log` and sync results; no new table.
- **API and events:** `GET /api/sync/recent-activity`.
- **UI:** recent activity panel on the sync page.
- **Dependencies:** HIS-029, HIS-033.
- **Acceptance:**
  - [ ] Rows link to history for readable items and are plain text otherwise.
  - [ ] Filters work and the empty state explains that no sync has run.
  - [ ] No content bodies appear, checked by a shape test.
- **Test plan:** handler tests; shape test; empty state check.
- **Sources:** `../research/obsidian-inventory-05-sync.md` (sync history sidebar described; no extra credit claimed here).
- **Baseline:** [ ] No recent activity list.
- **Arabic and RTL:** Titles use `dir="auto"`.

### HIS-073 Deletion log and rotation

- **Parent / sub-features:** parent HIS-070, children HIS-073.1
- **What it does:** Keeps a record of what was deleted in the last N days so a user can find and restore something they did not notice disappearing.
- **Rules and edge cases:**
  1. The log records every delete with type, title, time and the trash entry id when one exists.
  2. Window is 30 days (proposal) and matches trash retention so a log row always points at a restorable entry.
  3. A purge removes the log row in the same pass that purges the trash entry.
  4. The log is searchable and exportable as CSV.
  5. A delete with no trash entry (permanent delete) is logged with `permanent: true` and no restore action.
  6. The log never stores content, only titles.
- **Data:** derived from `trash_entries` plus a `permanent_deletions` marker, or its own table `deletion_log`, decided at implementation.
- **API and events:** `GET /api/recovery/deletions`.
- **UI:** deletion log page with search and export.
- **Dependencies:** HIS-001, HIS-004.
- **Acceptance:**
  - [ ] Every delete appears with a restore action when restorable.
  - [ ] Purge removes the log row with the entry.
  - [ ] Export contains titles and times only.
- **Test plan:** delete and purge tests; export content test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (deletion log idea).
- **Baseline:** [~] The log is built: `deletion_log` (`packages/db/src/schema.ts`, migration 218) with type, id, title, time, the trash entry when one exists and a `permanent` flag; `logDeletion`, `listDeletions` and `deletionsToCsv` in `packages/db/src/deletion-log.ts`; rows rotate out after 30 days to match trash retention; the delete handlers for pages, notes, decks and canvases call `logDeletion`; `apps/web/src/server/handlers/recovery/deletions/route.ts` reads it; `packages/db/tests/deletion-log.test.ts` covers it. [ ] Missing: rotation for deletes made by other paths, and the UI list the entry describes.
- **Arabic and RTL:** Titles use `dir="auto"`; CSV is UTF-8 with a byte order mark.

### HIS-074 Storage use and purge

- **Parent / sub-features:** parent HIS-070, children HIS-074.1
- **What it does:** Shows how much space snapshots, history, trash and backups use, and lets the user reclaim it deliberately.
- **Rules and edge cases:**
  1. The page lists bytes per category: database, assets, snapshots, history, trash, local backups.
  2. Each category has its own cap and a purge action with a confirmation that names the count and bytes.
  3. Purge of a category never touches live data; the confirmation says what becomes unrecoverable.
  4. A total cap (proposal 2 GB on web, 10 GB on desktop) warns at 80 percent and blocks new snapshots at 100 percent while leaving live data untouched.
  5. The numbers come from the filesystem and table sizes, not from an estimate, and are labelled as of a time.
  6. A purge reports the freed bytes and the new total.
- **Data:** computed sizes; `storage_limits` in settings.
- **API and events:** `GET /api/storage/usage`, `POST /api/storage/purge`.
- **UI:** storage page with categories, caps and purge actions.
- **Dependencies:** HIS-070, HIS-005, HIS-022.
- **Acceptance:**
  - [ ] Category sizes match measured bytes within a small tolerance.
  - [ ] Purge frees bytes and never touches live rows, checked by a row count before and after.
  - [ ] The warning appears at 80 percent.
- **Test plan:** byte measurement test; purge isolation test; threshold test.
- **Sources:** none external.
- **Baseline:** [ ] No storage page.
- **Arabic and RTL:** Sizes use locale formatting.

### HIS-075 First sync or restore is a one-way choice

- **Parent / sub-features:** parent HIS-050, children HIS-075.1
- **What it does:** When a device meets existing remote data, or a restore would replace local data, the user chooses a direction with counts and a backup first.
- **Rules and edge cases:**
  1. The dialog appears when local data exists and the remote is non-empty and unrelated (first sync, or a device that was reset).
  2. Options: keep local and upload, keep remote and replace local, or merge with both kept.
  3. Each option shows row counts for local and remote, and what will be deleted under the replace option.
  4. Replace options require a safety backup first (HIS-052 rule 6), and the dialog states where the file went.
  5. The choice is remembered per device and provider, so it is asked once, but the dialog is reachable again from settings.
  6. Choosing merge runs `mergeBackup` and reports conflicts through HIS-040.
  7. No option is preselected and the confirm button is disabled until one is chosen.
- **Data:** `sync_first_run(device_id, provider, choice, decided_at)` local.
- **API and events:** `POST /api/sync/decide` with the choice.
- **UI:** three-option dialog with counts, safety backup line.
- **Dependencies:** HIS-052, HIS-040, HIS-033.
- **Acceptance:**
  - [ ] Counts are shown for both sides.
  - [ ] Replace requires a completed safety backup.
  - [ ] No option is preselected.
  - [ ] The choice is not asked twice.
- **Test plan:** dialog state tests; replace flow test; repeat-visit test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (one-way recovery idea).
- **Baseline:** [ ] No first-run choice. Sync merges without asking.
- **Arabic and RTL:** The dialog is translated and mirrors.

### HIS-080 Schema deletes are recoverable on their own

- **Parent / sub-features:** parent HIS-000, children HIS-080.1
- **What it does:** Covers the gap where deleting a property, type or view is not protected by row or page history, and makes that delete recoverable with its values.
- **Rules and edge cases:**
  1. A schema delete goes to the trash with the definition and a reference to the values it held (HIS-009).
  2. Restore returns the definition and the values, verified by a row query, not just an empty column.
  3. Before delete the dialog shows the count of rows holding a value and requires a typed confirmation of that count.
  4. A schema delete is blocked while a restore or a merge is in progress, with a stated reason.
  5. Page history never claims to protect schema deletes; the history panel says so when a schema change is selected.
  6. A test deletes a property with 100 values, restores it, and asserts all 100 values return.
- **Data:** `trash_entries` schema types plus value references; migration 047 if a value side table is needed.
- **API and events:** delete and restore through HIS-001 routes.
- **UI:** delete dialog with value count, restore result with a restored value count.
- **Dependencies:** HIS-009, HIS-028, HIS-001.
- **Acceptance:**
  - [ ] Property delete and restore returns every value, checked by the 100 value test.
  - [ ] The typed confirmation requires the exact count.
  - [ ] The history panel states the gap.
- **Test plan:** integration test per schema type; typed confirmation test; panel text check.
- **Sources:** `../research/gap2c-anytype-coda-capacities-craft-recovery.md` (caution only).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Property and view names use `dir="auto"`.

### HIS-081 Restoring a container restores its contents

- **Parent / sub-features:** parent HIS-080, children HIS-081.1
- **What it does:** Makes "restore the database" mean rows, attachments and views come back too, instead of an empty shell.
- **Rules and edge cases:**
  1. Restoring a container restores its rows, its property definitions, its views and its attachments not referenced elsewhere.
  2. The restore result reports counts per part: rows, properties, views, attachments, and any part that could not be restored.
  3. A container restored from a backup older than the row history window restores rows from the backup, not from history.
  4. Attachments referenced by other live containers are re-linked, not duplicated.
  5. A partial restore (missing asset) reports the missing items and leaves placeholders.
  6. The UI never says "restored" without the counts, so a container that came back empty is obvious.
- **Data:** no new tables; uses trash snapshots and asset references.
- **API and events:** restore route returns the per-part counts.
- **UI:** result summary with counts per part.
- **Dependencies:** HIS-003, HIS-006, HIS-080.
- **Acceptance:**
  - [ ] Restoring a database returns its rows, properties and views, checked by counts.
  - [ ] Attachments referenced elsewhere are re-linked, not duplicated.
  - [ ] A missing asset yields a placeholder and a report line.
- **Test plan:** integration test with a seeded database; asset dedupe test; partial restore test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (container restore is not full content recovery).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Counts use locale numerals.

### HIS-090 A bin with a stated retention

- **Parent / sub-features:** parent HIS-001, children HIS-090.1
- **What it does:** Keeps removed objects until the user empties the bin or the retention ends, and says which of the two ended an item's life.
- **Rules and edge cases:**
  1. The bin is the trash page (HIS-001) and its retention is the 30 day window (HIS-004). An indefinite bin is not offered, because it grows without bound on a local-first device.
  2. Each entry shows either "N days left" or "kept indefinitely" for pinned items (HIS-027 analogue for other types is `[unverified]` and not built in the first version).
  3. Emptying removes everything restorable immediately and is confirmed with a count (HIS-005).
  4. A purge never removes an item whose restore is in progress; the purge skips it and reports the skip.
  5. The bin count appears in settings and in the sidebar entry.
- **Data:** `trash_entries` from HIS-001.
- **API and events:** none beyond HIS-001 and HIS-005.
- **UI:** bin entry with count, retention line per entry.
- **Dependencies:** HIS-001, HIS-004, HIS-005.
- **Acceptance:**
  - [ ] Every entry shows its retention state.
  - [ ] Purge skips an in-progress restore and reports it.
  - [ ] The bin count matches the list.
- **Test plan:** purge-race test; count test.
- **Sources:** `../research/gap2-missing-only-comparison.md` (provisional comparison, tests for our design).
- **Baseline:** [ ] No general bin; tasks only.
- **Arabic and RTL:** The retention line is translated with locale plurals.

### HIS-091 The bin is discoverable

- **Parent / sub-features:** parent HIS-090, children HIS-091.1
- **What it does:** Puts the bin in a fixed, findable place with search and sort, instead of hiding it in a settings subpage.
- **Rules and edge cases:**
  1. The bin has a sidebar entry with a count badge, and a settings row that links to the same page.
  2. The page supports search, filter by type and sort by deletion date or size (HIS-008).
  3. The sidebar entry is hidden when the bin is empty, and appears on the first deletion with a one-time toast pointing at it.
  4. A keyboard shortcut opens the bin from anywhere.
  5. The bin page works offline and reads only local data.
- **Data:** none new.
- **API and events:** none.
- **UI:** sidebar entry, badge, toast on first delete.
- **Dependencies:** HIS-090, HIS-008.
- **Acceptance:**
  - [ ] The entry appears on first delete and hides when empty.
  - [ ] The shortcut opens the bin from three different screens.
  - [ ] The page renders with the network off.
- **Test plan:** UI tests; offline Playwright check.
- **Sources:** `../research/gap2-missing-only-comparison.md` (provisional).
- **Baseline:** [ ] No bin navigation.
- **Arabic and RTL:** The sidebar entry mirrors and its label is translated.

### HIS-092 Restore returns the object whole

- **Parent / sub-features:** parent HIS-090, children HIS-092.1
- **What it does:** Guarantees that a restored object comes back with its links, settings and, for schema objects, its templates and values.
- **Rules and edge cases:**
  1. Links are restored as links, and a link whose target no longer exists becomes plain text with the target title kept.
  2. Object settings (view filters, card options, page properties) are restored with the object.
  3. For types and properties, the template and the values return (HIS-080).
  4. The restore result lists links restored, links broken and settings restored.
  5. A restored object keeps its original creation time and gains a restore time; both are shown in its details.
  6. Restoring twice is refused with a message rather than creating two copies.
- **Data:** `trash_entries.snapshot_json` plus link and setting references.
- **API and events:** restore route returns counts per part.
- **UI:** result summary, object details with creation and restore times.
- **Dependencies:** HIS-081, HIS-080.
- **Acceptance:**
  - [ ] A restored page keeps its outbound links and reports broken ones.
  - [ ] A restored type returns its values.
  - [ ] A second restore is refused.
- **Test plan:** integration tests per object type; double restore test.
- **Sources:** `../research/gap2-missing-only-comparison.md` (provisional).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Link titles use `dir="auto"`.

### HIS-093 Cleanup suggestions

- **Parent / sub-features:** parent HIS-090, children HIS-093.1
- **What it does:** Offers, but never performs, cleanup of objects that lost their only parent or their last link.
- **Rules and edge cases:**
  1. A suggestion lists objects with no parent and no inbound link, older than 7 days (proposal).
  2. Each suggestion offers keep, delete, or move to a chosen location, and nothing happens without a choice.
  3. A suggestion never appears for an object the user pinned or marked keep.
  4. The list is capped at 20 suggestions and is dismissible for 30 days.
  5. Dismissing a suggestion records the decision so it does not reappear for the same object.
  6. Suggestions never run automatically on a schedule.
- **Data:** `cleanup_dismissals(object_type, object_id, dismissed_until)` local, migration: `cleanup_dismissals` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `GET /api/cleanup/suggestions`.
- **UI:** cleanup panel in the bin page.
- **Dependencies:** HIS-090, HIS-001.
- **Acceptance:**
  - [ ] No object is deleted without a choice.
  - [ ] Pinned objects never appear.
  - [ ] A dismissal hides the suggestion for its window.
- **Test plan:** suggestion query test; dismissal test.
- **Sources:** `../research/gap2-missing-only-comparison.md` (provisional).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Object titles use `dir="auto"`.

### HIS-094 Permanent delete asks every time

- **Parent / sub-features:** parent HIS-090, children HIS-094.1
- **What it does:** Requires a confirmation for every permanent delete, with no "do not ask again" escape.
- **Rules and edge cases:**
  1. Every permanent delete path (bin entry, empty bin, schema object, asset) shows a confirmation naming the object and what cannot be recovered.
  2. There is no setting to skip the confirmation, because the action is irreversible on a local-first device with no server copy.
  3. The confirmation requires a second, distinct action (typed count for bulk, object name for a single item).
  4. A keyboard-accessible path exists for both confirm and cancel, with cancel focused by default.
  5. The confirmation states whether a backup exists and when it was made, if one does.
- **Data:** none.
- **API and events:** none.
- **UI:** confirmation dialog per path.
- **Dependencies:** HIS-005, HIS-006.
- **Acceptance:**
  - [ ] Every permanent delete path shows the dialog, checked by a test enumerating paths.
  - [ ] Cancel is focused by default.
  - [ ] The backup line appears only when a backup exists.
- **Test plan:** path enumeration test; keyboard test.
- **Sources:** none external.
- **Baseline:** [~] `purgeExpired` deletes without any dialog; the empty action does not exist yet.
- **Arabic and RTL:** Dialog text is translated.

### HIS-095 Removing a link does not delete the object

- **Parent / sub-features:** parent HIS-092, children HIS-095.1
- **What it does:** Makes removing an embed or a link a link-only action, with wording that says so.
- **Rules and edge cases:**
  1. Deleting a block that embeds or links an object removes the block and never the object.
  2. The block menu item reads "Remove link only" for link blocks and "Remove embed" for embeds, not "Delete".
  3. The object's inbound link count updates, and a cleanup suggestion may follow (HIS-093), but nothing is deleted.
  4. Undo of the block delete restores the block and the link.
  5. A test deletes 10 link blocks and asserts all 10 target objects still exist.
- **Data:** none.
- **API and events:** none.
- **UI:** block menu labels.
- **Dependencies:** HIS-093, area 05 link rules.
- **Acceptance:**
  - [ ] Deleting a link block leaves the target object, checked by the 10 block test.
  - [ ] Menu labels say link or embed removal.
  - [ ] Undo restores the block and the link.
- **Test plan:** integration test; label check; undo test.
- **Sources:** `../research/gap2-missing-only-comparison.md` (provisional).
- **Baseline:** [ ] Not built; block types for links are in area 05.
- **Arabic and RTL:** Menu labels are translated.

### HIS-096 Deletion log is portable

- **Parent / sub-features:** parent HIS-073, children HIS-096.1
- **What it does:** Lets a deletion log move between devices and be imported, so a mistaken delete on one device can be understood on another.
- **Rules and edge cases:**
  1. Export produces JSON with schema version, entries and no content bodies.
  2. Import merges entries by `(type, objectId, deletedAt)` and skips duplicates.
  3. An imported entry never restores anything by itself; it is a record that enables a manual restore if the object is in this device's bin.
  4. An entry for an object this device never had is kept and marked "not on this device".
  5. Import refuses a newer schema version with a clear message.
  6. The file is small by design: titles, ids, times, no bodies.
- **Data:** `deletion_log` shape from HIS-073 plus a version field.
- **API and events:** `POST /api/recovery/deletions/import`.
- **UI:** export and import actions on the deletion log page.
- **Dependencies:** HIS-073.
- **Acceptance:**
  - [ ] Round trip of 100 entries preserves all fields and skips duplicates.
  - [ ] Import never restores anything automatically.
  - [ ] A newer version is refused.
- **Test plan:** round-trip test; duplicate test; version refusal test.
- **Sources:** `../research/gap2b-obsidian-anki-recovery.md` (deleted log idea, not a format to copy).
- **Baseline:** [~] The log is portable as CSV: `deletionsToCsv` in `packages/db/src/deletion-log.ts` writes titles and times only, with a UTF-8 byte order mark, which its test pins. [ ] Missing: the rest of the portability rules this entry states.
- **Arabic and RTL:** Titles use `dir="auto"`; the file is UTF-8.

### HIS-097 Backup contents are stated before use

- **Parent / sub-features:** parent HIS-050, children HIS-097.1
- **What it does:** Says plainly what a backup contains and what it does not, at the moment the user downloads or schedules one.
- **Rules and edge cases:**
  1. The backup page states: cards and scheduling, notes and pages, database rows, settings except secrets, assets if included.
  2. It states the exclusions: device keys, sync credentials, AI keys, presence, queues.
  3. A backup with assets disabled is labelled "text only" on the page and in the file name.
  4. The schedule dialog repeats the same two lists, so a scheduled backup cannot be misunderstood as full recovery.
  5. The wording is generated from the manifest definition, so it cannot drift from what is written.
- **Data:** none; wording generated from the scope constant.
- **API and events:** none.
- **UI:** two lists on the backup page and in the schedule dialog.
- **Dependencies:** HIS-050, HIS-054.
- **Acceptance:**
  - [ ] The two lists match the manifest definition, checked by a test.
  - [ ] A text-only backup is labelled in the page and file name.
- **Test plan:** constant comparison test; file name test.
- **Sources:** `../research/remnote-inventory-03-import-export.md` (export omits media and settings).
- **Baseline:** [ ] No stated contents beyond the route's behavior.
- **Arabic and RTL:** The lists are translated.

### HIS-098 One-way recovery direction

- **Parent / sub-features:** parent HIS-075, children HIS-098.1
- **What it does:** Offers a documented route to force changes in one direction when a device's state is wrong, with a backup first and a stated consequence.
- **Rules and edge cases:**
  1. The option exists on the sync page as "force upload" and "force download", each behind a confirmation that states what is overwritten.
  2. Force upload replaces the remote payload with this device's state after a safety backup.
  3. Force download replaces local data with the remote payload after a safety backup and a preview (HIS-053).
  4. Both actions record an activity entry and are never automatic.
  5. Both are refused when a restore or a merge is in progress.
  6. The UI states that force download deletes local-only rows, with the count.
- **Data:** none new; uses the backup route and the sync route.
- **API and events:** `POST /api/sync/force` with direction.
- **UI:** two actions with confirmations and counts.
- **Dependencies:** HIS-075, HIS-052.
- **Acceptance:**
  - [ ] Force download states the local-only deletion count.
  - [ ] Both actions require a completed safety backup.
  - [ ] Both are refused during a restore.
- **Test plan:** integration tests for both directions; refusal test.
- **Sources:** `../research/gap2-missing-only-comparison.md` (provisional).
- **Baseline:** [ ] Not built. The sync route supports push and pull, but not a forced replace with these guarantees.
- **Arabic and RTL:** The confirmations are translated with the same force.
