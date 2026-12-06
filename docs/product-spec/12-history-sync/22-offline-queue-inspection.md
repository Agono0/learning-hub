# 12.22 Seeing what is waiting to sync

**Status:** reachable - the list this file asks for exists: `apps/web/src/components/settings/SyncQueue.tsx`, mounted under Settings > Waiting to sync (`apps/web/app/settings/page.tsx`), rendered from `buildQueueView` in `packages/core/src/sync/queue-view.ts` with the reasons in `packages/core/src/sync/queue-reasons.ts`. Tests: `apps/web/tests/sync-queue-view.test.ts`, `apps/web/tests/sync-queue-actions.test.ts`, `packages/core/tests/queue-view.test.ts`, `packages/core/tests/queue-reasons.test.ts`, `packages/core/tests/offline-queue-v2.test.ts`. Read at commit 3873ff8b; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` (`mergeBackup`, blob identity by `sha:`), the queue itself (`packages/core/src/pages/offline-queue.ts`, spec PGS-351: `QueuedChange` as seq, pageId, body and bytes, `RejectedChange` as that plus a free-text `reason`, `OfflineQueue` as nextSeq, changes and rejected, with `enqueue`, `pendingCount`, `queueWarning` at a 90 percent near-limit and a keep-on-over-limit rule, `nextSendBatch` taking one change per page up to four pages, `acknowledge`, `reject`, `clearDataWarning` and `attachmentReady`), and its persistence (`apps/web/src/lib/sync-state.ts` stores the whole queue as one JSON blob under one localStorage key and starts empty when the stored value will not parse), HIS-034 (offline queue and replay), HIS-037 (sync error states and recovery), HIS-033 (sync status surface), HIS-172 (recovering an unsent edit), HIS-060 (bounded list queries). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

An offline queue exists, and a learner can see a count. What is in the queue, why one item is stuck and what will happen to it if the app closes is not shown anywhere. These entries make the queue inspectable, with the few actions a learner actually needs.

### HIS-280 The queue is a list a learner can open

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-280.1 to HIS-280.3
- **What it does:** Shows each queued change with its object, its kind, when it was queued and its state, instead of a single number.
- **Rules and edge cases:**
  1. Each row shows the object name, the change kind (create, edit, delete, comment), the queued time and the state.
  2. States are a closed set: `queued`, `sending`, `retrying`, `failed`, `conflict`.
  3. The list caps at 100 rows with a count of the rest, and the count is exact even when the list is capped (HIS-060).
  4. Rows are ordered oldest first, because the oldest item is the one that blocks later edits to the same object.
  5. A row for an object the learner can no longer read is shown by kind and time only, without a name.
  6. The list is readable offline, because the queue lives on the device.
  7. Opening the list never triggers a sync attempt; the retry action is explicit.
  8. A test asserts the exact count with a capped list and that opening the list sends nothing.
- **Data:** reads the local queue table; no server columns.
- **API and events:** local only; no events.
- **UI:** settings screen section under sync, with the state filter.
- **Repo placement:** `packages/core/src/sync/queue-view.ts` (new); component `apps/web/src/components/settings/SyncQueue.tsx` (new).
- **Dependencies:** HIS-034, HIS-033, HIS-060.
- **Acceptance:**
  - [x] Each row shows object, kind, time and state.
  - [x] The count is exact when the list is capped.
  - [x] The list works offline.
  - [x] Opening it sends nothing.
- **Test plan:** unit tests over the view; an offline test; a test asserting no network call on open.
- **Sources:** none external.
- **Baseline:** [x] Built. A queued row now carries `kind`, `queuedAt`, `state` and `label` (`packages/core/src/pages/offline-queue.ts`, format version 2), and `buildQueueView` turns the queue into rows: oldest first, one row per change plus one per refused change, states from the closed set, a cap of 100 with `total` counted before the cap and `hidden` for the rest. `SyncQueue.tsx` draws it with a filter per state and a count on each chip. Opening the list reads the local queue only; `sync-queue-view.test.ts` asserts a render makes no fetch, and `queue-view.test.ts` asserts the exact count with a capped list. Two honest limits: a row written before format version 2 has no queued time, so it shows "queued time was not recorded" rather than a time, and a caller that queues a change without a label gets "this change did not record the item name", which is a different sentence from an object the learner can no longer read.
- **Arabic and RTL:** Change-kind words are Arabic-ready; object names keep their own direction and times use the learner's calendar setting.

### HIS-281 Why one item is stuck

- **Parent / sub-features:** parent HIS-280, children HIS-281.1 to HIS-281.2
- **What it does:** States the reason a queued item is not sending, in one sentence, and the one action that can clear it.
- **Rules and edge cases:**
  1. Reasons are a closed set: no connection, session expired, permission lost, object deleted elsewhere, payload too large, server refused, unknown.
  2. Each reason maps to one action: wait, sign in again, ask the owner, discard, reduce the item, retry.
  3. A permission-lost reason names the workspace, not the member who changed the role.
  4. A payload-too-large reason states the limit and the size of the change (COL-241).
  5. An unknown reason shows the last error code and a copy action, so a report can carry it (HIS-037).
  6. A retry action applies to one row, never to the whole queue.
  7. A row stuck for more than 24 hours raises one notice with the reason and the action (proposal).
  8. A test asserts each reason maps to exactly one action and that retry touches one row.
- **Data:** queue rows carry `reason` and `last_error`; no server columns.
- **API and events:** local only; the retry action may emit `sync.retry`.
- **UI:** the reason sentence and its single action inside the row.
- **Repo placement:** `packages/core/src/sync/queue-reasons.ts` (new); component `apps/web/src/components/settings/SyncQueue.tsx`.
- **Dependencies:** HIS-280, HIS-037, HIS-172, COL-241.
- **Acceptance:**
  - [x] Every reason maps to one action.
  - [x] Retry applies to one row only.
  - [x] A large-payload reason states both numbers.
  - [x] An unknown reason shows the error code.
- **Test plan:** unit tests per reason; a retry-scope test; a notice test with a fixed clock.
- **Sources:** none external; the 24-hour notice is our proposal.
- **Baseline:** [x] Built. `packages/core/src/sync/queue-reasons.ts` holds the closed set (offline, session expired, permission lost, object deleted, payload too large, server refused, unknown) and a total `Record` from code to exactly one action, so a code without an action does not compile. `classifyQueueFailure` reads the status before the sentence, treats an offline device as offline whatever the error said, keeps the error code for a report, carries the workspace for a lost permission (never a member), and carries both byte numbers for a payload the server refused. `retryOne` moves exactly one row back to queued and `retryQueuedRow` calls nothing else. The 24-hour notice is the `stuckNotice` line above the list. The row's action is a button only for retry and discard; wait, sign in, ask the owner and make it smaller are stated as the action, because a button that pretends to sign in is a lie. Gaps: nothing records the workspace on a refusal yet (`rejectEdit` passes no workspace), and a discard has no confirmation (HIS-283).
- **Arabic and RTL:** Reason sentences are one translatable string each; error codes stay Latin and left-to-right inside an Arabic sentence.

### HIS-282 What happens to the queue when the app closes

- **Parent / sub-features:** parent HIS-280, children HIS-282.1 to HIS-282.2
- **What it does:** States that the queue survives a close, a crash and an update, and what is lost when it cannot.
- **Rules and edge cases:**
  1. The queue is stored on disk and survives a normal close, a crash and an app update.
  2. A queued change is replayed in order per object, so two edits to one page never apply out of order.
  3. A change whose base version no longer exists on the server becomes a conflict row rather than being dropped (HIS-260).
  4. A queue item for an object deleted locally is dropped and the row says so.
  5. An update that changes the queue's format migrates it in one step and keeps the items (HIS-133).
  6. A queue that cannot be read after an update is kept as a file and reported once, never silently discarded.
  7. A test asserts order per object across a restart and that a failed format migration keeps the file.
- **Data:** local queue file with a format version; no server columns.
- **API and events:** local only.
- **UI:** a line on the sync surface stating the queue survives a restart.
- **Repo placement:** `packages/core/src/sync/queue-store.ts` (new), `packages/db/src/sync.ts`.
- **Dependencies:** HIS-280, HIS-034, HIS-133, HIS-260.
- **Acceptance:**
  - [ ] The queue survives a restart.
  - [ ] Replay is in order per object.
  - [ ] A missing base version becomes a conflict row.
  - [ ] An unreadable queue is kept and reported.
- **Test plan:** restart tests with a seeded queue; an order test; a format-migration test.
- **Sources:** none external.
- **Baseline:** [~] Half built. The stored shape carries a format version (2, after 1) and `readStoredQueue` reads both: a version 1 payload keeps its items with the fields it never had left absent, a payload from a newer build is still refused with its raw text, and `offline-queue-v2.test.ts` asserts the migration keeps the items and that an unreadable payload is never replaced by an empty queue. `sync-state.ts` keeps an unreadable payload aside under its own key and reports it (`sync-quarantine.test.ts`). Missing: rule 3 (a missing base version becomes a conflict row), rule 4 (a queue item for an object deleted locally is dropped and says so), and rule 7's order-per-object-across-a-restart test. `nextSendBatch` still takes one change per page in seq order, and no test runs it across a restart.
- **Arabic and RTL:** The survival line is one Arabic-ready sentence.

### HIS-283 Discarding a queued change

- **Parent / sub-features:** parent HIS-280, children HIS-283.1 to HIS-283.2
- **What it does:** Lets a learner discard one queued change after seeing exactly what will be lost, without touching anything else.
- **Rules and edge cases:**
  1. Discarding asks once and names the object and the change kind.
  2. The confirmation states whether the change can be recovered: an edit keeps its text in the recovery snapshot (HIS-070), a delete does not.
  3. A discard removes one row and its local draft, and leaves later rows for the same object in place.
  4. A discard of a create removes the local object only if nothing else references it.
  5. A discarded change is recorded in the deletion log with kind `discarded-change` (HIS-073).
  6. A bulk discard is not offered, because each change has its own consequence.
  7. A test asserts one row removed and that a create with references is kept.
- **Data:** local queue plus the deletion log entry; no server columns.
- **API and events:** local action; event `sync.discarded` for the log.
- **UI:** discard action inside the row with the consequence sentence in the confirmation.
- **Repo placement:** `packages/core/src/sync/queue-discard.ts` (new); component `apps/web/src/components/settings/SyncQueue.tsx`.
- **Dependencies:** HIS-280, HIS-070, HIS-073.
- **Acceptance:**
  - [ ] The confirmation names object and kind.
  - [ ] The consequence states recoverability.
  - [ ] Only one row is removed.
  - [ ] A create with references is kept.
- **Test plan:** unit tests per change kind; a reference test; a confirmation copy test.
- **Sources:** none external.
- **Baseline:** [~] The row-level mechanics exist and now have a face: `discardOne(q, seq)` removes exactly one row from the pending or the refused list, later rows for the same object stay queued, and `discardQueuedRow` is wired to the row's discard button. What is still missing is everything this entry is really about: no confirmation that names the object and the kind, no statement of whether the change can be recovered, no deletion-log entry with kind `discarded-change`, and no bulk-discard refusal beyond the fact that only one row's button exists.
- **Arabic and RTL:** The consequence sentence is Arabic-ready; the object name keeps its own direction.

### HIS-284 The queue after a sign-out

- **Parent / sub-features:** parent HIS-280, children HIS-284.1 to HIS-284.2
- **What it does:** States what happens to queued work when a member signs out, and prevents another account on the same device from seeing or sending it.
- **Rules and edge cases:**
  1. Signing out keeps the queue for that account and hides it from any other account on the device.
  2. Signing in again replays that account's queue in order.
  3. A queue item from an account that is no longer signed in is never sent by another account, even on the same device.
  4. Signing out with unsent items asks once and states the count.
  5. Removing the account from the device deletes its queue after the same confirmation.
  6. A device-level clear removes every account's queue and states each account's count first.
  7. A test asserts one account's queue is invisible and unsendable from another account.
- **Data:** queue rows carry the account id; no server columns.
- **API and events:** local only.
- **UI:** sign-out confirmation with the unsent count; queue section per signed-in account.
- **Repo placement:** `packages/core/src/sync/queue-store.ts`, sign-out path in `apps/web/src/components/`.
- **Dependencies:** HIS-280, HIS-282, HIS-032.
- **Acceptance:**
  - [ ] Another account cannot see or send the queue.
  - [ ] Sign-out with unsent items asks once with the count.
  - [ ] Re-sign-in replays in order.
  - [ ] A device clear states each account's count.
- **Test plan:** two-account tests on one store; a sign-out confirmation test; a replay-order test.
- **Sources:** none external.
- **Baseline:** [ ] The queue is not scoped to an account: `QueuedChange` carries seq, pageId, body and bytes only, and `sync-state.ts` holds one queue under one localStorage key, so every account on the device reads the same blob. `clearDataWarning` states an unsent count before site data is cleared, but it counts that whole blob, not one account's part of it.
- **Arabic and RTL:** Counts use Western digits with Arabic plural forms; the confirmation is one translatable sentence.

### HIS-285 A queue that reports itself

- **Parent / sub-features:** parent HIS-280, children HIS-285.1 to HIS-285.2
- **What it does:** Produces one small diagnostic block a learner can copy when sync is stuck, with no content and no identifiers beyond what a report needs.
- **Rules and edge cases:**
  1. The block holds queue length, states by kind, the last five error codes, the app version, the platform and the queue format version.
  2. The block holds no note text, no file names, no member names and no server address.
  3. Copying the block is one action and requires no sign-in.
  4. The block is capped at 2,000 characters so it fits in a message field.
  5. A block is generated on demand and never uploaded automatically.
  6. A test asserts no content or name appears in the block for a queue seeded with real text.
- **Data:** generated from the local queue; nothing stored.
- **API and events:** none.
- **UI:** copy diagnostic action on the sync settings screen.
- **Repo placement:** `packages/core/src/sync/diagnostics.ts` (new); component `apps/web/src/components/settings/SyncQueue.tsx`.
- **Dependencies:** HIS-280, HIS-281, HIS-175.
- **Acceptance:**
  - [ ] The block holds counts, codes and versions only.
  - [ ] No content, names or addresses appear.
  - [ ] The block stays under 2,000 characters.
  - [ ] Nothing is uploaded automatically.
- **Test plan:** a seeded-queue test asserting the absence of content; a length test; a manual copy check.
- **Sources:** none external.
- **Baseline:** [~] A sync diagnostic block exists: `getSyncDiagnostics` (`packages/db/src/sync-status.ts:356`) returns provider, encryption state, key version, revision, last sync time, the status view, computed pending changes, the last push with payload size and per-table counts, the last merge report, and totals of reports, failures and conflicts. It is served from `apps/web/src/server/handlers/sync/route.ts` and shown by `apps/web/src/components/SyncDiagnosticsPanel.tsx`, which can copy and download it. [ ] Missing: anything about the queue itself, which is what this entry is for. The queue module offers a count and a size warning (`pendingCount`, `queueWarning`) that the block does not read, and there is no per-item state, no stuck-item reason and no queue block in the report.
- **Arabic and RTL:** The block is English keys and values by design, since it is pasted into a report; the surrounding button label is Arabic-ready.
