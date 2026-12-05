# 06.367 Page designer: a table the user splits into two

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table the user filters down is DSG-35600, a table whose heading stays while a reader scrolls is DSG-34300, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-36700 A table the user splits into two

- **Parent / sub-features:** child of DSG-35600, children DSG-36700.1 (the split), DSG-36700.2 (the user), DSG-36700.3 (limits)
- **What it does:** Splits one table into two along a row, and never loses a row or a column in the split.
- **Rules and edge cases:**
  - 1. A user splits a table at a row of their choosing, on the rule in DSG-35600.
  - 2. The app never loses a row or a column in a split, on the rule in DSG-36704.
  - 3. A user who splits sees both tables named in plain words, on the rule in DSG-36700.
  - 4. The app never changes the values in either table for the split, on the rule in DSG-36700.
  - 5. A reader who looks sees the two tables in the first one's place, on the rule in DSG-36702.
  - 6. The app never counts a split as a new page, on the rule in DSG-36704.
  - 7. A user who joins them again sees one table as before, on the rule in DSG-36701.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the block editor; states: split.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35600.
- **Acceptance:**
  - [ ] Split works.
  - [ ] No row lost.
  - [ ] Both named.
  - [ ] Values kept.
  - [ ] Joining back works.
- **Test plan:** unit (split path), manual script (split a ten row table and count the rows).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers splitting a table.
- **Arabic and RTL:** The tables keep the reader's own reading direction.

### DSG-36701 A split that leaves the second table without a heading

- **Parent / sub-features:** child of DSG-36700, children DSG-36701.1 (the heading), DSG-36701.2 (the user), DSG-36701.3 (limits)
- **What it does:** Gives the second table its own heading row, and never leaves a reader guessing which column is which.
- **Rules and edge cases:**
  - 1. The second table gets its own heading row, on the rule in DSG-35600.
  - 2. The app never leaves a reader guessing which column is which, on the rule in DSG-36704.
  - 3. A user who splits sees the heading copied in plain words, on the rule in DSG-36701.
  - 4. The app never changes the first table's own heading, on the rule in DSG-36701.
  - 5. A reader who scrolls the second table sees its heading stay, on the rule in DSG-34300.
  - 6. The app never counts the copied heading as a row of values, on the rule in DSG-36704.
  - 7. A user who changes one heading sees the other left alone, on the rule in DSG-36701.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the block editor; states: heading copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36700.
- **Acceptance:**
  - [ ] Second heading present.
  - [ ] No guessing.
  - [ ] Copy named.
  - [ ] First heading kept.
  - [ ] Headings separate.
- **Test plan:** unit (heading path), manual script (split a table and read the second one).
- **Sources:** our design.
- **Baseline:** no rule covers a split that leaves the second table without a heading at commit 37105ab.
- **Arabic and RTL:** Headings read in their own language and direction.

### DSG-36702 A split table a reader searches

- **Parent / sub-features:** child of DSG-36700, children DSG-36702.1 (the search), DSG-36702.2 (the reader), DSG-36702.3 (limits)
- **What it does:** Lets a reader find a value in either table after a split, and never leaves the second table out of the page's own search.
- **Rules and edge cases:**
  - 1. A reader finds values in both tables after a split, on the rule in DSG-35600.
  - 2. The app never leaves the second table out of the page's own search, on the rule in DSG-36704.
  - 3. A reader who searches sees which table holds the value, on the rule in DSG-36702.
  - 4. The app never changes the reader's own search words, on the rule in DSG-36702.
  - 5. A reader who jumps to it sees the value in its own table, on the rule in DSG-36700.
  - 6. The app never counts the two tables as one for a jump, on the rule in DSG-36704.
  - 7. A reader who searches a value in neither sees one plain line, on the rule in DSG-36702.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: searched after a split.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36700.
- **Acceptance:**
  - [ ] Both searched.
  - [ ] Table named.
  - [ ] Words kept.
  - [ ] Jump lands right.
  - [ ] Empty result plain.
- **Test plan:** unit (search path), manual script (search a value in the second table).
- **Sources:** our design.
- **Baseline:** no rule covers a split table a reader searches at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-36703 A split the user makes inside a printed page

- **Parent / sub-features:** child of DSG-36700, children DSG-36703.1 (the print), DSG-36703.2 (the user), DSG-36703.3 (limits)
- **What it does:** Keeps a split table's rows together on a printed sheet, and never starts the second table at the foot of a page with no rows under it.
- **Rules and edge cases:**
  - 1. A printed split table keeps its rows together, on the rule in DSG-32700.
  - 2. The app never leaves a heading at the foot of a sheet with no rows, on the rule in DSG-36704.
  - 3. A user who prints sees both tables named, on the rule in DSG-36703.
  - 4. The app never changes the values for the sheet, on the rule in DSG-36703.
  - 5. A reader who reads the sheet sees each table whole, on the rule in DSG-36700.
  - 6. The app never counts the sheet break as a third table, on the rule in DSG-36704.
  - 7. A user who prints one table only sees it whole, on the rule in DSG-36703.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the print preview; states: split table printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36700.
- **Acceptance:**
  - [ ] Rows together.
  - [ ] No orphan heading.
  - [ ] Both named.
  - [ ] Values kept.
  - [ ] One table print works.
- **Test plan:** unit (print path), manual script (print a split table near a page break).
- **Sources:** our design.
- **Baseline:** no rule covers a split inside a printed page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-36704 What a split never changes

- **Parent / sub-features:** child of DSG-36700, children DSG-36704.1 (the limits), DSG-36704.2 (the user), DSG-36704.3 (limits)
- **What it does:** Keeps a split a change to how one table is laid out, and never a change to its values, its page or another block.
- **Rules and edge cases:**
  - 1. A split never changes a value in either table, on the rule in DSG-36704.
  - 2. A split never changes the page's own block order, on the rule in DSG-36704.
  - 3. A split never changes another table's own values, on the rule in DSG-36704.
  - 4. A split never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A split never changes what a reader's own search finds, on the rule in DSG-36704.
  - 6. A split never changes the page's own name, on the rule in DSG-36704.
  - 7. A split never changes a block the user keeps off the printed sheet, on the rule in DSG-34900.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any split.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36700.
- **Acceptance:**
  - [ ] Values kept.
  - [ ] Order kept.
  - [ ] Other tables kept.
  - [ ] Search kept.
  - [ ] Name kept.
- **Test plan:** unit (no stored change), manual script (split a table and compare the values).
- **Sources:** our design.
- **Baseline:** no rule covers what a split never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
