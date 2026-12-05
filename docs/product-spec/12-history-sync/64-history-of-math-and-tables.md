# 12.64 History of formulas and tables

**Status:** reachable - `packages/db/src/sync.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/sync.ts` and HIS-010 to HIS-019 (undo). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. States how COL-930 formulas and COL-940 tables are recorded, undone and restored.

### HIS-700 Formula history

- **Parent / sub-features:** parent HIS-000, children HIS-700.1 to HIS-700.2
- **What it does:** States the record of formula edits.
- **Rules and edge cases:**
  1. Each committed source is kept as a version of the block.
  2. Keystrokes are not recorded.
  3. Editors see old and new source side by side.
  4. Kept as long as block history is kept (HIS-021).
  5. A lost concurrent source is marked as such.
  6. A test asserts that keystrokes are not stored.
- **Data:** none beyond block history.
- **API and events:** none.
- **UI:** a version list.
- **Repo placement:** `packages/core/src/history/formula.ts` (new).
- **Dependencies:** COL-930, HIS-021
- **Acceptance:**
  - [ ] Commits only.
  - [ ] Lost sources marked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No formula history exists.
- **Arabic and RTL:** Sources display left to right.

### HIS-701 Undo in a formula

- **Parent / sub-features:** parent HIS-700, children HIS-701.1 to HIS-701.2
- **What it does:** States undo scope.
- **Rules and edge cases:**
  1. Undo inside the editor undoes typing; undo outside undoes the commit.
  2. A remote commit to the same formula ends the local undo run and shows a note (HIS-016).
  3. Undo never reverts another member's commit.
  4. Redo follows the same scopes (HIS-014).
  5. Closing the editor commits.
  6. A test asserts that remote commits end the local run.
- **Data:** none.
- **API and events:** none.
- **UI:** a note.
- **Repo placement:** `packages/core/src/history/formula-undo.ts` (new).
- **Dependencies:** HIS-700, HIS-016, HIS-014
- **Acceptance:**
  - [ ] Two undo scopes.
  - [ ] Remote commit ends run.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No formula undo rule exists.
- **Arabic and RTL:** None.

### HIS-702 Table cell history

- **Parent / sub-features:** parent HIS-700, children HIS-702.1 to HIS-702.2
- **What it does:** States the record of cell edits.
- **Rules and edge cases:**
  1. Cell edits are recorded per cell with old and new text, actor and time.
  2. A paste of many cells is one record with a count.
  3. Row and column adds and deletes are recorded as structure events.
  4. Kept per the block history rule.
  5. Restore of a cell writes a new edit.
  6. A test asserts that a paste is one record.
- **Data:** cell edit rows.
- **API and events:** none.
- **UI:** a cell history popover.
- **Repo placement:** `packages/core/src/history/table-cells.ts` (new).
- **Dependencies:** COL-940, HIS-021
- **Acceptance:**
  - [ ] Per cell record.
  - [ ] Paste is one record.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No table history exists.
- **Arabic and RTL:** Old and new text keep their direction.

### HIS-703 Restoring a table

- **Parent / sub-features:** parent HIS-700, children HIS-703.1 to HIS-703.2
- **What it does:** States restore.
- **Rules and edge cases:**
  1. Restoring an older table version restores row and column ids so later edits still align.
  2. Rows added since are kept at the end and marked.
  3. Columns deleted since are restored empty and marked.
  4. The summary states counts.
  5. Restore is one undo step.
  6. A test asserts that ids are restored.
- **Data:** none.
- **API and events:** restore path.
- **UI:** a summary line.
- **Repo placement:** `packages/core/src/restore/table.ts` (new).
- **Dependencies:** COL-940, HIS-345
- **Acceptance:**
  - [ ] Ids restored.
  - [ ] Summary counts.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No table restore exists.
- **Arabic and RTL:** The summary is Arabic-ready.

### HIS-704 Offline table edits

- **Parent / sub-features:** parent HIS-700, children HIS-704.1 to HIS-704.2
- **What it does:** States device merge.
- **Rules and edge cases:**
  1. Cell edits made offline merge by cell id on sync.
  2. A cell edit for a deleted row goes to history and the member is told with a count.
  3. Structural edits made offline apply by ids, never by position.
  4. A table past the caps after merge keeps all content and refuses further adds.
  5. Counts appear in the sync summary (HIS-535).
  6. A test asserts that the cap does not delete content.
- **Data:** none.
- **API and events:** sync path.
- **UI:** a count line.
- **Repo placement:** `packages/core/src/sync/tables.ts` (new).
- **Dependencies:** COL-940, HIS-034, HIS-535
- **Acceptance:**
  - [ ] Merge by ids.
  - [ ] Cap never deletes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Backup merge exists in `packages/db/src/sync.ts`; table merge does not.
- **Arabic and RTL:** The line is Arabic-ready.

### HIS-705 Export and audit

- **Parent / sub-features:** parent HIS-700, children HIS-705.1 to HIS-705.2
- **What it does:** States what appears.
- **Rules and edge cases:**
  1. Exports carry formula sources and table data, not history unless chosen.
  2. History export lists commits with counts, not keystrokes.
  3. The audit shows counts of structural table events.
  4. No audit row carries cell text.
  5. Exports state what was left out.
  6. A test asserts that the audit has no cell text.
- **Data:** none.
- **API and events:** none.
- **UI:** an export note.
- **Repo placement:** `packages/core/src/history/table-export.ts` (new).
- **Dependencies:** HIS-700, HIS-414
- **Acceptance:**
  - [ ] History opt-in.
  - [ ] Audit has no text.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No such export exists.
- **Arabic and RTL:** The note is Arabic-ready.
