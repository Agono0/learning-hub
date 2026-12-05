# 15.8 Retention, deletion and data lifecycle

**Status:** reachable - `packages/core/src/retention/settings.ts` exists and the import graph reaches it; `packages/core/tests/workspace-retention-settings.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `f5719ef6` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what happens to data over time: the retention settings an owner can set, the jobs that enforce them, the tombstone that keeps a deletion honest, the export that has to be cleaned up, and the two cases where deletion must wait. The settings surface is `04-admin-and-workspace-controls.md` (ADX-005 rule 5) and the export job is `05-export-and-archive.md` (XAR-003).

Read in the tree before writing:

- `packages/db/src/schema.ts` has no retention, deletion or tombstone table. There is no scheduled deletion job in `apps/worker/src/`.
- `packages/db/src/backup.ts` can restore a whole database, which is why a deletion rule has to be explicit about what a restore would bring back.
- `packages/core/src/notification-center/` is the existing path for telling a member something happened.
- `../research/gap9c-limits-admin-export.md` discusses retention as a vendor comparison only; no vendor period is adopted.

### RET-001 Retention is a stated period per data kind, enforced by a job that logs

- **Parent / sub-features:** root of 15.8. Children RET-002 (job), RET-003 (tombstone). Related ADX-005.
- **What it does:** A workspace sets a retention period per kind of data (version history, deleted pages, export archives, notification logs, audit entries), and a scheduled job deletes what has passed its period and records what it deleted.
- **Rules and edge cases:**
  - 1. Each kind has its own period and its own default, and the defaults are `proposal` until measured against real storage.
  - 2. A period of "keep forever" is a value, not the absence of a setting, so a missing value is a configuration error rather than an accidental permanent store.
  - 3. The job runs on a schedule, works in batches, and records the count per kind and the oldest and newest item it removed.
  - 4. The job never deletes the current version of a page, a live card, or a member's own content while the member exists; those are not retention kinds.
  - 5. Shortening a period requires a confirmation that names what will be deleted at the next run (ADX-005 rule 5).
  - 6. A deletion is soft first where the kind allows it (a deleted page stays restorable until its own period ends), and hard only when the period is the deleted-item period itself.
  - 7. A job run that would delete more than a stated share of a kind in one pass pauses and reports instead, so a misconfiguration does not wipe a workspace in one night.
  - 8. The run is audited with the counts, and the owner can see the last run and the next run time.
  - 9. A restore from a backup taken before a deletion brings the data back, and the docs say so plainly rather than claiming deletion is irreversible.
  - 10. A test sets a period, moves a fixed clock past it, runs the job, and asserts what was removed and what was kept.
- **Data:** `retention_settings(workspace_id, kind, period_days)` and `retention_runs(id, workspace_id, kind, removed_count, oldest_at, newest_at, ran_at)` (`new`), migration number placeholder.
- **API and events:** `GET/PATCH /api/admin/retention` (`new`). Events `retention.run.completed`.
- **UI:** the retention settings with the last run and the next run.
- **Repo placement:** core `packages/core/src/retention/settings.ts` (`new`), a worker job (`new`), tests (`new`).
- **Dependencies:** ADX-005, USE-001, PRM-040.
- **Acceptance:**
  - [ ] Every kind has a period and a default.
  - [ ] "Keep forever" is an explicit value.
  - [ ] A run records counts and the oldest and newest item.
  - [ ] A run that would remove more than the stated share pauses and reports.
  - [ ] The docs state that a restore brings deleted data back.
  - [ ] A fixed-clock test asserts what was removed and kept.
- **Test plan:** a clock-advance job test; a mass-deletion pause test; a settings-validation test; a restore-after-delete test.
- **Sources:** our design; `backupAll` is why rule 9 exists.
- **Baseline:** `[ ]` no retention setting or job exists.
- **Arabic and RTL:** The settings screen mirrors; periods are days and use the reader's digits.

### RET-002 The deletion job is idempotent, batched and safe to re-run

- **Parent / sub-features:** RET-001. Children RET-002.1 (batch), RET-002.2 (resume), RET-002.3 (lock).
- **What it does:** The job deletes in batches with a recorded cursor, resumes after an interruption, and refuses to run twice at once, so a restart never double-counts or half-deletes a record.
- **Rules and edge cases:**
  - 1. Each batch is a transaction with its own recorded cursor, so an interruption resumes rather than restarting.
  - 2. A second run while one is in progress is refused with a stated reason, using a lock row rather than a process-level flag, because more than one worker can run.
  - 3. A record deleted by another path between the read and the delete is skipped without failing the batch.
  - 4. The batch size is stated and configurable in one place, and a change is audited.
  - 5. A batch that fails rolls back and records the failure with the cursor, so the next run retries the same batch rather than skipping it.
  - 6. The job is safe to run by hand from a support action, and the manual run is recorded with who ran it.
  - 7. Storage cleanup (an attachment file with no row) runs after the row deletion in a separate pass, because a file without a row is recoverable and a row without a file is not.
  - 8. The job never deletes an object referenced by another live object; a check runs before each batch and a reference stops that item with a logged reason.
  - 9. A test kills the job mid-batch and asserts the resume point and the final counts.
  - 10. The lock is released on failure, and a stale lock older than a stated age is broken with a logged warning.
- **Data:** `retention_runs` plus a cursor column, and a lock row (`new`).
- **API and events:** a support action to run one kind by hand (`new`). Events `retention.run.failed`.
- **UI:** the run history with status and counts.
- **Repo placement:** the worker job (`new`), tests (`new`).
- **Dependencies:** RET-001, RET-003, MIG-001.
- **Acceptance:**
  - [ ] An interrupted run resumes at its cursor.
  - [ ] A concurrent run is refused by a lock row.
  - [ ] A reference stops an item with a logged reason.
  - [ ] A failed batch is retried, not skipped.
  - [ ] Storage cleanup runs after row deletion.
  - [ ] A stale lock is broken with a warning.
- **Test plan:** a mid-batch kill test; a lock test; a reference test; a stale-lock test.
- **Sources:** our design.
- **Baseline:** `[ ]` no job exists.
- **Arabic and RTL:** No direction-specific behavior.

### RET-003 A deletion leaves a tombstone, not a silent gap

- **Parent / sub-features:** RET-001. Children RET-003.1 (tombstone), RET-003.2 (sync).
- **What it does:** A deleted object leaves a tombstone with its id and its deletion time, so a client that still holds a copy learns it is gone instead of resurrecting it on the next sync.
- **Rules and edge cases:**
  - 1. The tombstone holds the object id, the kind, the deletion time and the reason, and no content.
  - 2. A client that pushes an update to a tombstoned object is refused with a stated code, and the client removes its copy.
  - 3. A tombstone outlives the object for a stated period, long enough for an offline client to come back, and then is itself removed by the same job (RET-001).
  - 4. A tombstone is never used to imply a reason the user did not give; the reason field is one of a small set: user deleted, retention, workspace deleted, admin action.
  - 5. Restoring an object from a backup clears its tombstone, and the restore records that it did.
  - 6. A tombstone is visible in the audit trail to an admin, without content.
  - 7. A test deletes an object, has a client push an update, and asserts the refusal and the tombstone.
  - 8. Tombstones are excluded from exports except as a count in the manifest (XAR-001).
  - 9. A bulk retention deletion writes one tombstone per object, batched with the deletion so the two cannot diverge.
  - 10. A tombstone for an object that never existed is not created, and a test asserts an unknown id is refused.
- **Data:** `tombstones(id, kind, object_id, deleted_at, reason, workspace_id)` (`new`).
- **API and events:** sync endpoints. Events `object.deleted`.
- **UI:** the audit trail shows the deletion without content.
- **Repo placement:** core `packages/core/src/retention/tombstone.ts` (`new`), sync path (`[~]` exists for other objects), tests (`new`).
- **Dependencies:** RET-001, HIS-020 (sync), PRM-040.
- **Acceptance:**
  - [ ] A tombstone holds no content.
  - [ ] A push to a tombstoned object is refused with a code.
  - [ ] A tombstone expires by the same job.
  - [ ] The reason is from a small fixed set.
  - [ ] A restore clears the tombstone and records it.
- **Test plan:** a delete-then-push test; a tombstone-expiry test; a restore test; an unknown-id test.
- **Sources:** our design.
- **Baseline:** `[ ]` no tombstone exists.
- **Arabic and RTL:** No direction-specific behavior.

### RET-004 An export archive is deleted on a schedule, and the deletion is provable

- **Parent / sub-features:** RET-001. Children RET-004.1 (expiry), RET-004.2 (proof).
- **What it does:** An export archive lives only for its stated window, the job deletes it at expiry, and a support question can be answered with the record of that deletion.
- **Rules and edge cases:**
  - 1. The window is stored on the export job row (`expires_at`), not computed at read time (XAR-003 rule 3).
  - 2. The deletion job removes the stored archive and the row's storage key, and keeps the row with its hash and size so the export's existence is still provable.
  - 3. A download after expiry returns a stated page naming the expiry date, not a generic error.
  - 4. The owner can delete an archive early, and the same record is written.
  - 5. A failed deletion is retried and, after a stated number of failures, raised to the operator rather than silently leaving a file.
  - 6. The archive's storage counts toward the workspace's storage until it is deleted, or is excluded and the docs say which (USE-001 rule 6).
  - 7. A test creates an export, moves the clock past expiry, runs the job, and asserts the file is gone, the row remains and the download page says so.
  - 8. The deletion is audited with the export id, the size and the time.
  - 9. An archive deleted early by the owner is not restorable, and the UI says so before the action.
  - 10. A workspace delete (ADX-006) deletes every archive for that workspace, including unexpired ones, and the record says so.
- **Data:** `export_jobs` plus `export_deletions(export_id, deleted_at, byte_size, reason)` (`new`).
- **API and events:** part of the export routes. Events `export.expired`, `export.deleted`.
- **UI:** the export list with expiry and a delete action.
- **Repo placement:** the worker job (`new`), tests (`new`).
- **Dependencies:** XAR-003, RET-001, ADX-006.
- **Acceptance:**
  - [ ] The window is stored, not computed at read.
  - [ ] The row survives deletion with its hash and size.
  - [ ] A download after expiry names the expiry date.
  - [ ] A repeated deletion failure is raised, not ignored.
  - [ ] A workspace delete removes unexpired archives too.
- **Test plan:** a clock-expiry test; an early-delete test; a failure-escalation test; a workspace-delete test.
- **Sources:** our design; XAR-003 is the export job this depends on.
- **Baseline:** `[ ]` no archive deletion exists.
- **Arabic and RTL:** The expiry page is translated and names the date in the reader's locale.

### RET-005 Two cases where deletion waits, and both are stated

- **Parent / sub-features:** RET-001. Children RET-005.1 (hold), RET-005.2 (dispute).
- **What it does:** Deletion waits for a legal hold or an open billing dispute, the reason is visible to the owner, and the wait ends on a stated date rather than indefinitely.
- **Rules and edge cases:**
  - 1. A hold is set by an operator with a reason and an end date, and it is shown to the owner.
  - 2. A hold pauses the retention job for the affected kinds only, not for the whole workspace.
  - 3. A hold that reaches its end date releases automatically, and the release is recorded.
  - 4. An open billing dispute (BIL-001) pauses deletion of billing records only, never of user content.
  - 5. A hold never grants anyone read access; it only prevents deletion.
  - 6. A user's own delete request during a hold is recorded and carried out when the hold ends, and the user is told the date.
  - 7. A hold is visible in the audit trail and in the retention screen, so a support conversation has facts.
  - 8. A hold with no end date is refused, because an indefinite hold is a policy decision the spec does not grant.
  - 9. A test sets a hold, runs the job, asserts nothing of that kind was deleted, releases it, runs again and asserts the deletion.
  - 10. The hold list is exportable by an owner, so they can see what is being kept and why.
- **Data:** `retention_holds(id, workspace_id, kind, reason, ends_at, set_by, released_at)` (`new`).
- **API and events:** operator only in the first release; `GET /api/admin/holds` for the owner (`new`). Events `retention.hold.set`, `retention.hold.released`.
- **UI:** the holds list in the retention screen.
- **Repo placement:** core `packages/core/src/retention/hold.ts` (`new`), tests (`new`).
- **Dependencies:** RET-001, BIL-001, PRM-040, ADX-006.
- **Acceptance:**
  - [ ] A hold pauses only its kinds.
  - [ ] A hold has an end date and releases automatically.
  - [ ] A hold grants no read access.
  - [ ] A user's delete during a hold is queued and dated.
  - [ ] A hold with no end date is refused.
- **Test plan:** a hold-pause test; an auto-release test; a queued-delete test; a no-end-date test.
- **Sources:** our design.
- **Baseline:** `[ ]` no hold exists.
- **Arabic and RTL:** The holds list mirrors; the reason text is shown as authored.
