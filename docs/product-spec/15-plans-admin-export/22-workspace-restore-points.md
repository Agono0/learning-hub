# 15.22 Workspace restore points

**Status:** reachable - `packages/core/src/admin/restore.ts` exists and the import graph reaches it; `packages/core/tests/admin-restore.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the point-in-time restore of a workspace: an automatic snapshot the workspace can roll back to, and the explicit restore action with its stated blast radius. Workspace export is `05-export-and-archive.md` (XAR-001); backup and restore of a whole database is `12-history-sync/04-backup-and-restore.md` (HIS-050, HIS-052); the archive's audit entry is `19-audit-log.md` (PRM-040).

Read in the tree before writing:

- `packages/db/src/backup.ts` implements `backupAll` and `restoreAll` with `BACKUP_VERSION = 1` in one transaction; this file builds the workspace-level restore point on top of that engine, and states only what the engine does not.
- `12-history-sync/04-backup-and-restore.md` covers the whole-database case a server admin runs; a restore point here is per-workspace, owner-invoked, and inside the app.
- `04-archive-retention-and-audit.md` ARC-005 requires a permanent audit row for archive operations; a restore writes one.

### WRS-001 An automatic snapshot is kept per workspace, and its age is always visible

- **Parent / sub-features:** root of 15.22. Children WRS-002 (the restore action), WRS-003 (what a restore does not touch).
- **What it does:** The system takes a snapshot of each workspace's data on a stated cadence and keeps a stated number of them, and the owner can see when the newest one was taken.
- **Rules and edge cases:**
  - 1. The cadence and the keep count are stated, and the settings row shows the newest snapshot's exact timestamp, so an owner knows how much work a restore would undo before starting one.
  - 2. A snapshot captures the workspace's content tables only, in the same one-transaction shape `backupAll` uses, so a snapshot is internally consistent.
  - 3. Snapshots are stored server-side and are never downloadable by members; the export route (EXP-001) remains the only way data leaves.
  - 4. A snapshot that fails to write is recorded with its reason, the previous snapshot stays available, and the settings row shows the failure plainly rather than a stale timestamp that looks healthy.
  - 5. Snapshots are dropped with the workspace when the workspace is deleted (MDR-001), and the deletion audit row records how many were dropped.
  - 6. A workspace with nothing to snapshot keeps an empty newest timestamp and says so, rather than showing a fabricated one.
  - 7. A test takes a snapshot, writes new data, and asserts the snapshot still reflects the older state.
  - 8. A test fails a snapshot write and asserts the row shows the failure and the older snapshot stays.
- **Data:** `workspace_snapshots(id, workspace_id, taken_at, status, failure_reason, blob_ref)` (`new`), migration number placeholder.
- **API and events:** `GET /api/workspaces/:id/snapshots` (`new`). Events `workspace.snapshot.taken`, `workspace.snapshot.failed`.
- **UI:** the snapshot row in workspace settings.
- **Repo placement:** core `packages/core/src/admin/snapshots.ts` (`new`), worker schedule (`new`), tests (`new`).
- **Dependencies:** HIS-050, XAR-001, MDR-001.
- **Acceptance:**
  - [ ] The cadence and keep count are stated.
  - [ ] The newest timestamp or the failure is always visible.
  - [ ] A snapshot is internally consistent.
  - [ ] Snapshots are never downloadable.
  - [ ] Deletion drops them and records the count.
- **Test plan:** a staleness test; a failure test; a deletion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no snapshot row exists.
- **Arabic and RTL:** The row is translated; timestamps use the locale's format.

### WRS-002 A restore is typed out, shows its blast radius first, and cannot be undone silently

- **Parent / sub-features:** WRS-001. Children WRS-002.1 (confirmation), WRS-002.2 (the restore).
- **What it does:** The owner picks a snapshot, sees exactly what will change, types the workspace name to confirm, and the workspace is rolled back with an audit row and a banner for every member.
- **Rules and edge cases:**
  - 1. Before any restore the screen states the snapshot's timestamp and the counts of what will change: items created since, items edited since, and items deleted since, so the owner sees the cost of the rollback in numbers.
  - 2. The restore requires typing the workspace name, the same confirmation shape a delete uses (MDR-001), and a wrong name restores nothing.
  - 3. The restore runs in one transaction the way `restoreAll` does; a failed restore leaves the workspace exactly as it was and says so.
  - 4. During the restore the workspace is read-only with a stated banner, so no member's write is lost mid-rollback.
  - 5. After the restore a permanent audit row records who restored, to which snapshot, and the before and after counts, and every member sees a one-line banner naming the restore until dismissed.
  - 6. A restore does not delete the newer snapshots; rolling back and then forward again is possible while those snapshots exist.
  - 7. A test restores to a snapshot and asserts the workspace content matches it exactly.
  - 8. A test fails a restore mid-way and asserts the workspace is unchanged.
  - 9. A test asserts the audit row and the member banner exist after a restore.
- **Data:** the snapshot row and the audit row (PRM-040).
- **API and events:** `POST /api/workspaces/:id/snapshots/:id/restore` (`new`). Events `workspace.restored`.
- **UI:** the restore screen with counts, the typed confirmation, the read-only banner and the member banner.
- **Repo placement:** core `packages/core/src/admin/restore.ts` (`new`), tests (`new`).
- **Dependencies:** WRS-001, HIS-050, HIS-052, PRM-040, MDR-001.
- **Acceptance:**
  - [ ] The blast radius is shown in counts before any confirmation.
  - [ ] The workspace name must be typed.
  - [ ] A failed restore changes nothing and says so.
  - [ ] The workspace is read-only during the restore.
  - [ ] The audit row and member banner are written.
- **Test plan:** a happy-path restore; a failed-restore test; a confirmation test; an audit-and-banner test.
- **Sources:** our design.
- **Baseline:** `[ ]` no restore action exists.
- **Arabic and RTL:** The screen and banners are translated; the typed name matches in any script.

### WRS-003 A restore never touches billing, members, or anything outside the workspace

- **Parent / sub-features:** WRS-001. Children WRS-003.1 (scope), WRS-003.2 (external state).
- **What it does:** A restore rolls back workspace content only. Plans, invoices, members, invites, and every external system keep their current state, and the restore screen says so before the confirmation.
- **Rules and edge cases:**
  - 1. Billing is untouched: the plan, its cycle and its invoices stay as they are (BIL-001), because a content rollback must never become a billing event.
  - 2. Members and invites are untouched: nobody is added, removed or re-invited by a restore (AUE-001), and the screen states this in one line.
  - 3. Content a member created after the snapshot is replaced by the snapshot's state, and the restore counts name that cost, but the member themselves and their access are unchanged.
  - 4. External state is out of reach: anything already sent, such as a notification, email or webhook delivery, is not recalled, and the screen states that a restore cannot unsend what already went out.
  - 5. Scheduled automations resume from the restored content; a run that would have fired during the read-only window is recorded as a skipped run with its reason in the run history (AUE-008), never replayed twice.
  - 6. A test restores and asserts plan, invoices, members and invites are byte-identical.
  - 7. A test asserts a notification sent before the restore is not recalled and the restore screen said so.
  - 8. A test asserts a skipped automation run is marked, not replayed.
- **Data:** none new.
- **API and events:** part of WRS-002. No new events.
- **UI:** the scope lines on the restore screen.
- **Repo placement:** core `packages/core/src/admin/restore.ts` (`new`), tests (`new`).
- **Dependencies:** WRS-002, BIL-001, AUE-001, AUE-008.
- **Acceptance:**
  - [ ] Billing, members and invites are untouched and the screen says so.
  - [ ] Sent external effects are not recalled and the screen says so.
  - [ ] Skipped automation runs are marked, not replayed.
- **Test plan:** a billing-and-members identity test; an unsent-effects test; a skipped-run test.
- **Sources:** our design.
- **Baseline:** `[ ]` no restore scope exists.
- **Arabic and RTL:** The scope lines are translated.
