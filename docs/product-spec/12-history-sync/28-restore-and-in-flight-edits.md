# 12.28 A restore while edits are in flight

Repo facts checked at commit 37105ab against `packages/db/src/repos/pages.ts` (`restoreStoredPageVersion` at :349, one `withTransaction`: it refuses an imported snapshot with `read_only_snapshot`, restores a trashed page first and reports `restoredFromTrash`, pins a target version older than the window with `pinRestoredVersionIfOld`, snapshots the body it is about to replace with `recordPageBodySnapshot(..., collapse: false)`, and supports a block-scoped restore through `restoreSelectedBlocks`), the route that serves it (`apps/web/src/server/handlers/pages/[id]/history/[version]/restore/route.ts`, with an optional `blockIds` body), the device-local queue (`packages/core/src/pages/offline-queue.ts`, stored as JSON in localStorage by `apps/web/src/lib/sync-state.ts`), and comment threads (`comment_threads` with `blockId`, `orphanedAt`, and `reanchorCommentThread` in `packages/db/src/repos/comments.ts:197`), and `packages/db/src/sync.ts` (`mergeBackup`), HIS-021 (view, compare and restore a version), HIS-034 (offline queue and replay), HIS-052 (restore is atomic), HIS-053 (restore preview), COL-172 (recovering an unsent edit). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A restore puts an older version back. If a member is typing in that page at the time, or has queued edits on a phone, the restore can silently overwrite work that was never saved. Nothing states what happens. These entries fix the order: queued work is protected, the member is told, and nothing is dropped without a record.

### HIS-340 A restore does not silently overwrite queued work

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-340.1 to HIS-340.3
- **What it does:** Detects queued or unsaved edits to the target page before a restore and refuses or defers, rather than applying over them.
- **Rules and edge cases:**
  1. A restore checks for queued changes to the page on the server and on the restoring member's device.
  2. A restore on a page with queued changes from another member asks once and states how many changes are waiting and from how many devices.
  3. Choosing to continue stores each queued change as a separate version before the restore applies, so nothing is lost.
  4. Choosing to wait leaves the page untouched and the restore is not scheduled.
  5. The restore and the version writes happen in one transaction (HIS-052).
  6. A test asserts a queued change survives as a version when the restore continues.
- **Data:** none beyond versions.
- **API and events:** restore route checks the queue; event `restore.deferred` or `restore.applied`.
- **UI:** a dialog with the queued count and the two choices.
- **Repo placement:** `packages/core/src/restore/guard.ts` (new); handler at `apps/web/src/server/handlers/pages/[id]/history/[version]/restore/route.ts` (exists, and takes an optional `blockIds` body for a block-scoped restore).
- **Dependencies:** HIS-021, HIS-034, HIS-052, COL-172.
- **Acceptance:**
  - [ ] A queued change is detected on both sides.
  - [ ] Continuing stores each queued change as a version.
  - [ ] Waiting leaves the page untouched.
  - [ ] The restore and version writes share one transaction.
- **Test plan:** unit tests per choice; a queued-change test; a transaction test.
- **Sources:** none external.
- **Baseline:** [~] Restore applies atomically to the page and cannot see a queue: `restoreStoredPageVersion` runs in one transaction and reads no queue at all, and there is nothing server-side to read, because the only queue is the device-local one stored as JSON in localStorage by `apps/web/src/lib/sync-state.ts`. So rule 1's server-side check has no source, and another device's queue is invisible to the restoring member.
- **Arabic and RTL:** The dialog sentence is Arabic-ready with Western digits for the counts.

### HIS-341 A member typing when a restore lands

- **Parent / sub-features:** parent HIS-340, children HIS-341.1 to HIS-341.2
- **What it does:** Keeps the text of a member who is mid-edit when a restore changes the page under them.
- **Rules and edge cases:**
  1. An open editor receives the restore as a remote change and stops applying local edits to the replaced block (HIS-016).
  2. The member's unsaved text is kept in a draft with the block it was written for.
  3. The draft is offered in one line: keep it as a new block, or discard.
  4. The draft is never applied automatically, because the restore was deliberate.
  5. A draft left untouched for 7 days is removed and its removal is logged (proposal).
  6. A test asserts the draft exists after a restore and that it is not applied automatically.
- **Data:** drafts keyed to a block reference. There is no page-block draft store today: the drafts that exist are `form_drafts` (FFM-004, server-side answers kept 30 days) and database view drafts (`apps/web/src/lib/database-view-drafts.ts`), neither of which holds page text.
- **API and events:** client-side handling of the remote change; no new event.
- **UI:** one line with the two actions above the affected block.
- **Repo placement:** `packages/core/src/restore/drafts.ts` (new); components in `apps/web/src/components/`.
- **Dependencies:** HIS-340, HIS-016, HIS-172.
- **Acceptance:**
  - [ ] The draft is kept with its block reference.
  - [ ] It is offered with two actions.
  - [ ] It is never applied automatically.
  - [ ] An untouched draft is removed after 7 days and logged.
- **Test plan:** editor tests with a restore mid-typing; a draft test; a cleanup test.
- **Sources:** none external; the 7-day draft window is our proposal.
- **Baseline:** [ ] A remote restore replaces the block with no draft kept for the typing member.
- **Arabic and RTL:** The draft line is Arabic-ready; draft text keeps its own direction.

### HIS-342 Restoring a version that predates a member

- **Parent / sub-features:** parent HIS-340, children HIS-342.1 to HIS-342.2
- **What it does:** States what a restore does to comments and members added after the version being restored.
- **Rules and edge cases:**
  1. A restore changes page content only; comments added after the version stay.
  2. A comment anchored to a block that the restore removes is kept and marked as anchored to a missing block (COL-022).
  3. A member who joined after the version keeps their access; a restore never removes a member.
  4. A comment by a member who left keeps its attribution (HIS-294).
  5. A restore records which version it restored and who restored it, in the page timeline (HIS-300).
  6. A test asserts comments survive and an orphaned anchor is marked.
- **Data:** none.
- **API and events:** restore path; no new event.
- **UI:** orphaned comment marker with a link to the comment.
- **Repo placement:** `packages/core/src/restore/comments.ts` (new).
- **Dependencies:** HIS-340, COL-022, HIS-294, HIS-300.
- **Acceptance:**
  - [ ] Comments survive a restore.
  - [ ] An orphaned anchor is marked.
  - [ ] No member is removed by a restore.
  - [ ] The restore appears in the timeline.
- **Test plan:** unit tests over anchors; a membership test; a timeline test.
- **Sources:** none external.
- **Baseline:** [~] A restore cannot delete a comment, and the orphan path already exists: threads live in `comment_threads` with their own `blockId`, `startOffset`, `endOffset` and `quote`, an edit that removes the anchored text sets `orphanedAt`, and `reanchorCommentThread` (`packages/db/src/repos/comments.ts:197`) clears it. What is missing is the restore path using it: nothing in `pages.ts` or `blocks.ts` sets `orphanedAt`, so a restore that removes a block leaves its threads pointing at a block id that is no longer there, with no marker.
- **Arabic and RTL:** The orphan marker is one Arabic-ready phrase.

### HIS-343 A restore of a page that was deleted

- **Parent / sub-features:** parent HIS-340, children HIS-343.1 to HIS-343.2
- **What it does:** States the order between restoring a page from trash and restoring a version of it.
- **Rules and edge cases:**
  1. A version restore on a trashed page is refused; the page is restored from trash first (HIS-001).
  2. Restoring from trash brings the page back at its last content, not at an older version.
  3. A member may restore from trash and then restore a version, as two recorded actions.
  4. A page restored from trash keeps its version numbering (HIS-313).
  5. A trashed page's versions are kept for the trash window and dropped with the purge (HIS-245).
  6. A test asserts the refusal and the two-step order.
- **Data:** none.
- **API and events:** version restore route checks trash state.
- **UI:** the version list is read-only for a trashed page, with one sentence.
- **Repo placement:** `packages/core/src/restore/order.ts` (new).
- **Dependencies:** HIS-340, HIS-001, HIS-313, HIS-245.
- **Acceptance:**
  - [ ] A version restore on a trashed page is refused with the reason.
  - [ ] Trash restore returns the last content.
  - [ ] Version numbering continues.
  - [ ] Versions are dropped with the purge.
- **Test plan:** unit tests over the two paths; a numbering test; a purge test.
- **Sources:** none external.
- **Baseline:** [~] The order is stated in code and it is the opposite of rule 1: `restoreStoredPageVersion` does not refuse a trashed page, it restores it from trash inside the same transaction and reports `restoredFromTrash` with `missingParentId`, so one call both brings the page back and applies the version. Either the rule changes to match that, or the code gains a refusal; the baseline records the divergence rather than picking a side.
- **Arabic and RTL:** The one-sentence explanation is Arabic-ready.

### HIS-344 Restoring a version in a shared workspace

- **Parent / sub-features:** parent HIS-340, children HIS-344.1 to HIS-344.2
- **What it does:** States who may restore a version in a shared workspace and who is told when one is restored.
- **Rules and edge cases:**
  1. Any member with edit permission may restore a version; a reader may not.
  2. A restore by one member notifies the page's other editors once, with the version time and the actor.
  3. The notification names the version time, never the content.
  4. A restore of a version older than 30 days asks for confirmation naming the date (proposal).
  5. An owner cannot restore over another member's unsaved work without the HIS-340 check.
  6. A test asserts the notification recipient set and the older-version confirmation.
- **Data:** none.
- **API and events:** restore path; event `page.version_restored`.
- **UI:** confirmation for an old version with the date; notification to editors.
- **Repo placement:** `packages/core/src/restore/shared.ts` (new).
- **Dependencies:** HIS-340, COL-031, COL-021.
- **Acceptance:**
  - [ ] A reader cannot restore.
  - [ ] Editors are notified once.
  - [ ] The notification carries the version time only.
  - [ ] An old version needs confirmation.
- **Test plan:** role tests; a notification-count test; a confirmation test.
- **Sources:** none external; the 30-day confirmation is our proposal.
- **Baseline:** [ ] Restore is allowed to any member with edit rights, with no notification to editors.
- **Arabic and RTL:** The confirmation sentence uses the learner's calendar setting; the actor's name keeps its own direction.

### HIS-345 Undoing a restore

- **Parent / sub-features:** parent HIS-340, children HIS-345.1 to HIS-345.2
- **What it does:** Makes a restore reversible by restoring the version it replaced, in one action, without a search through history.
- **Rules and edge cases:**
  1. A restore writes the replaced content as a new version, so the undo target always exists.
  2. The timeline row for a restore offers one undo action for 24 hours (proposal).
  3. Undo restores the replaced content and records itself as another restore row.
  4. Undo is refused after a later edit to the page, with the later edit shown.
  5. Undo never restores queued work that the restore had stored as separate versions; those remain as versions.
  6. A test asserts the undo target exists and that a later edit refuses the undo.
- **Data:** none.
- **API and events:** `POST /api/pages/:id/versions/:versionId/undo-restore`; event `page.restore_undone`.
- **UI:** undo action on the restore row for 24 hours.
- **Repo placement:** `packages/core/src/restore/undo.ts` (new).
- **Dependencies:** HIS-340, HIS-300, HIS-021.
- **Acceptance:**
  - [ ] The replaced content is written as a version.
  - [ ] Undo appears for 24 hours.
  - [ ] A later edit refuses the undo with the edit shown.
  - [ ] Stored queued versions remain.
- **Test plan:** unit tests with a fixed clock; a later-edit refusal test; a version-presence test.
- **Sources:** none external; the 24-hour window is our proposal.
- **Baseline:** [~] The undo target already exists. `restoreStoredPageVersion` (`packages/db/src/repos/pages.ts:349`) snapshots the body it is about to replace before it applies the restore, with the comment that it keeps what is being replaced even when the latest version was written a moment ago, so the replaced content is a version and can be restored again by number. What is missing is the undo itself: the timeline row offers no undo action and no route performs one.
- **Arabic and RTL:** The undo action label is Arabic-ready; dates follow the learner's calendar setting.
