# 12.75 History read state sync

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against packages/db/src/sync.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Seen state is private and tiny.

### HIS-810 Read state sync

- **Parent / sub-features:** parent HIS-001, children HIS-810.1 to HIS-810.2
- **What it does:** Moves seen versions between a member's devices.
- **Rules and edge cases:**
  1. Seen state is one row per member and page with the highest seen version.
  2. Merge takes the higher version.
  3. Mark unread sets a lower version and wins by its later time.
  4. Rows are tiny and sync with the normal batch.
  5. A page without access drops its row.
  6. A test asserts that the higher version wins.
- **Data:** seen rows as in COL-1150.
- **API and events:** seen ops in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/seen-sync.ts` (new)
- **Dependencies:** HIS-001, COL-1150
- **Acceptance:**
  - [ ] Higher wins.
  - [ ] Mark unread wins by time.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No seen sync exists; packages/db/src/sync.ts has mergeBackup only.
- **Arabic and RTL:** None.

### HIS-811 Seen state after restore

- **Parent / sub-features:** parent HIS-810, children HIS-811.1 to HIS-811.2
- **What it does:** Handles history rewinds.
- **Rules and edge cases:**
  1. After a restore, versions are new, so seen state compares by version order, not time.
  2. A seen version older than the restore point still counts as seen for older blocks.
  3. Blocks changed by the restore are marked.
  4. The member's own restore does not mark.
  5. The marker note says restored.
  6. A test asserts that the member's own restore does not mark.
- **Data:** none.
- **API and events:** none.
- **UI:** a restored note.
- **Repo placement:** `packages/core/src/history/seen-restore.ts` (new)
- **Dependencies:** HIS-810
- **Acceptance:**
  - [ ] Order by version.
  - [ ] Own restore skipped.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rule exists.
- **Arabic and RTL:** Note text is translated.

### HIS-812 Seen state and pruning

- **Parent / sub-features:** parent HIS-810, children HIS-812.1 to HIS-812.2
- **What it does:** Handles pruned versions.
- **Rules and edge cases:**
  1. If the seen version was pruned, the nearest newer version is used.
  2. If none is newer the page counts as seen.
  3. Pruning never deletes seen rows.
  4. A prune log lists affected pages as a count only.
  5. The comparison view falls back to current content.
  6. A test asserts the nearest newer rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/seen-prune.ts` (new)
- **Dependencies:** HIS-810
- **Acceptance:**
  - [ ] Nearest newer used.
  - [ ] Fallback works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rule exists.
- **Arabic and RTL:** None.

### HIS-813 Seen state size

- **Parent / sub-features:** parent HIS-810, children HIS-813.1 to HIS-813.2
- **What it does:** Bounds storage.
- **Rules and edge cases:**
  1. A member holds at most 20,000 seen rows (proposal).
  2. The oldest by last open are dropped first.
  3. A dropped row means the page counts as seen.
  4. Rows are 64 bytes or less (proposal).
  5. The count shows in storage settings.
  6. A test asserts the oldest dropped first.
- **Data:** none.
- **API and events:** none.
- **UI:** a storage line.
- **Repo placement:** `packages/core/src/history/seen-size.ts` (new)
- **Dependencies:** HIS-810
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Order right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No cap exists.
- **Arabic and RTL:** Digits follow the locale.

### HIS-814 Seen state on sign out

- **Parent / sub-features:** parent HIS-810, children HIS-814.1 to HIS-814.2
- **What it does:** States local cleanup.
- **Rules and edge cases:**
  1. Sign out clears local seen rows after the outbox is empty.
  2. A kept outbox keeps its seen ops.
  3. Another account never reads these rows.
  4. Rows reload from the server on sign in.
  5. A failed reload shows all pages as seen, not unread.
  6. A test asserts the failed reload rule.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/seen-signout.ts` (new)
- **Dependencies:** HIS-810, HIS-754
- **Acceptance:**
  - [ ] Cleared.
  - [ ] Safe fallback.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No rule exists.
- **Arabic and RTL:** None.

### HIS-815 Seen state export

- **Parent / sub-features:** parent HIS-810, children HIS-815.1 to HIS-815.2
- **What it does:** States what exports hold.
- **Rules and edge cases:**
  1. Exports hold no seen state.
  2. Backups hold seen rows for the same account only.
  3. A restore of a backup merges by the higher version rule.
  4. A backup from another account is refused for seen rows.
  5. The refusal is shown once in the import report.
  6. A test asserts that other accounts' rows are refused.
- **Data:** none.
- **API and events:** none.
- **UI:** an import report line.
- **Repo placement:** `packages/core/src/history/seen-backup.ts` (new)
- **Dependencies:** HIS-810
- **Acceptance:**
  - [ ] Same account only.
  - [ ] Report line shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] mergeBackup in packages/db/src/sync.ts merges backups; it holds no seen rows.
- **Arabic and RTL:** Report text is translated.
