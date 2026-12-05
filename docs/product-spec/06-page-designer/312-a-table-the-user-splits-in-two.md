# 06.312 Page designer: a table the user splits in two

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table sorted by one column is DSG-28600, a table whose header repeats across sheets is DSG-30500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-31200 A table the user splits in two

- **Parent / sub-features:** child of DSG-28600, children DSG-31200.1 (the split), DSG-31200.2 (the reader), DSG-31200.3 (limits)
- **What it does:** Splits one table into two at the row the user picks, and never loses a row or a column in the split.
- **Rules and edge cases:**
  - 1. A split table leaves two tables with the same columns, on the rule in DSG-28600.
  - 2. The app never loses a row in a split, on the rule in DSG-31204.
  - 3. A user who splits sees which rows go to each table before saving, on the rule in DSG-31200.
  - 4. The app never copies a row into both tables, on the rule in DSG-31200.
  - 5. A reader sees the two tables in the order the user put them, on the rule in DSG-31202.
  - 6. The app never counts a split as a new page, on the rule in DSG-31204.
  - 7. A user who undoes a split sees one table again, on the rule in DSG-31201.
- **Data:** the table's own rows and columns.
- **API and events:** none.
- **UI:** the block editor; states: split.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-28600.
- **Acceptance:**
  - [ ] Same columns.
  - [ ] No row lost.
  - [ ] Rows previewed.
  - [ ] No row in both.
  - [ ] Undo gives one table.
- **Test plan:** unit (split path), manual script (split a table of ten rows and count them).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the table's own rows at commit 37105ab and no rule covers splitting a table in two.
- **Arabic and RTL:** Each table keeps its own column order whatever the page's direction is.

### DSG-31201 A split the user undoes

- **Parent / sub-features:** child of DSG-31200, children DSG-31201.1 (the undo), DSG-31201.2 (the reader), DSG-31201.3 (limits)
- **What it does:** Puts two tables back into one in their original order, and never changes a row the user edited after the split.
- **Rules and edge cases:**
  - 1. An undone split puts the rows back in their original order, on the rule in DSG-31200.
  - 2. The app never changes a row the user edited after the split, on the rule in DSG-31204.
  - 3. A user who undoes sees one table with every row, on the rule in DSG-31201.
  - 4. The app never drops a row added to either table after the split, on the rule in DSG-31201.
  - 5. A reader who reloads after an undo sees one table, on the rule in DSG-31200.
  - 6. The app never counts an undo as a second split, on the rule in DSG-31204.
  - 7. A user who splits again sees the same choice of rows, on the rule in DSG-31201.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: split undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-31200.
- **Acceptance:**
  - [ ] Original order back.
  - [ ] Edits kept.
  - [ ] Every row back.
  - [ ] Added rows kept.
  - [ ] Split again works.
- **Test plan:** unit (undo path), manual script (split, edit a row, undo).
- **Sources:** our design.
- **Baseline:** no rule covers a split the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction follows the cells' own text.

### DSG-31202 Two tables a reader prints

- **Parent / sub-features:** child of DSG-31200, children DSG-31202.1 (the print), DSG-31202.2 (the reader), DSG-31202.3 (limits)
- **What it does:** Prints two split tables with their own headers on each, and never merges them on paper.
- **Rules and edge cases:**
  - 1. A printed page shows two split tables as two, on the rule in DSG-31200.
  - 2. The app never merges two split tables on paper, on the rule in DSG-31204.
  - 3. A reader who prints sees each table's own header, on the rule in DSG-30500.
  - 4. The app never drops the second table's header, on the rule in DSG-31202.
  - 5. A user who prints sees the same order as on screen, on the rule in DSG-31200.
  - 6. The app never counts a split table as a broken sheet, on the rule in DSG-31204.
  - 7. A reader who prints only one table sees its own rows, on the rule in DSG-31202.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: printing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-31200.
- **Acceptance:**
  - [ ] Two tables printed.
  - [ ] No merge.
  - [ ] Each header shown.
  - [ ] Same order.
  - [ ] One table prints alone.
- **Test plan:** unit (print path), manual script (print a page with two split tables).
- **Sources:** our design.
- **Baseline:** no rule covers two tables a reader prints at commit 37105ab.
- **Arabic and RTL:** Each header reads in its own direction.

### DSG-31203 A split that leaves one table empty

- **Parent / sub-features:** child of DSG-31200, children DSG-31203.1 (the empty half), DSG-31203.2 (the reader), DSG-31203.3 (limits)
- **What it does:** Keeps a split that leaves one table with no rows from being saved as two tables, and never hides the empty one.
- **Rules and edge cases:**
  - 1. A split at the last row leaves one table with no rows and says so, on the rule in DSG-31200.
  - 2. The app never saves an empty table as a second table without a word, on the rule in DSG-31204.
  - 3. A user who sees the note can move the split or cancel it, on the rule in DSG-31203.
  - 4. The app never fills an empty table with a row of its own, on the rule in DSG-31203.
  - 5. A reader sees one table when the split was cancelled, on the rule in DSG-31200.
  - 6. The app never counts an empty table as a lost row, on the rule in DSG-31204.
  - 7. A user who adds a row to the empty table sees it as a table again, on the rule in DSG-31203.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: one half empty.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-31200.
- **Acceptance:**
  - [ ] Note shown.
  - [ ] Nothing saved silently.
  - [ ] Cancel works.
  - [ ] Nothing filled in.
  - [ ] Row makes it a table.
- **Test plan:** unit (empty-half path), manual script (split at the last row and cancel).
- **Sources:** our design.
- **Baseline:** no rule covers a split that leaves one table empty at commit 37105ab.
- **Arabic and RTL:** The note reads in the user's own direction.

### DSG-31204 What a split never changes

- **Parent / sub-features:** child of DSG-31200, children DSG-31204.1 (the limits), DSG-31204.2 (the reader), DSG-31204.3 (limits)
- **What it does:** Keeps a split a change to one table's own rows, and never a change to their words or to the page around them.
- **Rules and edge cases:**
  - 1. A split never changes a cell's own words, on the rule in DSG-31204.
  - 2. A split never changes a column's own name, on the rule in DSG-31204.
  - 3. A split never changes the table's own sort, on the rule in DSG-28600.
  - 4. A split never changes the block's own position on the page, on the rule in DSG-31204.
  - 5. A split never changes what a search finds in the table, on the rule in DSG-27900.
  - 6. A split never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 7. A split never changes what the app stores about a reader, on the rule in DSG-31204.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any split.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-31200.
- **Acceptance:**
  - [ ] Cells kept.
  - [ ] Column names kept.
  - [ ] Sort kept.
  - [ ] Position kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (split and undo and compare the table).
- **Sources:** our design.
- **Baseline:** no rule covers what a split never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
