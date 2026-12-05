# 12.63 Tombstones and their lifetime

**Status:** reachable - `packages/db/src/schema.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` (`mergeBackup`) and `packages/db/src/schema.ts`. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A deletion must be remembered long enough that a device returning from offline does not bring the item back.

### HIS-690 What a tombstone is

- **Parent / sub-features:** parent HIS-000, children HIS-690.1 to HIS-690.2
- **What it does:** A small record that an item was deleted.
- **Rules and edge cases:**
  1. A tombstone holds item id, type, time and actor id.
  2. It holds no content.
  3. A tombstone wins over an older edit of the same item.
  4. A newer edit after the tombstone creates a conflict kept for the member (HIS-040), not a silent revival.
  5. Restore from trash removes the tombstone and writes a restore event.
  6. A test asserts that older edits lose.
- **Data:** tombstone rows; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** sync path.
- **UI:** none.
- **Repo placement:** `packages/core/src/sync/tombstone.ts` (new).
- **Dependencies:** HIS-034, HIS-040
- **Acceptance:**
  - [ ] No content.
  - [ ] Older edits lose.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Deleted state exists in the app; a tombstone record is not stated.
- **Arabic and RTL:** None.

### HIS-691 How long they are kept

- **Parent / sub-features:** parent HIS-690, children HIS-691.1 to HIS-691.2
- **What it does:** States the lifetime.
- **Rules and edge cases:**
  1. A tombstone is kept at least as long as the longest offline period the app supports, 90 days (proposal).
  2. A device offline longer than that is told to resync from scratch (HIS-232).
  3. Expired tombstones are removed on sync.
  4. Removal never touches live items.
  5. The period is declared once in the limits list (COL-240).
  6. A test asserts that a long-offline device resyncs.
- **Data:** none.
- **API and events:** none.
- **UI:** a resync prompt.
- **Repo placement:** `packages/core/src/sync/tombstone-life.ts` (new).
- **Dependencies:** HIS-690, HIS-232, COL-240
- **Acceptance:**
  - [ ] 90 days.
  - [ ] Resync prompt.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No tombstone lifetime exists.
- **Arabic and RTL:** The prompt is Arabic-ready.

### HIS-692 Tombstones and trash

- **Parent / sub-features:** parent HIS-690, children HIS-692.1 to HIS-692.2
- **What it does:** States the link with trash.
- **Rules and edge cases:**
  1. An item in trash has a tombstone-like deleted mark with a restore path.
  2. Emptying trash turns it into a tombstone with no content.
  3. The trash period and tombstone period are separate numbers.
  4. Restore after emptying is impossible and the message says so.
  5. The content is removed from the server at emptying.
  6. A test asserts that content is removed.
- **Data:** none.
- **API and events:** none.
- **UI:** a message on restore.
- **Repo placement:** `packages/core/src/sync/tombstone-trash.ts` (new).
- **Dependencies:** HIS-690, HIS-194
- **Acceptance:**
  - [ ] Content removed at emptying.
  - [ ] Message is clear.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No tombstone and trash rule exists.
- **Arabic and RTL:** The message is Arabic-ready.

### HIS-693 Tombstones in backups

- **Parent / sub-features:** parent HIS-690, children HIS-693.1 to HIS-693.2
- **What it does:** States restore from older backups.
- **Rules and edge cases:**
  1. Restoring a backup older than a deletion does not bring the item back if its tombstone is still kept.
  2. The summary counts items skipped because of tombstones.
  3. The member can choose to restore skipped items as new items.
  4. Past the tombstone period the item returns as new.
  5. The choice is recorded.
  6. A test asserts the skip and the new item option.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary and a choice.
- **Repo placement:** `packages/core/src/restore/tombstone.ts` (new).
- **Dependencies:** HIS-690, HIS-050
- **Acceptance:**
  - [ ] Skip counted.
  - [ ] Choice offered.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No such restore rule exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-694 Size and cost

- **Parent / sub-features:** parent HIS-690, children HIS-694.1 to HIS-694.2
- **What it does:** States storage limits.
- **Rules and edge cases:**
  1. A tombstone is at most 200 bytes (proposal).
  2. A workspace holds at most 1,000,000 tombstones (proposal) and oldest are removed first beyond that.
  3. Counts are shown to owners in storage use (HIS-270).
  4. A burst of deletions is merged into a range tombstone for one parent.
  5. A range tombstone lists ids, not content.
  6. A test asserts the range merge.
- **Data:** range tombstones.
- **API and events:** none.
- **UI:** a storage line.
- **Repo placement:** `packages/core/src/sync/tombstone-size.ts` (new).
- **Dependencies:** HIS-690, HIS-270
- **Acceptance:**
  - [ ] Bounded size.
  - [ ] Range merge.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No tombstone size rule exists.
- **Arabic and RTL:** Numbers use Western digits.

### HIS-695 Seeing and testing tombstones

- **Parent / sub-features:** parent HIS-690, children HIS-695.1 to HIS-695.2
- **What it does:** States tests.
- **Rules and edge cases:**
  1. The test plan includes a device offline for 89 days that edits a deleted item.
  2. It includes one offline for 91 days.
  3. The 89-day device gets a conflict; the 91-day device gets a resync prompt.
  4. Fixtures use small data.
  5. Results are listed in the sync debug log (HIS-590).
  6. A test asserts both devices.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `tests/sync/tombstone.test.ts` (new).
- **Dependencies:** HIS-690, HIS-590
- **Acceptance:**
  - [ ] Both cases covered.
  - [ ] Debug log lists outcome.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No tombstone tests exist.
- **Arabic and RTL:** None.
