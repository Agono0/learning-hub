# 06.222 Page designer: a page the user reads on a very wide screen

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's own width lives in `apps/web/app/globals.css`, a wide table on a narrow sheet is DSG-17701, and a block the user centres is DSG-21600.

### DSG-22200 A page the user reads on a very wide screen

- **Parent / sub-features:** child of DSG-21600, children DSG-22200.1 (the width), DSG-22200.2 (the reader), DSG-22200.3 (limits)
- **What it does:** Keeps a page's lines short enough to read on a very wide screen, and never stretches them across the whole window.
- **Rules and edge cases:**
  - 1. A page keeps a reading width on a very wide screen and the app never stretches its lines across the window.
  - 2. The app never changes the page's own blocks or their order to fit the width.
  - 3. A block wider than the reading width keeps its own width and the app never squeezes it.
  - 4. The reader's own text size changes the reading width and the app never keeps the same width, on the rule in DSG-21000.
  - 5. The app never shows the page's own margins differently on two wide screens.
  - 6. A page the reader narrows by hand keeps that width until they reload, on the rule in DSG-22203.
  - 7. The app never centres a page's own text at a different place on a wide screen, on the rule in DSG-21600.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: wide screen.
- **Repo placement:** `apps/web/app/globals.css` for the reading width.
- **Dependencies:** DSG-21600.
- **Acceptance:**
  - [ ] Lines stay short.
  - [ ] Blocks untouched.
  - [ ] Wide block kept.
  - [ ] Text size respected.
  - [ ] Same on two wide screens.
- **Test plan:** unit (reading width), manual script (open a page on a wide monitor).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's width at commit 37105ab and no rule covers a very wide screen.
- **Arabic and RTL:** The reading width is measured the same in either direction.

### DSG-22201 A page's own width on a wide screen

- **Parent / sub-features:** child of DSG-22200, children DSG-22201.1 (the setting), DSG-22201.2 (the reader), DSG-22201.3 (limits)
- **What it does:** Keeps a page the owner set wide as wide as they asked on a screen that can hold it, and never lets it grow past that.
- **Rules and edge cases:**
  - 1. A page whose owner set a wide width shows it on a wide screen and the app never narrows it to the reading width.
  - 2. The app never widens a page past the screen's own edges.
  - 3. The app never changes the page's own setting through what a reader's screen shows, on the rule in DSG-22200.
  - 4. A block the owner set to the page's full width fills it and the app never leaves a gap.
  - 5. The app never shows a wide page's own text at a smaller size to fit.
  - 6. A guest sees the page's own width, on the rule in DSG-21503.
  - 7. The app never prints a wide page's width onto a sheet, on the rule in DSG-17700.
- **Data:** the page's own width.
- **API and events:** none.
- **UI:** the page; states: wide page.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own width; `apps/web/app/globals.css` for the reading width.
- **Dependencies:** DSG-22200.
- **Acceptance:**
  - [ ] Owner's width.
  - [ ] Never past the screen.
  - [ ] Full width blocks fill it.
  - [ ] Guest sees it.
  - [ ] Print unaffected.
- **Test plan:** unit (page width), manual script (open a wide page on a wide monitor).
- **Sources:** our design.
- **Baseline:** no rule covers a page's own width on a wide screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22202 A table on a very wide screen

- **Parent / sub-features:** child of DSG-22200, children DSG-22202.1 (the table), DSG-22202.2 (the reader), DSG-22202.3 (limits)
- **What it does:** Keeps a table readable on a wide screen, and never lets it spread its own columns across the window.
- **Rules and edge cases:**
  - 1. A table keeps its own columns at their own widths on a wide screen and the app never spreads them out, on the rule in DSG-10402.
  - 2. The app never widens a cell to fill the window.
  - 3. A table wider than the reading width keeps its own width and the app never cuts its columns, on the rule in DSG-17701.
  - 4. The reader's own text size changes the table's row heights and the app never keeps them fixed, on the rule in DSG-21003.
  - 5. The app never shows a table's own header twice on a wide screen.
  - 6. A reader who copies the table gets its own columns and the app never adds empty ones.
  - 7. The app never prints a wide table at the window's width, on the rule in DSG-22003.
- **Data:** the table block's own columns.
- **API and events:** none.
- **UI:** the page; states: wide screen.
- **Repo placement:** `apps/web/app/globals.css` for the table's own widths; `packages/db/src/repos/canvas.ts` for the block.
- **Dependencies:** DSG-22200.
- **Acceptance:**
  - [ ] Columns kept.
  - [ ] No stretched cells.
  - [ ] Rows grow with text.
  - [ ] Header once.
  - [ ] Copy clean.
- **Test plan:** unit (table on a wide width), manual script (open a page with a table on a wide monitor).
- **Sources:** our design.
- **Baseline:** no rule covers a table on a very wide screen at commit 37105ab.
- **Arabic and RTL:** The table's own column order follows the page's direction.

### DSG-22203 A page's own margins on a wide screen

- **Parent / sub-features:** child of DSG-22200, children DSG-22203.1 (the margins), DSG-22203.2 (the reader), DSG-22203.3 (limits)
- **What it does:** Keeps a page's margins even on a wide screen, and never leaves all the empty space on one side.
- **Rules and edge cases:**
  - 1. A page sits in the middle of a wide screen with the same space on both sides and the app never pushes it to one edge.
  - 2. The app never gives a wide screen's own spare space to one block.
  - 3. A page's own outline sits beside it on a wide screen and the app never covers its own text with it.
  - 4. The app never shows a page's own margins at a different size on two screens of the same width.
  - 5. A block the user centres sits in the middle of the reading width, not the window, on the rule in DSG-21600.
  - 6. The app never lets a wide screen's margins hide a block's own note, on the rule in DSG-4400.
  - 7. The app never prints the wide screen's margins onto a sheet, on the rule in DSG-20104.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: wide screen.
- **Repo placement:** `apps/web/app/globals.css` for the margins.
- **Dependencies:** DSG-22200.
- **Acceptance:**
  - [ ] Even space.
  - [ ] Outline beside.
  - [ ] Same on two screens.
  - [ ] Centre in the reading width.
  - [ ] Notes visible.
- **Test plan:** unit (margins), manual script (open a page on a wide monitor with the outline shown).
- **Sources:** our design.
- **Baseline:** no rule covers a page's margins on a wide screen at commit 37105ab.
- **Arabic and RTL:** The margins mirror with the page's direction.

### DSG-22204 What a wide screen never changes

- **Parent / sub-features:** child of DSG-22200, children DSG-22204.1 (the limits), DSG-22204.2 (the reader), DSG-22204.3 (limits)
- **What it does:** Keeps a screen a place a page is read, and never a change to the page's own content or its record.
- **Rules and edge cases:**
  - 1. A wide screen never changes a page's own blocks, their order, or their text.
  - 2. A wide screen never changes a page's own setting, on the rule in DSG-22201.
  - 3. A wide screen never changes what a copy or a printout holds, on the rule in DSG-20104.
  - 4. A wide screen never changes a page's own count of words, on the rule in DSG-16104.
  - 5. A wide screen never changes what a search inside the page finds, on the rule in DSG-21101.
  - 6. A wide screen never changes a guest's own view of the page, on the rule in DSG-21503.
  - 7. A wide screen never changes the page's own history, on the rule in DSG-4300.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any screen.
- **Repo placement:** `apps/web/app/globals.css` for the width; `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-22200.
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] Setting untouched.
  - [ ] Copy unchanged.
  - [ ] Count unchanged.
  - [ ] History clean.
- **Test plan:** unit (no stored change), manual script (read the same page on a phone and a wide monitor).
- **Sources:** our design.
- **Baseline:** no rule covers what a wide screen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
