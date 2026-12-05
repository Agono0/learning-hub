# 12.60 Sync wake-ups and the app lifecycle

**Status:** reachable - `apps/web/public/sw.js` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `apps/web/public/sw.js`, `packages/db/src/sync.ts` and HIS-039 (sync on metered connections). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States when sync runs as the app starts, pauses and returns.

### HIS-660 Sync on start

- **Parent / sub-features:** parent HIS-000, children HIS-660.1 to HIS-660.2
- **What it does:** States what runs when the app opens.
- **Rules and edge cases:**
  1. On open the app reads local data first and shows it before any network call.
  2. A sync starts within 2 seconds of open when online (proposal).
  3. Sync status shows as a small mark, not a blocking screen (HIS-033).
  4. A sync that is already running is not started twice.
  5. Opening with no session syncs nothing.
  6. A test asserts that local data shows first.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a status mark.
- **Repo placement:** `packages/core/src/sync/on-start.ts` (new).
- **Dependencies:** HIS-033, HIS-034
- **Acceptance:**
  - [ ] Local first.
  - [ ] No duplicate run.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No start rule is stated.
- **Arabic and RTL:** The mark is direction neutral.

### HIS-661 Sync on return

- **Parent / sub-features:** parent HIS-660, children HIS-661.1 to HIS-661.2
- **What it does:** States what runs when the app comes back.
- **Rules and edge cases:**
  1. Returning after 30 seconds or more starts a sync (proposal).
  2. Returning sooner does nothing.
  3. A sync in flight when the app was paused is resumed from its last confirmed batch.
  4. Pending local changes go first.
  5. A return while offline queues one sync for when the network returns.
  6. A test asserts the 30-second rule.
- **Data:** none.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/on-return.ts` (new).
- **Dependencies:** HIS-660
- **Acceptance:**
  - [ ] 30 second rule.
  - [ ] Resume from last batch.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No return rule exists.
- **Arabic and RTL:** None.

### HIS-662 Sync on a schedule

- **Parent / sub-features:** parent HIS-660, children HIS-662.1 to HIS-662.2
- **What it does:** States periodic sync.
- **Rules and edge cases:**
  1. While the app is open a sync runs every 5 minutes at most (proposal).
  2. While in a live room, content syncs through the room and the periodic run is skipped for that page.
  3. Metered networks follow HIS-039.
  4. Periodic runs back off to 15 minutes after 3 failures (proposal).
  5. A manual sync resets the backoff.
  6. A test asserts the backoff.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a sync now action.
- **Repo placement:** `packages/core/src/sync/schedule.ts` (new).
- **Dependencies:** HIS-660, HIS-039
- **Acceptance:**
  - [ ] Interval and backoff.
  - [ ] Manual resets.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Metered rules exist in HIS-039; the schedule is not stated.
- **Arabic and RTL:** None.

### HIS-663 The service worker

- **Parent / sub-features:** parent HIS-660, children HIS-663.1 to HIS-663.2
- **What it does:** States what the worker may do.
- **Rules and edge cases:**
  1. The worker caches app files and offline pages only (HIS-100).
  2. It never holds member content in a cache without the content rules applying.
  3. A new worker version waits until the app is idle, then asks the member to reload.
  4. A reload prompt never appears during an edit in progress.
  5. A failed update keeps the old worker.
  6. A test asserts that the prompt is deferred during an edit.
- **Data:** none.
- **API and events:** none.
- **UI:** a reload prompt.
- **Repo placement:** `apps/web/public/sw.js`.
- **Dependencies:** HIS-100
- **Acceptance:**
  - [ ] Content rules hold.
  - [ ] Prompt deferred while editing.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] `apps/web/public/sw.js` exists; the update prompt rule is not stated.
- **Arabic and RTL:** The prompt is Arabic-ready.

### HIS-664 Sign out and sync

- **Parent / sub-features:** parent HIS-660, children HIS-664.1 to HIS-664.2
- **What it does:** States the order at sign out.
- **Rules and edge cases:**
  1. Sign out tries one final sync of pending changes.
  2. If it fails the member is told how many changes remain and can choose to keep them on the device or discard them.
  3. Kept changes stay encrypted for the same account only (HIS-048 key rules).
  4. Signing in as another account never shows them.
  5. Discard needs a confirm.
  6. A test asserts that another account never sees kept changes.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a keep or discard prompt.
- **Repo placement:** `packages/core/src/sync/sign-out.ts` (new).
- **Dependencies:** HIS-660, HIS-048
- **Acceptance:**
  - [ ] Final sync tries.
  - [ ] Other accounts never see data.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sign out sync rule exists.
- **Arabic and RTL:** The prompt is Arabic-ready.

### HIS-665 Observing lifecycle problems

- **Parent / sub-features:** parent HIS-660, children HIS-665.1 to HIS-665.2
- **What it does:** States what is logged locally.
- **Rules and edge cases:**
  1. The device log keeps the last 100 lifecycle events (proposal): start, return, pause, sync start, sync end.
  2. Rows hold time and state codes, no content.
  3. The log can be copied by the member for support.
  4. The log clears on sign out.
  5. The log is never uploaded automatically.
  6. A test asserts the 100-row cap and no content.
- **Data:** local log only.
- **API and events:** none.
- **UI:** a copy log action.
- **Repo placement:** `packages/core/src/sync/lifecycle-log.ts` (new).
- **Dependencies:** HIS-660, HIS-375
- **Acceptance:**
  - [ ] 100 rows.
  - [ ] No content.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No lifecycle log exists.
- **Arabic and RTL:** Times use Western digits.
