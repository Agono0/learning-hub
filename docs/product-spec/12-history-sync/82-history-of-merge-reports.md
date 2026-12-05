# 12.82 History of merge reports

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/db/src/sync.ts (MergeResult, mergeBackup, ValidationError). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The report holds numbers, never row content.

### HIS-880 Merge counters shown after a sync

- **Parent / sub-features:** parent HIS-001, children HIS-880.1 to HIS-880.2
- **What it does:** Shows the five numbers mergeBackup returns.
- **Rules and edge cases:**
  1. The result holds tablesProcessed, inserted, updated, tombstoned and rescheduledCards.
  2. The report shows all five with plain labels.
  3. A zero is shown as 0, not hidden.
  4. The report appears once after each merge.
  5. It holds no row content.
  6. A test asserts that all five numbers appear.
- **Data:** none.
- **API and events:** none; result of `mergeBackup` in packages/db/src/sync.ts.
- **UI:** a merge report card.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-001
- **Acceptance:**
  - [ ] Five numbers.
  - [ ] No content.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] mergeBackup returns MergeResult; no report is shown.
- **Arabic and RTL:** Numbers follow the locale digits.

### HIS-881 Invalid backup message

- **Parent / sub-features:** parent HIS-880, children HIS-881.1 to HIS-881.2
- **What it does:** Shows why a file was refused.
- **Rules and edge cases:**
  1. A file that fails backupFileSchema throws ValidationError with the path of the first issue.
  2. The message reads: invalid backup file at the path, then the reason.
  3. Only the first issue is shown.
  4. The path is shown as dot separated keys, or ? when empty.
  5. Nothing is merged when the file is invalid.
  6. A test asserts that an invalid file merges nothing.
- **Data:** none.
- **API and events:** error `ValidationError`.
- **UI:** an error card.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-880
- **Acceptance:**
  - [ ] First issue only.
  - [ ] No partial merge.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] mergeBackup throws this error; the UI shows no friendly card.
- **Arabic and RTL:** The path stays in Latin keys.

### HIS-882 Unknown table message

- **Parent / sub-features:** parent HIS-880, children HIS-882.1 to HIS-882.2
- **What it does:** Shows why a file with unknown tables is refused.
- **Rules and edge cases:**
  1. A file with a table not in KNOWN_TABLES throws ValidationError listing every unknown table name.
  2. The list is joined with commas.
  3. Nothing is merged.
  4. The card says the file may come from a newer app and suggests updating.
  5. The suggestion appears only for unknown tables, not for other errors.
  6. A test asserts that all unknown names are listed.
- **Data:** none.
- **API and events:** error `ValidationError`.
- **UI:** an error card.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-880
- **Acceptance:**
  - [ ] All names listed.
  - [ ] Update hint shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] mergeBackup throws this error; no hint exists.
- **Arabic and RTL:** Names stay in Latin.

### HIS-883 Tombstoned count wording

- **Parent / sub-features:** parent HIS-880, children HIS-883.1 to HIS-883.2
- **What it does:** Explains what tombstoned means.
- **Rules and edge cases:**
  1. Tombstoned counts rows removed because the other side deleted them more recently.
  2. The card says removed here, not tombstoned.
  3. A count over 0 shows a link to the removed rows list.
  4. The list is capped at 100 rows (proposal).
  5. The link is hidden when the count is 0.
  6. A test asserts that the link is hidden at 0.
- **Data:** none.
- **API and events:** none.
- **UI:** a removed rows link.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-880
- **Acceptance:**
  - [ ] Wording right.
  - [ ] Link rule holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] The count exists; no wording or list exists.
- **Arabic and RTL:** Wording is translated.

### HIS-884 Rescheduled cards count

- **Parent / sub-features:** parent HIS-880, children HIS-884.1 to HIS-884.2
- **What it does:** Explains the card count.
- **Rules and edge cases:**
  1. rescheduledCards counts cards whose review history was replayed and whose schedule was updated.
  2. The card says schedules updated.
  3. The count is the number of update statements that changed a row.
  4. A card whose replay gave no patch is not counted.
  5. The report links to the cards by count only, not by name.
  6. A test asserts that cards without a patch are not counted.
- **Data:** none.
- **API and events:** none.
- **UI:** a schedules updated line.
- **Repo placement:** `packages/db/src/sync.ts`
- **Dependencies:** HIS-880
- **Acceptance:**
  - [ ] Count rule holds.
  - [ ] No names.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] mergeBackup replays history and counts changed cards; no UI.
- **Arabic and RTL:** Numbers follow the locale digits.

### HIS-885 Merge report log

- **Parent / sub-features:** parent HIS-880, children HIS-885.1 to HIS-885.2
- **What it does:** Keeps past reports.
- **Rules and edge cases:**
  1. The last 20 reports are kept per device (proposal).
  2. A report holds time, the five numbers and the source device name.
  3. Reports are local and never synced.
  4. Clearing the log is one action.
  5. A failed merge is logged with its error text only.
  6. A test asserts that reports are not synced.
- **Data:** report rows, local only; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a log list.
- **Repo placement:** `packages/db/src/merge-log.ts` (new)
- **Dependencies:** HIS-880
- **Acceptance:**
  - [ ] Cap holds.
  - [ ] Local only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No merge log exists.
- **Arabic and RTL:** Times use the locale calendar.
