# 04.107 State and error detail for backup destinations, verifying backups, restoring and backup health

Per state and per error detail that deepens PGS-342, PGS-343, PGS-344 and PGS-345. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/gap7-pkm-accessibility-offline-performance.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-342 to 345 give the main rules; destination tests, verify states, restore conflicts and health banners are not written out.

### PGS-1210 [ ] Destination kinds and testing

- **Parent / sub-features:** deepens PGS-342. Children .1 rules, .2 states, .3 errors.
- **What it does:** Destinations are a download, a server folder set by an admin and on desktop a folder the person picks, per PGS-342 rule 1.
- **Rules and edge cases:**
  1. Destinations are a download, a server folder set by an admin and on desktop a folder the person picks, per PGS-342 rule 1.
  2. A destination is tested with a small write and delete before saving, per rule 2.
  3. A failed test names the step that failed, write or delete.
  4. No cloud vendor is built in and a synced folder from any provider can be picked, per rule 7.
  5. A server folder can be set only by an admin.
  6. A desktop folder pick is per device and not synced.
  7. The test file is removed even when the delete step fails and is retried once.
  8. A test on a read only folder fails with a read only reason.
- **Data:** none new.
- **API and events:** POST test destination.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-342
- **Acceptance:**
  - [ ] Write and delete test.
  - [ ] Step named.
  - [ ] No vendor built in.
- **Test plan:** destination test tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1211 [ ] Space, path, credentials and changes

- **Parent / sub-features:** deepens PGS-342. Children .1 rules, .2 states, .3 errors.
- **What it does:** Free space under 2 times the estimate blocks the run and says how much is needed, per PGS-342 rule 3.
- **Rules and edge cases:**
  1. Free space under 2 times the estimate blocks the run and says how much is needed, per PGS-342 rule 3.
  2. A path with traversal, an empty path or a path inside the app data folder is refused, per rule 4.
  3. Each refusal names which check failed.
  4. Credentials are never stored in plain text, per rule 5.
  5. An unreachable destination shows a warning with the last good time, per rule 6.
  6. Changing the destination does not move old backups and says so, per rule 8.
  7. A destination with an unknown free space runs with a warning.
  8. A path with Arabic characters is accepted when the system allows it.
- **Data:** none new.
- **API and events:** PATCH backup destination.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-342
- **Acceptance:**
  - [ ] Space check blocks.
  - [ ] Traversal refused.
  - [ ] Old backups stay.
- **Test plan:** destination validation tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1212 [ ] Verify checks and report

- **Parent / sub-features:** deepens PGS-343. Children .1 rules, .2 states, .3 errors.
- **What it does:** Verify reads the manifest and checks every file against its checksum, per PGS-343 rule 1.
- **Rules and edge cases:**
  1. Verify reads the manifest and checks every file against its checksum, per PGS-343 rule 1.
  2. A dry run parses every page and reports parse failures and writes nothing, per rule 2.
  3. The report lists counts of ok, missing and corrupt files with the first 20 problems named, per rule 3.
  4. A report with no problems says so in one line.
  5. A missing manifest fails verify with a clear message and no file list.
  6. The report can be downloaded as a text file, per rule 8.
  7. The text file has no file contents, only names and counts.
  8. A verify over a large backup shows progress and can be cancelled.
- **Data:** none new.
- **API and events:** POST verify backup.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-343
- **Acceptance:**
  - [ ] Checksums checked.
  - [ ] Dry run writes nothing.
  - [ ] First 20 named.
- **Test plan:** verify tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1213 [ ] Failed verify, automatic runs and vault

- **Parent / sub-features:** deepens PGS-343. Children .1 rules, .2 states, .3 errors.
- **What it does:** A backup that fails verify is marked and not used for keep count cleanup, per PGS-343 rule 4.
- **Rules and edge cases:**
  1. A backup that fails verify is marked and not used for keep count cleanup, per PGS-343 rule 4.
  2. Verify runs automatically after each scheduled backup, per rule 5.
  3. An automatic verify failure raises one notice to admins.
  4. A person can verify a file from their own disk by uploading it, per rule 6.
  5. An uploaded file over the size limit is refused before upload.
  6. Verify never opens vault payloads and checks only their checksums, per rule 7.
  7. A marked backup can be re verified and loses the mark on a pass.
  8. A backup that never verified shows an unverified state.
- **Data:** none new.
- **API and events:** POST verify backup.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-343
- **Acceptance:**
  - [ ] Failed not counted.
  - [ ] Auto verify.
  - [ ] Vault not opened.
- **Test plan:** verify state tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1214 [ ] Restore targets and conflicts

- **Parent / sub-features:** deepens PGS-344. Children .1 rules, .2 states, .3 errors.
- **What it does:** The default restore goes into a new workspace named after the backup, per PGS-344 rule 1.
- **Rules and edge cases:**
  1. The default restore goes into a new workspace named after the backup, per PGS-344 rule 1.
  2. Restore into the current workspace shows a page tree with checkboxes, per rule 2.
  3. Selected pages restore as copies under a Restored folder.
  4. A page id conflict never overwrites and imports with a new id and a mapping in the report, per rule 3.
  5. Choosing no pages disables the restore action.
  6. A parent unchecked while a child is checked restores the child at the top of Restored.
  7. Only admins can restore, per rule 8.
  8. A non admin sees the restore action disabled with the reason.
- **Data:** none new.
- **API and events:** POST restore backup.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-344
- **Acceptance:**
  - [ ] New workspace default.
  - [ ] No overwrite.
  - [ ] Admin only.
- **Test plan:** restore target tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1215 [ ] Links, schema and cancel

- **Parent / sub-features:** deepens PGS-344. Children .1 rules, .2 states, .3 errors.
- **What it does:** Links among restored pages are rewritten to new ids, per PGS-344 rule 4.
- **Rules and edge cases:**
  1. Links among restored pages are rewritten to new ids, per PGS-344 rule 4.
  2. Links to pages not restored stay as dead links with a mark.
  3. A newer schema version is refused with a message to update the app, per rule 5.
  4. An older schema is migrated in memory before write and the report names the steps, per rule 6.
  5. A restore is one job with progress and can be cancelled, per rule 7.
  6. A cancel removes what it wrote.
  7. A cancel that fails to remove some items lists them.
  8. A restore that fails part way is treated as a cancel.
- **Data:** none new.
- **API and events:** POST restore backup.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-344
- **Acceptance:**
  - [ ] Links rewritten.
  - [ ] Newer schema refused.
  - [ ] Cancel removes writes.
- **Test plan:** restore link and schema tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1216 [ ] Banner rules

- **Parent / sub-features:** deepens PGS-345. Children .1 rules, .2 states, .3 errors.
- **What it does:** With no backup completed in 14 days an admin sees one banner on the settings page only, per PGS-345 rule 1.
- **Rules and edge cases:**
  1. With no backup completed in 14 days an admin sees one banner on the settings page only, per PGS-345 rule 1.
  2. The 14 days is a labeled proposal.
  3. Dismissing hides it for 7 days, per rule 3.
  4. A workspace under 10 pages shows no banner, per rule 4.
  5. The banner states the last backup date in the user calendar, per rule 7.
  6. A workspace that never had a backup says no backup yet.
  7. A non admin never sees the banner.
  8. A restored workspace starts the 14 day timer at the restore, per rule 8.
- **Data:** none new.
- **API and events:** GET backup health.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-345
- **Acceptance:**
  - [ ] Banner on settings only.
  - [ ] Dismiss 7 days.
  - [ ] Under 10 pages none.
- **Test plan:** banner tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1217 [ ] Health line and reminders

- **Parent / sub-features:** deepens PGS-345. Children .1 rules, .2 states, .3 errors.
- **What it does:** The health line shows last backup time, size and verify state in one sentence, per PGS-345 rule 2.
- **Rules and edge cases:**
  1. The health line shows last backup time, size and verify state in one sentence, per PGS-345 rule 2.
  2. A healthy schedule shows nothing but the line, per rule 5.
  3. A paused schedule changes the line to say paused.
  4. Reminders are not sent by email in this version, per rule 6.
  5. The line is a text element with no color only meaning.
  6. Times use the user calendar and numerals.
  7. A failed last backup shows the failure in the line.
  8. The line is read by assistive tools as a status.
- **Data:** none new.
- **API and events:** GET backup health.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-345
- **Acceptance:**
  - [ ] One sentence.
  - [ ] Healthy quiet.
  - [ ] No email.
- **Test plan:** health line tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
