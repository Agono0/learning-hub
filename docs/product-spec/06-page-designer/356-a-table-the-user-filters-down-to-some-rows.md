# 06.356 Page designer: a table the user filters down to some rows

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table filled from lines is DSG-32400, a heading that stays while a reader scrolls is DSG-34300, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-35600 A table the user filters down to some rows

- **Parent / sub-features:** child of DSG-32400, children DSG-35600.1 (the filter), DSG-35600.2 (the user), DSG-35600.3 (limits)
- **What it does:** Shows only the rows a user picks out, and never changes the rows the table holds.
- **Rules and edge cases:**
  - 1. A user filters a table down to some rows, on the rule in DSG-32400.
  - 2. The app never changes the rows the table holds, on the rule in DSG-35604.
  - 3. A user who filters sees how many rows are shown, on the rule in DSG-35600.
  - 4. The app never changes the columns the user set for a filter, on the rule in DSG-35600.
  - 5. A reader who opens the page sees the filtered table, on the rule in DSG-35602.
  - 6. The app never counts a filter as a deleted row, on the rule in DSG-35604.
  - 7. A user who clears it sees every row again, on the rule in DSG-35601.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: filtered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-32400.
- **Acceptance:**
  - [ ] Filter applied.
  - [ ] Rows kept.
  - [ ] Count shown.
  - [ ] Columns kept.
  - [ ] Clear works.
- **Test plan:** unit (filter path), manual script (filter a table to two rows).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers filtering a table's rows.
- **Arabic and RTL:** The rows read in the reader's own direction.

### DSG-35601 A filter that matches nothing

- **Parent / sub-features:** child of DSG-35600, children DSG-35601.1 (the empty table), DSG-35601.2 (the user), DSG-35601.3 (limits)
- **What it does:** Says plainly when a filter matches no rows, and never shows an empty table as if the page were broken.
- **Rules and edge cases:**
  - 1. A filter matching nothing says so in plain words, on the rule in DSG-32400.
  - 2. The app never shows an empty table without a word, on the rule in DSG-35604.
  - 3. A user who sees it can change the filter, on the rule in DSG-35601.
  - 4. The app never changes the table's own rows for the filter, on the rule in DSG-35601.
  - 5. A reader who opens the page sees the line and the columns, on the rule in DSG-35600.
  - 6. The app never counts the empty table as a broken block, on the rule in DSG-35604.
  - 7. A user who widens the filter sees rows again, on the rule in DSG-35601.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: nothing matches.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Never a bare empty table.
  - [ ] Filter changeable.
  - [ ] Rows kept.
  - [ ] Widening works.
- **Test plan:** unit (empty path), manual script (filter for a word no row holds).
- **Sources:** our design.
- **Baseline:** no rule covers a filter that matches nothing at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-35602 A filtered table a reader wants whole

- **Parent / sub-features:** child of DSG-35600, children DSG-35602.1 (the reader), DSG-35602.2 (the reader), DSG-35602.3 (limits)
- **What it does:** Lets a reader see the rows the user filtered out, and never lets them change what the page shows to others.
- **Rules and edge cases:**
  - 1. A reader sees a plain way to show every row, on the rule in DSG-32400.
  - 2. The app never lets a reader change what the page shows to others, on the rule in DSG-35604.
  - 3. A reader who shows all sees the table with its heading in place, on the rule in DSG-34300.
  - 4. The app never changes the table's own rows for a reader, on the rule in DSG-35602.
  - 5. A user who looks sees their own filter still set, on the rule in DSG-35600.
  - 6. The app never counts a reader's look as an edit, on the rule in DSG-35604.
  - 7. A reader who prints sees the rows shown on screen, on the rule in DSG-35602.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: reader shows all.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35600.
- **Acceptance:**
  - [ ] Reader can show all.
  - [ ] Nothing changed for others.
  - [ ] Heading stays.
  - [ ] Rows kept.
  - [ ] Print matches screen.
- **Test plan:** unit (reader path), manual script (open a filtered table as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a reader wanting a filtered table whole at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own reading direction.

### DSG-35603 A filter on a column the user later takes out

- **Parent / sub-features:** child of DSG-35600, children DSG-35603.1 (the column), DSG-35603.2 (the user), DSG-35603.3 (limits)
- **What it does:** Says plainly when a filter rests on a column the user took out, and never leaves the table filtered by something nobody can see.
- **Rules and edge cases:**
  - 1. A filter on a removed column says so in plain words, on the rule in DSG-32400.
  - 2. The app never leaves a table filtered by a column nobody can see, on the rule in DSG-35604.
  - 3. A user who sees the line can clear the filter or put the column back, on the rule in DSG-35603.
  - 4. The app never changes the table's own rows for the removal, on the rule in DSG-35603.
  - 5. A reader who opens the page sees every row until the user decides, on the rule in DSG-35600.
  - 6. The app never counts the removal as a filter change, on the rule in DSG-35604.
  - 7. A user who puts the column back sees the filter work again, on the rule in DSG-35603.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: filter on a missing column.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing hidden silently.
  - [ ] Both ways offered.
  - [ ] Rows kept.
  - [ ] Column back works.
- **Test plan:** unit (column path), manual script (filter on a column and then remove it).
- **Sources:** our design.
- **Baseline:** no rule covers a filter on a column later taken out at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-35604 What a filter never changes

- **Parent / sub-features:** child of DSG-35600, children DSG-35604.1 (the limits), DSG-35604.2 (the user), DSG-35604.3 (limits)
- **What it does:** Keeps a filter a choice of rows to show, and never a change to the rows, the columns or the page.
- **Rules and edge cases:**
  - 1. A filter never changes the table's own rows, on the rule in DSG-35604.
  - 2. A filter never changes the table's own columns, on the rule in DSG-35604.
  - 3. A filter never changes the page's own text around it, on the rule in DSG-35604.
  - 4. A filter never changes the page's own order, on the rule in DSG-35604.
  - 5. A filter never changes another table's own rows, on the rule in DSG-35604.
  - 6. A filter never changes what a reader's own search finds, on the rule in DSG-35604.
  - 7. A filter never changes the page's own tokens, on the rule in DSG-28200.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any filter.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35600.
- **Acceptance:**
  - [ ] Rows kept.
  - [ ] Columns kept.
  - [ ] Text kept.
  - [ ] Order kept.
  - [ ] Other tables kept.
- **Test plan:** unit (no stored change), manual script (filter a table and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a filter never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
