# 06.286 Page designer: a block whose own table the user sorts by one column

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a table is DSG-13600, a table the user totals by hand is DSG-24200, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-28600 A block whose own table the user sorts by one column

- **Parent / sub-features:** child of DSG-13600, children DSG-28600.1 (the sort), DSG-28600.2 (the reader), DSG-28600.3 (limits)
- **What it does:** Sorts a table's own rows by one column the user picks, and never reorders the rows of the block the user keeps as written.
- **Rules and edge cases:**
  - 1. A sort orders rows by one column and keeps the rest of each row with it, on the rule in DSG-13600.
  - 2. The app never sorts a table whose rows the user marked as a fixed order, on the rule in DSG-28604.
  - 3. A user who sorts by a column of numbers sees 2 before 10, on the rule in DSG-28600.
  - 4. The app never sorts a column of dates as words, on the rule in DSG-28604.
  - 5. A reader sees the order the user saved, on the rule in DSG-28602.
  - 6. The app never changes the table's own header row through a sort, on the rule in DSG-13600.
  - 7. A user who sorts twice by the same column sees the order reverse, on the rule in DSG-28601.
- **Data:** the table's own rows and the sort setting.
- **API and events:** none.
- **UI:** the table block; states: sorted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-13600.
- **Acceptance:**
  - [ ] Rows keep their cells.
  - [ ] Numbers sort as numbers.
  - [ ] Dates sort as dates.
  - [ ] Header stays first.
  - [ ] Second sort reverses.
- **Test plan:** unit (sort path), manual script (sort a table of numbers and a table of dates).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers sorting a table by one column.
- **Arabic and RTL:** A sorted column keeps its own direction, and the table's column order follows the page's own direction.

### DSG-28601 A sort on a column with two equal values

- **Parent / sub-features:** child of DSG-28600, children DSG-28601.1 (the ties), DSG-28601.2 (the reader), DSG-28601.3 (limits)
- **What it does:** Keeps rows with equal values in the order the user wrote them, and never shuffles them between two sorts.
- **Rules and edge cases:**
  - 1. Rows with equal values keep the order the user wrote, on the rule in DSG-28600.
  - 2. The app never shuffles equal rows between two sorts of the same column, on the rule in DSG-28604.
  - 3. A user who sorts by a second column sees the first sort hold within each group, on the rule in DSG-28601.
  - 4. The app never invents a hidden column to break a tie, on the rule in DSG-28601.
  - 5. A reader who reloads the page sees the same order, on the rule in DSG-28602.
  - 6. The app never shows the user a different order on a second device, on the rule in DSG-28604.
  - 7. A user who removes the sort sees the rows as written, on the rule in DSG-28600.
- **Data:** the table's own rows and the sort setting.
- **API and events:** none.
- **UI:** the table block; states: ties in a sorted column.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28600.
- **Acceptance:**
  - [ ] Ties in written order.
  - [ ] Same order twice.
  - [ ] Second column within groups.
  - [ ] Same order on reload.
  - [ ] Written order when the sort goes.
- **Test plan:** unit (tie path), manual script (sort a table with repeated values twice).
- **Sources:** our design.
- **Baseline:** no rule covers a sort on a column with two equal values at commit 37105ab.
- **Arabic and RTL:** Direction follows the table's own text.

### DSG-28602 A sort a reader sees

- **Parent / sub-features:** child of DSG-28600, children DSG-28602.1 (the reader), DSG-28602.2 (the reader), DSG-28602.3 (limits)
- **What it does:** Shows a reader the order the user saved, and never lets a reader re-sort a page they only read.
- **Rules and edge cases:**
  - 1. A reader sees the rows in the order the user saved, on the rule in DSG-28600.
  - 2. The app never lets a reader re-sort a page they can only read, on the rule in DSG-28604.
  - 3. A reader who prints the page sees the saved order, on the rule in DSG-24300.
  - 4. The app never shows the sort as a control to a reader, on the rule in DSG-28602.
  - 5. A reader who copies rows out of the table copies them in the saved order, on the rule in DSG-28602.
  - 6. The app never tells a reader the table was sorted, on the rule in DSG-28604.
  - 7. A user who edits the page while a reader has it open sees the reader get the new order on reload, on the rule in DSG-28600.
- **Data:** the table's own rows and the sort setting.
- **API and events:** none.
- **UI:** the table for a reader; states: read only.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28600.
- **Acceptance:**
  - [ ] Saved order shown.
  - [ ] No re-sort by a reader.
  - [ ] Print uses the saved order.
  - [ ] No sort control.
  - [ ] Copies in order.
- **Test plan:** unit (reader path), manual script (sort a table and open the page as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a sort a reader sees at commit 37105ab.
- **Arabic and RTL:** Direction follows the table's own text.

### DSG-28603 A sort that empties a cell

- **Parent / sub-features:** child of DSG-28600, children DSG-28603.1 (the empty cell), DSG-28603.2 (the reader), DSG-28603.3 (limits)
- **What it does:** Puts rows with an empty cell in the column at the end, and never treats an empty cell as the smallest value.
- **Rules and edge cases:**
  - 1. Rows with an empty cell go to the end of a sort, on the rule in DSG-28600.
  - 2. The app never treats an empty cell as zero or as the first value, on the rule in DSG-28604.
  - 3. A user who sorts the other way sees the empty rows still at the end, on the rule in DSG-28601.
  - 4. The app never fills an empty cell to make the sort work, on the rule in DSG-28603.
  - 5. A reader sees the empty rows at the end too, on the rule in DSG-28602.
  - 6. The app never counts an empty cell as an error in the table, on the rule in DSG-28604.
  - 7. A user who fills the empty cell sees the row move into place, on the rule in DSG-28600.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the table block; states: empty cell.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28600.
- **Acceptance:**
  - [ ] Empty rows last.
  - [ ] Not treated as zero.
  - [ ] Last in both directions.
  - [ ] Nothing filled in.
  - [ ] Row moves when filled.
- **Test plan:** unit (empty cell path), manual script (sort a table with blank cells both ways).
- **Sources:** our design.
- **Baseline:** no rule covers a sort that meets an empty cell at commit 37105ab.
- **Arabic and RTL:** Direction follows the table's own text.

### DSG-28604 What a sort never changes

- **Parent / sub-features:** child of DSG-28600, children DSG-28604.1 (the limits), DSG-28604.2 (the reader), DSG-28604.3 (limits)
- **What it does:** Keeps a sort a way of reading a table, and never a change to the rows the user wrote.
- **Rules and edge cases:**
  - 1. A sort never changes a cell's own value, on the rule in DSG-13600.
  - 2. A sort never changes the number of rows in the table, on the rule in DSG-28604.
  - 3. A sort never changes a row's own comment or note, on the rule in DSG-4400.
  - 4. A sort never changes what a search finds in the table, on the rule in DSG-27900.
  - 5. A sort never changes the table's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A sort never changes another block's own data, on the rule in DSG-28604.
  - 7. A sort never changes the order rows go back to when the sort is removed, on the rule in DSG-28600.
- **Data:** none.
- **API and events:** none.
- **UI:** the table block; states: any sort.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28600.
- **Acceptance:**
  - [ ] Cells kept.
  - [ ] Row count kept.
  - [ ] Notes kept.
  - [ ] Search unchanged.
  - [ ] Written order kept.
- **Test plan:** unit (no stored change beyond the sort setting), manual script (sort and unsort a table).
- **Sources:** our design.
- **Baseline:** no rule covers what a sort never changes at commit 37105ab.
- **Arabic and RTL:** Direction follows the table's own text.
