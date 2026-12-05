# 12.34 What a sync pause leaves behind

**Status:** reachable - `apps/web/src/lib/sync-state.ts` exists and the import graph reaches it; `apps/web/tests/sync-state-store.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `packages/db/src/sync.ts` (`mergeBackup` at :725, and the device-local skip list at :206-208 where the only `pause` is `streak_pauses`), `packages/core/src/pages/offline-queue.ts` (`enqueue` at :35), `apps/web/src/lib/sync-state.ts` (`syncSnapshot` at :142), `packages/db/src/repos/page-history.ts` (`recordPageBodySnapshot`, `recordPageRestore`), HIS-263 (when the same pair keeps conflicting), HIS-034 (offline queue and replay), HIS-033 (sync status surface), HIS-282 (what happens to the queue when the app closes), HIS-202 (storage pressure and retention). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member can pause sync for one object when it keeps conflicting. Nothing states what the pause leaves behind: whether edits keep queueing, how long the pause lasts, and what happens on resume when the other side has moved far ahead. These entries state that, so a pause is a tool rather than a trap.

### HIS-400 A pause is scoped and recorded

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-400.1 to HIS-400.3
- **What it does:** Records a pause per object per device with the reason and the time, and states that nothing else pauses.
- **Rules and edge cases:**
  1. A pause names one object, one device and one reason from a short list: repeated conflict, large change, manual choice.
  2. Other objects, other workspaces and the account continue to sync.
  3. The pause is stored locally and mirrored to the server so the sync surface shows it on every device.
  4. A pause writes one history entry with the actor and time.
  5. A pause on an object that does not exist on the server yet is allowed and covers the first upload.
  6. A test asserts one object pauses and everything else keeps syncing.
- **Data:** `sync_pauses` (object_kind, object_id, device_id, reason, actor, at); migration: `sync_pauses` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** `POST /api/sync/pauses`; event `sync.paused`.
- **UI:** a paused row on the sync surface with its reason and time.
- **Repo placement:** `packages/core/src/sync/pause.ts` (new); `packages/db/src/sync.ts`.
- **Dependencies:** HIS-263, HIS-033, HIS-034.
- **Acceptance:**
  - [ ] A pause is per object per device.
  - [ ] Everything else keeps syncing.
  - [ ] The pause appears on every device.
  - [ ] One history entry is written.
- **Test plan:** unit tests over scope; a multi-device test; a history test.
- **Sources:** none external.
- **Baseline:** [~] A per-object pause is described in COL-263 and has no record, reason or mirroring: nothing in `packages/db/src/sync.ts` or `apps/web/src/lib/sync-state.ts` names one, and the only `pause` in the sync skip list is `streak_pauses` (`packages/db/src/sync.ts:208`), which is the streak feature, not a sync pause.
- **Arabic and RTL:** Reason labels are Arabic-ready; object names keep their own direction.

### HIS-401 Edits keep queueing during a pause

- **Parent / sub-features:** parent HIS-400, children HIS-401.1 to HIS-401.2
- **What it does:** States that a paused object still accepts edits, keeps them queued, and shows the queue length on the object.
- **Rules and edge cases:**
  1. Editing a paused object works and queues every change in order.
  2. The object shows the queue length in one line, not a warning on every save.
  3. A queued change on a paused object survives a restart (HIS-282).
  4. A queue over 200 changes on one paused object shows a warning and offers to resume.
  5. A pause never blocks reading the object.
  6. A test asserts queueing continues and the warning appears past 200.
- **Data:** none.
- **API and events:** the queue path ignores the pause for writes.
- **UI:** a queue-length line on the object.
- **Repo placement:** `packages/core/src/sync/pause.ts`.
- **Dependencies:** HIS-400, HIS-034, HIS-282.
- **Acceptance:**
  - [ ] Edits queue in order.
  - [ ] The queue length shows on the object.
  - [ ] Changes survive a restart.
  - [ ] A warning appears past 200 changes.
- **Test plan:** queue tests; a restart test; a threshold test.
- **Sources:** none external; the 200-change warning is our proposal.
- **Baseline:** [ ] No pause exists, so queueing during one is unstated: `enqueue` (`packages/core/src/pages/offline-queue.ts:35`) accepts every change and nothing gates it on a pause.
- **Arabic and RTL:** The queue line uses Western digits with Arabic plural forms.

### HIS-402 Resuming after the other side moved far ahead

- **Parent / sub-features:** parent HIS-400, children HIS-402.1 to HIS-402.2
- **What it does:** States what happens on resume when the remote object changed many times while paused.
- **Rules and edge cases:**
  1. On resume, queued changes are applied one at a time against the current remote version.
  2. A change that no longer applies becomes a conflict row rather than being dropped (HIS-260).
  3. The member sees one summary after the resume: applied count, conflict count.
  4. More than 20 conflicts from one resume are grouped into one entry with a count (proposal).
  5. Resume never discards a queued change silently; a discard needs the explicit action (HIS-283).
  6. A test asserts the summary counts and the grouping threshold.
- **Data:** none.
- **API and events:** `POST /api/sync/pauses/:id/resume`; event `sync.resumed`.
- **UI:** a summary line after the resume with both counts.
- **Repo placement:** `packages/core/src/sync/resume.ts` (new).
- **Dependencies:** HIS-400, HIS-260, HIS-283.
- **Acceptance:**
  - [ ] Changes apply one at a time.
  - [ ] A change that no longer applies becomes a conflict row.
  - [ ] The summary states both counts.
  - [ ] Nothing is discarded silently.
- **Test plan:** resume tests with a moved remote; a grouping test; a discard test.
- **Sources:** none external; the 20-conflict grouping is our proposal.
- **Baseline:** [ ] No resume path exists because no pause exists. The nearest state surface is `syncSnapshot` (`apps/web/src/lib/sync-state.ts:142`), which reports the queue and conflict state and has no paused value.
- **Arabic and RTL:** The summary uses Western digits.

### HIS-403 A pause that expires

- **Parent / sub-features:** parent HIS-400, children HIS-403.1 to HIS-403.2
- **What it does:** Ends a forgotten pause after 14 days and states what the resume does then.
- **Rules and edge cases:**
  1. A pause expires after 14 days (proposal) and the expiry is recorded.
  2. On expiry, sync resumes automatically with the HIS-402 behavior.
  3. The member is told once at expiry, before the resume runs.
  4. A pause can be extended by the member before it expires, which writes a new record.
  5. An expired pause on a deleted object is dropped with the object.
  6. A test asserts the expiry time and the notice before resume.
- **Data:** `expires_at` on the pause row.
- **API and events:** expiry job; event `sync.pause_expired`.
- **UI:** the paused row shows the expiry date.
- **Repo placement:** `packages/core/src/sync/pause.ts`; `apps/worker/src/sync-pause-expiry.ts` (new).
- **Dependencies:** HIS-400, HIS-402, HIS-205.
- **Acceptance:**
  - [ ] A pause expires after 14 days.
  - [ ] The member is told before the resume.
  - [ ] Extension writes a new record.
  - [ ] An expired pause on a deleted object is dropped.
- **Test plan:** unit tests with a fixed clock; a notice-order test; a deletion test.
- **Sources:** none external; the 14-day window is our proposal.
- **Baseline:** [ ] No pause expiry exists because no pause exists: neither `packages/db/src/sync.ts` nor `apps/web/src/lib/sync-state.ts` stores a pause time to expire.
- **Arabic and RTL:** The expiry date follows the learner's calendar setting.

### HIS-404 A pause and the history of the object

- **Parent / sub-features:** parent HIS-400, children HIS-404.1 to HIS-404.2
- **What it does:** Records the pause and resume in the object's timeline, so a gap in the history has a stated cause.
- **Rules and edge cases:**
  1. The pause and the resume each write one timeline row with the actor and time.
  2. A conflict created by the resume appears after the resume row.
  3. The timeline never shows the paused period as a deletion or a gap without explanation.
  4. A member reading the timeline sees the pause row even if they were not the one who paused.
  5. The pause rows are not included in a member's export of their own contributions.
  6. A test asserts the row order and the pause row's visibility.
- **Data:** none.
- **API and events:** timeline writes.
- **UI:** pause and resume rows in the timeline.
- **Repo placement:** `packages/core/src/sync/pause.ts`; timeline writer.
- **Dependencies:** HIS-400, HIS-300, HIS-290.
- **Acceptance:**
  - [ ] Pause and resume write one row each.
  - [ ] Conflict rows come after the resume row.
  - [ ] The pause row is visible to any reader of the timeline.
  - [ ] Contribution export excludes pause rows.
- **Test plan:** unit tests over ordering; a visibility test; an export test.
- **Sources:** none external.
- **Baseline:** [ ] No pause exists, so no timeline row exists: the history writers are `recordPageBodySnapshot` and `recordPageRestore` (`packages/db/src/repos/page-history.ts`), and neither has a pause kind.
- **Arabic and RTL:** The rows are Arabic-ready sentences.

### HIS-405 A pause is not a delete

- **Parent / sub-features:** parent HIS-400, children HIS-405.1 to HIS-405.2
- **What it does:** Fixes the boundary: a pause never removes content, never frees storage and never hides the object from search.
- **Rules and edge cases:**
  1. A paused object stays in search results and in the page list.
  2. A pause frees no storage and changes no quota count (HIS-202).
  3. A pause does not stop retention from expiring the object's old versions.
  4. A pause never affects another member's sync of the same object.
  5. Deleting a paused object is allowed and drops the pause with it.
  6. A test asserts the object stays searchable and the quota is unchanged.
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond the paused row.
- **Repo placement:** `packages/core/src/sync/pause.ts`.
- **Dependencies:** HIS-400, HIS-202, COL-120.
- **Acceptance:**
  - [ ] The object stays searchable.
  - [ ] Storage and quota are unchanged.
  - [ ] Retention keeps running.
  - [ ] Another member's sync is unaffected.
- **Test plan:** negative tests per rule; a retention test.
- **Sources:** none external.
- **Baseline:** [ ] The boundary is undecided today because a pause has no record: `mergeBackup` (`packages/db/src/sync.ts:725`) merges a change set with no notion of a paused object.
- **Arabic and RTL:** Copy is Arabic-ready; the rules are direction-neutral.
