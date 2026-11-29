# 06.177 Page designer: a page printed on another paper size

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Printing from the browser is DSG-9500 and fitting an image into a block is DSG-6400. Print styles come from `apps/web/app/globals.css`.

### DSG-17700 A page printed on another paper size

- **Parent / sub-features:** child of DSG-9500, children DSG-17700.1 (the sheet), DSG-17700.2 (the page), DSG-17700.3 (limits)
- **What it does:** Keeps a page's blocks in order on a sheet that is not the one the browser chose.
- **Rules and edge cases:**
  - 1. A page printed on a smaller sheet keeps its blocks in order and the app never drops a block to make them fit.
  - 2. The app keeps each block whole where it fits on one sheet and the app never splits a block between two sheets.
  - 3. The app never scales a page's text below the size the user set.
  - 4. The app keeps the page's own name at the top of the first sheet.
  - 5. The app never shows a line about a paper size.
  - 6. The app keeps the page's direction on the sheet, on the rule in DSG-1700.
  - 7. A page with one block prints on one sheet and the app never adds a blank second sheet.
- **Data:** none.
- **API and events:** none.
- **UI:** the print view; states: sheet size, block split.
- **Repo placement:** web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-9500, DSG-1700.
- **Acceptance:**
  - [ ] Blocks in order.
  - [ ] No block dropped.
  - [ ] Block kept whole.
  - [ ] Text size kept.
  - [ ] No blank sheet.
- **Test plan:** unit (print styles per sheet size), manual script (print one page on A4 and on Letter).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds print styles at commit 37105ab and no rule covers a sheet other than the browser's default.
- **Arabic and RTL:** The sheet keeps the page's own direction.

### DSG-17701 A wide table on a narrow sheet

- **Parent / sub-features:** child of DSG-17700, children DSG-17701.1 (the table), DSG-17701.2 (the sheet), DSG-17701.3 (limits)
- **What it does:** Keeps a table's columns readable on a sheet too narrow for all of them.
- **Rules and edge cases:**
  - 1. A table wider than the sheet keeps its columns in order and the app never hides a column.
  - 2. The app continues the table on the next sheet with its header row repeated.
  - 3. The app never shrinks a column's text below the size the user set.
  - 4. The app keeps the table's own row breaks.
  - 5. The app never shows a line about a wide table.
  - 6. The app keeps the table's borders on both sheets.
  - 7. A table with one column prints whole on one sheet, on the rule in DSG-13600.
- **Data:** none.
- **API and events:** none.
- **UI:** the print view; states: table fits, table continues.
- **Repo placement:** web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-17700, DSG-13600.
- **Acceptance:**
  - [ ] Columns in order.
  - [ ] Header repeated.
  - [ ] Text size kept.
  - [ ] Borders kept.
  - [ ] No line shown.
- **Test plan:** unit (table print styles), manual script (print a wide table on a narrow sheet).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a table continuing onto a second sheet at commit 37105ab.
- **Arabic and RTL:** A table printed right to left keeps its first column at the right.

### DSG-17702 A sheet whose margin cuts a picture

- **Parent / sub-features:** child of DSG-17700, children DSG-17702.1 (the picture), DSG-17702.2 (the margin), DSG-17702.3 (limits)
- **What it does:** Keeps a picture whole or keeps it off the sheet rather than cutting it.
- **Rules and edge cases:**
  - 1. A picture that does not fit inside the margins moves to the next sheet whole and the app never cuts it.
  - 2. The app keeps the picture's own proportions when it fits.
  - 3. The app never stretches a picture to fill a margin.
  - 4. The app keeps a caption under its picture on the same sheet, on the rule in DSG-15500.
  - 5. The app never shows a line about a picture being moved.
  - 6. A picture the user hid stays off the sheet, on the rule in DSG-14103.
  - 7. The app keeps a picture's own alternative text off the printed sheet.
- **Data:** none.
- **API and events:** none.
- **UI:** the print view; states: picture fits, picture moved.
- **Repo placement:** web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-17700, DSG-15500, DSG-14103.
- **Acceptance:**
  - [ ] Picture whole.
  - [ ] Proportions kept.
  - [ ] Caption on the same sheet.
  - [ ] Hidden picture left out.
  - [ ] No line shown.
- **Test plan:** unit (picture print styles), manual script (print a page with a large picture on a small sheet).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a picture against a print margin at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17703 A print started from a phone

- **Parent / sub-features:** child of DSG-17700, children DSG-17703.1 (the phone), DSG-17703.2 (the sheet), DSG-17703.3 (limits)
- **What it does:** Keeps a phone's print of a page to the same blocks the browser would print.
- **Rules and edge cases:**
  - 1. A print started from a phone prints the same blocks in the same order as a print from a browser.
  - 2. The app never leaves out a block that only a wide screen shows, on the rule in DSG-5400.
  - 3. The app keeps the page's own name at the top of the first sheet.
  - 4. The app never prints the app's own controls on the sheet.
  - 5. The app never shows a line asking the user to print from a computer.
  - 6. The app keeps the user's own text size for the sheet.
  - 7. A page printed twice from the same phone gives the same sheets.
- **Data:** none.
- **API and events:** none.
- **UI:** the print view; states: phone, browser.
- **Repo placement:** web styles `apps/web/app/globals.css`.
- **Dependencies:** DSG-17700, DSG-5400.
- **Acceptance:**
  - [ ] Same blocks as a browser.
  - [ ] No block left out.
  - [ ] Name at the top.
  - [ ] No app controls printed.
  - [ ] Same sheets twice.
- **Test plan:** unit (phone print styles), manual script (print one page from a phone and from a computer and compare).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a print started from a phone at commit 37105ab.
- **Arabic and RTL:** The sheet keeps the page's own direction on a phone too.

### DSG-17704 What a print never does

- **Parent / sub-features:** child of DSG-17700, children DSG-17704.1 (no change), DSG-17704.2 (no report), DSG-17704.3 (limits)
- **What it does:** Keeps a print from changing the page, counting it as a read or reporting the user.
- **Rules and edge cases:**
  - 1. A print never changes the page and the app never records a history entry for it, on the rule in DSG-2200.
  - 2. The app never marks a page as edited because it was printed.
  - 3. The app never reports how many pages a user prints.
  - 4. The app never counts a print as a read for a guest's link, on the rule in DSG-2900.
  - 5. The app never sends a page to a print service on its own.
  - 6. The app never prints a block the user may not read.
  - 7. The help states in one sentence that a print leaves the page as it was.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17700, DSG-2200, DSG-2900.
- **Acceptance:**
  - [ ] Page unchanged.
  - [ ] No history entry.
  - [ ] Nothing reported.
  - [ ] Not counted as a read.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (print a page and check the history).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a print may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
