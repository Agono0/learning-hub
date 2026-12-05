# 12.65 History of cloze cards and code blocks

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` and HIS-500 to HIS-505 (card edits). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-950 parts and COL-960 code are recorded, synced and restored.

### HIS-710 Part history

- **Parent / sub-features:** parent HIS-000, children HIS-710.1 to HIS-710.2
- **What it does:** States the record of cloze parts.
- **Rules and edge cases:**
  1. Add, remove and mask moves are recorded as card edit rows (HIS-500).
  2. Rows keep the part id and no schedule data.
  3. Editors see them in the card history.
  4. Kept as long as card edit rows are kept.
  5. A removed part is shown as removed with its id.
  6. A test asserts that no schedule data is in the rows.
- **Data:** none beyond card edit rows.
- **API and events:** none.
- **UI:** a history entry.
- **Repo placement:** `packages/core/src/history/parts.ts` (new).
- **Dependencies:** COL-950, HIS-500
- **Acceptance:**
  - [ ] Part events recorded.
  - [ ] No schedules in rows.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No part history exists.
- **Arabic and RTL:** None.

### HIS-711 Schedules for parts on sync

- **Parent / sub-features:** parent HIS-710, children HIS-711.1 to HIS-711.2
- **What it does:** States per part sync.
- **Rules and edge cases:**
  1. Schedules sync per member, card and part id.
  2. Reviews of a removed part are dropped on sync and counted (HIS-531).
  3. Reviews offline apply to part ids that survive.
  4. A review for a new part from another member's edit starts the schedule.
  5. Totals are recomputed from review lists (HIS-534).
  6. A test asserts the drop count.
- **Data:** part id on review rows.
- **API and events:** sync path.
- **UI:** a count line.
- **Repo placement:** `packages/core/src/sync/parts.ts` (new).
- **Dependencies:** COL-952, HIS-531, HIS-534
- **Acceptance:**
  - [ ] Part ids key reviews.
  - [ ] Drops counted.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No part sync exists.
- **Arabic and RTL:** The line is Arabic-ready.

### HIS-712 Mask history and image swaps

- **Parent / sub-features:** parent HIS-710, children HIS-712.1 to HIS-712.2
- **What it does:** States image changes.
- **Rules and edge cases:**
  1. Replacing an image is recorded with old and new blob ids.
  2. Masks are kept as they were and flagged to check.
  3. A restore of an old image restores masks as they were then.
  4. Blobs are shared by hash, so no copy is made (HIS-580).
  5. The trash rule for blobs applies (HIS-581).
  6. A test asserts that masks restore with the image.
- **Data:** none.
- **API and events:** none.
- **UI:** a check flag.
- **Repo placement:** `packages/core/src/history/masks.ts` (new).
- **Dependencies:** COL-953, HIS-580
- **Acceptance:**
  - [ ] Swaps recorded.
  - [ ] Masks restore.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No mask history exists.
- **Arabic and RTL:** The flag is Arabic-ready.

### HIS-713 Code block history

- **Parent / sub-features:** parent HIS-710, children HIS-713.1 to HIS-713.2
- **What it does:** States the record of code edits.
- **Rules and edge cases:**
  1. Edits are recorded as block versions at commit points, not keystrokes.
  2. A commit point is a pause of 10 seconds or leaving the block (proposal).
  3. Editors see a diff between versions.
  4. The diff is by line.
  5. Kept per the block history rule (HIS-021).
  6. A test asserts the 10-second commit point.
- **Data:** none beyond block versions.
- **API and events:** none.
- **UI:** a diff view.
- **Repo placement:** `packages/core/src/history/code.ts` (new).
- **Dependencies:** COL-960, HIS-021
- **Acceptance:**
  - [ ] Commit points.
  - [ ] Line diff.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No code history exists.
- **Arabic and RTL:** The diff stays left to right.

### HIS-714 Offline code edits

- **Parent / sub-features:** parent HIS-710, children HIS-714.1 to HIS-714.2
- **What it does:** States device merge.
- **Rules and edge cases:**
  1. Character merge applies as for page text on sync.
  2. A block deleted meanwhile keeps the offline text in history and tells the member.
  3. Two long offline edits of one line keep both in order of server time with a conflict mark.
  4. A paste larger than the cap is refused at sync and kept as text for the member to copy.
  5. Counts appear in the sync summary (HIS-535).
  6. A test asserts the copy option for refused text.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a conflict mark.
- **Repo placement:** `packages/core/src/sync/code.ts` (new).
- **Dependencies:** COL-960, HIS-034, HIS-535
- **Acceptance:**
  - [ ] Merge works.
  - [ ] Refused text can be copied.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Backup merge exists in `packages/db/src/sync.ts`; code merge is not stated.
- **Arabic and RTL:** The mark is direction neutral.

### HIS-715 Export and audit

- **Parent / sub-features:** parent HIS-710, children HIS-715.1 to HIS-715.2
- **What it does:** States what appears.
- **Rules and edge cases:**
  1. Exports carry parts as markers and code as fenced text.
  2. History export lists commit points with counts.
  3. The audit shows counts of part removals that dropped schedules.
  4. No audit row carries code or card text.
  5. Exports state what was left out.
  6. A test asserts that the audit has no card text.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/cloze-export.ts` (new).
- **Dependencies:** HIS-710, HIS-414
- **Acceptance:**
  - [ ] Markers in exports.
  - [ ] Audit has counts only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No such export exists.
- **Arabic and RTL:** The note is Arabic-ready.
