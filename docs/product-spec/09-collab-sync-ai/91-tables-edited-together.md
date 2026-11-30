# 09.91 Tables edited together

Repo facts checked at commit 37105ab against COL-010 (real-time co-editing), COL-012 (concurrent block moves) and `packages/core/src/share-channels/engine.ts` (`MAX_CONTENT_NODES`). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A table is edited by cell. Rows and columns have stable ids so edits do not shift.

### COL-940 Cells, rows and columns

- **Parent / sub-features:** parent COL-010, children COL-940.1 to COL-940.2
- **What it does:** A table is a grid of ids with cell contents.
- **Rules and edge cases:**
  1. Each row and column has a stable id.
  2. A cell is addressed by row id and column id.
  3. A table holds at most 200 rows and 30 columns (proposal) and counts toward the node cap.
  4. Merged cells are not supported in this version.
  5. Header row is a flag, not a special row.
  6. A test asserts the row and column caps.
- **Data:** a table node type.
- **API and events:** none.
- **UI:** a grid editor.
- **Repo placement:** `packages/core/src/tables/model.ts` (new).
- **Dependencies:** COL-010
- **Acceptance:**
  - [ ] Stable ids.
  - [ ] Caps hold.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Node cap exists in `packages/core/src/share-channels/engine.ts`; tables are not stated.
- **Arabic and RTL:** Column order mirrors in RTL tables when the table direction is right to left.

### COL-941 Two people in one table

- **Parent / sub-features:** parent COL-940, children COL-941.1 to COL-941.2
- **What it does:** States cell level merge.
- **Rules and edge cases:**
  1. Two members editing different cells never conflict.
  2. Two members editing one cell: the later server time wins and the earlier text is kept in history.
  3. A member typing in a cell shows a mark on that cell (COL-321 style).
  4. Pasting a block of cells is one edit.
  5. The merge outcome never changes row or column order.
  6. A test asserts that different cells never conflict.
- **Data:** none.
- **API and events:** none.
- **UI:** cell marks.
- **Repo placement:** `packages/core/src/tables/merge.ts` (new).
- **Dependencies:** COL-940, COL-012
- **Acceptance:**
  - [ ] No conflicts across cells.
  - [ ] Same cell later wins.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No table merge exists.
- **Arabic and RTL:** Marks sit on the end side.

### COL-942 Adding and removing rows and columns

- **Parent / sub-features:** parent COL-940, children COL-942.1 to COL-942.2
- **What it does:** States structural edits.
- **Rules and edge cases:**
  1. Adding a row inserts by id between two neighbors.
  2. Two members adding at one spot both rows stay, ordered by server time.
  3. Deleting a row while another edits its cell: the delete wins and the edit goes to history, with a note to the editor.
  4. Deleting a column works the same.
  5. Deletes go to trash with the table (HIS-001).
  6. A test asserts that delete wins over edit.
- **Data:** none.
- **API and events:** none.
- **UI:** a note.
- **Repo placement:** `packages/core/src/tables/structure.ts` (new).
- **Dependencies:** COL-940, HIS-001
- **Acceptance:**
  - [ ] Both inserts stay.
  - [ ] Delete wins.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No table structure rule exists.
- **Arabic and RTL:** None.

### COL-943 Sorting and filtering

- **Parent / sub-features:** parent COL-940, children COL-943.1 to COL-943.2
- **What it does:** States view versus data.
- **Rules and edge cases:**
  1. Sort and filter are per member views and do not change the data.
  2. A member can apply a sort to the data as an explicit action, which is one edit.
  3. Filters are stored on the device.
  4. A filtered view still shows others' cell marks for visible cells.
  5. Sorting by an Arabic column uses Arabic collation.
  6. A test asserts that views do not change data.
- **Data:** device view state.
- **API and events:** none.
- **UI:** sort and filter controls.
- **Repo placement:** `packages/core/src/tables/views.ts` (new).
- **Dependencies:** COL-940
- **Acceptance:**
  - [ ] Views are local.
  - [ ] Apply sort is one edit.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No table view exists.
- **Arabic and RTL:** Collation is Arabic aware.

### COL-944 Import and export of tables

- **Parent / sub-features:** parent COL-940, children COL-944.1 to COL-944.2
- **What it does:** States portability.
- **Rules and edge cases:**
  1. CSV import creates a table after a preview with row and column counts.
  2. Imports over the caps are refused with the numbers.
  3. Export to CSV writes the visible columns in order.
  4. Markdown export writes a pipe table.
  5. Cell formulas from other tools are imported as text.
  6. A test asserts the cap refusal.
- **Data:** none.
- **API and events:** none.
- **UI:** an import preview.
- **Repo placement:** `packages/core/src/tables/portability.ts` (new).
- **Dependencies:** COL-940, COL-051
- **Acceptance:**
  - [ ] Preview first.
  - [ ] Caps enforced.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No table import exists.
- **Arabic and RTL:** CSV is written as UTF-8 with a mark for Arabic readers.

### COL-945 Accessibility of tables

- **Parent / sub-features:** parent COL-940, children COL-945.1 to COL-945.2
- **What it does:** States reader support.
- **Rules and edge cases:**
  1. Headers are announced with each cell.
  2. Keyboard navigation moves by cell with arrows.
  3. Row and column counts are announced on entry.
  4. Tables with no header row say so.
  5. Touch targets are at least 44 px (proposal).
  6. A test asserts the header announcement.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/tables/a11y.ts` (new).
- **Dependencies:** COL-940, COL-204
- **Acceptance:**
  - [ ] Headers announced.
  - [ ] Keyboard works.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No table accessibility rule exists.
- **Arabic and RTL:** Arrow keys follow screen direction.
