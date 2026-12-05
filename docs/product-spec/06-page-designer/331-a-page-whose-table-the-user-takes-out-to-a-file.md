# 06.331 Page designer: a page whose own table the user takes out to a file

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a file a reader can download is DSG-30100, a table the user fills from lines is DSG-32400, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-33100 A page whose own table the user takes out to a file

- **Parent / sub-features:** child of DSG-30100, children DSG-33100.1 (the file), DSG-33100.2 (the reader), DSG-33100.3 (limits)
- **What it does:** Takes one table out of the page as a file the user can open elsewhere, and never changes the table in the page.
- **Rules and edge cases:**
  - 1. A user takes one table out of the page as a file, on the rule in DSG-30100.
  - 2. The app never changes the table in the page for the file, on the rule in DSG-33104.
  - 3. A user who takes it out sees the file's own name in plain words, on the rule in DSG-33100.
  - 4. The app never adds a column the table does not have, on the rule in DSG-33100.
  - 5. A reader who downloads it sees the same rows as the page, on the rule in DSG-33102.
  - 6. The app never counts the file as a new block, on the rule in DSG-33104.
  - 7. A user who takes it out again after an edit sees the new rows, on the rule in DSG-33101.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block menu; states: taken out.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-30100.
- **Acceptance:**
  - [ ] File from one table.
  - [ ] Page table kept.
  - [ ] File name shown.
  - [ ] No extra columns.
  - [ ] Second take current.
- **Test plan:** unit (export path), manual script (take a table out and open the file).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the table's own rows at commit 37105ab and no rule covers taking a table out to a file.
- **Arabic and RTL:** The file keeps each cell's own direction.

### DSG-33101 A table the user takes out with its own heading

- **Parent / sub-features:** child of DSG-33100, children DSG-33101.1 (the heading), DSG-33101.2 (the reader), DSG-33101.3 (limits)
- **What it does:** Puts the table's own heading row first in the file when the table has one, and never invents one when it does not.
- **Rules and edge cases:**
  - 1. A table with a heading row keeps it first in the file, on the rule in DSG-30100.
  - 2. The app never invents a heading row the table does not have, on the rule in DSG-33104.
  - 3. A user who takes it out sees one plain line about the heading, on the rule in DSG-33101.
  - 4. The app never changes a heading's own words in the file, on the rule in DSG-33101.
  - 5. A reader who opens the file sees the same headings, on the rule in DSG-33100.
  - 6. The app never counts a heading as a row of data, on the rule in DSG-33104.
  - 7. A user who marks another row as the heading sees the file change, on the rule in DSG-33101.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block menu; states: heading first.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-33100.
- **Acceptance:**
  - [ ] Heading first.
  - [ ] Nothing invented.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] New heading works.
- **Test plan:** unit (heading path), manual script (take out a table with and without a heading).
- **Sources:** our design.
- **Baseline:** no rule covers a table taken out with its own heading at commit 37105ab.
- **Arabic and RTL:** The headings keep their own direction.

### DSG-33102 A table the user takes out with a cell that holds a separator

- **Parent / sub-features:** child of DSG-33100, children DSG-33102.1 (the separator), DSG-33102.2 (the reader), DSG-33102.3 (limits)
- **What it does:** Keeps a cell whole when its own words hold the file's separator, and never splits one cell into two.
- **Rules and edge cases:**
  - 1. A cell whose words hold a comma stays one cell in the file, on the rule in DSG-30100.
  - 2. The app never splits one cell into two, on the rule in DSG-33104.
  - 3. A user who takes it out sees one plain line that some cells are quoted, on the rule in DSG-33102.
  - 4. The app never drops a cell's own words to avoid the separator, on the rule in DSG-33102.
  - 5. A reader who opens the file sees the cell whole, on the rule in DSG-33100.
  - 6. The app never counts a quoted cell as two, on the rule in DSG-33104.
  - 7. A user who takes it out as plain text sees the same cell, on the rule in DSG-33102.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block menu; states: quoted cells.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-33100.
- **Acceptance:**
  - [ ] Cell stays whole.
  - [ ] No split.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Plain text same.
- **Test plan:** unit (separator path), manual script (take out a table with commas inside cells).
- **Sources:** our design.
- **Baseline:** no rule covers a cell that holds the file's separator at commit 37105ab.
- **Arabic and RTL:** Direction follows each cell's own text.

### DSG-33103 A table too large to take out

- **Parent / sub-features:** child of DSG-33100, children DSG-33103.1 (the size), DSG-33103.2 (the reader), DSG-33103.3 (limits)
- **What it does:** Says plainly when a table is too large to take out, and never takes part of it.
- **Rules and edge cases:**
  - 1. A table too large to take out says so in one plain line, on the rule in DSG-30100.
  - 2. The app never takes part of a large table out, on the rule in DSG-33104.
  - 3. A user who sees the line sees how many rows the table has, on the rule in DSG-33103.
  - 4. The app never changes the table to make it smaller, on the rule in DSG-33103.
  - 5. A reader still reads the whole table on the page, on the rule in DSG-33100.
  - 6. The app never counts a large table as a broken one, on the rule in DSG-33104.
  - 7. A user who takes out a smaller table sees it work, on the rule in DSG-33103.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block menu; states: too large.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-33100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing partial.
  - [ ] Row count shown.
  - [ ] Table kept.
  - [ ] Smaller table works.
- **Test plan:** unit (size path), manual script (take out a table over the limit).
- **Sources:** our design.
- **Baseline:** no rule covers a table too large to take out at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-33104 What taking a table out never changes

- **Parent / sub-features:** child of DSG-33100, children DSG-33104.1 (the limits), DSG-33104.2 (the reader), DSG-33104.3 (limits)
- **What it does:** Keeps a file a copy of the table, and never a change to the page, its readers or the table's own rows.
- **Rules and edge cases:**
  - 1. A file never changes the table's own rows, on the rule in DSG-33104.
  - 2. A file never changes the page's own blocks, on the rule in DSG-33100.
  - 3. A file never changes who can read the page, on the rule in DSG-33104.
  - 4. A file never changes what a search finds in the table, on the rule in DSG-27900.
  - 5. A file never changes the table's own sort, on the rule in DSG-28600.
  - 6. A file never changes a reader's own notes or ticks, on the rule in DSG-33104.
  - 7. A file never changes what the app stores about a reader, on the rule in DSG-33104.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any file.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-33100.
- **Acceptance:**
  - [ ] Rows kept.
  - [ ] Blocks kept.
  - [ ] Readers kept.
  - [ ] Search kept.
  - [ ] Sort kept.
- **Test plan:** unit (no stored change), manual script (take a table out twice and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what taking a table out never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
