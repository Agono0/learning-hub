# 04.23 Workspace backup and restore surface

**Status:** reachable - `apps/web/app/settings/page.tsx` exists and the import graph reaches it; `apps/web/tests/settings-page-anchors.test.ts` imports it; not driven in a browser.

The person facing side of workspace backups: a manual backup, a schedule, where files go, restore of a whole workspace or part of it, and the checks shown before and after. Encryption is lane 27 and sync lane 26. No paid storage is used; destinations are a local file or a person owned folder.

Research: `../research/obsidian-inventory-05-sync.md` (vault copy model), `../research/appflowy-inventory-10-import-export.md` (export formats), `../research/gap2b-obsidian-anki-recovery.md` (recovery steps). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- The repo has export code for single notes only. There is no workspace backup, no schedule and no restore. `apps/web/app/settings/page.tsx` has no backup section.

### PGS-340 [ ] Manual backup to a file

- **Parent / sub-features:** parent PGS-340. Children .1 scope, .2 contents, .3 size.
- **What it does:** One action builds a backup file of the workspace on demand.
- **Rules and edge cases:**
  1. The backup scope is the whole workspace or one space, chosen before it runs.
  2. The file is a zip holding a manifest, pages as Markdown with front matter, attachments in a folder, and a JSON file of structure and links.
  3. The manifest records the app version, the schema version, the time, the counts of pages and files, and a checksum of each file.
  4. The size estimate shows before the build, and a build over 2 GB is split into parts of at most 1 GB each.
  5. A running backup shows progress by count and can be cancelled, which deletes the partial file.
  6. Private vault items (lane 27) are excluded unless the person opts in and enters the vault passphrase.
  7. A completed backup shows the file name, size, and the time, and offers download.
  8. Only workspace admins can back up the whole workspace.
- **Data:** `backups(id, workspace_id, scope, state, size_bytes, manifest_json, created_by, created_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/workspaces/[id]/backups`; emits `backup.completed`.
- **UI:** a backup page with scope, estimate, progress and download.
- **Repo placement:** `apps/web/src/components/settings/BackupPanel.tsx` (new), `packages/core/src/backup/build.ts` (new).
- **Dependencies:** PGS-340, lane 15.
- **Acceptance:**
  - [ ] The manifest has a checksum per file.
  - [ ] Cancel deletes the partial.
  - [ ] Vault items are excluded by default.
- **Test plan:** manifest test; split test; cancel test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our checks.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** File names use the workspace name in the original script with a safe ASCII fallback; the manifest is UTF-8.

### PGS-341 [ ] Scheduled backups

- **Parent / sub-features:** parent PGS-340. Children .1 frequency, .2 keep, .3 failure.
- **What it does:** A schedule runs backups to a chosen folder and keeps a fixed number.
- **Rules and edge cases:**
  1. Frequencies are daily, weekly and monthly, at an hour chosen in the workspace timezone.
  2. The keep count is 1 to 30, default 7, and older backups are deleted only after a newer one verifies.
  3. A scheduled run needs a destination that the app can reach; if none, the schedule cannot be saved.
  4. A failed run retries once after 15 minutes and then raises one notice to admins.
  5. Three failures in a row pause the schedule and say so in the panel.
  6. A run skipped while the app was off runs at the next start and says it was late.
  7. Each run is logged with start, end, size and result.
  8. Only one backup runs at a time per workspace; a second waits.
- **Data:** `backup_schedules(workspace_id, frequency, hour, keep, destination_id, paused_at)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/workspaces/[id]/backup-schedule`; emits `backup.failed`.
- **UI:** a schedule form, a run log.
- **Repo placement:** `packages/core/src/backup/schedule.ts` (new).
- **Dependencies:** PGS-340, PGS-341.
- **Acceptance:**
  - [ ] Old backups delete only after a verified newer one.
  - [ ] Three failures pause.
  - [ ] One run at a time.
- **Test plan:** retention test; failure test with a fake clock; concurrency test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our checks.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Hours use the user digit setting; the schedule sentence is translated with positional variables.

### PGS-342 [ ] Backup destinations

- **Parent / sub-features:** parent PGS-340. Children .1 local, .2 folder, .3 limits.
- **What it does:** Where a backup goes is a plain choice with checks on access and space.
- **Rules and edge cases:**
  1. Destinations are a download, a server folder set by an admin, and on desktop a folder the person picks.
  2. A destination is tested with a small write and delete before it can be saved.
  3. Free space under 2 times the estimate blocks the run and says how much is needed.
  4. A destination path is validated: no traversal, no empty path, and not inside the app data folder.
  5. The app never stores destination credentials in plain text; see lane 27.
  6. A destination that has become unreachable is shown with a warning and the last good time.
  7. No cloud vendor is built in; a person can pick a synced folder from any provider they use.
  8. Changing the destination does not move old backups and says so.
- **Data:** `backup_destinations(id, workspace_id, kind, path, last_ok_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/backup-destinations/test`; emits `backup.destination.tested`.
- **UI:** a destination picker with a test button and a status line.
- **Repo placement:** `apps/web/src/components/settings/BackupDestination.tsx` (new).
- **Dependencies:** PGS-340.
- **Acceptance:**
  - [ ] A destination must pass the test.
  - [ ] Traversal paths are refused.
  - [ ] Free space is checked.
- **Test plan:** path validation test; free space test; unreachable test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our checks.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Paths stay left to right inside an RTL layout.

### PGS-343 [ ] Verify a backup

- **Parent / sub-features:** parent PGS-340. Children .1 checksums, .2 dry run, .3 report.
- **What it does:** A backup can be verified without restoring it.
- **Rules and edge cases:**
  1. Verify reads the manifest and checks every file against its checksum.
  2. A dry run parses every page and reports pages that fail to parse, without writing anything.
  3. The report lists counts of ok, missing and corrupt files, with the first 20 problems named.
  4. A backup that fails verify is marked and is not used for the keep count clean up.
  5. Verify runs automatically after each scheduled backup.
  6. A person can verify a file from their own disk by uploading it.
  7. Verify never opens vault payloads; it checks only their checksums.
  8. The report can be downloaded as a text file.
- **Data:** `backups.verified_at`, `verify_report_json`.
- **API and events:** `POST /api/backups/[id]/verify`; emits `backup.verified`.
- **UI:** a verify button, a report list.
- **Repo placement:** `packages/core/src/backup/verify.ts` (new).
- **Dependencies:** PGS-340, PGS-341.
- **Acceptance:**
  - [ ] A failed backup is not counted.
  - [ ] A dry run writes nothing.
  - [ ] Vault payloads are not opened.
- **Test plan:** corrupt file fixture test; dry run test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our checks.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The report is translated; file names keep their script.

### PGS-344 [ ] Restore workspace or part

- **Parent / sub-features:** parent PGS-340. Children .1 choose, .2 conflicts, .3 result.
- **What it does:** A person restores a whole backup into a new workspace or selected pages into the current one.
- **Rules and edge cases:**
  1. The default is restore into a new workspace named after the backup, so nothing is overwritten.
  2. Restore into the current workspace shows a page tree with checkboxes and restores selected pages as copies under a Restored folder.
  3. A conflict with an existing page id never overwrites; the page is imported with a new id and the report lists the mapping.
  4. Links among restored pages are rewritten to the new ids, and links to pages not restored are kept as dead links with a mark.
  5. A restore checks the backup schema version and refuses a newer one with a message to update the app.
  6. An older schema version is migrated in memory before write, and the report names the migration steps.
  7. A restore is one job with progress, can be cancelled, and cancel removes what it wrote.
  8. Only admins can restore.
- **Data:** `restore_jobs(id, backup_id, mode, state, mapping_json)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/backups/[id]/restore`; emits `restore.completed`.
- **UI:** a restore wizard with a tree and a result report.
- **Repo placement:** `apps/web/src/components/settings/RestoreWizard.tsx` (new), `packages/core/src/backup/restore.ts` (new).
- **Dependencies:** PGS-340, PGS-343.
- **Acceptance:**
  - [ ] No overwrite by default.
  - [ ] Links are rewritten.
  - [ ] Cancel removes written pages.
- **Test plan:** id mapping test; link rewrite test; cancel test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our checks.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The tree mirrors in RTL; names keep their script.

### PGS-345 [ ] Backup reminders and health

- **Parent / sub-features:** parent PGS-340. Children .1 reminder, .2 health line, .3 quiet.
- **What it does:** The app reminds admins when backups are old and shows a health line.
- **Rules and edge cases:**
  1. If no backup has completed in 14 days an admin sees one banner on the settings page, not elsewhere.
  2. The health line shows last backup time, size and verify state in one sentence.
  3. Dismissing the banner hides it for 7 days.
  4. A workspace with fewer than 10 pages shows no banner.
  5. A schedule that is healthy shows nothing but the line.
  6. Reminders are not sent by email in this version.
  7. The banner text states the date of the last backup in the user calendar.
  8. A restored workspace starts the 14 day timer at the restore.
- **Data:** none new.
- **API and events:** part of workspace status response.
- **UI:** a banner and a health sentence.
- **Repo placement:** `apps/web/src/components/settings/BackupHealth.tsx` (new).
- **Dependencies:** PGS-340.
- **Acceptance:**
  - [ ] The banner is shown after 14 days.
  - [ ] Dismiss lasts 7 days.
  - [ ] Small workspaces see none.
- **Test plan:** timer test; dismiss test.
- **Sources:** `../research/appflowy-inventory-10-import-export.md` (behavior only); our checks.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Dates use the user calendar and digit setting.
