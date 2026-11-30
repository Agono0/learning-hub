# 67.1 Database sync, backup and tombstone plumbing (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: code read at origin/main `ada9df660bd5523b1b1ab20bf23e788acc38651b`. Template: `../00-entry-template.md`. Rules come from `packages/db/src/sync.ts`, `packages/db/src/repos/sync-meta.ts`, `packages/db/src/cloud-sync.ts`, `packages/db/src/backup.ts`, `apps/web/src/server/handlers/backup/route.ts` and `apps/web/src/lib/backup-inspection-state.ts`. These modules already have spec entries for the behavior that existed when those entries were written (`26-local-sync-device-discovery/114-db-sync-merge-backup-cloud.md`, `94-sync-payload-protection.md`, `12-history-sync/86-history-of-identity-and-restore.md`); the entries below cover only what changed on main after that and has no entry anywhere. Checked by search on the spec tip: `inspectBackup`, `BackupInspection`, `SKIP_TABLES` growth past six tables and the outbound page strip have no entry. Nothing here was executed; every rule was read in code.

### DBE-101 The skip list as it stands: 57 device-local tables

- **Parent / sub-features:** DBE. Children: DBE-102 to DBE-106.
- **What it does:** `SKIP_TABLES` in `packages/db/src/sync.ts` names the tables that never merge from another device. On main it holds 57 names; when the sync entries were written it held six (`schema_migrations`, `sync_configs`, `focus_bridge`, `online_identity`, `push_subscriptions`, `online_prefs`).
- **Rules and edge cases:**
  1. The 51 additions arrive in six commented batches, each naming its own reason: the local page projection and page history (13 tables, `page_workspaces` through `db_views`), notes import history (3), database import runs and export audit (3), remembered import mappings (1), workspace tenancy, entitlements, usage and plan lifecycle (20, `workspaces` through `over_limit_events`), and forms (12, `forms` through `form_upload_blobs`).
  2. The reasons are product reasons, not schema ones: a page tree is a local projection, an import job describes files on this device, tenancy state mirrored from another device would double-seat a person or resurrect a revoked invite, meters would double-count, a fired warning would fire again, and form links, tokens, drafts and abuse counters are secrets or per-device readings.
  3. `schema_migrations` and the five original device-local tables keep their reasons; the list is still the merge authority, so a table not named here merges by natural key.
  4. Being in `SKIP_TABLES` does not remove a table from a local backup. `backupAll` uses a different set, `DEVICE_LOCAL_TABLES` in `backup.ts`, which holds only `sync_configs`, `focus_bridge`, `online_identity` and `push_subscriptions` and empties those four in the envelope.
  5. The outbound cloud snapshot uses a third list: `cloud-sync.ts` deletes 13 page and database tables from the payload it pushes, leaving an ordinary local backup whole.
  6. So three lists govern three different exits, and a table can be device-local for merge and still travel in a backup. Reading one list as the rule for all three is the mistake the older entries invite.
- **Data:** no schema of its own; the set names 57 existing tables.
- **API and events:** no route reads `SKIP_TABLES`. It is consumed by the merge path in `packages/db/src/sync.ts` and by the cloud push in `cloud-sync.ts`, reached from the sync routes (`apps/web/src/server/handlers/sync/route.ts`).
- **UI:** N/A (storage layer, no screen shows the skip list).
- **Repo placement:** `packages/db/src/sync.ts` (`SKIP_TABLES` near the top), `packages/db/src/backup.ts` (`DEVICE_LOCAL_TABLES`), `packages/db/src/cloud-sync.ts`.
- **Dependencies:** the natural-key rules in `computeRecordNaturalKey` (DBE-103 covers the one case added on main); `26-local-sync-device-discovery/114-db-sync-merge-backup-cloud.md` for the original six.
- **Acceptance:**
  - [ ] `SKIP_TABLES` holds 57 names on main.
  - [ ] Every batch added after the original six carries a comment naming its reason.
  - [ ] A table in `SKIP_TABLES` but not in `DEVICE_LOCAL_TABLES` still appears in a local backup.
- **Test plan:** `packages/db/tests/sync.test.ts` and `sync-no-natural-key-tables.test.ts` exercise the merge path; `packages/db/tests/backup-device-local.test.ts` covers the four-table backup set. No test asserts the size or the comments of `SKIP_TABLES`.
- **Sources:** `packages/db/src/sync.ts` (read); `packages/db/src/backup.ts` (read); `packages/db/src/cloud-sync.ts` (read).
- **Baseline:** [x] shipped on main; the six-table statements in folder 26 (`114`, `94`) and folder 12 (`86`) are stale as of this commit.
- **Arabic and RTL:** no direction-specific behavior; the set holds table names.

### DBE-102 How a deletion becomes a tombstone

- **Parent / sub-features:** DBE. Parent DBE-101. Sibling DBE-103.
- **What it does:** `pendingTombstone(table, id, customDb)` reads the row before it is deleted, computes its natural key, and returns a `commit` function that records the deletion in `sync_tombstones`. A delete calls it first and `commit()` only after the delete succeeded.
- **Rules and edge cases:**
  1. The key is computed from the live row, because the row is gone after the delete. A row that cannot be read, or whose table has no natural key, yields a no-op `commit`.
  2. `customDb` true means the caller passed its own database handle; the tombstone is then skipped entirely, because tombstones live in the global database. The same rule appears in the seed path (DBE-134).
  3. `recordDeletionTombstone` checks for the `sync_tombstones` table first and returns quietly when it is absent, so an older database without the table still deletes.
  4. The `commit` call swallows its own errors: a failed tombstone never fails the user's delete. The cost is a delete that leaves no tombstone when the write fails, and the next merge can bring the row back.
  5. `listTombstones({ tableName, since })` returns id, table, key and `deleted_at`; it also returns an empty list when the table is missing.
  6. Two callers use the pattern on main with a cascade or a rule around it: `deleteQuote` (DBE-131) and `deletePhysioLog` (DBE-115). `deleteJournalEntry` (DBE-112) records its tombstone inside the transaction instead.
- **Data:** `sync_tombstones` (`table_name`, `record_key`, `deleted_at`).
- **API and events:** no route calls these helpers. They are called from repo delete functions (`repos/quotes.ts`, `repos/physio.ts`, `repos/journal.ts`), and the tombstone list is read by the merge path.
- **UI:** N/A (storage layer, no screen shows tombstones).
- **Repo placement:** `packages/db/src/sync.ts` (`pendingTombstone`), `packages/db/src/repos/sync-meta.ts` (`recordDeletionTombstone`, `listTombstones`).
- **Dependencies:** `computeRecordNaturalKey`; DBE-112 and DBE-131 for the two callers with extra rules.
- **Acceptance:**
  - [ ] Deleting a row whose table has a natural key leaves one `sync_tombstones` row.
  - [ ] A delete on a database handle passed by the caller leaves no tombstone.
  - [ ] A database without the `sync_tombstones` table still completes a delete.
- **Test plan:** `packages/db/tests/sync-delete-tombstones.test.ts` covers the delete-and-tombstone path.
- **Sources:** `packages/db/src/sync.ts` lines 1285 to 1304 (read); `packages/db/src/repos/sync-meta.ts` lines 261 to 300 (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none; keys are derived strings.

### DBE-103 The designs natural key

- **Parent / sub-features:** DBE. Parent DBE-101. Sibling DBE-102.
- **What it does:** Adds one case to `computeRecordNaturalKey`: a design row is keyed `design:<design_id>`.
- **Rules and edge cases:**
  1. The key uses the document slug and nothing else, because the slug never changes after creation while the name can be edited. A key built from the name would stop matching after a rename.
  2. Before this case existed, a designs row fell through to the table's default handling, so a rename could break the twin match on merge.
  3. The same slug is what `repos/designs.ts` refuses to duplicate and what the archive-instead-of-delete rule protects.
- **Data:** `designs.design_id`.
- **API and events:** no route reads the key; it is used by the merge path and by `repos/designs.ts` writes.
- **UI:** N/A (storage layer).
- **Repo placement:** `packages/db/src/sync.ts` (`computeRecordNaturalKey`, `case 'designs'`).
- **Dependencies:** DBE-101; `packages/db/src/repos/designs.ts` for the archive rule.
- **Acceptance:**
  - [ ] Two rows with one `design_id` merge as one record.
  - [ ] Renaming a design does not change its key.
- **Test plan:** `packages/db/tests/sync-rename-stability.test.ts` covers rename stability for the tables it lists; designs is not named there.
- **Sources:** `packages/db/src/sync.ts` (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none; the key is an opaque slug.

### DBE-104 The outbound cloud payload drops pages and databases

- **Parent / sub-features:** DBE. Parent DBE-101. Sibling DBE-105.
- **What it does:** Before a push or a sync builds its wire payload, `executeCloudSync` deletes 13 page and database tables from the snapshot it is about to send. The local database and ordinary local backups are untouched.
- **Rules and edge cases:**
  1. The 13 names are `page_workspaces`, `workspace_pages`, `workspace_page_bodies`, `workspace_page_aliases`, `workspace_page_links`, `workspace_blocks`, `page_snapshots`, `history_restores`, `databases`, `db_properties`, `db_rows`, `db_values` and `db_views`.
  2. The comment states the reason: pages are a local-only projection until a page-aware sync protocol exists, so the filter applies to this outbound snapshot only.
  3. The list is a subset of `SKIP_TABLES` but not the whole of it. Tenancy, plans, forms and import tables are still in the payload and rely on the merge skip to be ignored, while these 13 are removed from the bytes on the wire.
  4. A restore from that payload therefore cannot bring pages or databases to a second device. A local backup file still can.
- **Data:** the 13 tables named above.
- **API and events:** the sync routes (`apps/web/src/server/handlers/sync/route.ts`) reach `executeCloudSync`; no route exposes the payload shape.
- **UI:** N/A (storage layer, no screen shows the payload).
- **Repo placement:** `packages/db/src/cloud-sync.ts` (`executeCloudSync`, the push and sync branch).
- **Dependencies:** DBE-101 (the merge skip list).
- **Acceptance:**
  - [ ] A push payload contains none of the 13 tables.
  - [ ] A local `backupAll` envelope still contains them.
- **Test plan:** no dedicated test names the strip list; `apps/web/tests/sync-api.test.ts` covers the route, and `packages/db/tests/sync.test.ts` covers merge.
- **Sources:** `packages/db/src/cloud-sync.ts` (read); `packages/db/src/backup.ts` (read).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** none.

### DBE-105 `inspectBackup`: what a backup file holds, without restoring it

- **Parent / sub-features:** DBE. Parent DBE-101. Siblings DBE-106.
- **What it does:** `inspectBackup(data)` answers a count-only report of a backup envelope against the live database: for every table name in either side, how many rows the file carries, how many the database holds, whether the file includes it, whether the database has it, and whether it is device-local.
- **Rules and edge cases:**
  1. It is an inspection, not a simulation. The header says so: it does not predict what either restore mode would do.
  2. A file that fails the envelope schema, or names a version the schema does not accept, throws `ValidationError('Invalid backup envelope or unsupported backup version')`. The message never echoes a row value or an arbitrary property name from the file.
  3. A file naming a table outside `KNOWN_TABLES` throws `ValidationError('Backup contains unknown tables')`. A backup cannot smuggle a new table into a restore through the report.
  4. `protected` is true for a table in `DEVICE_LOCAL_TABLES`, which is the four-table backup set, not `SKIP_TABLES`.
  5. `omittedLocalTables` lists tables the database has, the file does not include and that are not protected: the rows a replace restore would drop.
  6. `unavailableTables` lists tables the file carries rows for but the database does not have.
  7. `exportedAt` is cut to 120 characters and treated as untrusted metadata, not as proof of freshness or origin.
- **Data:** reads the envelope's `version`, `exportedAt` and `tables`; counts rows per table with a `SELECT count(*)`.
- **API and events:** `POST /api/backup?action=inspect` returns `{ ok: true, inspection }` (DBE-106).
- **UI:** the backup page holds the report in `InspectionState` and gates the restore button on it (DBE-106).
- **Repo placement:** `packages/db/src/backup.ts` (`BackupInspection`, `inspectBackup`).
- **Dependencies:** DBE-101 (`DEVICE_LOCAL_TABLES`), `backupFileSchema` and `KNOWN_TABLES` in the same file.
- **Acceptance:**
  - [ ] A file with an unknown table name is refused with the validation error.
  - [ ] A file omitting a table the database has lists it in `omittedLocalTables`.
  - [ ] A file carrying rows for a table the database lacks lists it in `unavailableTables`.
  - [ ] A malformed row value never appears in the error text.
- **Test plan:** `packages/db/tests/backup-inspection.test.ts`; `apps/web/tests/backup-inspection-api.test.ts` for the endpoint.
- **Sources:** `packages/db/src/backup.ts` lines 198 to 253 (read).
- **Baseline:** [x] shipped on main; no spec entry.
- **Arabic and RTL:** none; the report is table names and counts.

### DBE-106 The inspect endpoint and the restore gate it feeds

- **Parent / sub-features:** DBE. Parent DBE-105. Sibling DBE-104.
- **What it does:** `POST /api/backup?action=inspect` runs the inspection on the posted file and returns it, and the backup page refuses to restore until the report says nothing is missing.
- **Rules and edge cases:**
  1. Order in the handler: size check, bounded body read, envelope unwrap, decryption when the payload is an encrypted envelope, then the `action=inspect` branch. So the report describes the decrypted file, and a wrong passphrase answers 400 before any inspection.
  2. A `content-length` over 64 MiB answers 413 `backup payload exceeds the 64MB limit`; `readBoundedJson` enforces the same cap when the header is missing or wrong.
  3. The inspect response carries `cache-control: no-store`, set twice on purpose (in the branch and on the wrapped response).
  4. `action=inspect` never writes. It runs before the `mode` branch, so an inspect request with `mode=merge` still only inspects.
  5. In the page, `canRestoreBackup` requires status `ready`, no request in flight and `unavailableTables.length === 0`. A file that needs a table the database lacks cannot be restored from this screen.
  6. A replace restore additionally requires the typed word `REPLACE` (`confirmsReplace`). `omittedLocalTables` is reported but does not block.
  7. A response that arrives after a newer inspection started is dropped, because `finishInspection` compares the sequence id and status.
- **Data:** none written; reads the envelope.
- **API and events:** `POST /api/backup?action=inspect` with a plain backup file, an `{ envelope, passphrase }` wrapper or an encrypted envelope.
- **UI:** `apps/web/app/backup/page.tsx` with `apps/web/src/lib/backup-inspection-state.ts` (`InspectionState`, `canRestoreBackup`, `confirmsReplace`).
- **Repo placement:** `apps/web/src/server/handlers/backup/route.ts`; `apps/web/src/lib/backup-inspection-state.ts`.
- **Dependencies:** DBE-105.
- **Acceptance:**
  - [ ] An encrypted file with the wrong passphrase answers 400 and returns no inspection.
  - [ ] A file whose `unavailableTables` is non-empty disables the restore button.
  - [ ] A restore without the typed word `REPLACE` is refused by the page.
  - [ ] A body over the cap answers 413.
- **Test plan:** `apps/web/tests/backup-inspection-api.test.ts`, `backup-inspection-state.test.ts`, `backup-body-limit.test.ts`, `backup-api.test.ts`.
- **Sources:** `apps/web/src/server/handlers/backup/route.ts` (read in full); `apps/web/src/lib/backup-inspection-state.ts` (read in full).
- **Baseline:** [x] shipped.
- **Arabic and RTL:** the confirmation word is the Latin `REPLACE`; nothing else is direction-specific.
