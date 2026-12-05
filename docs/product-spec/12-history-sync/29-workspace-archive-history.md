# 12.29 History of a workspace archive

**Status:** reachable - `packages/db/src/backup.ts` exists and the import graph reaches it; `packages/db/tests/backup-checksum.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts`: `workspaces` has no archived state, only `state` ('active' | 'held-for-support' | 'read-only-deleting') and `deletedAt`; the word archive in the tree belongs to member removal, where `workspace_members.removal_branch` takes 'transfer' | 'archive' | 'delete' for what happens to a removed member's content (`removeMember`, `packages/db/src/repos/workspace-admin.ts`). The facts above come from the schema and the state type, not from a function: there is no `archiveWorkspace`, no `archivedAt` on `workspaces` and no archive route in `packages` or `apps`, so every baseline below is written from the table and the state union rather than from a code path. The only writer of a non-active state is `packages/db/src/repos/workspace-admin.ts:713`, which sets `read-only-deleting`, and `packages/db/src/repos/owner-auth.ts:316` states how `held-for-support` and `read-only-deleting` are treated when seating a session. Also checked: COL-182 (archiving a workspace), COL-184 (deleting a workspace), COL-031 (roles and permission matrix), HIS-022 (history retention), HIS-203 (retention and export). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Archiving a workspace is a pause, not a delete. Today it is a state with no record and no stated effect on what a member sees or keeps. These entries state what archiving does to history, what a member keeps, and how an unarchive reads afterwards.

### HIS-350 Archiving is a recorded event

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-350.1 to HIS-350.3
- **What it does:** Writes one record when a workspace is archived, with the actor, the time and the counts it held at that moment.
- **Rules and edge cases:**
  1. The record holds the actor, the time, the member count, the page count and the storage used.
  2. The counts are stored as values, so the record stays meaningful after the content changes.
  3. An archive by a scheduled rule records actor `system` with the rule name.
  4. A second archive of an already archived workspace writes nothing.
  5. The record is written in the same transaction as the state change.
  6. A test asserts the counts are stored and a second archive writes nothing.
- **Data:** `workspace_archive_events` (id, workspace_id, actor, at, member_count, page_count, storage_bytes); migration: `workspace_archive_events` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** archive path; event `workspace.archived`.
- **UI:** an archive row in the workspace activity log with the counts.
- **Repo placement:** `packages/core/src/archive/index.ts` (new); `packages/db/src/schema.ts`.
- **Dependencies:** COL-182, HIS-029, HIS-220.
- **Acceptance:**
  - [ ] Counts are stored as values.
  - [ ] A scheduled archive names its rule.
  - [ ] A second archive writes nothing.
  - [ ] The record shares the transaction.
- **Test plan:** unit tests over the write; a counts-freeze test; a no-op test.
- **Sources:** none external.
- **Baseline:** [ ] No archived state or record exists on workspaces. `workspaces.state` offers 'active', 'held-for-support' and 'read-only-deleting' and nothing else, and the only 'archive' in the tree is a member-removal branch, so a reader looking for archive support will find the word in the wrong place. The state union is declared at `packages/db/src/schema.ts:3876-3878` with its rules (ADX-004 rule 5 for `held-for-support`, ADX-006 rule 2 for `read-only-deleting`), so a third state is a schema change with a rule behind it rather than a free string.
- **Arabic and RTL:** Counts use Western digits; the archive sentence is Arabic-ready.

### HIS-351 What a member keeps after archiving

- **Parent / sub-features:** parent HIS-350, children HIS-351.1 to HIS-351.2
- **What it does:** States what stays readable, what stops changing and what a member can still export once a workspace is archived.
- **Rules and edge cases:**
  1. Content stays readable by every member who had access; archiving is not a permission change.
  2. Editing, commenting and publishing stop, and the controls are absent rather than disabled.
  3. Export and handout stay available, so a member can take a copy (COL-051).
  4. A member's own contributions list keeps the archived workspace's rows (HIS-290).
  5. Trash stays available for restore within the trash window (HIS-004).
  6. A test asserts reading and export stay available and editing is absent.
- **Data:** none.
- **API and events:** archive state checked on write paths.
- **UI:** a read-only banner with the archive date; export and handout actions kept.
- **Repo placement:** `packages/core/src/archive/effects.ts` (new); components in `apps/web/src/components/workspace/`.
- **Dependencies:** HIS-350, COL-182, COL-051, HIS-004.
- **Acceptance:**
  - [ ] Content stays readable.
  - [ ] Editing controls are absent.
  - [ ] Export and handout still work.
  - [ ] Trash restore still works within the window.
- **Test plan:** role tests per surface; an export test; a trash test.
- **Sources:** none external.
- **Baseline:** [~] The only state effect that exists is about seating, not about reading: `owner-auth.ts:316` records that a `held-for-support` or `read-only-deleting` workspace still seats nobody, and `workspace-admin.ts:713` is where `read-only-deleting` is written. Nothing states what a member keeps in a paused workspace - readable content, absent edit controls, working export - because no archived state exists to attach it to.
- **Arabic and RTL:** The banner sentence is Arabic-ready and the archive date follows the learner's calendar setting.

### HIS-352 History inside an archived workspace

- **Parent / sub-features:** parent HIS-350, children HIS-352.1 to HIS-352.2
- **What it does:** Keeps the archived workspace's own history readable and stops it growing.
- **Rules and edge cases:**
  1. Versions, comments and activity entries stay readable to those who could read them.
  2. No new history entries are written while archived, except the archive and unarchive rows.
  3. Retention continues to run inside an archived workspace, so old versions still expire (HIS-022).
  4. A member cannot restore a version while archived, because that would change content.
  5. The history of an archived workspace can be exported (HIS-203).
  6. A test asserts retention keeps running and no new entries appear beyond the two rows.
- **Data:** none.
- **API and events:** history reads allow archived workspaces; writes refuse.
- **UI:** history panels read-only.
- **Repo placement:** `packages/core/src/archive/history.ts` (new).
- **Dependencies:** HIS-350, HIS-022, HIS-203, HIS-021.
- **Acceptance:**
  - [ ] History stays readable.
  - [ ] Retention keeps running.
  - [ ] Version restore is refused.
  - [ ] History export works.
- **Test plan:** unit tests per surface; a retention test with a fixed clock; a restore refusal test.
- **Sources:** none external.
- **Baseline:** [ ] No stated history behaviour exists for an archived workspace. One half would hold by default rather than by design: retention runs from a per-workspace column (`historyRetentionDays`, spec 12 HIS-022) and checks no state, so rule 3's "retention keeps running" is already how the sweep behaves; what has no answer is rule 2, that no new history is written while archived, because no write path checks for a state at all.
- **Arabic and RTL:** Read-only labels are Arabic-ready; dates follow the learner's calendar setting.

### HIS-353 Unarchiving

- **Parent / sub-features:** parent HIS-350, children HIS-353.1 to HIS-353.2
- **What it does:** States what an unarchive restores and what it cannot bring back.
- **Rules and edge cases:**
  1. Unarchiving restores the workspace to active and records the actor and time.
  2. Content that expired under retention during the archive is not restored.
  3. Members who were removed during the archive are not re-added.
  4. Settings changed by an owner while archived take effect on unarchive, and the change records exist (HIS-220).
  5. A queued change from a member's device during the archive is offered as a draft, never applied automatically (HIS-340).
  6. A test asserts nothing expired comes back and that queued changes become drafts.
- **Data:** none.
- **API and events:** unarchive path; event `workspace.unarchived`.
- **UI:** an unarchive action for owners with a one-line statement of what will not return.
- **Repo placement:** `packages/core/src/archive/unarchive.ts` (new).
- **Dependencies:** HIS-350, HIS-022, HIS-340, HIS-220.
- **Acceptance:**
  - [ ] Expired content is not restored.
  - [ ] Removed members are not re-added.
  - [ ] Queued changes become drafts.
  - [ ] The action states what will not return.
- **Test plan:** unit tests over each case; a queued-change test; a copy test.
- **Sources:** none external.
- **Baseline:** [ ] No unarchive path exists.
- **Arabic and RTL:** The statement is one Arabic-ready sentence.

### HIS-354 Archiving a workspace that is over its quota

- **Parent / sub-features:** parent HIS-350, children HIS-354.1 to HIS-354.2
- **What it does:** States whether archived workspaces count against a member's quota and how the count is shown.
- **Rules and edge cases:**
  1. Archived workspaces keep counting against storage, because their bytes are still stored (COL-242).
  2. The quota screen separates active and archived use in two numbers and one total.
  3. An archived workspace at its ceiling can still be exported and unarchived.
  4. Deleting an archived workspace frees its storage on the next quota read (COL-184).
  5. A member at their workspace-count ceiling can archive one and create another only if archived workspaces do not count toward the count limit (proposal: they do not).
  6. A test asserts the two numbers and the freed storage after a delete.
- **Data:** reads quota counts; no new table.
- **API and events:** quota read includes the split.
- **UI:** quota screen with active, archived and total.
- **Repo placement:** `packages/core/src/archive/quota.ts` (new).
- **Dependencies:** HIS-350, COL-242, COL-184.
- **Acceptance:**
  - [ ] Archived storage counts.
  - [ ] The screen shows active, archived and total.
  - [ ] A delete frees storage on the next read.
  - [ ] Archived workspaces do not count toward the workspace count.
- **Test plan:** unit tests over the counts; a delete test; a component test for the split.
- **Sources:** none external; the workspace-count rule is our proposal.
- **Baseline:** [ ] No archived state exists, so no quota split exists, and there is no workspace quota read to split: `packages/db` holds no quota column or count for a workspace, so the two numbers and the total this entry asks for have nothing to read from today.
- **Arabic and RTL:** Sizes use Western digits with localized units; labels are Arabic-ready.

### HIS-355 Archiving in export and in the audit trail

- **Parent / sub-features:** parent HIS-350, children HIS-355.1 to HIS-355.2
- **What it does:** Makes archive and unarchive events portable in an export and a backup, and states their place in the account's audit trail.
- **Rules and edge cases:**
  1. A workspace export includes the archive and unarchive rows with their counts.
  2. A backup includes the archive events table.
  3. A restore keeps archive events and never changes the workspace's current archived state.
  4. An account-level audit list shows archive events across workspaces in time order.
  5. Archive events are never compacted away while the workspace exists.
  6. A test asserts a restore does not change the current state and that events survive compaction of other records.
- **Data:** backup manifest section `workspace_archive_events`.
- **API and events:** export and backup routes carry the section.
- **UI:** account audit list with the workspace name per row.
- **Repo placement:** `packages/db/src/backup.ts`; export module in `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-350, HIS-050, HIS-203.
- **Acceptance:**
  - [ ] Export carries archive rows with counts.
  - [ ] A backup carries the table.
  - [ ] A restore changes no current state.
  - [ ] Archive events are never compacted.
- **Test plan:** unit tests over export and restore; a compaction test; a list-order test.
- **Sources:** none external.
- **Baseline:** [~] The backup half would come for free and the export half would not: `backupAll` dumps every schema table with a per-table sha256 in a `tables` map, so an archive-events table rides into a backup as soon as it exists. Missing is everything else: no export carries archive rows, and there is no account-level audit list across workspaces.
- **Arabic and RTL:** Rows are Arabic-ready; workspace names keep their own direction.
