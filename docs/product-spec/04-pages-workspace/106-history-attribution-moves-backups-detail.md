# 04.106 State and error detail for history attribution, history across moves, manual backups and scheduled backups

Per state and per error detail that deepens PGS-334, PGS-335, PGS-340 and PGS-341. Where this file and a parent differ, this file governs and the parent is the summary.

Research: ../research/gap7-pkm-accessibility-offline-performance.md. Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- PGS-334, 335, 340 and 341 give the main rules; author display, move history, backup scope and failure handling are not written out.

### PGS-1200 [ ] Author lists and colors

- **Parent / sub-features:** deepens PGS-334. Children .1 rules, .2 states, .3 errors.
- **What it does:** A version lists the people who edited since the previous version and the blocks each changed, per PGS-334 rule 1.
- **Rules and edge cases:**
  1. A version lists the people who edited since the previous version and the blocks each changed, per PGS-334 rule 1.
  2. The author color in the diff matches the cursor color for that person, per rule 2.
  3. The authors list is capped at 3 names with an overflow count and a tooltip with the rest, per rule 7.
  4. A version with no human author shows its source name only.
  5. A person with no assigned color gets a neutral color and a text label.
  6. Color is never the only author marker.
  7. Counts of changed blocks are per version, not cumulative.
  8. Names sort by blocks changed then name.
- **Data:** none new.
- **API and events:** GET version authors.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-334
- **Acceptance:**
  - [ ] Cap 3.
  - [ ] Colors match cursors.
  - [ ] Text label present.
- **Test plan:** author list tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1201 [ ] Guests, removed people, bots and privacy

- **Parent / sub-features:** deepens PGS-334. Children .1 rules, .2 states, .3 errors.
- **What it does:** A guest author shows as Guest plus the name if the viewer may see it, per PGS-334 rule 3.
- **Rules and edge cases:**
  1. A guest author shows as Guest plus the name if the viewer may see it, per PGS-334 rule 3.
  2. A removed person shows the last known name in muted style, per rule 4.
  3. A bot or import author shows its source name and never a fake person, per rule 5.
  4. The privacy setting shows Someone instead of a name, per rule 6.
  5. The setting applies to new versions only.
  6. Turning the setting off does not reveal names on versions made while it was on.
  7. Attribution is not shown on the public page or in exports unless the export option is on, per rule 8.
  8. The export option is off by default.
- **Data:** none new.
- **API and events:** GET version authors.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-334
- **Acceptance:**
  - [ ] Bot named by source.
  - [ ] Setting new only.
  - [ ] Export off by default.
- **Test plan:** attribution privacy tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1202 [ ] Rename, move and duplicate rows

- **Parent / sub-features:** deepens PGS-335. Children .1 rules, .2 states, .3 errors.
- **What it does:** A rename is a version row Renamed from and to and makes no body copy, per PGS-335 rule 1.
- **Rules and edge cases:**
  1. A rename is a version row Renamed from and to and makes no body copy, per PGS-335 rule 1.
  2. A move records old and new parent names and never changes the body, per rule 2.
  3. A move to a parent the viewer cannot read shows a hidden parent label.
  4. A duplicate starts with one version Duplicated from with the source link, per rule 3.
  5. A duplicate does not copy history.
  6. The source link of a duplicate shows locked if the viewer cannot read the source.
  7. Two renames in a row stay two rows.
  8. The summary text comes from a fixed catalog, per rule 8.
- **Data:** none new.
- **API and events:** GET version list.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-335
- **Acceptance:**
  - [ ] Rename row no copy.
  - [ ] Move records parents.
  - [ ] Duplicate no history.
- **Test plan:** history row tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1203 [ ] Conversion, merge, restore and workspace move

- **Parent / sub-features:** deepens PGS-335. Children .1 rules, .2 states, .3 errors.
- **What it does:** A page converted to another kind keeps history and logs the conversion, per PGS-335 rule 4.
- **Rules and edge cases:**
  1. A page converted to another kind keeps history and logs the conversion, per PGS-335 rule 4.
  2. A merge logs a version on the target and keeps the source in trash with its own history, per rule 5.
  3. A page restored from trash resumes history with a Restored row, per rule 6.
  4. Restore after the trash window is not possible and the history is gone with the page.
  5. History of a page moved to another workspace is copied once and marked moved, per rule 7.
  6. A second move copies only the rows added after the first.
  7. Authors in the copied history who are not in the new workspace show as external.
  8. A copy failure leaves the page in place and reports the reason.
- **Data:** none new.
- **API and events:** none; history path.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-335
- **Acceptance:**
  - [ ] Conversion logged.
  - [ ] Merge keeps source.
  - [ ] Move copies once.
- **Test plan:** history lifecycle tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1204 [ ] Backup scope, format and manifest

- **Parent / sub-features:** deepens PGS-340. Children .1 rules, .2 states, .3 errors.
- **What it does:** The scope is the whole workspace or one space, chosen before it runs, per PGS-340 rule 1.
- **Rules and edge cases:**
  1. The scope is the whole workspace or one space, chosen before it runs, per PGS-340 rule 1.
  2. The file is a zip with a manifest, pages as Markdown with front matter, attachments in a folder and a JSON file of structure and links, per rule 2.
  3. The manifest records app version, schema version, time, counts and a checksum of each file, per rule 3.
  4. A page title with characters not allowed in file names is sanitized and the original is kept in front matter.
  5. Two pages with the same title get a numeric suffix.
  6. Arabic titles keep their characters in the file name where allowed.
  7. The manifest checksum of the manifest itself is not required.
  8. A manifest with a newer schema version than the app is refused on restore with the versions.
- **Data:** none new.
- **API and events:** POST create backup.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-340
- **Acceptance:**
  - [ ] Scope chosen.
  - [ ] Manifest complete.
  - [ ] Names sanitized.
- **Test plan:** backup format tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1205 [ ] Size, progress, vault and access

- **Parent / sub-features:** deepens PGS-340. Children .1 rules, .2 states, .3 errors.
- **What it does:** The size estimate shows before the build, per PGS-340 rule 4.
- **Rules and edge cases:**
  1. The size estimate shows before the build, per PGS-340 rule 4.
  2. A build over 2 GB splits into parts of at most 1 GB each.
  3. A running backup shows progress by count and can be cancelled, per rule 5.
  4. A cancel deletes the partial file.
  5. Vault items are excluded unless the person opts in and enters the passphrase, per rule 6.
  6. A wrong passphrase leaves vault items out and says so, and the backup can continue without them.
  7. A completed backup shows file name, size and time and offers download, per rule 7.
  8. Only workspace admins can back up the whole workspace, per rule 8.
- **Data:** none new.
- **API and events:** POST create backup.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-340
- **Acceptance:**
  - [ ] Split over 2 GB.
  - [ ] Cancel deletes.
  - [ ] Vault opt in.
- **Test plan:** backup size and vault tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1206 [ ] Schedule settings and destination

- **Parent / sub-features:** deepens PGS-341. Children .1 rules, .2 states, .3 errors.
- **What it does:** Frequencies are daily, weekly and monthly at an hour in the workspace timezone, per PGS-341 rule 1.
- **Rules and edge cases:**
  1. Frequencies are daily, weekly and monthly at an hour in the workspace timezone, per PGS-341 rule 1.
  2. A monthly schedule on day 31 runs on the last day of shorter months.
  3. The keep count is 1 to 30 with default 7, per rule 2.
  4. A value outside the range is refused with the range.
  5. Older backups are deleted only after a newer one verifies.
  6. A schedule cannot be saved without a reachable destination, per rule 3.
  7. The destination is checked at save time with a test write.
  8. A destination that later becomes unreachable fails the run and follows the failure rules.
- **Data:** none new.
- **API and events:** POST and PATCH backup schedule.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-341
- **Acceptance:**
  - [ ] Keep range.
  - [ ] Destination required.
  - [ ] Delete after verify.
- **Test plan:** schedule setting tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.

### PGS-1207 [ ] Failures, late runs and concurrency

- **Parent / sub-features:** deepens PGS-341. Children .1 rules, .2 states, .3 errors.
- **What it does:** A failed run retries once after 15 minutes and then raises one notice to admins, per PGS-341 rule 4.
- **Rules and edge cases:**
  1. A failed run retries once after 15 minutes and then raises one notice to admins, per PGS-341 rule 4.
  2. Three failures in a row pause the schedule and say so in the panel, per rule 5.
  3. A paused schedule resumes only by an admin action.
  4. A run skipped while the app was off runs at the next start and says it was late, per rule 6.
  5. Each run is logged with start, end, size and result, per rule 7.
  6. Only one backup runs at a time per workspace and a second waits, per rule 8.
  7. A waiting run that would start after the next scheduled time is dropped and logged.
  8. A manual backup in progress delays a scheduled run, never cancels it.
- **Data:** none new.
- **API and events:** none; scheduler.
- **UI:** as described in the rules above.
- **Repo placement:** `packages/db/src/schema.ts` (existing); migration number assigned at implementation.
- **Dependencies:** PGS-341
- **Acceptance:**
  - [ ] Retry once.
  - [ ] Pause after three.
  - [ ] One at a time.
- **Test plan:** failure and concurrency tests.
- **Sources:** `../research/gap7-pkm-accessibility-offline-performance.md` and `../research/craft-inventory-01-documents-sharing-dailynotes.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Messages are translated and layout mirrors.
