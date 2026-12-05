# 12.69 History sync outbox

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The outbox holds changes made offline until the server accepts them.

### HIS-750 History of the sync outbox

- **Parent / sub-features:** parent HIS-001, children HIS-750.1 to HIS-750.2
- **What it does:** Shows a member the changes waiting to leave the device.
- **Rules and edge cases:**
  1. The outbox lists queued changes with type, item and time.
  2. It shows at most 200 rows per view, then a count.
  3. Rows are read only.
  4. Rows disappear when acknowledged by the server.
  5. The list works offline.
  6. A test asserts that acknowledged rows disappear.
- **Data:** local outbox table; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** an outbox list in settings.
- **Repo placement:** `packages/db/src/outbox.ts` (new)
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] List shows.
  - [ ] Ack clears.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No outbox view exists; packages/db/src/sync.ts has mergeBackup only.
- **Arabic and RTL:** Item titles keep their direction.

### HIS-751 Outbox retry rules

- **Parent / sub-features:** parent HIS-750, children HIS-751.1 to HIS-751.2
- **What it does:** States retry timing.
- **Rules and edge cases:**
  1. A failed send retries after 5 seconds, then doubles up to 5 minutes (proposal).
  2. Retry stops on a permanent error such as forbidden.
  3. A stopped row shows its error.
  4. The member can retry a stopped row by hand.
  5. Jitter of up to 20 percent is added (proposal).
  6. A test asserts the doubling cap.
- **Data:** none.
- **API and events:** error codes `outbox_forbidden`, `outbox_invalid`.
- **UI:** a retry action.
- **Repo placement:** `packages/db/src/outbox-retry.ts` (new)
- **Dependencies:** HIS-750
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Manual retry works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No retry policy exists.
- **Arabic and RTL:** Error text is translated.

### HIS-752 Outbox ordering

- **Parent / sub-features:** parent HIS-750, children HIS-752.1 to HIS-752.2
- **What it does:** Keeps changes in order.
- **Rules and edge cases:**
  1. Changes to one item send in the order they were made.
  2. Changes to different items may send in parallel, at most 4 at once (proposal).
  3. A failed change blocks later changes to the same item only.
  4. A delete queued after an edit sends after it.
  5. Ordering uses a local counter, not the clock.
  6. A test asserts same item order.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/outbox-order.ts` (new)
- **Dependencies:** HIS-750
- **Acceptance:**
  - [ ] Same item order.
  - [ ] Parallel cap holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No ordering rule exists.
- **Arabic and RTL:** None.

### HIS-753 Outbox size and compaction

- **Parent / sub-features:** parent HIS-750, children HIS-753.1 to HIS-753.2
- **What it does:** Merges queued edits to save space.
- **Rules and edge cases:**
  1. Many edits to one text field compact into one.
  2. A create followed by a delete cancels both.
  3. Compaction never crosses a failed row.
  4. The outbox holds at most 50 MB (proposal).
  5. Over the limit new edits stay local and show a warning.
  6. A test asserts create plus delete cancels.
- **Data:** none.
- **API and events:** none.
- **UI:** a size warning.
- **Repo placement:** `packages/db/src/outbox-compact.ts` (new)
- **Dependencies:** HIS-750
- **Acceptance:**
  - [ ] Compaction correct.
  - [ ] Warning shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No compaction exists.
- **Arabic and RTL:** Sizes use locale digits.

### HIS-754 Outbox on sign out

- **Parent / sub-features:** parent HIS-750, children HIS-754.1 to HIS-754.2
- **What it does:** States what happens to unsent changes.
- **Rules and edge cases:**
  1. Sign out with queued changes asks to send, keep or discard.
  2. Keep stores them for the next sign in of the same account.
  3. Another account never sees them.
  4. Discard needs a second confirmation.
  5. Discard is logged locally with a count.
  6. A test asserts that another account cannot see rows.
- **Data:** none.
- **API and events:** none.
- **UI:** a confirm dialog.
- **Repo placement:** `packages/db/src/outbox-signout.ts` (new)
- **Dependencies:** HIS-750
- **Acceptance:**
  - [ ] Keep works.
  - [ ] Account isolation holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No sign out rule exists.
- **Arabic and RTL:** Dialog text is translated.

### HIS-755 Outbox and mixed versions

- **Parent / sub-features:** parent HIS-750, children HIS-755.1 to HIS-755.2
- **What it does:** States how old rows replay after an app update.
- **Rules and edge cases:**
  1. Each row carries a format number.
  2. A newer app replays old rows through a small upgrade step.
  3. A row it cannot upgrade is parked and listed.
  4. Parked rows are never dropped.
  5. An older app ignores rows of a newer format and tells the member.
  6. A test asserts that parked rows are kept.
- **Data:** format column; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a parked list.
- **Repo placement:** `packages/db/src/outbox-upgrade.ts` (new)
- **Dependencies:** HIS-750
- **Acceptance:**
  - [ ] Upgrade works.
  - [ ] Parked kept.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No format number exists.
- **Arabic and RTL:** None.
