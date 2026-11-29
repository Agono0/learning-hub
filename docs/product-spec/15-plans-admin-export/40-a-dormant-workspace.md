# 15.40 A dormant workspace

Header: repo read at branch head `5f815567` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the long quiet: a workspace nobody has touched for months, what the product says before it acts, and what acting means. Retention is `08-retention-and-data-lifecycle.md` (RET-001); deletion and its grace period are ADX-006; the empty-workspace fast path is WCR-004; plan state is ENT-001.

Read in the tree before writing:

- No workspace or activity table exists in `packages/db/src/schema.ts` at this reading; the dormancy signal derives from activity the spec already records (sessions, edits, reviews), and the dormancy state row is `[ ]` new, migration number placeholder.
- RET-001 owns how long data lives; dormancy never shortens a retention period, and RET-005's two deletion-waiting cases bind here.
- WCR-004 already says an empty workspace can be deleted at once; dormancy is for workspaces with content, and the boundary is stated in DOR-003.

### DOR-001 Dormancy is a stated signal with a stated threshold, never a surprise

- **Parent / sub-features:** root of 15.40. Children DOR-002 (the warnings), DOR-003 (what dormancy changes and what it never does).
- **What it does:** A workspace whose members have done nothing for a stated number of days is marked dormant; the mark is visible to its owner with the day count and what it means.
- **Rules and edge cases:**
  - 1. Activity is any signed-in action by any member: an edit, a review, a submission received, an automation run that a member set up; the signal is the most recent one, and the definition is written next to the mark.
  - 2. The threshold is a stated number of days in the limit table (ENT-001's home), one value, no per-plan differences, because "how long before we call it dormant" should never be a pricing lever.
  - 3. The dormant mark shows on the owner's workspace list and home with the last-activity date, in plain words, never as a scare banner.
  - 4. Any member's activity clears the mark at once and the workspace list reflects it, because dormancy is a description, not a penalty.
  - 5. A paid workspace can be dormant; the mark is about use, not money, and the two never mix in the UI.
  - 6. A test seeds activity at stated ages and asserts the mark appears and clears at the threshold.
  - 7. A test asserts a single action clears the mark immediately.
- **Data:** `workspace_dormancy(workspace_id, last_activity_at, marked_at)` (`new`), migration number placeholder.
- **API and events:** part of the workspace routes. Events `workspace.dormant`, `workspace.active`.
- **UI:** the mark on the workspace list and home.
- **Repo placement:** core `packages/core/src/admin/dormancy.ts` (`new`), tests (`new`).
- **Dependencies:** ENT-001, ADX-001.
- **Acceptance:**
  - [ ] One stated activity definition and threshold.
  - [ ] No per-plan thresholds.
  - [ ] The mark shows with the last-activity date, in plain words.
  - [ ] Any activity clears it at once.
  - [ ] Paid and free are marked alike.
- **Test plan:** a threshold test; a clearing test.
- **Sources:** our design.
- **Baseline:** `[ ]` no dormancy exists.
- **Arabic and RTL:** The mark and its text are translated; dates use the locale's format.

### DOR-002 Before anything happens to a dormant workspace, the owner hears about it twice

- **Parent / sub-features:** DOR-001. Children DOR-002.1 (the warnings), DOR-002.2 (the record).
- **What it does:** Two warnings go to the owner at stated intervals before any consequence: an early notice and a final notice, each saying the date, the consequence and the one action that stops it.
- **Rules and edge cases:**
  - 1. The early notice goes at a stated point after the mark and the final notice a stated number of days before the consequence; both intervals live in the limit table next to the threshold.
  - 2. Each notice names the workspace, the last-activity date, the exact consequence and its date, and the action that stops it, which is any sign-in activity by any member, said in those words.
  - 3. Notices go to owners, and to the billing contact where one is set (BIL-001), because the person paying for a forgotten workspace deserves to know.
  - 4. A notice is recorded with its send state, so "we warned you" is a fact with a date, and the audit view (AUD-001) shows the sequence.
  - 5. If activity clears the mark between notices, the pending final notice is cancelled and the record shows the cancellation, because warning about a danger that has passed is how warning fatigue starts.
  - 6. A test asserts both notices with their content and recipients.
  - 7. A test clears the mark between notices and asserts the final notice is cancelled and recorded.
- **Data:** the dormancy row plus notice rows (`new`), migration number placeholder.
- **API and events:** part of the dormancy routes. Events `workspace.dormancy.warned` with the notice kind.
- **UI:** the notices; no new screens.
- **Repo placement:** core `packages/core/src/admin/dormancy.ts` (`new`), tests (`new`).
- **Dependencies:** DOR-001, BIL-001, AUD-001.
- **Acceptance:**
  - [ ] Two notices at stated intervals.
  - [ ] Each names workspace, dates, consequence and the stopping action.
  - [ ] Owners and the billing contact receive them.
  - [ ] Notices are recorded and auditable.
  - [ ] Cleared marks cancel pending notices, recorded.
- **Test plan:** a notice-sequence test; a cancellation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no dormancy notices exist.
- **Arabic and RTL:** The notices are translated; dates use the locale's format.

### DOR-003 The consequence is archival, not deletion, and retention still has the last word

- **Parent / sub-features:** DOR-001. Children DOR-003.1 (archival), DOR-003.2 (the boundaries).
- **What it does:** A workspace that stays dormant past the final notice is archived: read-only, out of lists, restorable by any owner action; deletion stays with retention and the deletion rules, never with dormancy.
- **Rules and edge cases:**
  - 1. Archival makes the workspace read-only and removes it from pickers and lists; every screen says it is archived and how to restore it, because a workspace that vanishes from lists without a word reads as lost data.
  - 2. Any owner's sign-in and stated action restores the workspace fully, in one step, with the restore audited; members are told at their next sign-in that the workspace was archived and restored, once.
  - 3. Dormancy never deletes: deletion stays with RET-001's schedule, RET-005's waiting cases and ADX-006's grace, and this file's notices say exactly that, because "dormant" must never be a quieter word for "deleted".
  - 4. An archived workspace still counts its own data in exports (XAR-001) and an owner can export from the archived state, because read-only must never mean locked-in.
  - 5. An empty workspace never reaches this path: WCR-004's immediate delete already covers it, and the dormancy notices never fire for one.
  - 6. A test archives and restores and asserts read-only in between and full function after.
  - 7. A test asserts retention still runs on its own schedule in the archived state.
  - 8. A test asserts an empty workspace never enters the dormancy path.
- **Data:** the dormancy row (DOR-001).
- **API and events:** `POST /api/workspaces/:id/restore` (`new`). Events `workspace.archived`, `workspace.restored`.
- **UI:** the archived state and the restore action.
- **Repo placement:** core `packages/core/src/admin/dormancy.ts` (`new`), tests (`new`).
- **Dependencies:** DOR-001, DOR-002, RET-001, WCR-004, ADX-006, XAR-001.
- **Acceptance:**
  - [ ] Archival is read-only, out of lists, clearly stated.
  - [ ] Restore is one owner action, audited, with a one-time member note.
  - [ ] Dormancy never deletes; the notices say so.
  - [ ] Export works from the archived state.
  - [ ] Empty workspaces never enter the path.
- **Test plan:** an archive-restore test; a retention test; an empty-workspace test.
- **Sources:** our design.
- **Baseline:** `[ ]` no archival state exists.
- **Arabic and RTL:** The archived state and restore flow are translated.
