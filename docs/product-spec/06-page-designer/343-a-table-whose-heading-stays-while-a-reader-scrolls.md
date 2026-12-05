# 06.343 Page designer: a table whose own heading stays while a reader scrolls

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table the user sorts by one column is DSG-28600, a table whose header repeats on printed sheets is DSG-30500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-34300 A table whose own heading stays while a reader scrolls

- **Parent / sub-features:** child of DSG-28600, children DSG-34300.1 (the heading), DSG-34300.2 (the reader), DSG-34300.3 (limits)
- **What it does:** Keeps a long table's own heading row in view while a reader scrolls it, and never covers the page's own words with it.
- **Rules and edge cases:**
  - 1. A long table keeps its heading row in view, on the rule in DSG-28600.
  - 2. The app never covers the page's own words with a heading row, on the rule in DSG-34304.
  - 3. A user who scrolls the table sees the headings where they are, on the rule in DSG-34300.
  - 4. The app never changes a heading's own words for the view, on the rule in DSG-34300.
  - 5. A reader who scrolls sees which column is which, on the rule in DSG-34302.
  - 6. The app never counts a staying heading as a second row, on the rule in DSG-34304.
  - 7. A user who shortens the table sees it as any other, on the rule in DSG-34301.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: heading stays.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-28600.
- **Acceptance:**
  - [ ] Heading stays.
  - [ ] Words not covered.
  - [ ] Headings in place.
  - [ ] Words kept.
  - [ ] Short table fine.
- **Test plan:** unit (heading path), manual script (scroll a table of forty rows).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the table's own rows at commit 37105ab and no rule covers a heading row that stays.
- **Arabic and RTL:** The heading follows the table's own direction.

### DSG-34301 A table with no heading row

- **Parent / sub-features:** child of DSG-34300, children DSG-34301.1 (the missing heading), DSG-34301.2 (the reader), DSG-34301.3 (limits)
- **What it does:** Shows a table with no heading row as it is, and never invents headings for a reader.
- **Rules and edge cases:**
  - 1. A table with no heading row shows without one, on the rule in DSG-28600.
  - 2. The app never invents headings for a reader, on the rule in DSG-34304.
  - 3. A reader who scrolls sees no staying row, on the rule in DSG-34301.
  - 4. The app never takes the table's own first row as a heading, on the rule in DSG-34301.
  - 5. A user who marks a row as the heading sees it stay, on the rule in DSG-34300.
  - 6. The app never counts a first row as a heading, on the rule in DSG-34304.
  - 7. A user who clears the heading sees no staying row again, on the rule in DSG-34301.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: no heading.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-34300.
- **Acceptance:**
  - [ ] No invented headings.
  - [ ] Nothing stays.
  - [ ] First row not used.
  - [ ] Marking works.
  - [ ] Clearing works.
- **Test plan:** unit (no heading path), manual script (scroll a table with no heading row).
- **Sources:** our design.
- **Baseline:** no rule covers a table with no heading row at commit 37105ab.
- **Arabic and RTL:** Direction follows the table's own text.

### DSG-34302 A reader who reads the table on a phone

- **Parent / sub-features:** child of DSG-34300, children DSG-34302.1 (the phone), DSG-34302.2 (the reader), DSG-34302.3 (limits)
- **What it does:** Keeps the heading row in view on a phone while the table scrolls sideways, and never lets a reader lose track of a column.
- **Rules and edge cases:**
  - 1. A heading row stays in view on a phone, on the rule in DSG-28600.
  - 2. The app never lets a reader lose track of a column, on the rule in DSG-34304.
  - 3. A reader who scrolls sideways sees the headings move with their column, on the rule in DSG-34302.
  - 4. The app never changes a heading's own words on a phone, on the rule in DSG-34302.
  - 5. A user who reads the same table on a phone sees the same, on the rule in DSG-34300.
  - 6. The app never counts a sideways scroll as a new table, on the rule in DSG-34304.
  - 7. A reader who goes back to the first column sees the headings again, on the rule in DSG-34302.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: phone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-34300.
- **Acceptance:**
  - [ ] Heading stays.
  - [ ] Columns trackable.
  - [ ] Headings move with them.
  - [ ] Words kept.
  - [ ] Back to first column.
- **Test plan:** unit (phone path), manual script (scroll a wide table sideways on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a heading row on a phone at commit 37105ab.
- **Arabic and RTL:** The headings follow the table's own direction.

### DSG-34303 A heading the user wants on printed sheets too

- **Parent / sub-features:** child of DSG-34300, children DSG-34303.1 (the print), DSG-34303.2 (the reader), DSG-34303.3 (limits)
- **What it does:** Repeats the heading row on every printed sheet of a long table, and never prints a sheet of rows with no headings.
- **Rules and edge cases:**
  - 1. A printed long table repeats its heading row, on the rule in DSG-30500.
  - 2. The app never prints a sheet of rows with no headings, on the rule in DSG-34304.
  - 3. A user who prints sees one plain line that the headings repeat, on the rule in DSG-34303.
  - 4. The app never changes a heading's own words for a print, on the rule in DSG-34303.
  - 5. A reader who reads the sheets sees the headings on each, on the rule in DSG-34300.
  - 6. The app never counts a repeated heading as an extra row, on the rule in DSG-34304.
  - 7. A user who prints a short table sees one heading, on the rule in DSG-34303.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the print preview; states: repeated headings.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-34300.
- **Acceptance:**
  - [ ] Headings repeat.
  - [ ] No bare sheet.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Short table once.
- **Test plan:** unit (print path), manual script (print a table of sixty rows).
- **Sources:** our design.
- **Baseline:** no rule covers a heading row repeated on printed sheets at commit 37105ab.
- **Arabic and RTL:** Direction follows the table's own text.

### DSG-34304 What a staying heading never changes

- **Parent / sub-features:** child of DSG-34300, children DSG-34304.1 (the limits), DSG-34304.2 (the reader), DSG-34304.3 (limits)
- **What it does:** Keeps a heading row a way to read a table, and never a change to the table's own rows, its sort or the page around it.
- **Rules and edge cases:**
  - 1. A staying heading never changes the table's own rows, on the rule in DSG-34304.
  - 2. A staying heading never changes the table's own sort, on the rule in DSG-28600.
  - 3. A staying heading never changes a heading's own words, on the rule in DSG-34304.
  - 4. A staying heading never changes the page's own blocks around it, on the rule in DSG-34304.
  - 5. A staying heading never changes what a search finds in the table, on the rule in DSG-27900.
  - 6. A staying heading never changes a reader's own notes or ticks, on the rule in DSG-34304.
  - 7. A staying heading never changes what the app stores about a reader, on the rule in DSG-34304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any heading.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-34300.
- **Acceptance:**
  - [ ] Rows kept.
  - [ ] Sort kept.
  - [ ] Words kept.
  - [ ] Blocks kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (scroll a table and compare its rows).
- **Sources:** our design.
- **Baseline:** no rule covers what a staying heading never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
