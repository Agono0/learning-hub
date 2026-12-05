# 06.146 Page designer: a page's footer line

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page's header line is DSG-14200 and printing is DSG-9500. Page rows are read and written in `packages/db/src/repos/canvas.ts`.

### DSG-14600 A footer line at the end of a page

- **Parent / sub-features:** child of DSG-14200, children DSG-14600.1 (the line), DSG-14600.2 (the page), DSG-14600.3 (limits)
- **What it does:** Puts one short line at the end of a page, so a page can close with a note that is not a block.
- **Rules and edge cases:**
  - 1. A footer line sits after the page's last block and the app never puts it above a block.
  - 2. The user types the line in the page menu and the app never makes them add a block for it.
  - 3. The app keeps the line with the page and shows it again the next time the page is opened.
  - 4. A page with no footer shows nothing at the end and the app never shows an empty line.
  - 5. The app never repeats the footer on a long page and never pins it to the window.
  - 6. The line is short and the app never wraps it to a second line, on the rule in DSG-14601.
  - 7. The app never shows a line about the footer being empty.
- **Data:** pages.footer (text, nullable), migration 040.
- **API and events:** PATCH `/api/pages/:id` with `footer`.
- **UI:** the page menu and the page's end; states: line set, no line.
- **Repo placement:** core page module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-14200, DSG-9500.
- **Acceptance:**
  - [ ] Line after the last block.
  - [ ] Typed in the menu.
  - [ ] Kept on reopen.
  - [ ] Nothing shown when empty.
  - [ ] Not pinned on scroll.
- **Test plan:** unit (footer round trip), UI (page menu), manual script (set a footer, reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page rows at commit 37105ab and carries no footer.
- **Arabic and RTL:** The footer follows the page's direction and a Latin line keeps its own direction inside an Arabic page.

### DSG-14601 A footer line longer than the page

- **Parent / sub-features:** child of DSG-14600, children DSG-14601.1 (the limit), DSG-14601.2 (the words), DSG-14601.3 (limits)
- **What it does:** Keeps a long footer from turning into a block or a wall of text at the end of a page.
- **Rules and edge cases:**
  - 1. A footer longer than the app's own limit of one hundred and forty characters, proposal, is cut at the limit and the app says in one line that it stopped.
  - 2. The app never wraps a footer onto a second line and never grows it into a paragraph.
  - 3. The app never turns a long footer into a block on its own.
  - 4. A user who shortens the line sees the cut go and the app never keeps the old text.
  - 5. The app never counts characters on screen while the user types.
  - 6. The app never trims spaces the user typed at the ends of the line.
  - 7. The app never shows a line about a footer being long beyond the limit line.
- **Data:** pages.footer capped at the limit, migration 040.
- **API and events:** PATCH `/api/pages/:id` rejects text past the limit with a plain error.
- **UI:** the page menu; states: within the limit, at the limit.
- **Repo placement:** core page module (new), db repo `packages/db/src/repos/canvas.ts`, strings.
- **Dependencies:** DSG-14600.
- **Acceptance:**
  - [ ] Cut at the limit.
  - [ ] One line only.
  - [ ] No block created.
  - [ ] No character count shown.
  - [ ] Spaces kept.
- **Test plan:** unit (limit cut), handler test (PATCH past the limit), manual script (type a long footer).
- **Sources:** our design.
- **Baseline:** `[ ]` no footer exists at commit 37105ab.
- **Arabic and RTL:** The limit line is translated and its number uses Arabic numerals under the numbers research file.

### DSG-14602 A footer line in a printout

- **Parent / sub-features:** child of DSG-14600, children DSG-14602.1 (the print), DSG-14602.2 (the sheets), DSG-14602.3 (limits)
- **What it does:** Prints a page's footer once, at the end of the last sheet, and nowhere else.
- **Rules and edge cases:**
  - 1. A printed page shows its footer at the end of the last sheet and the app never prints it on every sheet.
  - 2. The app never prints the footer in the sheet's own margin.
  - 3. A page with no footer prints nothing at the end and the app never prints a rule or a space in its place.
  - 4. The app never adds the app's own name beside the footer.
  - 5. A footer is printed in the page's own text size and the app never prints it smaller to make it fit, on the rule in DSG-9500.
  - 6. The app never prints a footer cut by the limit differently from the screen.
  - 7. The app never shows a line about a printed footer.
- **Data:** none.
- **API and events:** none.
- **UI:** the page's print output; states: footer printed, no footer, several sheets.
- **Repo placement:** core page module (new), print path for a page (path unknown).
- **Dependencies:** DSG-14600, DSG-9500.
- **Acceptance:**
  - [ ] Footer on the last sheet only.
  - [ ] Not in the margin.
  - [ ] Nothing when empty.
  - [ ] No app name added.
  - [ ] Same size as body text.
- **Test plan:** unit (print lines), manual script (print a three sheet page with a footer).
- **Sources:** our design.
- **Baseline:** `[ ]` no footer exists at commit 37105ab.
- **Arabic and RTL:** A printed footer keeps the page's direction and its margin on the page's own side.

### DSG-14603 A footer and a page taken out as a file

- **Parent / sub-features:** child of DSG-14600, children DSG-14603.1 (the file), DSG-14603.2 (the words), DSG-14603.3 (limits)
- **What it does:** Keeps the footer with a page taken out as a file, at the end of the text.
- **Rules and edge cases:**
  - 1. A page taken out as a file keeps its footer as the last line and the app never drops it.
  - 2. The app never writes the footer as a block in the file's text.
  - 3. A page with no footer gives a file with no last line and the app never writes a placeholder.
  - 4. The app never adds a rule or a separator above the footer in the file.
  - 5. The app never writes the footer twice when the page is taken out twice.
  - 6. A footer with a link's address in it is written as text and the app never turns it into a link in the file.
  - 7. The app never shows a line about a file's footer.
- **Data:** none.
- **API and events:** the page export path writes the footer last.
- **UI:** the exported file; states: footer written, no footer.
- **Repo placement:** core page module (new), export path for a page (path unknown).
- **Dependencies:** DSG-14600, DSG-14601.
- **Acceptance:**
  - [ ] Footer last in the file.
  - [ ] Not a block.
  - [ ] No placeholder.
  - [ ] No separator.
  - [ ] Written once.
- **Test plan:** unit (export lines), manual script (export a page with a footer).
- **Sources:** our design.
- **Baseline:** `[ ]` no footer exists at commit 37105ab.
- **Arabic and RTL:** The file's footer keeps the page's direction and its own numerals.

### DSG-14604 What a footer line never does

- **Parent / sub-features:** child of DSG-14600, children DSG-14604.1 (no block), DSG-14604.2 (no report), DSG-14604.3 (limits)
- **What it does:** Keeps the footer one short line and never a block, a link to the app or a message about the page.
- **Rules and edge cases:**
  - 1. The app never turns a footer into a block the user can move.
  - 2. The app never adds its own name, its version or a link to itself in a footer.
  - 3. The app never shows a footer on another page and never shares one footer between pages.
  - 4. The app never reports a page's footer to a service and never sends it to the model features.
  - 5. The app never counts pages by their footers.
  - 6. The app never tells another person about a footer.
  - 7. The help states in one sentence that a footer is one short line at the end of a page.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-14600.
- **Acceptance:**
  - [ ] Not a block.
  - [ ] No app name or version.
  - [ ] One page only.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a footer, manual script (set the same footer on two pages).
- **Sources:** our design.
- **Baseline:** `[ ]` no footer exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
