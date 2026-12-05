# 06.242 Page designer: a block that holds a table the user totals by hand

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table cell two people change is DSG-17600, a block's own text is DSG-9200, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-24200 A block that holds a table the user totals by hand

- **Parent / sub-features:** child of DSG-9200, children DSG-24200.1 (the total), DSG-24200.2 (the reader), DSG-24200.3 (limits)
- **What it does:** Lets a user type a total in a table's own last row, and never works one out for them.
- **Rules and edge cases:**
  - 1. A total shows as the user typed it and the app never adds the cells above it, on the rule in DSG-9200.
  - 2. The app never changes a total when a cell above it changes, on the rule in DSG-17600.
  - 3. A reader sees the total the user wrote and the app never shows a worked out one beside it.
  - 4. The app never refuses a total that disagrees with the cells.
  - 5. A total row keeps its own place at the table's end unless the user moves it, on the rule in DSG-17600.
  - 6. The app never counts a total's own digits in the block's own count of words, on the rule in DSG-16104.
  - 7. A table printed shows the total as typed, on the rule in DSG-20104.
- **Data:** the table's own cells.
- **API and events:** none.
- **UI:** the page; states: with a total row.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's cells.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] Total as typed.
  - [ ] Nothing added.
  - [ ] Nothing worked out.
  - [ ] No refusal.
  - [ ] Printed as typed.
- **Test plan:** unit (cell text), manual script (type a total and change a cell above it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers a total in a table.
- **Arabic and RTL:** The table follows the page's own direction.

### DSG-24201 A table cell the user leaves empty

- **Parent / sub-features:** child of DSG-24200, children DSG-24201.1 (the empty cell), DSG-24201.2 (the reader), DSG-24201.3 (limits)
- **What it does:** Keeps an empty cell empty in a table the user typed, and never fills it with a zero.
- **Rules and edge cases:**
  - 1. An empty cell shows nothing and the app never puts a zero in it, on the rule in DSG-24200.
  - 2. The app never treats an empty cell as a cell the user forgot.
  - 3. A reader sees the table's own rows and columns as the user set them, on the rule in DSG-17600.
  - 4. The app never hides a row whose cells are all empty, on the rule in DSG-23603.
  - 5. A cell the user clears leaves the table's own shape as it was.
  - 6. The app never counts an empty cell as text, on the rule in DSG-16104.
  - 7. A table with an empty last cell prints the empty space, on the rule in DSG-20104.
- **Data:** the table's own cells.
- **API and events:** none.
- **UI:** the page; states: empty cells.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's cells.
- **Dependencies:** DSG-24200.
- **Acceptance:**
  - [ ] Nothing filled.
  - [ ] Shape kept.
  - [ ] Row not hidden.
  - [ ] Not counted.
  - [ ] Printed empty.
- **Test plan:** unit (empty cell), manual script (leave cells empty and read the table).
- **Sources:** our design.
- **Baseline:** no rule covers an empty table cell at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24202 A table wider than the page

- **Parent / sub-features:** child of DSG-24200, children DSG-24202.1 (the width), DSG-24202.2 (the reader), DSG-24202.3 (limits)
- **What it does:** Keeps a wide table readable on a narrow screen, and never cuts a column off.
- **Rules and edge cases:**
  - 1. A table wider than the page scrolls sideways within its own block and the app never widens the page, on the rule in DSG-24200.
  - 2. The app never drops a column to fit.
  - 3. A reader who scrolls a table keeps the page's own place.
  - 4. The app never wraps a cell's own number across two lines, on the rule in DSG-24200.
  - 5. A table on a very wide screen keeps its own columns at a readable width, on the rule in DSG-23200.
  - 6. The app never turns a table into an image to fit.
  - 7. A table printed keeps every column, on the rule in DSG-17700.
- **Data:** the table's own cells.
- **API and events:** none.
- **UI:** the page; states: narrow, wide.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's cells; `apps/web/app/globals.css` for the block's width.
- **Dependencies:** DSG-24200.
- **Acceptance:**
  - [ ] Table scrolls.
  - [ ] No column dropped.
  - [ ] Numbers on one line.
  - [ ] Print keeps columns.
  - [ ] Page width unchanged.
- **Test plan:** unit (table width), manual script (open a page with a wide table on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a table wider than the page at commit 37105ab.
- **Arabic and RTL:** The table's scroll follows the page's own direction.

### DSG-24203 A table the user copies into another app

- **Parent / sub-features:** child of DSG-24200, children DSG-24203.1 (the copy), DSG-24203.2 (the user), DSG-24203.3 (limits)
- **What it does:** Lets a user copy a table into a spreadsheet, and never changes its cells on the way.
- **Rules and edge cases:**
  - 1. A copied table arrives with its own rows and columns in order, on the rule in DSG-24200.
  - 2. The app never adds a total row the user did not type, on the rule in DSG-24200.
  - 3. A cell the user typed as text arrives as text, on the rule in DSG-21304.
  - 4. The app never turns a total into a formula.
  - 5. A table copied with empty cells keeps them empty, on the rule in DSG-24201.
  - 6. The app never copies the table's own borders as characters.
  - 7. A table copied from a guest's own view arrives the same as from the owner's, on the rule in DSG-21503.
- **Data:** the table's own cells.
- **API and events:** none.
- **UI:** the page; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's cells.
- **Dependencies:** DSG-24200.
- **Acceptance:**
  - [ ] Rows and columns kept.
  - [ ] No added row.
  - [ ] Text stays text.
  - [ ] Empty cells kept.
  - [ ] Same for guest and owner.
- **Test plan:** unit (copy payload), manual script (copy a table into a spreadsheet).
- **Sources:** our design.
- **Baseline:** no rule covers a table copied into another app at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24204 What a table's total never changes

- **Parent / sub-features:** child of DSG-24200, children DSG-24204.1 (the limits), DSG-24204.2 (the reader), DSG-24204.3 (limits)
- **What it does:** Keeps a total a cell the user typed, and never a change to the cells above it or to the page's own record.
- **Rules and edge cases:**
  - 1. A total never changes a cell above it, on the rule in DSG-24200.
  - 2. A total never changes the table's own shape, on the rule in DSG-17600.
  - 3. A total never changes the page's own count of words beyond its own digits, on the rule in DSG-16104.
  - 4. A total never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 5. A total never changes what a search inside the page finds beyond its own digits, on the rule in DSG-21101.
  - 6. A total never changes the page's own outline, on the rule in DSG-14500.
  - 7. A total never reaches another page with the table left behind, on the rule in DSG-9400.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any total.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's cells.
- **Dependencies:** DSG-24200.
- **Acceptance:**
  - [ ] Cells untouched.
  - [ ] Shape kept.
  - [ ] Count honest.
  - [ ] History honest.
  - [ ] Outline unchanged.
- **Test plan:** unit (no stored change to other cells), manual script (type a total and read the cells above).
- **Sources:** our design.
- **Baseline:** no rule covers what a table's total never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
