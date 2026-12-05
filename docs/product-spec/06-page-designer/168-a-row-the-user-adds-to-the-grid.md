# 06.168 Page designer: a row the user adds to the grid

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The grid and snapping are DSG-2500 and a block outside the grid is DSG-7700. Positions are written through `packages/db/src/repos/canvas.ts`.

### DSG-16800 A row the user adds to the grid

- **Parent / sub-features:** child of DSG-2500, children DSG-16800.1 (the row), DSG-16800.2 (the blocks), DSG-16800.3 (limits)
- **What it does:** Adds an empty row to a page and keeps the blocks around it where they were.
- **Rules and edge cases:**
  - 1. A new row is added where the user asked and the app never appends it at the page's end.
  - 2. The app moves the blocks below the new row down by one and the app never leaves a block on top of it.
  - 3. The app keeps every block's own settings and its id through the shift.
  - 4. The app never changes a block's width for a new row.
  - 5. The app keeps the page's own height and the app never grows it past what the page allows, on the rule in DSG-12800.
  - 6. The app never adds a row the page cannot hold and stops at the page's limit without a message.
  - 7. The app keeps the reading order of the blocks and the app never puts the new row before them, on the rule in DSG-6200.
- **Data:** blocks.position shifted for the blocks below.
- **API and events:** POST `/api/pages/:id/rows`.
- **UI:** the page body; states: row added.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, grid layout (path unknown at 37105ab).
- **Dependencies:** DSG-2500, DSG-7700, DSG-6200.
- **Acceptance:**
  - [ ] Row added where asked.
  - [ ] Blocks below shifted.
  - [ ] Settings and ids kept.
  - [ ] Widths kept.
  - [ ] Reading order kept.
- **Test plan:** unit (add a row), manual script (add a row in the middle of a page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block positions at commit 37105ab and no rule covers adding a row.
- **Arabic and RTL:** The new row keeps the page's direction and the app never shifts its columns to the other side.

### DSG-16801 A row the user deletes

- **Parent / sub-features:** child of DSG-16800, children DSG-16801.1 (the delete), DSG-16801.2 (the blocks), DSG-16801.3 (limits)
- **What it does:** Takes a row out without deleting the blocks that sat in it.
- **Rules and edge cases:**
  - 1. Deleting a row that holds blocks is refused and the app says in one line that the row has blocks in it.
  - 2. The app never deletes a block for a row delete.
  - 3. The app deletes an empty row and moves the blocks below up by one.
  - 4. The app never closes the gap by stretching a block to fill it.
  - 5. The app keeps the page's height and the app never shrinks it below its content.
  - 6. The app never asks the user whether to delete the blocks too.
  - 7. Undoing a row delete puts the row and the blocks' places back, on the rule in DSG-11100.
- **Data:** blocks.position shifted for the blocks below.
- **API and events:** DELETE `/api/pages/:id/rows/:rowId`.
- **UI:** the page body; states: empty row, row with blocks.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16800, DSG-11100.
- **Acceptance:**
  - [ ] Row with blocks refused.
  - [ ] One line shown.
  - [ ] Empty row removed.
  - [ ] Blocks moved up.
  - [ ] Undo restores.
- **Test plan:** unit (delete rows), manual script (delete an empty row and a row with a block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers deleting a row at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16802 A row added while another person edits the page

- **Parent / sub-features:** child of DSG-16800, children DSG-16802.1 (the other editor), DSG-16802.2 (the blocks), DSG-16802.3 (limits)
- **What it does:** Keeps both editors' blocks in place when one adds a row.
- **Rules and edge cases:**
  - 1. A row added by one person shifts the blocks for both and the app never leaves the other editor's blocks where they were.
  - 2. The app keeps the other editor's cursor block and its own place on the page.
  - 3. The app never moves the other editor's scroll to show the new row.
  - 4. A block the other editor drops at the same moment keeps its place in the new layout and the app never puts it on top of another.
  - 5. The app never tells the other editor who added the row.
  - 6. The app never shows a line about a row arriving.
  - 7. The app keeps both editors' undo separate and the app never undoes another person's row, on the rule in DSG-13700.
- **Data:** none beyond blocks.
- **API and events:** `page.rows.changed` sent to the page's other editor.
- **UI:** the page body; states: row added by another.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, live page channel (path unknown).
- **Dependencies:** DSG-16800, DSG-10200, DSG-13700.
- **Acceptance:**
  - [ ] Blocks shifted for both.
  - [ ] Cursor block kept.
  - [ ] Scroll not moved.
  - [ ] Undo kept separate.
  - [ ] No line shown.
- **Test plan:** unit (row added during another's edit), manual script (two editors, add a row).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a row added during another's edit at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16803 A row added on a page at its limit

- **Parent / sub-features:** child of DSG-16800, children DSG-16803.1 (the limit), DSG-16803.2 (the words), DSG-16803.3 (limits)
- **What it does:** Stops a page from growing past its row limit and says why in one line.
- **Rules and edge cases:**
  - 1. A page at its row limit refuses a new row and the app says in one line that the page is full.
  - 2. The app keeps every block where it was and the app never shifts one for a refused row.
  - 3. The app never removes a block to make room for a row.
  - 4. The app never offers a larger limit in a message.
  - 5. The app keeps the page saveable after the refusal and the app never blocks a save.
  - 6. The app never counts a refused row.
  - 7. The app shows the page's own limit in its settings and the app never shows it on the page.
- **Data:** none.
- **API and events:** the row endpoint refuses a page at its limit.
- **UI:** the page body; states: room for a row, page full.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16800, DSG-4900, DSG-10600.
- **Acceptance:**
  - [ ] Row refused.
  - [ ] One line shown.
  - [ ] Blocks unchanged.
  - [ ] Save still works.
  - [ ] Limit shown in settings only.
- **Test plan:** unit (page at its limit), manual script (add rows until the page is full).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a page at its row limit at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### DSG-16804 What a row never does

- **Parent / sub-features:** child of DSG-16800, children DSG-16804.1 (no copy), DSG-16804.2 (no report), DSG-16804.3 (limits)
- **What it does:** Keeps a row from copying blocks, changing a page's width or reporting the user.
- **Rules and edge cases:**
  - 1. A row never copies a block into itself and the app never duplicates a block to fill it.
  - 2. The app never changes the page's own width for a row, on the rule in DSG-13500.
  - 3. The app never changes a block's height to make a row taller.
  - 4. The app never reports a row change and never counts rows.
  - 5. The app never shows a line suggesting the user add a row.
  - 6. The app never keeps an empty row in a page's print or export.
  - 7. The help states in one sentence that a row is space on the page, not a block.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16800, DSG-13500, DSG-9500.
- **Acceptance:**
  - [ ] No block copied.
  - [ ] Width unchanged.
  - [ ] Nothing reported.
  - [ ] Not printed when empty.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (add a row and print the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a row may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
