# 06.220 Page designer: a block the user sets in two columns

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table block is DSG-10400, a block the user indents is DSG-21400, and a block's settings live in `packages/db/src/repos/canvas.ts`.

### DSG-22000 A block the user sets in two columns

- **Parent / sub-features:** child of DSG-21400, children DSG-22000.1 (the columns), DSG-22000.2 (the reader), DSG-22000.3 (limits)
- **What it does:** Sets one block's text in two columns across the page's width, and never turns the block into a table.
- **Rules and edge cases:**
  - 1. A block in two columns keeps its own text and its own order and the app never splits its words into cells, on the rule in DSG-10400.
  - 2. The app never shows the two columns as a table with rows a reader can edit.
  - 3. A block's own line breaks stay where the user put them and the app never moves a word across the column.
  - 4. The app never stores the columns as spaces and keeps them as the block's own setting.
  - 5. A block too short for two columns stays in one and the app never shows an empty second column.
  - 6. The app never applies two columns to a block the user did not pick, on the rule in DSG-21400.
  - 7. The app never shows the setting to the page's other readers as a change, on the rule in DSG-22003.
- **Data:** the block's own column setting.
- **API and events:** none.
- **UI:** the page; states: one column, two.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings; `apps/web/app/globals.css` for the columns.
- **Dependencies:** DSG-21400.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Not a table.
  - [ ] Line breaks kept.
  - [ ] Stored as a setting.
  - [ ] Short block unchanged.
- **Test plan:** unit (columns applied), manual script (set a paragraph in two columns and read it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's settings at commit 37105ab and no rule covers two columns.
- **Arabic and RTL:** The first column starts at the edge the page's direction begins at.

### DSG-22001 A block that does not fit two columns

- **Parent / sub-features:** child of DSG-22000, children DSG-22001.1 (the block), DSG-22001.2 (the reader), DSG-22001.3 (limits)
- **What it does:** Keeps a block readable when it cannot be split in two, and never leaves one column empty.
- **Rules and edge cases:**
  - 1. A block with a long word that cannot break stays in one column and the app never cuts the word, on the rule in DSG-21500.
  - 2. The app never shows a block whose second column holds one line.
  - 3. A block with a picture in it keeps the picture in one column and the app never splits the picture.
  - 4. A block with a table in it stays in one column, on the rule in DSG-10402.
  - 5. The app never tells the user that a block could not be split.
  - 6. The app never keeps the setting on a block that cannot use it.
  - 7. A block that grows past the limit later keeps its own setting for when it fits.
- **Data:** the block's own column setting.
- **API and events:** none.
- **UI:** the page; states: one column.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings.
- **Dependencies:** DSG-22000.
- **Acceptance:**
  - [ ] One column.
  - [ ] No cut word.
  - [ ] Picture not split.
  - [ ] Table in one column.
  - [ ] Setting kept for later.
- **Test plan:** unit (block that cannot split), manual script (set two columns on a block holding a table).
- **Sources:** our design.
- **Baseline:** no rule covers a block that cannot be split in two at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22002 Two columns on a narrow screen

- **Parent / sub-features:** child of DSG-22000, children DSG-22002.1 (the screen), DSG-22002.2 (the reader), DSG-22002.3 (limits)
- **What it does:** Puts a two column block back in one column on a narrow screen, and never squeezes the text into two thin strips.
- **Rules and edge cases:**
  - 1. A two column block shows in one column on a narrow screen and the app never keeps two columns too thin to read.
  - 2. The app never changes the block's own setting through what the screen shows, on the rule in DSG-22000.
  - 3. A block that was two columns on a wide screen is two again when the reader returns to one.
  - 4. The app never shortens the block's own words to fit two columns.
  - 5. A reader's own text size is respected before the columns are drawn, on the rule in DSG-21000.
  - 6. The app never scrolls a two column block sideways.
  - 7. A block in two columns on a phone keeps its own order in one column.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: narrow, wide.
- **Repo placement:** `apps/web/app/globals.css` for the breakpoint; `packages/db/src/repos/canvas.ts` for the setting.
- **Dependencies:** DSG-22000.
- **Acceptance:**
  - [ ] One column on a phone.
  - [ ] Setting unchanged.
  - [ ] Two again on a wide screen.
  - [ ] Text not shortened.
  - [ ] No sideways scroll.
- **Test plan:** unit (narrow width), manual script (read a two column block on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers two columns on a narrow screen at commit 37105ab.
- **Arabic and RTL:** The single column follows the page's direction.

### DSG-22003 Two columns in a printout

- **Parent / sub-features:** child of DSG-22000, children DSG-22003.1 (the printout), DSG-22003.2 (the reader), DSG-22003.3 (limits)
- **What it does:** Prints a two column block as two columns on the sheet, and never prints it as one long strip.
- **Rules and edge cases:**
  - 1. A printed page shows the block in its two columns, on the rule in DSG-20104.
  - 2. The app never prints two columns on a sheet too narrow for them and prints one instead, on the rule in DSG-17700.
  - 3. The app never prints a column's own text across the gap between them.
  - 4. A block whose columns end unevenly prints as it reads and the app never balances them again.
  - 5. The app never prints the block's own setting as a mark on the sheet.
  - 6. A page printed on another paper size keeps the columns where they fit, on the rule in DSG-17701.
  - 7. The app never prints a second column the reader did not see on screen.
- **Data:** the block's own column setting.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the setting; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-22000.
- **Acceptance:**
  - [ ] Two columns printed.
  - [ ] One on a narrow sheet.
  - [ ] Nothing across the gap.
  - [ ] No mark printed.
  - [ ] Paper size handled.
- **Test plan:** unit (print columns), manual script (print a two column block).
- **Sources:** our design.
- **Baseline:** no rule covers two columns in a printout at commit 37105ab.
- **Arabic and RTL:** The columns mirror with the page's direction.

### DSG-22004 What two columns never change

- **Parent / sub-features:** child of DSG-22000, children DSG-22004.1 (the limits), DSG-22004.2 (the reader), DSG-22004.3 (limits)
- **What it does:** Keeps two columns a way of setting text, and never a change to the block's own content or its place.
- **Rules and edge cases:**
  - 1. Two columns never change a block's own words, its order, or its own place in the page.
  - 2. Two columns never change the block's own count of words, on the rule in DSG-16100.
  - 3. Two columns never change what a search inside the page finds, on the rule in DSG-21101.
  - 4. Two columns never appear in the page's own history as a change of their own, on the rule in DSG-4300.
  - 5. Two columns never change what a reader copies out of the page and never add a column mark to the text.
  - 6. Two columns never survive into a page the text is pasted into, on the rule in DSG-21304.
  - 7. Two columns never change a block the user did not pick, on the rule in DSG-22000.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any setting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the stored blocks.
- **Dependencies:** DSG-22000.
- **Acceptance:**
  - [ ] Words untouched.
  - [ ] Count unchanged.
  - [ ] Search unchanged.
  - [ ] Copy clean.
  - [ ] Only the chosen block.
- **Test plan:** unit (stored text after a setting), manual script (set two columns and copy the block).
- **Sources:** our design.
- **Baseline:** no rule covers what two columns never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
