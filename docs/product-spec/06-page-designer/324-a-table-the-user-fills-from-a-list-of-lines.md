# 06.324 Page designer: a table the user fills from a list of lines

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block whose text the user pastes from a spreadsheet is DSG-26700, a table the user splits in two is DSG-31200, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-32400 A table the user fills from a list of lines

- **Parent / sub-features:** child of DSG-26700, children DSG-32400.1 (the fill), DSG-32400.2 (the reader), DSG-32400.3 (limits)
- **What it does:** Turns lines the user pastes into a table's own rows and columns, and never drops a line.
- **Rules and edge cases:**
  - 1. Pasted lines become one row each in the table, on the rule in DSG-26700.
  - 2. The app never drops a line it cannot split, on the rule in DSG-32404.
  - 3. A user who pastes sees a plain preview of the rows before they land, on the rule in DSG-32400.
  - 4. The app never guesses a column count the user did not show, on the rule in DSG-32400.
  - 5. A reader sees the rows in the order they were pasted, on the rule in DSG-32402.
  - 6. The app never counts a pasted line as a new block, on the rule in DSG-32404.
  - 7. A user who pastes again sees the new lines added below, on the rule in DSG-32401.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: filled.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-26700.
- **Acceptance:**
  - [ ] One row per line.
  - [ ] No line dropped.
  - [ ] Preview shown.
  - [ ] No guessed columns.
  - [ ] Second paste appends.
- **Test plan:** unit (fill path), manual script (paste ten lines into an empty table).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the table's own rows at commit 37105ab and no rule covers filling a table from lines.
- **Arabic and RTL:** The cells keep their own direction.

### DSG-32401 A line with a different number of columns

- **Parent / sub-features:** child of DSG-32400, children DSG-32401.1 (the uneven line), DSG-32401.2 (the reader), DSG-32401.3 (limits)
- **What it does:** Says plainly when a pasted line has more or fewer columns than the table, and never pads it with guesses.
- **Rules and edge cases:**
  - 1. A line with fewer columns shows one plain note to the user, on the rule in DSG-32400.
  - 2. The app never fills a missing cell with a guess, on the rule in DSG-32404.
  - 3. A user who sees the note can fix the line or keep it short, on the rule in DSG-32401.
  - 4. The app never cuts a line with too many columns, on the rule in DSG-32401.
  - 5. A reader sees an empty cell as empty, on the rule in DSG-32400.
  - 6. The app never counts an uneven line as a broken table, on the rule in DSG-32404.
  - 7. A user who fixes the line sees the note go, on the rule in DSG-32401.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: uneven line.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-32400.
- **Acceptance:**
  - [ ] Note shown.
  - [ ] Nothing guessed.
  - [ ] Line fixable.
  - [ ] Nothing cut.
  - [ ] Empty cell stays empty.
- **Test plan:** unit (uneven path), manual script (paste lines with three and five columns into a four column table).
- **Sources:** our design.
- **Baseline:** no rule covers a line with a different number of columns at commit 37105ab.
- **Arabic and RTL:** The note reads in the user's own direction.

### DSG-32402 A line with a separator the user did not mean

- **Parent / sub-features:** child of DSG-32400, children DSG-32402.1 (the separator), DSG-32402.2 (the reader), DSG-32402.3 (limits)
- **What it does:** Splits pasted lines only on the separator the user picks, and never splits on a comma inside a value.
- **Rules and edge cases:**
  - 1. A user picks the separator their lines use, on the rule in DSG-32400.
  - 2. The app never splits a cell on a separator inside a value, on the rule in DSG-32404.
  - 3. A user who picks commas sees quoted values kept whole, on the rule in DSG-32402.
  - 4. The app never changes a value's own words for a separator, on the rule in DSG-32402.
  - 5. A reader sees the value as the user pasted it, on the rule in DSG-32400.
  - 6. The app never counts a quoted value as two cells, on the rule in DSG-32404.
  - 7. A user who picks tabs instead sees the same rows split on tabs, on the rule in DSG-32402.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: separator picked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-32400.
- **Acceptance:**
  - [ ] Separator pickable.
  - [ ] Quoted values whole.
  - [ ] Values unchanged.
  - [ ] One cell per value.
  - [ ] Tabs work too.
- **Test plan:** unit (separator path), manual script (paste values with commas inside quotes).
- **Sources:** our design.
- **Baseline:** no rule covers a separator the user did not mean at commit 37105ab.
- **Arabic and RTL:** The values keep their own direction.

### DSG-32403 A table filled from a list a reader sent

- **Parent / sub-features:** child of DSG-32400, children DSG-32403.1 (the reader's list), DSG-32403.2 (the reader), DSG-32403.3 (limits)
- **What it does:** Fills a table from lines a reader sent, and never keeps the reader's own message in the page.
- **Rules and edge cases:**
  - 1. A user pastes lines a reader sent into a table, on the rule in DSG-32400.
  - 2. The app never keeps the reader's own message in the page, on the rule in DSG-32404.
  - 3. A user who pastes sees only the lines, not the message around them, on the rule in DSG-32403.
  - 4. The app never shows a reader another reader's own lines, on the rule in DSG-32403.
  - 5. A reader of the page sees the table as the user filled it, on the rule in DSG-32400.
  - 6. The app never counts a reader's own lines as a comment, on the rule in DSG-32404.
  - 7. A user who pastes from another reader later sees the rows added, on the rule in DSG-32403.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: filled from a message.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-32400.
- **Acceptance:**
  - [ ] Lines become rows.
  - [ ] Message not kept.
  - [ ] Only lines pasted.
  - [ ] Other readers' lines hidden.
  - [ ] Later paste appends.
- **Test plan:** unit (message path), manual script (paste lines from a message into a table).
- **Sources:** our design.
- **Baseline:** no rule covers a table filled from a list a reader sent at commit 37105ab.
- **Arabic and RTL:** Direction follows each cell's own text.

### DSG-32404 What a fill never changes

- **Parent / sub-features:** child of DSG-32400, children DSG-32404.1 (the limits), DSG-32404.2 (the reader), DSG-32404.3 (limits)
- **What it does:** Keeps a fill a way to put lines into rows, and never a change to the lines' own words or to the page around them.
- **Rules and edge cases:**
  - 1. A fill never changes a line's own words, on the rule in DSG-32404.
  - 2. A fill never changes the table's own column names, on the rule in DSG-32404.
  - 3. A fill never changes the table's own sort, on the rule in DSG-28600.
  - 4. A fill never changes what a search finds in the table, on the rule in DSG-27900.
  - 5. A fill never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A fill never changes another block's own rows, on the rule in DSG-32404.
  - 7. A fill never changes what the app stores about a reader, on the rule in DSG-32404.
- **Data:** none.
- **API and events:** none.
- **UI:** the table; states: any fill.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-32400.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Column names kept.
  - [ ] Sort kept.
  - [ ] Search kept.
  - [ ] Other blocks kept.
- **Test plan:** unit (no stored change), manual script (fill a table twice and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a fill never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
