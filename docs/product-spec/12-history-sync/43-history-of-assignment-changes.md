# 12.43 History of assignment changes

**Status:** reachable - `packages/db/src/repos/assignments.ts` exists and the import graph reaches it; `packages/db/tests/assignments-repo.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `assignments` (`packages/db/src/schema.ts:6432`: courseId, unitId, title, instructions, dueAt, zone, pointsMax, submissionKind, rubricId, state, resubmission, gradedSubmissionId, reopenedAt, createdAt, updatedAt, publishedAt, and no assignee column), the repo functions `createAssignment` (`packages/db/src/repos/assignments.ts:52`), `updateAssignment` (:109), `publishAssignment` (:155), `getAssignmentForLearner` (:207) and `deleteAssignment` (:230), `listTaskSectionAssignments` (`packages/db/src/repos/tasks.ts:1508`), COL-162 (assigning study to a member), COL-036 (assignments and review requests), COL-164 (group study session), HIS-203 (retention), HIS-360 (notification preference history, which covers the notification side). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An assignment says who should study or review what, by when. It changes: a deadline moves, a member is swapped, an assignment is dropped. A member needs to know what they were asked to do and when that changed, and an owner needs to know who changed it. These entries state that record.

### HIS-490 An assignment change is recorded

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-490.1 to HIS-490.3
- **What it does:** Records each change to an assignment with its before and after values.
- **Rules and edge cases:**
  1. A change records the assignment id, the field changed, the old value, the new value, the actor and the time.
  2. Creating an assignment records an initial row with empty old values.
  3. Removing an assignment records a row of kind removed and keeps the assignment id readable.
  4. A change made by a sync merge records the merge as the actor (HIS-034).
  5. A no-op save records nothing.
  6. A test asserts the initial row, the removed row and the no-op rule.
- **Data:** assignment change rows; no new table.
- **API and events:** assignment path; event `assignment.changed`.
- **UI:** an assignment history list on the member's assignment view.
- **Repo placement:** `packages/core/src/history/assignments.ts` (new).
- **Dependencies:** COL-162, COL-036, HIS-034.
- **Acceptance:**
  - [ ] Six fields per row.
  - [ ] Creation and removal each write a row.
  - [ ] A merge names itself as actor.
  - [ ] A no-op writes nothing.
- **Test plan:** unit tests per rule; a no-op test.
- **Sources:** none external.
- **Baseline:** [~] An assignment row exists and every change is in place. `assignments` (`packages/db/src/schema.ts:6432`) is course work: `courseId`, `unitId`, `title`, `instructions`, `dueAt`, `zone`, `pointsMax`, `submissionKind`, `rubricId`, `state`, `resubmissionAllowed`, `resubmissionMax`, `gradedSubmissionId`, `reopenedAt`, `createdAt`, `updatedAt`, `publishedAt`. `updateAssignment` (`packages/db/src/repos/assignments.ts:109`) rewrites the row, and no assignment history or audit table exists (a grep for `assignment` combined with `audit|history|version|log` over `packages/db/src/schema.ts` returns nothing; control: the same file yields `assignments` at :6432). The row also has no assignee, so the "who should study this" half of the entry has no field to change.
- **Arabic and RTL:** Values that are text keep their own direction; dates use Western digits.

### HIS-491 A deadline that moved

- **Parent / sub-features:** parent HIS-490, children HIS-491.1 to HIS-491.2
- **What it does:** States what a member sees when a deadline moves and how many times it may move.
- **Rules and edge cases:**
  1. Each deadline change is a row and the member's view shows the current deadline with a count of changes.
  2. A deadline moved later sends one notification stating the new date (HIS-361).
  3. A deadline moved earlier by more than 24 hours notifies the member immediately (proposal).
  4. A deadline may move at most 5 times before the assignment states that it has moved repeatedly (proposal).
  5. A deadline moved after the old deadline passed records the old deadline as missed.
  6. A test asserts the count, the earlier-move notice and the missed state.
- **Data:** none.
- **API and events:** assignment path; no new event.
- **UI:** the deadline with a change count and a history popover.
- **Repo placement:** `packages/core/src/history/deadline.ts` (new).
- **Dependencies:** HIS-490, HIS-361.
- **Acceptance:**
  - [ ] The count of changes is shown.
  - [ ] A later move sends one notification.
  - [ ] An earlier move of more than 24 hours notifies at once.
  - [ ] A missed deadline is recorded.
- **Test plan:** unit tests per rule; a missed-deadline test.
- **Sources:** none external; the 5-move threshold and the 24-hour window are our proposals.
- **Baseline:** [ ] A deadline is a current value: `dueAt` and `zone` sit on the assignment row (`packages/db/src/schema.ts:6432`), `updateAssignment` (`packages/db/src/repos/assignments.ts:109`) rewrites them in place, and nothing stores the due moment that was replaced.
- **Arabic and RTL:** The notification is Arabic-ready.

### HIS-492 A member swapped on an assignment

- **Parent / sub-features:** parent HIS-490, children HIS-492.1 to HIS-492.2
- **What it does:** States what the record shows when an assignment moves from one member to another.
- **Rules and edge cases:**
  1. The swap writes one row naming the old and the new assignee.
  2. The old assignee's view states that the assignment moved, without naming the new assignee unless they are a member (COL-214).
  3. The new assignee is notified once.
  4. Progress already recorded by the old assignee stays with them and is not transferred (HIS-470).
  5. A swap to a member who left the workspace is refused and states why.
  6. A test asserts the progress separation and the refusal.
- **Data:** none.
- **API and events:** assignment path; no new event.
- **UI:** the moved state on the old assignee's view.
- **Repo placement:** `packages/core/src/history/assignee-swap.ts` (new).
- **Dependencies:** HIS-490, COL-214, HIS-470.
- **Acceptance:**
  - [ ] The swap names both assignees.
  - [ ] The old assignee sees a moved state.
  - [ ] Progress is not transferred.
  - [ ] A departed member cannot be assigned.
- **Test plan:** unit tests per rule; a progress test.
- **Sources:** none external.
- **Baseline:** [ ] Reassignment has no field to change: `assignments` (`packages/db/src/schema.ts:6432`) carries `courseId` and `unitId` and no member column at all, and a grep for `assignedTo|assignee|assigneeId` over the schema returns nothing (control: the same grep finds `courseId` on the assignment row). A member sees an assignment because they are in the course, not because they were assigned it, so there is nothing to swap and nothing to record.
- **Arabic and RTL:** Names keep their own direction.

### HIS-493 Who sees the assignment record

- **Parent / sub-features:** parent HIS-490, children HIS-493.1 to HIS-493.2
- **What it does:** Separates what the assignee sees from what an owner sees.
- **Rules and edge cases:**
  1. The assignee sees the changes to their own assignments in full.
  2. An owner sees all assignment changes in the workspace with actor names.
  3. A member who is not an owner sees no assignment rows for anyone else.
  4. The record is excluded from the workspace bundle (COL-440).
  5. An owner's view can be filtered by assignee and by date range.
  6. A test asserts the non-owner exclusion and the bundle exclusion.
- **Data:** none.
- **API and events:** read paths filter by viewer; no new event.
- **UI:** an owner view with two filters.
- **Repo placement:** `packages/core/src/history/assignment-visibility.ts` (new).
- **Dependencies:** HIS-490, COL-031, COL-440.
- **Acceptance:**
  - [ ] Assignees see their own.
  - [ ] Owners see all with actor names.
  - [ ] Other members see nothing.
  - [ ] The bundle excludes the record.
- **Test plan:** unit tests per viewer; a filter test.
- **Sources:** none external.
- **Baseline:** [ ] No visibility rule exists because no record exists: the only assignment state is the current row (`packages/db/src/schema.ts:6432`), read by `getAssignmentForLearner` (`packages/db/src/repos/assignments.ts:207`), so there are no changes to show an owner or to hide from a learner.
- **Arabic and RTL:** The owner view is Arabic-ready.

### HIS-494 Undoing an assignment change

- **Parent / sub-features:** parent HIS-490, children HIS-494.1 to HIS-494.2
- **What it does:** States what restoring an earlier assignment value does.
- **Rules and edge cases:**
  1. An owner can restore an earlier value for one field, and the restore writes a new row.
  2. Restoring a deadline that has already passed keeps the past date and states it is past.
  3. Restoring an assignee who is no longer a member is refused.
  4. Restoring a removed assignment brings it back as active and records the restore.
  5. A restore never deletes the rows between the current and the restored value.
  6. A test asserts the past-date restore and the departed-assignee refusal.
- **Data:** none.
- **API and events:** `POST /api/assignments/:id/restore`; event `assignment.changed`.
- **UI:** a restore action on each history row.
- **Repo placement:** `packages/core/src/history/assignment-restore.ts` (new).
- **Dependencies:** HIS-490, HIS-492.
- **Acceptance:**
  - [ ] Restoring writes a new row.
  - [ ] A past deadline is restored and marked past.
  - [ ] A departed assignee is refused.
  - [ ] No rows are deleted by a restore.
- **Test plan:** unit tests per rule; a round-trip test.
- **Sources:** none external.
- **Baseline:** [ ] Assignment values cannot be restored: `updateAssignment` (`packages/db/src/repos/assignments.ts:109`) overwrites the row and `deleteAssignment` (:230) removes it outright, with no earlier value kept anywhere.
- **Arabic and RTL:** The past-date marker is Arabic-ready.

### HIS-495 Keeping and exporting the assignment record

- **Parent / sub-features:** parent HIS-490, children HIS-495.1 to HIS-495.2
- **What it does:** States how long assignment rows are kept and how they leave with an export.
- **Rules and edge cases:**
  1. Rows are kept while the assignment exists and for 1 year after it is removed (proposal).
  2. They are included in an own-contributions export when the member is the assignee or the actor (HIS-290).
  3. They are not included in a page timeline, because they are not page content (HIS-301).
  4. They are deleted with the workspace and the count is stated in the deletion summary (COL-184).
  5. A member's own rows are deleted with their account, and the owner view keeps the actor name as text (HIS-431).
  6. A test asserts the retention, the export inclusion and the account-deletion case.
- **Data:** none.
- **API and events:** export paths read the record; no new event.
- **UI:** the export includes an assignments file.
- **Repo placement:** `packages/core/src/history/assignment-export.ts` (new).
- **Dependencies:** HIS-490, HIS-290, HIS-301, COL-184.
- **Acceptance:**
  - [ ] Rows last a year past removal.
  - [ ] Contributions export includes own rows.
  - [ ] Page timelines exclude them.
  - [ ] Account deletion keeps the actor name as text.
- **Test plan:** unit tests per rule; a retention test.
- **Sources:** none external; the one-year retention is our proposal.
- **Baseline:** [ ] There is no assignment record to keep or export, only the current row (`packages/db/src/schema.ts:6432`). An export would carry the assignment as it stands and nothing about what it was.
- **Arabic and RTL:** Exported rows keep names in their own direction.
