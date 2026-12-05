# 06.305 Page designer: a table whose header repeats across printed sheets

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table the user sorts by one column is DSG-28600, a page printed from the browser is DSG-9500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-30500 A table whose header repeats across printed sheets

- **Parent / sub-features:** child of DSG-28600, children DSG-30500.1 (the repeat), DSG-30500.2 (the reader), DSG-30500.3 (limits)
- **What it does:** Repeats a table's own header row at the top of each printed sheet, and never adds a row that was not in the table.
- **Rules and edge cases:**
  - 1. A table longer than one sheet repeats its own header row on each, on the rule in DSG-28600.
  - 2. The app never adds a header row the user did not write, on the rule in DSG-30504.
  - 3. A user who prints a table sees the header at the top of every sheet, on the rule in DSG-9500.
  - 4. The app never repeats a row the user did not mark as the header, on the rule in DSG-30500.
  - 5. A reader who prints from a phone sees the same repeat, on the rule in DSG-9502.
  - 6. The app never counts a repeated header as a row of data, on the rule in DSG-30504.
  - 7. A user who turns the repeat off sees the header once, on the rule in DSG-30501.
- **Data:** the table's own rows and its header.
- **API and events:** none.
- **UI:** the block editor; states: printing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-28600.
- **Acceptance:**
  - [ ] Header on every sheet.
  - [ ] No invented row.
  - [ ] Same on a phone.
  - [ ] Only the marked row repeats.
  - [ ] Repeat can be turned off.
- **Test plan:** unit (repeat path), manual script (print a table of forty rows and count the headers).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the table's own rows at commit 37105ab and no rule covers a repeating header on printed sheets.
- **Arabic and RTL:** The header's own cells read in their own direction, and the columns keep their order.

### DSG-30501 A table whose header the user turns off

- **Parent / sub-features:** child of DSG-30500, children DSG-30501.1 (the switch), DSG-30501.2 (the reader), DSG-30501.3 (limits)
- **What it does:** Lets the user print a table with its header only once, and never forgets the choice for the next print.
- **Rules and edge cases:**
  - 1. A user turns the repeat off in the table's own settings, on the rule in DSG-30500.
  - 2. The app never repeats the header after the user turned it off, on the rule in DSG-30504.
  - 3. A user who prints sees the header on the first sheet only, on the rule in DSG-30501.
  - 4. The app never keeps the choice hidden from the next print, on the rule in DSG-30501.
  - 5. A reader who prints from a shared page sees the user's own choice, on the rule in DSG-30500.
  - 6. The app never counts the choice as a change to the table's own rows, on the rule in DSG-30504.
  - 7. A user who turns it back on sees the repeat again, on the rule in DSG-30501.
- **Data:** the table's own setting.
- **API and events:** none.
- **UI:** the block editor; states: repeat off.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-30500.
- **Acceptance:**
  - [ ] Switch available.
  - [ ] Header once.
  - [ ] Choice kept.
  - [ ] Reader sees the user's choice.
  - [ ] Switch back works.
- **Test plan:** unit (switch path), manual script (turn the repeat off and print).
- **Sources:** our design.
- **Baseline:** no rule covers a table whose header the user turns off at commit 37105ab.
- **Arabic and RTL:** The setting reads in the user's own direction.

### DSG-30502 A table with two header rows

- **Parent / sub-features:** child of DSG-30500, children DSG-30502.1 (the two rows), DSG-30502.2 (the reader), DSG-30502.3 (limits)
- **What it does:** Repeats both rows of a table with a grouped header, and never splits them across sheets.
- **Rules and edge cases:**
  - 1. A table with two header rows repeats both at the top of each sheet, on the rule in DSG-30500.
  - 2. The app never splits the two header rows across sheets, on the rule in DSG-30504.
  - 3. A user who prints sees the grouped columns stay together, on the rule in DSG-30502.
  - 4. The app never merges the two rows into one, on the rule in DSG-30502.
  - 5. A reader who prints a shared page sees the same grouping, on the rule in DSG-9500.
  - 6. The app never counts a group cell as a data cell, on the rule in DSG-30504.
  - 7. A user who removes the second row sees one header again, on the rule in DSG-30502.
- **Data:** the table's own rows and headers.
- **API and events:** none.
- **UI:** the block editor; states: grouped header.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-30500.
- **Acceptance:**
  - [ ] Both rows repeat.
  - [ ] Nothing split.
  - [ ] Grouping kept.
  - [ ] Rows not merged.
  - [ ] One header after removal.
- **Test plan:** unit (two-row path), manual script (print a grouped table across three sheets).
- **Sources:** our design.
- **Baseline:** no rule covers a table with two header rows at commit 37105ab.
- **Arabic and RTL:** Grouped cells read in their own direction.

### DSG-30503 A header row the user changes after printing

- **Parent / sub-features:** child of DSG-30500, children DSG-30503.1 (the change), DSG-30503.2 (the reader), DSG-30503.3 (limits)
- **What it does:** Applies a changed header row to the next print, and never changes a sheet already printed.
- **Rules and edge cases:**
  - 1. A changed header shows on the next print of the table, on the rule in DSG-30500.
  - 2. The app never changes a sheet the user already printed, on the rule in DSG-30504.
  - 3. A user who renames a column sees the new name on every repeated header, on the rule in DSG-30503.
  - 4. The app never keeps the old column name in a repeat, on the rule in DSG-30503.
  - 5. A reader who prints after the change sees the new name, on the rule in DSG-9500.
  - 6. The app never counts a rename as a new table, on the rule in DSG-30504.
  - 7. A user who changes a header twice sees one name per column, on the rule in DSG-30503.
- **Data:** the table's own header.
- **API and events:** none.
- **UI:** the block editor; states: header changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-30500.
- **Acceptance:**
  - [ ] New name on the next print.
  - [ ] Printed sheets untouched.
  - [ ] New name on every sheet.
  - [ ] No old name left.
  - [ ] One name per column.
- **Test plan:** unit (rename path), manual script (rename a column and print again).
- **Sources:** our design.
- **Baseline:** no rule covers a header row changed after printing at commit 37105ab.
- **Arabic and RTL:** The new name reads in the user's own direction.

### DSG-30504 What a repeated header never changes

- **Parent / sub-features:** child of DSG-30500, children DSG-30504.1 (the limits), DSG-30504.2 (the reader), DSG-30504.3 (limits)
- **What it does:** Keeps a repeated header a copy for the reader's eye, and never a change to the table's rows or the page around it.
- **Rules and edge cases:**
  - 1. A repeated header never changes the table's own rows, on the rule in DSG-30504.
  - 2. A repeated header never changes the order of columns, on the rule in DSG-30504.
  - 3. A repeated header never changes the table's own sort, on the rule in DSG-28600.
  - 4. A repeated header never changes the block's own position on the page, on the rule in DSG-30504.
  - 5. A repeated header never changes what a search finds in the table beyond its own words, on the rule in DSG-27900.
  - 6. A repeated header never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 7. A repeated header never changes what the app stores about the reader, on the rule in DSG-30504.
- **Data:** none.
- **API and events:** none.
- **UI:** the table; states: any print.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-30500.
- **Acceptance:**
  - [ ] Rows kept.
  - [ ] Column order kept.
  - [ ] Sort kept.
  - [ ] Position kept.
  - [ ] Style kept.
- **Test plan:** unit (no stored change), manual script (print twice and compare the table).
- **Sources:** our design.
- **Baseline:** no rule covers what a repeated header never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
