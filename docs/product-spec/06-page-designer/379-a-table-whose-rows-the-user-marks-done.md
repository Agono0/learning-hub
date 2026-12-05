# 06.379 Page designer: a table whose rows the user marks done

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table a reader adds rows to is DSG-37100, a table the user filters down is DSG-35600, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37900 A table whose rows the user marks done

- **Parent / sub-features:** child of DSG-37100, children DSG-37900.1 (the mark), DSG-37900.2 (the user), DSG-37900.3 (limits)
- **What it does:** Lets a reader mark a row done, and never removes the row from the table.
- **Rules and edge cases:**
  - 1. A reader marks a row done, on the rule in DSG-37100.
  - 2. The app never removes a done row from the table, on the rule in DSG-37904.
  - 3. A user who looks sees which rows are done, on the rule in DSG-37900.
  - 4. The app never changes the row's own values for the mark, on the rule in DSG-37900.
  - 5. A reader who reads on sees the done rows below the open ones, on the rule in DSG-37902.
  - 6. The app never counts a done row as a deleted one, on the rule in DSG-37904.
  - 7. A reader who marks one by mistake sees a plain way to undo, on the rule in DSG-37901.
- **Data:** each row's own mark.
- **API and events:** none.
- **UI:** the page; states: rows marked done.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37100.
- **Acceptance:**
  - [ ] Mark works.
  - [ ] Row stays.
  - [ ] Done rows shown.
  - [ ] Values kept.
  - [ ] Undo works.
- **Test plan:** unit (mark path), manual script (mark two rows done in a five row table).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers marking rows done.
- **Arabic and RTL:** The mark sits on the reader's own side of the row.

### DSG-37901 A done row a reader wants open again

- **Parent / sub-features:** child of DSG-37900, children DSG-37901.1 (the undo), DSG-37901.2 (the reader), DSG-37901.3 (limits)
- **What it does:** Opens a done row again in one step, and never keeps a record of who marked it.
- **Rules and edge cases:**
  - 1. A reader opens a done row again in one step, on the rule in DSG-37100.
  - 2. The app never keeps a record of who marked a row, on the rule in DSG-37904.
  - 3. A reader who opens one sees it back with the open rows, on the rule in DSG-37901.
  - 4. The app never changes the row's own values for the undo, on the rule in DSG-37901.
  - 5. A reader who reads on sees the table as before the mark, on the rule in DSG-37900.
  - 6. The app never counts the undo as a new row, on the rule in DSG-37904.
  - 7. A reader who marks it again sees it go back down, on the rule in DSG-37901.
- **Data:** each row's own mark.
- **API and events:** none.
- **UI:** the page; states: row open again.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37900.
- **Acceptance:**
  - [ ] Undo in one step.
  - [ ] Nobody recorded.
  - [ ] Back with open rows.
  - [ ] Values kept.
  - [ ] Marking again works.
- **Test plan:** unit (undo path), manual script (mark a row done and undo it).
- **Sources:** our design.
- **Baseline:** no rule covers a done row opened again at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37902 A table the user filters to open rows only

- **Parent / sub-features:** child of DSG-37900, children DSG-37902.1 (the filter), DSG-37902.2 (the reader), DSG-37902.3 (limits)
- **What it does:** Filters a table to the open rows, and never hides the count of done ones.
- **Rules and edge cases:**
  - 1. A reader filters to open rows, on the rule in DSG-35600.
  - 2. The app never hides the count of done rows, on the rule in DSG-37904.
  - 3. A reader who filters sees the count in plain words, on the rule in DSG-37902.
  - 4. The app never changes the done rows' own values for the filter, on the rule in DSG-37902.
  - 5. A reader who clears it sees every row again, on the rule in DSG-37900.
  - 6. The app never counts the filter as a deleted set of rows, on the rule in DSG-37904.
  - 7. A reader who marks the last open row sees the filter go empty with a line, on the rule in DSG-37902.
- **Data:** each row's own mark.
- **API and events:** none.
- **UI:** the page; states: open rows only.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37900.
- **Acceptance:**
  - [ ] Filter works.
  - [ ] Count shown.
  - [ ] Done values kept.
  - [ ] Clearing works.
  - [ ] Empty filter has a line.
- **Test plan:** unit (filter path), manual script (filter to open rows and mark the last one).
- **Sources:** our design.
- **Baseline:** no rule covers a table filtered to open rows at commit 37105ab.
- **Arabic and RTL:** The count reads in the reader's own number format.

### DSG-37903 A done row the user prints

- **Parent / sub-features:** child of DSG-37900, children DSG-37903.1 (the print), DSG-37903.2 (the user), DSG-37903.3 (limits)
- **What it does:** Prints done rows with their mark, and never prints them as if they were open.
- **Rules and edge cases:**
  - 1. A done row prints with its own mark, on the rule in DSG-32700.
  - 2. The app never prints a done row as if it were open, on the rule in DSG-37904.
  - 3. A user who prints sees which rows carry the mark, on the rule in DSG-37903.
  - 4. The app never changes the row's own values for the sheet, on the rule in DSG-37903.
  - 5. A reader who reads the sheet sees the marks in print, on the rule in DSG-37900.
  - 6. The app never counts the mark as a column of values, on the rule in DSG-37904.
  - 7. A user who keeps done rows off the sheet sees only the open ones, on the rule in DSG-37903.
- **Data:** each row's own mark.
- **API and events:** none.
- **UI:** the print preview; states: marks printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37900.
- **Acceptance:**
  - [ ] Marks print.
  - [ ] Nothing looks open.
  - [ ] Rows named.
  - [ ] Values kept.
  - [ ] Leaving them off works.
- **Test plan:** unit (print path), manual script (print a table with three done rows).
- **Sources:** our design.
- **Baseline:** no rule covers printing a done row at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37904 What a done mark never changes

- **Parent / sub-features:** child of DSG-37900, children DSG-37904.1 (the limits), DSG-37904.2 (the reader), DSG-37904.3 (limits)
- **What it does:** Keeps a mark a note about one row, and never a change to its values, the table or the page.
- **Rules and edge cases:**
  - 1. A mark never changes a row's own values, on the rule in DSG-37904.
  - 2. A mark never changes the table's own heading, on the rule in DSG-37904.
  - 3. A mark never changes another row's own mark, on the rule in DSG-37904.
  - 4. A mark never changes the page's own words, on the rule in DSG-37904.
  - 5. A mark never changes the page's own tokens, on the rule in DSG-28200.
  - 6. A mark never changes what a reader's own search finds, on the rule in DSG-37904.
  - 7. A mark never changes the table's own filter, on the rule in DSG-35600.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37900.
- **Acceptance:**
  - [ ] Values kept.
  - [ ] Heading kept.
  - [ ] Other marks kept.
  - [ ] Search kept.
  - [ ] Filter kept.
- **Test plan:** unit (no stored change), manual script (mark a row and compare the table).
- **Sources:** our design.
- **Baseline:** no rule covers what a done mark never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
