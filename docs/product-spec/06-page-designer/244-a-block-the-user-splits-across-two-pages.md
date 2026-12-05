# 06.244 Page designer: a block the user splits across two pages

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user splits in two is DSG-14800, printing a page is DSG-9500, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-24400 A block the user splits across two pages

- **Parent / sub-features:** child of DSG-14800, children DSG-24400.1 (the break), DSG-24400.2 (the reader), DSG-24400.3 (limits)
- **What it does:** Lets a user put a break inside a block so it prints over two sheets, and never cuts a block in two on screen.
- **Rules and edge cases:**
  - 1. A break inside a block prints the block's own first part on one sheet and the rest on the next, on the rule in DSG-9500.
  - 2. The app never shows the break on screen as a cut block, on the rule in DSG-24404.
  - 3. A reader who reads the printout finds the block's own words in order, on the rule in DSG-21101.
  - 4. The app never breaks a block inside a word.
  - 5. A break the user puts after a table's own row keeps the row whole, on the rule in DSG-24401.
  - 6. The app never adds a break the user did not set.
  - 7. A page whose block the user split prints the same on another paper size, on the rule in DSG-17700.
- **Data:** the block's own break.
- **API and events:** none.
- **UI:** the page; states: with a break.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's break.
- **Dependencies:** DSG-14800.
- **Acceptance:**
  - [ ] Prints over two sheets.
  - [ ] No cut on screen.
  - [ ] Words in order.
  - [ ] No break inside a word.
  - [ ] Paper size free.
- **Test plan:** unit (break stored), manual script (split a block and print the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a break inside one.
- **Arabic and RTL:** The break follows the page's own direction.

### DSG-24401 A table split across two printed pages

- **Parent / sub-features:** child of DSG-24400, children DSG-24401.1 (the table), DSG-24401.2 (the reader), DSG-24401.3 (limits)
- **What it does:** Keeps a table's own rows whole when it prints over two sheets, and never repeats a row on both.
- **Rules and edge cases:**
  - 1. A table that runs past a sheet's own end prints its rows on the next sheet, on the rule in DSG-24200.
  - 2. The app never splits a row across two sheets, on the rule in DSG-24400.
  - 3. A reader who reads the second sheet finds the table's own column headings again, on the rule in DSG-24200.
  - 4. The app never repeats a row on both sheets.
  - 5. A table with a total row keeps the total with the rows it totals, on the rule in DSG-24200.
  - 6. The app never drops a column on the second sheet.
  - 7. A table split across sheets keeps its own order, on the rule in DSG-21101.
- **Data:** the table's own cells.
- **API and events:** none.
- **UI:** the page; states: table over two sheets.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's cells.
- **Dependencies:** DSG-24400.
- **Acceptance:**
  - [ ] Rows whole.
  - [ ] No row twice.
  - [ ] Headings repeated.
  - [ ] Total with its rows.
  - [ ] Order kept.
- **Test plan:** unit (table print), manual script (print a long table).
- **Sources:** our design.
- **Baseline:** no rule covers a table split across two printed pages at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24402 A block split and its own comments

- **Parent / sub-features:** child of DSG-24400, children DSG-24402.1 (the comments), DSG-24402.2 (the reader), DSG-24402.3 (limits)
- **What it does:** Keeps a split block's own comments with the block, and never leaves a comment pointing at the wrong half.
- **Rules and edge cases:**
  - 1. A split block keeps its own comments on the block, on the rule in DSG-18000.
  - 2. The app never moves a comment to the part that printed second.
  - 3. A person who reads a comment sees the block it belongs to, on the rule in DSG-18000.
  - 4. The app never prints comments in the printout, on the rule in DSG-19300.
  - 5. A split block's own mark as reviewed stays on the block, on the rule in DSG-24100.
  - 6. The app never copies a comment onto both parts.
  - 7. A block split and then unsplit keeps its own comments, on the rule in DSG-24403.
- **Data:** the block's own break and its own comments.
- **API and events:** none.
- **UI:** the page; states: split with comments.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's break.
- **Dependencies:** DSG-24400.
- **Acceptance:**
  - [ ] Comments stay.
  - [ ] Nothing moved.
  - [ ] Not printed.
  - [ ] Mark stays.
  - [ ] Nothing copied.
- **Test plan:** unit (comments after a split), manual script (split a commented block and print).
- **Sources:** our design.
- **Baseline:** no rule covers a split block and its comments at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24403 A split the user undoes

- **Parent / sub-features:** child of DSG-24400, children DSG-24403.1 (the undo), DSG-24403.2 (the user), DSG-24403.3 (limits)
- **What it does:** Puts a block back as one when the user undoes a break, and never loses the words on either side.
- **Rules and edge cases:**
  - 1. An undone break leaves the block's own words in one piece, on the rule in DSG-24400.
  - 2. The app never drops the part that printed second.
  - 3. A user who undoes a break finds the block's own place on the page as it was, on the rule in DSG-21101.
  - 4. The app never keeps a break in the block's own history as a separate block, on the rule in DSG-4300.
  - 5. A block whose break was undone prints on one sheet, on the rule in DSG-9500.
  - 6. The app never adds a line where the break was.
  - 7. An undone break leaves the page's own count of blocks alone, on the rule in DSG-16104.
- **Data:** the block's own break.
- **API and events:** none.
- **UI:** the page; states: break undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's break.
- **Dependencies:** DSG-24400.
- **Acceptance:**
  - [ ] One piece.
  - [ ] Nothing dropped.
  - [ ] Place kept.
  - [ ] One sheet.
  - [ ] No line left.
- **Test plan:** unit (break removed), manual script (split a block, undo, and print).
- **Sources:** our design.
- **Baseline:** no rule covers a split the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24404 What a split never changes

- **Parent / sub-features:** child of DSG-24400, children DSG-24404.1 (the limits), DSG-24404.2 (the reader), DSG-24404.3 (limits)
- **What it does:** Keeps a break a place a block prints over two sheets, and never a change to the block's own words or to the page on screen.
- **Rules and edge cases:**
  - 1. A split never changes a block's own text, on the rule in DSG-9200.
  - 2. A split never changes the block's own place in the page's own order, on the rule in DSG-21101.
  - 3. A split never changes the page's own count of words, on the rule in DSG-16104.
  - 4. A split never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 5. A split never changes what a search inside the page finds, on the rule in DSG-21101.
  - 6. A split never changes the page's own outline, on the rule in DSG-14500.
  - 7. A split never changes what a guest sees on screen, on the rule in DSG-21503.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any split.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's break.
- **Dependencies:** DSG-24400.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Order untouched.
  - [ ] Count unchanged.
  - [ ] History honest.
  - [ ] Guest view unchanged.
- **Test plan:** unit (no stored change to the text), manual script (split a block and read it on screen).
- **Sources:** our design.
- **Baseline:** no rule covers what a split never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
