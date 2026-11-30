# 06.95 Page designer: printing a page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/` and `apps/web/app/globals.css`. The share view is DSG-9302; exporting a page is DSG-6600. This covers a page going to paper.

### DSG-9500 A page printed from the browser

- **Parent / sub-features:** child of DSG-6600, children DSG-9500.1 (the sheet), DSG-9500.2 (blocks), DSG-9500.3 (limits)
- **What it does:** Draws a page on paper through the browser's own print, with the words and nothing else.
- **Rules and edge cases:**
  - 1. Printing draws the page's blocks in their order with their words, and leaves out the header controls, the side panel and the block handles.
  - 2. The sheet uses the light surface and dark text whatever mode the screen is in, since paper has no dark mode.
  - 3. The page's name stands at the top of the first sheet and the page's address stands at the foot of each sheet.
  - 4. A block keeps its surface as a hairline edge on paper, and the app never prints a shadow.
  - 5. Images print at the width of the text column, and an image that will not load prints its slot with one line saying so.
  - 6. A page prints in one column whatever its width on screen, so a wide page does not run off the paper.
  - 7. The app never prints a block that is hidden on screen.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the browser print dialog.
- **Repo placement:** print styles, page rendering.
- **Dependencies:** DSG-9302.
- **Acceptance:**
  - [ ] Controls left out.
  - [ ] Light sheet.
  - [ ] Name at the top, address at the foot.
  - [ ] No shadows.
  - [ ] One column.
- **Test plan:** print preview of a page with a hidden block, an image and a raised block; read the sheets.
- **Sources:** our design.
- **Baseline:** `[ ]` no print styles for a designer page exist; `apps/web/app/globals.css` carries the app's screen styles only.
- **Arabic and RTL:** A page written in Arabic prints right to left, with the name and address in the same direction.

### DSG-9501 Where a block breaks across sheets

- **Parent / sub-features:** child of DSG-9500, children DSG-9501.1 (no split), DSG-9501.2 (long blocks), DSG-9501.3 (limits)
- **What it does:** Keeps a short block whole on one sheet and lets a long one break without losing its words.
- **Rules and edge cases:**
  - 1. A block of up to twelve lines stays on one sheet, and the app moves it to the next sheet rather than breaking it.
  - 2. A block longer than that breaks between lines, and the app never breaks inside a word or a link.
  - 3. A heading never stands alone at the foot of a sheet; it moves to the next sheet with the block under it.
  - 4. A block's surface edge closes at the break and opens again on the next sheet, so a broken block reads as two pieces rather than one long box.
  - 5. A checklist block breaks between items and never inside an item's line.
  - 6. A block that holds an image moves to the next sheet with its image when the image would not fit.
  - 7. The app never repeats a block on two sheets to avoid a break.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the browser print dialog.
- **Repo placement:** print styles.
- **Dependencies:** DSG-9500.
- **Acceptance:**
  - [ ] Short blocks whole.
  - [ ] No word split.
  - [ ] Headings travel with their block.
  - [ ] Edges close and reopen.
  - [ ] Nothing repeated.
- **Test plan:** print preview of a page with a long paragraph, a heading near the foot and a checklist.
- **Sources:** our design.
- **Baseline:** `[ ]` no print styles exist.
- **Arabic and RTL:** Breaking follows the direction of the page.

### DSG-9502 A page printed from a phone

- **Parent / sub-features:** child of DSG-9500, children DSG-9502.1 (width), DSG-9502.2 (what is left out), DSG-9502.3 (limits)
- **What it does:** Keeps a phone's print of a page readable, since a phone's print goes through the same drawing.
- **Rules and edge cases:**
  - 1. A phone prints the same sheet as a desktop, with the same column width and the same margins.
  - 2. The app never prints the phone's own chrome, its tab bar or its composer.
  - 3. A page printed from a phone keeps the words at the size the sheet sets, and the phone's text size setting does not shrink the sheet.
  - 4. Where a phone's print service asks for a paper size, the sheet uses it and keeps its margins proportional.
  - 5. A block whose image is larger than the sheet's column prints at the column's width, never cropped.
  - 6. The app never prints a page in landscape unless the phone's print dialog asks for it.
  - 7. A page printed from a phone carries the same name and address lines as one printed from a desktop.
- **Data:** page.
- **API and events:** none.
- **UI:** the phone's print dialog.
- **Repo placement:** print styles.
- **Dependencies:** DSG-9500.
- **Acceptance:**
  - [ ] Same sheet on phone and desktop.
  - [ ] No phone chrome.
  - [ ] Text size fixed by the sheet.
  - [ ] Images fit the column.
  - [ ] Same name and address.
- **Test plan:** print preview from a phone and from a desktop, compare the two.
- **Sources:** our design.
- **Baseline:** `[ ]` no print styles exist.
- **Arabic and RTL:** Direction follows the page.

### DSG-9503 A page with a comment printed

- **Parent / sub-features:** child of DSG-9500, children DSG-9503.1 (left out), DSG-9503.2 (marks), DSG-9503.3 (limits)
- **What it does:** Leaves comments off the sheet and keeps their marks from printing as stray dots.
- **Rules and edge cases:**
  - 1. Comments and their marks are left out of the sheet, so a page printed for a meeting carries no one's aside.
  - 2. A block with a comment prints as if it had none, and its words are unchanged.
  - 3. The app never prints the comment count and never prints a marker where a comment sat.
  - 4. A page whose comments are resolved prints the same as one that never had any.
  - 5. The app never asks whether to include comments before printing, since there is one sheet.
  - 6. A comment that holds a link prints nothing, and the link is not carried into the sheet.
  - 7. Where a user wants comments on paper, the app points to the share view, which draws what the reader may see.
- **Data:** comments.
- **API and events:** none.
- **UI:** the browser print dialog.
- **Repo placement:** print styles.
- **Dependencies:** DSG-9500.
- **Acceptance:**
  - [ ] Comments left out.
  - [ ] No marks or counts.
  - [ ] Resolved and open pages print alike.
  - [ ] No question before printing.
  - [ ] Share view named instead.
- **Test plan:** print preview of a page with an open and a resolved comment.
- **Sources:** our design.
- **Baseline:** `[ ]` no print styles exist and no comment mark is drawn for paper.
- **Arabic and RTL:** Direction independent.

### DSG-9504 What printing does not do

- **Parent / sub-features:** child of DSG-9500, children DSG-9504.1 (no pdf file), DSG-9504.2 (no server), DSG-9504.3 (limits)
- **What it does:** Keeps printing a browser action and stops the app from promising a file it does not make.
- **Rules and edge cases:**
  - 1. The app makes no PDF file of a page, and no copy says it downloads one; the browser's print dialog offers that where the device does.
  - 2. The page is drawn on the device and never sent to a service to be laid out.
  - 3. The app never stores a printed page and keeps no record that a page was printed.
  - 4. No copy promises a paper layout that matches the screen exactly, since the sheet is one column and the screen is not.
  - 5. The app never offers a choice of paper size, margins or a page range, and the device's dialog decides those.
  - 6. A page printed from the share view prints the reader's copy, which may differ from the owner's page.
  - 7. The help states in one sentence that printing uses the browser's print and makes no file.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-9500.
- **Acceptance:**
  - [ ] No PDF made.
  - [ ] Nothing sent to a service.
  - [ ] No print record.
  - [ ] No layout promise.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check that no export or render call sits on the print path.
- **Sources:** our design.
- **Baseline:** `[ ]` no print path exists.
- **Arabic and RTL:** The sentence is translated.
