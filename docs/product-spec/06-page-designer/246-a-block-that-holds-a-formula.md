# 06.246 Page designer: a block that holds a formula

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Formatting inside a text block is DSG-8700, a block's own text is DSG-9200, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-24600 A block that holds a formula

- **Parent / sub-features:** child of DSG-9200, children DSG-24600.1 (the formula), DSG-24600.2 (the reader), DSG-24600.3 (limits)
- **What it does:** Lets a user write a formula that shows with its own symbols set apart from the words around it, and never works it out.
- **Rules and edge cases:**
  - 1. A formula shows as the user wrote it, on the rule in DSG-9200.
  - 2. The app never works out a formula's own value, on the rule in DSG-24604.
  - 3. A reader sees a formula set apart from the sentence that holds it, on the rule in DSG-8700.
  - 4. The app never changes a formula's own symbols into words.
  - 5. A formula printed keeps its own symbols, on the rule in DSG-20104.
  - 6. The app never refuses a formula it cannot read, on the rule in DSG-24601.
  - 7. A formula a reader copies arrives as the text the user typed, on the rule in DSG-21304.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: with a formula.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's text.
- **Dependencies:** DSG-9200.
- **Acceptance:**
  - [ ] Shown as written.
  - [ ] Nothing worked out.
  - [ ] Set apart.
  - [ ] Printed whole.
  - [ ] Copied as typed.
- **Test plan:** unit (formula text), manual script (write a formula and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers a formula.
- **Arabic and RTL:** A formula reads left to right inside a right to left line.

### DSG-24601 A formula with a symbol the app does not know

- **Parent / sub-features:** child of DSG-24600, children DSG-24601.1 (the symbol), DSG-24601.2 (the reader), DSG-24601.3 (limits)
- **What it does:** Keeps a formula with an unusual symbol readable, and never drops the symbol.
- **Rules and edge cases:**
  - 1. A symbol the app does not know shows as the user typed it, on the rule in DSG-24600.
  - 2. The app never replaces a symbol with a plain letter.
  - 3. A reader who copies the formula copies the symbol, on the rule in DSG-21304.
  - 4. The app never shows a box in place of a symbol.
  - 5. A formula printed keeps the symbol, on the rule in DSG-20104.
  - 6. The app never refuses to save a block because of a symbol, on the rule in DSG-24600.
  - 7. A symbol that needs a font the page does not hold shows the closest the page has, on the rule in DSG-21501.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: unknown symbol.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's text.
- **Dependencies:** DSG-24600.
- **Acceptance:**
  - [ ] Symbol shown.
  - [ ] Not replaced.
  - [ ] Copied.
  - [ ] No box.
  - [ ] Saved.
- **Test plan:** unit (symbol text), manual script (write a formula with an unusual symbol).
- **Sources:** our design.
- **Baseline:** no rule covers a formula with an unknown symbol at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24602 A formula longer than the line

- **Parent / sub-features:** child of DSG-24600, children DSG-24602.1 (the length), DSG-24602.2 (the reader), DSG-24602.3 (limits)
- **What it does:** Keeps a long formula from running off the page, and never breaks it in a place that changes what it says.
- **Rules and edge cases:**
  - 1. A formula longer than the page's own line breaks at a symbol the user can follow, on the rule in DSG-24600.
  - 2. The app never breaks a formula in the middle of a name.
  - 3. A reader who reads a broken formula reads it in order, on the rule in DSG-24600.
  - 4. The app never shrinks a formula to fit the line.
  - 5. A formula on a narrow screen breaks where a wider screen would, on the rule in DSG-24603.
  - 6. The app never hides part of a formula behind a scroll it does not show.
  - 7. A formula printed keeps every part, on the rule in DSG-17700.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page; states: long formula.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's text.
- **Dependencies:** DSG-24600.
- **Acceptance:**
  - [ ] Breaks at symbols.
  - [ ] No broken name.
  - [ ] Order kept.
  - [ ] Not shrunk.
  - [ ] Printed whole.
- **Test plan:** unit (line breaks), manual script (write a formula of two hundred symbols).
- **Sources:** our design.
- **Baseline:** no rule covers a formula longer than the line at commit 37105ab.
- **Arabic and RTL:** The formula keeps its own direction.

### DSG-24603 A formula in a table cell

- **Parent / sub-features:** child of DSG-24600, children DSG-24603.1 (the cell), DSG-24603.2 (the reader), DSG-24603.3 (limits)
- **What it does:** Keeps a formula inside a table cell readable, and never widens the whole table for one formula.
- **Rules and edge cases:**
  - 1. A formula in a cell shows in the cell's own width and the app never widens the table for it, on the rule in DSG-24200.
  - 2. The app never cuts a formula at the cell's own edge.
  - 3. A reader who scrolls the table finds the formula whole, on the rule in DSG-24202.
  - 4. The app never moves a formula out of its cell.
  - 5. A formula in a cell keeps its own symbols, on the rule in DSG-24600.
  - 6. The app never counts a formula's own symbols as a table's own total, on the rule in DSG-24200.
  - 7. A table printed keeps the formula in its cell, on the rule in DSG-20104.
- **Data:** the table's own cells.
- **API and events:** none.
- **UI:** the page; states: formula in a cell.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's cells.
- **Dependencies:** DSG-24600.
- **Acceptance:**
  - [ ] Cell width kept.
  - [ ] Nothing cut.
  - [ ] Whole on scroll.
  - [ ] Symbols kept.
  - [ ] Printed in the cell.
- **Test plan:** unit (cell text), manual script (put a formula in a narrow cell).
- **Sources:** our design.
- **Baseline:** no rule covers a formula in a table cell at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-24604 What a formula never changes

- **Parent / sub-features:** child of DSG-24600, children DSG-24604.1 (the limits), DSG-24604.2 (the reader), DSG-24604.3 (limits)
- **What it does:** Keeps a formula words the user wrote, and never a number the app works out or a change to the page.
- **Rules and edge cases:**
  - 1. A formula never changes into a value, on the rule in DSG-24600.
  - 2. A formula never changes another block's own text, on the rule in DSG-21101.
  - 3. A formula never changes the page's own count of words beyond its own symbols, on the rule in DSG-16104.
  - 4. A formula never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 5. A formula never changes what a search inside the page finds beyond its own text, on the rule in DSG-21101.
  - 6. A formula never changes the page's own outline, on the rule in DSG-14500.
  - 7. A formula never reaches another page, on the rule in DSG-9400.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any formula.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's text.
- **Dependencies:** DSG-24600.
- **Acceptance:**
  - [ ] No value worked out.
  - [ ] Other blocks untouched.
  - [ ] Count honest.
  - [ ] History honest.
  - [ ] Nothing crosses pages.
- **Test plan:** unit (no computed value), manual script (write a formula and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a formula never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
