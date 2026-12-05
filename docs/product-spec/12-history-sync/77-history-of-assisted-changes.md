# 12.77 History of assisted changes

Repo facts checked at commit 37105ab against HIS-017 and COL-107. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. The flag holds no prompt text.

### HIS-830 AI authorship mark in history

- **Parent / sub-features:** parent HIS-017, children HIS-830.1 to HIS-830.2
- **What it does:** Shows which changes came from an accepted assistant suggestion.
- **Rules and edge cases:**
  1. An accepted suggestion records the member as actor and a flag assisted.
  2. The flag holds the action type: rewrite, grammar, generate or chat edit.
  3. The flag holds no prompt text.
  4. A member can hide the flag in their own view.
  5. The flag stays after merge with other edits.
  6. A test asserts that no prompt text is stored.
- **Data:** assisted flag and type on history entries; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** none.
- **UI:** a small mark on the row.
- **Repo placement:** `packages/core/src/history/assisted.ts` (new)
- **Dependencies:** HIS-017, COL-107
- **Acceptance:**
  - [ ] Flag stored.
  - [ ] No prompt.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] HIS-017 covers undo of an assistant edit; no mark exists.
- **Arabic and RTL:** The mark label is translated.

### HIS-831 Filter assisted changes

- **Parent / sub-features:** parent HIS-830, children HIS-831.1 to HIS-831.2
- **What it does:** Finds assisted edits.
- **Rules and edge cases:**
  1. A filter shows only assisted changes.
  2. Filter by action type is available.
  3. Counts show per type.
  4. The filter respects page access.
  5. Results page at 50 rows.
  6. A test asserts that access is respected.
- **Data:** none.
- **API and events:** query parameter `assisted=1`.
- **UI:** a filter chip.
- **Repo placement:** `packages/core/src/history/assisted-filter.ts` (new)
- **Dependencies:** HIS-830
- **Acceptance:**
  - [ ] Filter works.
  - [ ] Access respected.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No filter exists.
- **Arabic and RTL:** Chip order flips in RTL.

### HIS-832 Undo all assisted changes

- **Parent / sub-features:** parent HIS-830, children HIS-832.1 to HIS-832.2
- **What it does:** Reverses a run of assisted edits.
- **Rules and edge cases:**
  1. A member can undo their own assisted changes on a page in one action.
  2. Changes edited by others afterward are skipped and listed.
  3. The action is one new history entry.
  4. A preview shows counts first.
  5. Others' assisted changes are not touched.
  6. A test asserts that others' changes are not touched.
- **Data:** none.
- **API and events:** `POST /api/history/assisted/undo`.
- **UI:** an undo action.
- **Repo placement:** `packages/core/src/history/assisted-undo.ts` (new)
- **Dependencies:** HIS-830, HIS-017
- **Acceptance:**
  - [ ] Own only.
  - [ ] Skips listed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] HIS-017 undoes one edit; no bulk undo.
- **Arabic and RTL:** None.

### HIS-833 Assisted flag in exports

- **Parent / sub-features:** parent HIS-830, children HIS-833.1 to HIS-833.2
- **What it does:** States how the flag leaves the app.
- **Rules and edge cases:**
  1. History exports include the flag and type, not content of prompts.
  2. Page exports do not include the flag.
  3. A teacher export for graded work includes the flag.
  4. The flag is included in audit exports.
  5. A member sees what an export includes before sending.
  6. A test asserts that page exports omit the flag.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/assisted-export.ts` (new)
- **Dependencies:** HIS-830
- **Acceptance:**
  - [ ] Scopes right.
  - [ ] Note shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No export rule exists.
- **Arabic and RTL:** Note text is translated.

### HIS-834 Assisted flag sync

- **Parent / sub-features:** parent HIS-830, children HIS-834.1 to HIS-834.2
- **What it does:** States how the flag moves.
- **Rules and edge cases:**
  1. The flag syncs with its entry.
  2. Devices on an old format drop the flag and keep the edit.
  3. The dropped flag is restored from the server on update.
  4. A flag cannot be added later to an unflagged entry.
  5. A flag cannot be removed by the member.
  6. A test asserts that flags cannot be added later.
- **Data:** none.
- **API and events:** flag in the sync batch.
- **UI:** none.
- **Repo placement:** `packages/core/src/history/assisted-sync.ts` (new)
- **Dependencies:** HIS-830
- **Acceptance:**
  - [ ] Syncs.
  - [ ] Immutable.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No flag sync exists.
- **Arabic and RTL:** None.

### HIS-835 Assisted flag and young mode

- **Parent / sub-features:** parent HIS-830, children HIS-835.1 to HIS-835.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. Teachers see the flag on young members' work.
  2. Young members see their own flag.
  3. The flag cannot be hidden by young members.
  4. Graded pages show the flag to the teacher by default.
  5. The flag is never shown to other students.
  6. A test asserts that other students cannot see it.
- **Data:** none.
- **API and events:** none.
- **UI:** a teacher view.
- **Repo placement:** `packages/core/src/history/assisted-young.ts` (new)
- **Dependencies:** HIS-830
- **Acceptance:**
  - [ ] Teacher sees.
  - [ ] Peers do not.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No young flag rule exists.
- **Arabic and RTL:** Labels are translated.
