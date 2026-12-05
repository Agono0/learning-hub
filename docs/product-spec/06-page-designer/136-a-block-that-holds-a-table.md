# 06.136 Page designer: a block that holds a table

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Blocks live in the block model at DSG-4000 and their appearance comes from `packages/core/src/design-tokens/index.ts`. The checklist block is DSG-9700 and the page's own width is DSG-13500.

### DSG-13600 A table block placed in a page

- **Parent / sub-features:** child of DSG-4000, children DSG-13600.1 (the grid), DSG-13600.2 (the header row), DSG-13600.3 (limits)
- **What it does:** Adds a block that holds rows and columns of short text, so a page can show a comparison without a picture.
- **Rules and edge cases:**
  - 1. A new table block starts with a header row and one row under it, and the app never starts it with an empty grid.
  - 2. The user sets the number of columns when placing the block and the app never adds a column on its own later.
  - 3. The block keeps its rows in the order the user put them and the app never sorts them.
  - 4. A table block sits in the page like any other block and moves with the arrow keys on the rule in DSG-12200.
  - 5. The app never merges two cells and never splits one.
  - 6. A table block never holds another block inside a cell.
  - 7. The app never shows a line about a table being empty.
- **Data:** blocks.kind `table`, blocks.body json holding rows as arrays of strings, migration 040.
- **API and events:** PATCH `/api/blocks/:id` with the table body; emits `block.updated`.
- **UI:** the block kind picker carries a table entry; states: empty cell, filled, editing a cell, offline (the block keeps what the user typed).
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web component for the block (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-12200, `packages/core/src/design-tokens/index.ts`.
- **Acceptance:**
  - [ ] Starts with a header row and one row.
  - [ ] Columns fixed at placement.
  - [ ] Row order kept.
  - [ ] Moves with the arrow keys.
  - [ ] No merge or split.
- **Test plan:** unit (table body read and write), UI (placing the block), visual check with three columns, manual script (move a table block).
- **Sources:** our design.
- **Baseline:** `[ ]` the block kinds at commit 37105ab carry no table kind, and `packages/db/src/repos/canvas.ts` stores block bodies as text.
- **Arabic and RTL:** Column order follows the document direction, so the first column sits on the right in a right to left page.

### DSG-13601 A row added to a table block

- **Parent / sub-features:** child of DSG-13600, children DSG-13601.1 (the new row), DSG-13601.2 (the focus), DSG-13601.3 (limits)
- **What it does:** Lets the user add a row at the end of a table and start typing in it without reaching for the mouse.
- **Rules and edge cases:**
  - 1. A row added to a table goes at the end and the app never puts it above the row the user was on.
  - 2. The app puts the cursor in the first cell of the new row and the user types straight away.
  - 3. A row added while the page is offline is kept and the app sends it when the page is back online.
  - 4. The app never adds a row when the user presses the key inside a cell that already has text after the cursor.
  - 5. The app never adds a row on its own when a cell's text runs past the cell's width.
  - 6. A row added to a table with no header row takes the first row's place and the app never leaves the table without a row.
  - 7. The app never shows a line after a row is added.
- **Data:** blocks.body json, rows array; migration 040.
- **API and events:** PATCH `/api/blocks/:id`; emits `block.updated`.
- **UI:** the table block; states: adding, added, offline queued.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`, web component (path unknown).
- **Dependencies:** DSG-13600.
- **Acceptance:**
  - [ ] Row goes at the end.
  - [ ] Cursor in the first cell.
  - [ ] Kept offline.
  - [ ] No row on a stray key.
  - [ ] Table never left empty.
- **Test plan:** unit (row append), UI (key handling in a cell), manual script (add three rows offline).
- **Sources:** our design.
- **Baseline:** `[ ]` no table block exists at commit 37105ab, so no row rule exists.
- **Arabic and RTL:** The first cell sits on the right in a right to left page and the cursor lands there.

### DSG-13602 A cell whose text is longer than its column

- **Parent / sub-features:** child of DSG-13600, children DSG-13602.1 (the wrap), DSG-13602.2 (the row height), DSG-13602.3 (limits)
- **What it does:** Keeps a table readable when one cell holds more text than its column has room for.
- **Rules and edge cases:**
  - 1. A cell's text wraps inside its column and the app never widens the column to fit the longest cell.
  - 2. A row grows taller to hold the tallest cell and the app never cuts a cell's text short.
  - 3. The app never shrinks a cell's text size to make it fit.
  - 4. A user who widens a column by dragging sees the text reflow and the app keeps the new column width with the block.
  - 5. A column dragged narrower than its header's longest word keeps that word whole and the app never breaks a word in the header.
  - 6. A cell with no text keeps its height and the app never collapses it.
  - 7. The app never shows a line about a long cell.
- **Data:** blocks.body json holds column widths as numbers, proposal, migration 040.
- **API and events:** PATCH `/api/blocks/:id` with the body.
- **UI:** the table block; states: wrapped, dragged, reset to equal columns.
- **Repo placement:** core block module (new), web component (path unknown).
- **Dependencies:** DSG-13600, DSG-13601.
- **Acceptance:**
  - [ ] Text wraps in the column.
  - [ ] Row grows.
  - [ ] Text size kept.
  - [ ] Column width kept.
  - [ ] Empty cell keeps height.
- **Test plan:** unit (column width maths), visual check with one long cell, manual script (drag a column).
- **Sources:** our design.
- **Baseline:** `[ ]` no table block and no column widths exist at commit 37105ab.
- **Arabic and RTL:** A dragged column keeps its place in the row in both directions, and a Latin word inside an Arabic cell stays whole.

### DSG-13603 A table block with a cell the user left empty

- **Parent / sub-features:** child of DSG-13600, children DSG-13603.1 (the empty cell), DSG-13603.2 (a row of empties), DSG-13603.3 (limits)
- **What it does:** Keeps an unfinished table honest, so an empty cell reads as a cell the user has not filled rather than as missing text.
- **Rules and edge cases:**
  - 1. An empty cell keeps its place in the row and the app never pulls the next cell's text into it.
  - 2. The app never writes a dash, a zero or a word into a cell the user left empty.
  - 3. A row whose cells are all empty stays in the table until the user removes it, and the app never removes it on its own.
  - 4. A user who deletes a row's text and leaves the page keeps the empty row when the page is opened again.
  - 5. The app never counts an empty cell as a filled one in any number it shows.
  - 6. A table whose header cells are empty still shows the grid lines and the app never hides the header.
  - 7. The app never shows a line about an empty cell.
- **Data:** blocks.body json, empty cells stored as an empty string, migration 040.
- **API and events:** PATCH `/api/blocks/:id`.
- **UI:** the table block; states: empty cell, empty row, header with no text.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-13600, DSG-13601.
- **Acceptance:**
  - [ ] Empty cell keeps its place.
  - [ ] Nothing written into it.
  - [ ] Empty row kept.
  - [ ] Empty row survives a reopen.
  - [ ] Header stays visible.
- **Test plan:** unit (empty cell round trip), manual script (leave a row empty, reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no table block exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13604 What a table block never does

- **Parent / sub-features:** child of DSG-13600, children DSG-13604.1 (no sums), DSG-13604.2 (no import), DSG-13604.3 (limits)
- **What it does:** Keeps the table a place for short text and nothing more, so it never turns into a spreadsheet or a data import.
- **Rules and edge cases:**
  - 1. The app never adds up, averages or compares the numbers in a table's cells.
  - 2. The app never reads a cell as a date, a currency or a formula.
  - 3. The app never imports a table from a file and never pastes a file's rows into cells.
  - 4. The app never sends a table's cells to a service, including the model features.
  - 5. The app never prints a table across two pages when it fits on one, on the rule in DSG-9500.
  - 6. The app never keeps a table's rows as a separate record the user can query.
  - 7. The help states in one sentence that a table block holds text only.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-13600, DSG-9500.
- **Acceptance:**
  - [ ] No sums.
  - [ ] No types read.
  - [ ] No import.
  - [ ] Nothing sent to a service.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a table body, manual script (paste a number and a date).
- **Sources:** our design.
- **Baseline:** `[ ]` no table block exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated, and numbers in cells show Arabic numerals under the numbers research file.
