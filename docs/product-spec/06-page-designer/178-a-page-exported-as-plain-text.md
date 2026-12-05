# 06.178 Page designer: a page exported as plain text

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Copying a page is DSG-5200 and the list of block kinds is DSG-8800. Blocks are read through `packages/db/src/repos/canvas.ts`.

### DSG-17800 A page exported as plain text

- **Parent / sub-features:** child of DSG-5200, children DSG-17800.1 (the file), DSG-17800.2 (the blocks), DSG-17800.3 (limits)
- **What it does:** Writes a page's blocks into one text file in the order the user sees them.
- **Rules and edge cases:**
  - 1. An exported page holds its blocks in the order the user sees them and the app never sorts them.
  - 2. The app keeps each block's kind visible in the file so a reader can tell a heading from a paragraph.
  - 3. The app never puts a block the user hid into the file, on the rule in DSG-14103.
  - 4. The app keeps the page's own name as the file's first line.
  - 5. The app never adds a line the page does not hold.
  - 6. The app keeps the page's own text and the app never corrects a spelling or a space.
  - 7. A page with no blocks gives a file with its name and nothing else, on the rule in DSG-8800.
- **Data:** the page's blocks.
- **API and events:** none.
- **UI:** the export control; states: ready, exported.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, export path (path unknown at 37105ab).
- **Dependencies:** DSG-5200, DSG-14103, DSG-8800.
- **Acceptance:**
  - [ ] Blocks in page order.
  - [ ] Block kinds visible.
  - [ ] Hidden blocks left out.
  - [ ] Name first.
  - [ ] Empty page exports.
- **Test plan:** unit (export order), manual script (export a page with a heading, a list and a picture).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` reads blocks at commit 37105ab and no rule covers an export to a text file.
- **Arabic and RTL:** The file keeps the page's own direction and its text order.

### DSG-17801 A picture in an exported page

- **Parent / sub-features:** child of DSG-17800, children DSG-17801.1 (the picture), DSG-17801.2 (the text), DSG-17801.3 (limits)
- **What it does:** Keeps a picture from disappearing without trace when a page becomes text.
- **Rules and edge cases:**
  - 1. A picture in an exported page leaves a line where it sat and the app never drops it silently.
  - 2. The app writes the picture's own caption beside that line, on the rule in DSG-15500.
  - 3. The app never writes the picture's own alternative text into the file as if it were page text.
  - 4. The app never writes the picture's address into the file.
  - 5. The app keeps the order of pictures and text as the user sees them.
  - 6. The app never shows a line about a picture in the file.
  - 7. A picture with no caption leaves a line with nothing beside it.
- **Data:** none.
- **API and events:** none.
- **UI:** the exported file; states: picture, caption.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17800, DSG-15500.
- **Acceptance:**
  - [ ] Line where the picture sat.
  - [ ] Caption beside it.
  - [ ] Alternative text not written.
  - [ ] No address written.
  - [ ] Order kept.
- **Test plan:** unit (picture export line), manual script (export a page with two pictures and a caption).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a picture in an export at commit 37105ab.
- **Arabic and RTL:** The caption keeps its own direction.

### DSG-17802 An exported page with a table

- **Parent / sub-features:** child of DSG-17800, children DSG-17802.1 (the table), DSG-17802.2 (the file), DSG-17802.3 (limits)
- **What it does:** Keeps a table's cells in their rows when a page becomes text.
- **Rules and edge cases:**
  - 1. A table in an exported page keeps one line per row and the app never merges two rows.
  - 2. The app keeps each cell's text separated from its neighbour so a reader can tell them apart.
  - 3. The app never reorders a row to make the file look neater.
  - 4. The app keeps an empty cell as an empty place and the app never shifts the cells beside it.
  - 5. The app keeps the table's own header row first.
  - 6. The app never shows a line about a table.
  - 7. A table with one column exports one cell per line, on the rule in DSG-13600.
- **Data:** none.
- **API and events:** none.
- **UI:** the exported file; states: table.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17800, DSG-13600.
- **Acceptance:**
  - [ ] One line per row.
  - [ ] Cells separated.
  - [ ] Row order kept.
  - [ ] Empty cell kept as a place.
  - [ ] Header first.
- **Test plan:** unit (table export), manual script (export a page with a three column table).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a table in an export at commit 37105ab.
- **Arabic and RTL:** A right to left table exports its first column first.

### DSG-17803 An exported page a guest may read

- **Parent / sub-features:** child of DSG-17800, children DSG-17803.1 (the guest), DSG-17803.2 (the file), DSG-17803.3 (limits)
- **What it does:** Keeps a guest's export to the blocks the guest may read.
- **Rules and edge cases:**
  - 1. A guest who may read a page exports the blocks they can read and the app never includes a block they cannot, on the rule in DSG-4200.
  - 2. The app keeps comments out of a guest's file, on the rule in DSG-2100.
  - 3. The app never tells the owner that a guest exported the page.
  - 4. The app keeps the page's own name in the guest's file.
  - 5. The app never shows a line about a block being left out.
  - 6. The app keeps the guest's own text size out of the file.
  - 7. A guest whose access ends cannot export the page again.
- **Data:** none.
- **API and events:** none.
- **UI:** the export control; states: guest, owner.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17800, DSG-4200, DSG-2100.
- **Acceptance:**
  - [ ] Only readable blocks.
  - [ ] Comments left out.
  - [ ] Owner not told.
  - [ ] Name present.
  - [ ] No line about omissions.
- **Test plan:** unit (guest export scope), manual script (export a page as a guest with a comment on it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest's export at commit 37105ab.
- **Arabic and RTL:** The guest's file keeps the page's own direction.

### DSG-17804 What an export never does

- **Parent / sub-features:** child of DSG-17800, children DSG-17804.1 (no change), DSG-17804.2 (no report), DSG-17804.3 (limits)
- **What it does:** Keeps an export from changing the page, running on its own or leaving the user's device.
- **Rules and edge cases:**
  - 1. An export never changes the page and the app never records a history entry for it, on the rule in DSG-2200.
  - 2. The app never sends the file to another service and the app never mails it, on the rule in DSG-10000.
  - 3. The app never reports what a user exported.
  - 4. The app never starts an export on its own at a set time.
  - 5. The app never marks the page as shared because it was exported.
  - 6. The app never exports a page the user may not read.
  - 7. The help states in one sentence that an export is a copy of the page's text.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17800, DSG-2200, DSG-10000.
- **Acceptance:**
  - [ ] Page unchanged.
  - [ ] Nothing sent.
  - [ ] Nothing reported.
  - [ ] No timed export.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (export a page and check the history and the sharing state).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what an export may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
