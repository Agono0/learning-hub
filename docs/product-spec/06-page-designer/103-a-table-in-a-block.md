# 06.103 Page designer: a table inside a block

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. Lists and formatting are DSG-8700; a checklist is DSG-9700; printing is DSG-9500.

### DSG-10400 A table block

- **Parent / sub-features:** child of DSG-8000, children DSG-10400.1 (cells), DSG-10400.2 (growing), DSG-10400.3 (limits)
- **What it does:** Gives a page a block of rows and columns for a small amount of compared detail.
- **Rules and edge cases:**
  - 1. A table block holds rows and columns of words, and a cell takes one line that wraps rather than a paragraph.
  - 2. A new row starts at the bottom, and pressing return in the last cell of a row starts the next row.
  - 3. A table holds at most six columns and two hundred rows, and the app refuses a seventh column in one line.
  - 4. A table never nests another table and never holds a list or a checklist.
  - 5. A cell's words can be bold, and a row's first cell can be made a heading for its row.
  - 6. Deleting the last cell of a table leaves the table with one empty row rather than removing the block.
  - 7. The app never fills a cell from another cell and never computes a figure from two cells.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering, block store.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] One line per cell.
  - [ ] Return makes the next row.
  - [ ] Six columns, two hundred rows.
  - [ ] No nesting.
  - [ ] No computed cells.
- **Test plan:** unit (cell and row edges, column cap), check a table at two hundred rows.
- **Sources:** our design.
- **Baseline:** `[ ]` no table block kind exists; a text block holds words and lists only.
- **Arabic and RTL:** A table in an Arabic page draws its first column at the right and its rows read right to left.

### DSG-10401 A table on a phone

- **Parent / sub-features:** child of DSG-10400, children DSG-10401.1 (width), DSG-10401.2 (scrolling), DSG-10401.3 (limits)
- **What it does:** Keeps a table readable on a narrow screen without the page scrolling sideways.
- **Rules and edge cases:**
  - 1. A table never widens the page, and a table wider than the screen scrolls inside its own block.
  - 2. The block's first column stays in place while the rest scrolls, so a reader keeps the row's subject in view.
  - 3. A cell's words wrap within the column rather than pushing the table wider.
  - 4. The app never hides a column on a narrow screen and never shows fewer columns than the table holds.
  - 5. A table with two columns fits a phone without scrolling, and the app gives each column half the width.
  - 6. The scroll inside a table never takes over the page's own scrolling, and a swipe along the page still moves the page.
  - 7. The app never draws a table as a list on a phone, since a reader comparing cells needs the columns.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid on a phone.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-10400.
- **Acceptance:**
  - [ ] Page never widens.
  - [ ] First column stays.
  - [ ] Words wrap in the column.
  - [ ] No column hidden.
  - [ ] Page scroll still works.
- **Test plan:** device check on a phone with a five column table, unit (column widths).
- **Sources:** our design.
- **Baseline:** `[ ]` no table block kind exists.
- **Arabic and RTL:** The first column sits at the right on an Arabic page.

### DSG-10402 A table printed

- **Parent / sub-features:** child of DSG-10400, children DSG-10402.1 (sheets), DSG-10402.2 (heading row), DSG-10402.3 (limits)
- **What it does:** Keeps a table's columns named on every sheet it runs onto.
- **Rules and edge cases:**
  - 1. A table prints with its first row repeated at the top of each sheet it runs onto, where that row was made a heading.
  - 2. A table breaks between rows and never inside a row.
  - 3. A table wider than the sheet is drawn at the sheet's width, and its cells wrap rather than running off the paper.
  - 4. The app never rotates a table to fit the paper and never asks for landscape on its own.
  - 5. A table's edges print as hairlines and its heading row prints in the app's heavier weight.
  - 6. A table of more than one sheet keeps its row order across the sheets.
  - 7. The app never splits a table into two tables on paper and never prints a row twice.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the browser print dialog.
- **Repo placement:** print styles.
- **Dependencies:** DSG-10400.
- **Acceptance:**
  - [ ] Heading row repeated.
  - [ ] Breaks between rows.
  - [ ] Cells wrap at the sheet width.
  - [ ] No rotation.
  - [ ] Row order kept.
- **Test plan:** print preview of a table over two sheets, read the heading rows.
- **Sources:** our design.
- **Baseline:** `[ ]` no print styles and no table block kind exist.
- **Arabic and RTL:** The printed table follows the page's direction.

### DSG-10403 A table shared with a reader

- **Parent / sub-features:** child of DSG-10400, children DSG-10403.1 (read only), DSG-10403.2 (find), DSG-10403.3 (limits)
- **What it does:** Shows a table to a reader as it stands, with no editing and no counting.
- **Rules and edge cases:**
  - 1. A reader's copy draws every cell and every column, and no cell responds to a press.
  - 2. A reader's find, where the app offers one, searches cells and reports a match in its row and column.
  - 3. The app never shows a reader a count of rows, a total or a summary under a table.
  - 4. A reader's copy keeps the table as it was when the page was opened, on the rule in DSG-10301.
  - 5. A page shared with editing lets the reader change cells on the same rules as the owner.
  - 6. The app never sorts a table for a reader and never reorders its rows.
  - 7. A table with a hidden row, where the page hides blocks, keeps no gap where the row stood.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-10400.
- **Acceptance:**
  - [ ] All cells drawn.
  - [ ] No cell pressable.
  - [ ] Find reports row and column.
  - [ ] No totals.
  - [ ] No sorting.
- **Test plan:** unit (find inside a table), check a reader's copy after an edit.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route draws a table.
- **Arabic and RTL:** Cells follow the page's direction.

### DSG-10404 What a table does not become

- **Parent / sub-features:** child of DSG-10400, children DSG-10404.1 (no sheet), DSG-10404.2 (no formulas), DSG-10404.3 (limits)
- **What it does:** Keeps a table a block of words and stops it growing into a sheet.
- **Rules and edge cases:**
  - 1. A table has no formula, no total, no sorting and no filter, and the app offers no control for any of them.
  - 2. A table holds no number format, no currency and no date type, and a cell's words are words.
  - 3. The app never imports a sheet into a table and never pastes a sheet's cells as anything but words, on the rule in DSG-10200.
  - 4. A table never becomes a checklist and never counts its rows.
  - 5. The app never colours a cell, and a row's shading comes from the block's surface rather than from a cell's setting.
  - 6. No copy calls a table a database, a sheet or a tracker.
  - 7. The help states in one sentence that a table holds words in rows and columns and works nothing out.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10400.
- **Acceptance:**
  - [ ] No formulas or totals.
  - [ ] No cell types.
  - [ ] No sheet import.
  - [ ] No cell colours.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no formula or sort path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no table block kind exists.
- **Arabic and RTL:** The sentence is translated.
