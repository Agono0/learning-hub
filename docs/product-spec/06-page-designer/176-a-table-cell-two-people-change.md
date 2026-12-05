# 06.176 Page designer: a table cell two people change

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table block is DSG-13600 and comments on blocks are DSG-2100. Tables are read through `packages/db/src/repos/canvas.ts`.

### DSG-17600 A table cell two people change at once

- **Parent / sub-features:** child of DSG-13600, children DSG-17600.1 (the cell), DSG-17600.2 (the people), DSG-17600.3 (limits)
- **What it does:** Keeps one cell's text when two people type in it at the same moment.
- **Rules and edge cases:**
  - 1. A cell typed in by two people keeps the text of the one who stopped last and the app never shows both texts inside the cell.
  - 2. The app keeps the other text where the user can reach it and the app never drops it.
  - 3. The app never splits one cell into two cells for a clash.
  - 4. The app never shows a line about a clash in the table.
  - 5. The app keeps the table's own row and column count.
  - 6. The app records the change in the page's history once, on the rule in DSG-2200.
  - 7. A guest typing in a cell follows the same rule as the owner, on the rule in DSG-2900.
- **Data:** the cell's text.
- **API and events:** none.
- **UI:** the table block; states: one writer, two writers.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-13600, DSG-2200, DSG-2900.
- **Acceptance:**
  - [ ] Last text kept.
  - [ ] Other text reachable.
  - [ ] Cell count kept.
  - [ ] No line in the table.
  - [ ] One history entry.
- **Test plan:** unit (two writers on one cell), manual script (type in one cell from two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block text at commit 37105ab and no rule covers one cell with two writers.
- **Arabic and RTL:** The cell takes the table's direction and each kept text keeps its own.

### DSG-17601 A cell whose text is longer than the column

- **Parent / sub-features:** child of DSG-17600, children DSG-17601.1 (the text), DSG-17601.2 (the column), DSG-17601.3 (limits)
- **What it does:** Keeps a long cell readable without moving the columns beside it.
- **Rules and edge cases:**
  - 1. A cell whose text is longer than its column wraps and the app never hides the rest of the text.
  - 2. The app never widens the column for one cell on its own.
  - 3. The app keeps the other columns where they were.
  - 4. The app never cuts a word in the middle to fit a column.
  - 5. The app keeps a number and a date on one line where they fit, on the rule in DSG-5200.
  - 6. The app never shows a line about a long cell.
  - 7. A cell with no text keeps its own height and the app never collapses the row.
- **Data:** none.
- **API and events:** none.
- **UI:** the table block; states: text fits, text wraps.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-17600, DSG-5200.
- **Acceptance:**
  - [ ] Text wraps.
  - [ ] No column widened.
  - [ ] Other columns kept.
  - [ ] No word cut.
  - [ ] Row height kept.
- **Test plan:** unit (long cell), manual script (type a long sentence into one cell).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` styles table blocks at commit 37105ab and no rule covers a long cell.
- **Arabic and RTL:** A wrapped cell breaks on the text's own direction.

### DSG-17602 A row one person adds and another removes

- **Parent / sub-features:** child of DSG-17600, children DSG-17602.1 (the row), DSG-17602.2 (the cells), DSG-17602.3 (limits)
- **What it does:** Keeps a removed row from taking cells another person just filled.
- **Rules and edge cases:**
  - 1. A row removed by one person stays removed and the app never brings it back for the other person's text.
  - 2. The app keeps the other person's cell text where the user can reach it and the app never drops it.
  - 3. The app never renumbers the rows the user can see.
  - 4. The app keeps the table's header row and the app never removes it.
  - 5. The app never shows a line about a removed row.
  - 6. The app records the removal in the history once.
  - 7. A table with one row keeps that row and the app never removes the last row, on the rule in DSG-13600.
- **Data:** the table's rows.
- **API and events:** none.
- **UI:** the table block; states: row removed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17600, DSG-13600.
- **Acceptance:**
  - [ ] Row stays removed.
  - [ ] Text reachable.
  - [ ] Rows not renumbered.
  - [ ] Header kept.
  - [ ] Last row kept.
- **Test plan:** unit (remove a row with a writer in it), manual script (fill a cell and remove its row from another device).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a row removed while it is being filled at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17603 A comment on a cell

- **Parent / sub-features:** child of DSG-17600, children DSG-17603.1 (the comment), DSG-17603.2 (the cell), DSG-17603.3 (limits)
- **What it does:** Keeps a comment attached to the cell it was written on when the table changes.
- **Rules and edge cases:**
  - 1. A comment written on a cell stays on that cell when rows above it are removed.
  - 2. The app keeps the comment when the cell's text changes and the app never removes it.
  - 3. The app never moves a comment to a neighbouring cell.
  - 4. The app keeps a comment on a removed row readable in the page's comments, on the rule in DSG-2100.
  - 5. The app never shows a comment to a guest who cannot read the page.
  - 6. The app never shows a line about a moved comment.
  - 7. A comment thread on a cell keeps its own order.
- **Data:** the comment and the cell it names.
- **API and events:** none.
- **UI:** the table block; states: comment on a cell.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17600, DSG-2100.
- **Acceptance:**
  - [ ] Comment stays on its cell.
  - [ ] Kept through a text change.
  - [ ] Not moved to a neighbour.
  - [ ] Readable after a row removal.
  - [ ] Hidden from a guest.
- **Test plan:** unit (comment anchor after row removal), manual script (comment on a cell, then remove a row above).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a comment anchored to a cell at commit 37105ab.
- **Arabic and RTL:** A comment follows its cell's direction.

### DSG-17604 What a shared cell never does

- **Parent / sub-features:** child of DSG-17600, children DSG-17604.1 (no merge), DSG-17604.2 (no report), DSG-17604.3 (limits)
- **What it does:** Keeps a cell from merging texts, judging people or reporting who typed what.
- **Rules and edge cases:**
  - 1. A cell never merges two people's texts word by word and the app never guesses what the user meant.
  - 2. The app never reports which person typed in which cell.
  - 3. The app never shows who typed in a cell to a guest, on the rule in DSG-4200.
  - 4. The app never blocks one person from typing while another types.
  - 5. The app never counts a cell as a change by the person who only opened the page.
  - 6. The app never sends a cell's text to another service.
  - 7. The help states in one sentence that a cell holds one text at a time.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17600, DSG-4200.
- **Acceptance:**
  - [ ] No merge.
  - [ ] Nothing reported.
  - [ ] Guest sees no author.
  - [ ] No block on typing.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (type in one cell from two devices and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a shared cell may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
