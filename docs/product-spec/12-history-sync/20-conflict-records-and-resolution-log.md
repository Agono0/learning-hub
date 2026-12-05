# 12.20 Conflict records and the resolution log

**Status:** reachable - `apps/web/src/components/SyncDiagnosticsPanel.tsx` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` (`mergeBackup`, blob identity by `sha:`), HIS-030 (what the sync model does today), HIS-031 (target merge model decision), HIS-040 (conflicts are shown, never dropped), HIS-123 (divergence and the conflict record), HIS-037 (sync error states and recovery), HIS-029 (activity log). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A conflict is shown once and then forgotten. Nothing records that it happened, what the two sides held, what the learner chose, or whether the same pair of devices keeps colliding. These entries give conflicts a record that outlives the moment and a log a learner can read and export.

### HIS-260 Every conflict leaves a record

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-260.1 to HIS-260.3
- **What it does:** Writes one record per conflict with the object, the two sides, the winner and the reason, so a later question about a lost edit has an answer.
- **Rules and edge cases:**
  1. A record holds the object kind and id, the local side, the remote side, the resolution, the resolver and the time.
  2. The local and remote sides are stored as content hashes plus the field names that differed, not as full copies of both texts.
  3. Resolution is one of `kept-local`, `kept-remote`, `merged`, `auto-field`.
  4. A conflict resolved automatically by a field rule records the rule that decided it, so the record explains the outcome without a person.
  5. A conflict resolved by the learner records the member and the surface they used (page, dialog, notification).
  6. A record is written in the same transaction that writes the winning content, so no conflict can be resolved without a record.
  7. A conflict on a row the learner cannot read is recorded without content hashes, because the record must not leak content.
  8. A test asserts every resolution path writes exactly one record and that no full text is stored.
- **Data:** `sync_conflicts` (id, object_kind, object_id, local_hash, remote_hash, fields, resolution, rule, resolver, at); migration: `sync_conflicts` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** written by the merge path; event `sync.conflict_recorded`.
- **UI:** none directly; the record feeds HIS-261 and the activity log.
- **Repo placement:** `packages/core/src/sync/conflicts.ts` (new), `packages/db/src/sync.ts`, `packages/db/src/schema.ts`.
- **Dependencies:** HIS-040, HIS-031, HIS-030, HIS-029.
- **Acceptance:**
  - [ ] Every resolution path writes one record.
  - [ ] No full text is stored in a record.
  - [ ] An automatic resolution names its rule.
  - [ ] A record is written in the same transaction as the content.
- **Test plan:** unit tests per resolution path; a test that no body text appears in the record; a transaction test.
- **Sources:** none external.
- **Baseline:** [x] Built, with two named gaps. `mergeBackupLogged` in `packages/db/src/sync-report.ts` wraps `mergeBackup`, collects every conflict through its `onConflict` callback, writes a `sync_merge_reports` row and then the `sync_merge_conflicts` rows that point at it, all inside a try/catch so a failed log never undoes a merge. `listMergeConflicts` and `listMergeReports` read them back, `packages/db/src/sync-status.ts` counts them, and `apps/web/src/server/handlers/sync/route.ts` serves them. The gaps: the diagnostics panel shows conflict counts (`apps/web/src/components/SyncDiagnosticsPanel.tsx`) and not the records, so which columns disagreed and which side won is not in front of a user; and `packages/db/src/local-sync-merge.ts` calls `mergeBackup` directly, so that one merge path leaves no record.
- **Arabic and RTL:** No direction-specific behavior; field names are internal keys and are not shown.

### HIS-261 The learner's conflict list

- **Parent / sub-features:** parent HIS-260, children HIS-261.1 to HIS-261.2
- **What it does:** Gives a learner one list of past conflicts with the object, the time and what was kept, so a puzzling edit can be traced.
- **Rules and edge cases:**
  1. The list shows conflicts from the last 30 days by default and can be widened to the retention window.
  2. Each row shows the object name, the time, the resolution in plain words and a link to the object.
  3. A row for a deleted object keeps the name and shows the object as deleted.
  4. A row is readable only by a member who could read the object at the time of the conflict.
  5. A learner can open a row to see which fields differed, in field names they recognise rather than column names.
  6. Automatic field resolutions are grouped under one line per object per day, so a busy page does not flood the list.
  7. The list is empty when sync has never conflicted, and says so in one sentence rather than showing a spinner.
  8. A test asserts grouping of automatic resolutions and that a deleted object still shows its name.
- **Data:** reads `sync_conflicts`; no new table.
- **API and events:** `GET /api/sync/conflicts`; no event.
- **UI:** settings screen section under sync, with a filter for resolution and object kind.
- **Repo placement:** `packages/core/src/sync/conflict-view.ts` (new); handler `apps/web/src/server/handlers/sync/conflicts/route.ts` (new); page section in `apps/web/app/settings/sync/page.tsx` (new).
- **Dependencies:** HIS-260, HIS-033, HIS-022.
- **Acceptance:**
  - [ ] The list defaults to 30 days.
  - [ ] A deleted object still shows its name.
  - [ ] Only members who could read the object see the row.
  - [ ] Automatic resolutions are grouped.
- **Test plan:** unit tests over the read filter; a grouping test; a component test for the empty state.
- **Sources:** none external.
- **Baseline:** [ ] No conflict list exists; the sync status surface shows only current state.
- **Arabic and RTL:** Resolution words are Arabic-ready; object names keep their own direction and times use the learner's calendar setting.

### HIS-262 Seeing both sides of a past conflict

- **Parent / sub-features:** parent HIS-260, children HIS-262.1 to HIS-262.2
- **What it does:** Shows what the losing side held for as long as that content is still recoverable, and says plainly when it is not.
- **Rules and edge cases:**
  1. The losing side is kept as a version snapshot when the object supports versions, and linked from the record.
  2. When the losing side was not snapshot, the row says the content is no longer available and shows only the hash.
  3. Restoring the losing side is an explicit action that creates a new version, never an in-place rewrite.
  4. A restore of a losing side records a new conflict-free resolution entry that references the original record.
  5. A losing side is deleted with the object's versions under the retention window (HIS-022).
  6. A learner cannot see a losing side that belonged to a member whose content they could not read.
  7. A test asserts an unrestorable row states that the content is gone and that a restore creates a new version.
- **Data:** `sync_conflicts.losing_snapshot_id`; no new table.
- **API and events:** `POST /api/sync/conflicts/:id/restore`; event `sync.conflict_restored`.
- **UI:** conflict detail with a side-by-side view when both sides exist, and a single statement when they do not.
- **Repo placement:** `packages/core/src/sync/conflict-view.ts`; handler under `apps/web/src/server/handlers/sync/conflicts/`.
- **Dependencies:** HIS-260, HIS-261, HIS-020, HIS-022.
- **Acceptance:**
  - [ ] A snapshot losing side is viewable.
  - [ ] A missing side states that the content is gone.
  - [ ] A restore creates a new version.
  - [ ] A restore references the original record.
- **Test plan:** unit tests for both side states; a restore test asserting a new version and no in-place change; a permission test.
- **Sources:** none external.
- **Baseline:** [ ] No losing side is kept or linked.
- **Arabic and RTL:** The two-sided view mirrors in RTL and each side keeps its own text direction; the gone-content sentence is one translatable string.

### HIS-263 When the same pair keeps conflicting

- **Parent / sub-features:** parent HIS-260, children HIS-263.1 to HIS-263.2
- **What it does:** Detects repeated conflicts on the same object or between the same two devices and offers a cause, rather than letting the learner resolve the same thing daily.
- **Rules and edge cases:**
  1. Three conflicts on the same object within 7 days raise one notice naming the object.
  2. The notice offers two actions: pause sync for that object on this device, and open the conflict list filtered to it.
  3. A repeated conflict between the same two devices records both device ids, and the notice names the device rather than a member.
  4. A paused object shows a paused state on the sync surface and resumes by an explicit action.
  5. Pausing one object never pauses the whole account.
  6. A notice is sent once per object per 7 days, not once per conflict.
  7. A test asserts one notice for three conflicts and that pausing affects one object only.
- **Data:** conflict records gain `local_device_id`, `remote_device_id`; pause state per object per device.
- **API and events:** `POST /api/sync/pause-object`; event `sync.repeat_conflict`.
- **UI:** sync surface row with the paused state and a resume action.
- **Repo placement:** `packages/core/src/sync/repeat.ts` (new); handler `apps/web/src/server/handlers/sync/pause/route.ts` (new).
- **Dependencies:** HIS-260, HIS-261, HIS-033, HIS-032.
- **Acceptance:**
  - [ ] Three conflicts in 7 days raise one notice.
  - [ ] Pausing affects one object only.
  - [ ] A repeated device pair is named by device.
  - [ ] One notice per object per 7 days.
- **Test plan:** unit tests with a fixed clock; a pause-scope test across two objects; a device-pair test.
- **Sources:** none external.
- **Baseline:** [ ] No repeat detection and no per-object pause exist.
- **Arabic and RTL:** The notice sentence is Arabic-ready; device names keep their own direction.

### HIS-264 Conflict records in export and backup

- **Parent / sub-features:** parent HIS-260, children HIS-264.1 to HIS-264.2
- **What it does:** Includes conflict records in a backup and in an export, so the account's history of resolutions moves with the data.
- **Rules and edge cases:**
  1. A backup includes conflict records with hashes, resolutions and times, and excludes any content snapshot it did not already include.
  2. A restore keeps conflict records and never reopens a resolved conflict.
  3. An export includes conflict records as a separate section with object names, not internal ids.
  4. An export of a workspace includes only conflicts on objects in that workspace.
  5. A conflict record referencing an object that no longer exists is exported with the name it had.
  6. A backup of an account with more than 50,000 records states the count it capped at and skips the oldest (proposal).
  7. A test asserts a restore does not reopen a conflict and that the export section uses names.
- **Data:** backup manifest section `sync_conflicts`; no new table.
- **API and events:** backup and export routes carry the section.
- **UI:** export options list the conflict section with a count.
- **Repo placement:** `packages/db/src/backup.ts`, export module in `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-260, HIS-050, HIS-051, HIS-203.
- **Acceptance:**
  - [ ] A backup carries conflict records.
  - [ ] A restore does not reopen a conflict.
  - [ ] An export uses object names.
  - [ ] A cap is stated with its count.
- **Test plan:** unit tests over backup and restore; an export test for names and scoping; a cap test with a stubbed count.
- **Sources:** none external; the 50,000 cap is our proposal.
- **Baseline:** [ ] Backups and exports carry no conflict records.
- **Arabic and RTL:** Export section headings and resolution words are Arabic-ready; object names keep their own direction.

### HIS-265 How long conflict records live

- **Parent / sub-features:** parent HIS-260, children HIS-265.1 to HIS-265.2
- **What it does:** Sets one retention rule for conflict records and states what survives after it, so the log does not grow without end.
- **Rules and edge cases:**
  1. Records are kept for 180 days (proposal) and then reduced to a monthly count per object.
  2. The monthly count keeps the object, the month and the number of conflicts, and no field names or hashes.
  3. A record referenced by a restore or by an appeal is kept until that reference is closed.
  4. A purge runs as a bounded job and logs the count it reduced (HIS-205 pattern).
  5. The retention rule is stated on the conflict list screen, not only in a policy page.
  6. Reducing a record never changes the current content or its versions.
  7. A test asserts a 181-day-old record becomes a monthly count and that a referenced record is kept.
- **Data:** retention key `sync_conflicts` in the retention table (HIS-200).
- **API and events:** purge job in `apps/worker/src/conflict-retention.ts` (new).
- **UI:** the conflict list shows the retention sentence at its foot.
- **Repo placement:** `apps/worker/src/conflict-retention.ts` (new), `packages/core/src/sync/retention.ts` (new).
- **Dependencies:** HIS-260, HIS-200, HIS-205, HIS-022.
- **Acceptance:**
  - [ ] A 181-day-old record becomes a monthly count.
  - [ ] A referenced record is kept until the reference closes.
  - [ ] The retention sentence appears on the list screen.
  - [ ] The purge logs its count.
- **Test plan:** unit tests with a fixed clock; a reference test; a worker test for the per-run bound.
- **Sources:** none external; the 180-day window is our proposal.
- **Baseline:** [ ] No conflict retention exists because no records exist.
- **Arabic and RTL:** The retention sentence is Arabic-ready with Western digits; the month name follows the learner's locale.
