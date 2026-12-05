# 06.366 Page designer: a page the user prints on both sides

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user keeps off the printed sheet is DSG-34900, a page printed from the app is DSG-32700, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-36600 A page the user prints on both sides

- **Parent / sub-features:** child of DSG-34900, children DSG-36600.1 (the sides), DSG-36600.2 (the user), DSG-36600.3 (limits)
- **What it does:** Lays a page out so a reader can print it on both sides of a sheet, and never puts one block's own text across the turn.
- **Rules and edge cases:**
  - 1. A page lays out for printing on both sides, on the rule in DSG-34900.
  - 2. The app never puts a block's own text across the turn of a sheet, on the rule in DSG-36604.
  - 3. A user who prints sees the sides named in plain words, on the rule in DSG-36600.
  - 4. The app never changes the page's own words for the layout, on the rule in DSG-36600.
  - 5. A reader who reads the sheet sees each block whole, on the rule in DSG-36602.
  - 6. The app never counts the layout as a second page, on the rule in DSG-36604.
  - 7. A user who prints one side only sees the same blocks, on the rule in DSG-36601.
- **Data:** the page's own print settings.
- **API and events:** none.
- **UI:** the print preview; states: both sides.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34900.
- **Acceptance:**
  - [ ] Both sides laid out.
  - [ ] Nothing across the turn.
  - [ ] Sides named.
  - [ ] Words kept.
  - [ ] One side same blocks.
- **Test plan:** unit (layout path), manual script (print a page on both sides).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers printing on both sides.
- **Arabic and RTL:** The layout turns in the reader's own reading direction.

### DSG-36601 A block too tall for one side of a sheet

- **Parent / sub-features:** child of DSG-36600, children DSG-36601.1 (the tall block), DSG-36601.2 (the user), DSG-36601.3 (limits)
- **What it does:** Says plainly when a block is too tall for one side, and never splits it across the turn.
- **Rules and edge cases:**
  - 1. A block too tall for one side says so plainly, on the rule in DSG-34900.
  - 2. The app never splits it across the turn of a sheet, on the rule in DSG-36604.
  - 3. A user who prints sees the tall block named, on the rule in DSG-36601.
  - 4. The app never changes the block's own words to make it fit, on the rule in DSG-36601.
  - 5. A reader who reads the sheet sees the block on a side of its own, on the rule in DSG-36600.
  - 6. The app never counts the move as a missing block, on the rule in DSG-36604.
  - 7. A user who shrinks the block sees it fit one side, on the rule in DSG-36601.
- **Data:** the page's own print settings.
- **API and events:** none.
- **UI:** the print preview; states: tall block moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No split.
  - [ ] Block named.
  - [ ] Words kept.
  - [ ] Shrinking works.
- **Test plan:** unit (tall path), manual script (print a page with a long table on both sides).
- **Sources:** our design.
- **Baseline:** no rule covers a block too tall for one side at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-36602 A page whose own numbers run over the turn

- **Parent / sub-features:** child of DSG-36600, children DSG-36602.1 (the numbers), DSG-36602.2 (the user), DSG-36602.3 (limits)
- **What it does:** Numbers the sides so a reader can put the sheet back together, and never numbers the turn as a page nobody can read.
- **Rules and edge cases:**
  - 1. Each side carries its own number, on the rule in DSG-34900.
  - 2. The app never numbers the turn as a page of its own, on the rule in DSG-36604.
  - 3. A user who prints sees where the numbers sit in plain words, on the rule in DSG-36602.
  - 4. The app never changes the page's own words for a number, on the rule in DSG-36602.
  - 5. A reader who reads sees one number per side, on the rule in DSG-36600.
  - 6. The app never counts the numbers as content, on the rule in DSG-36604.
  - 7. A user who turns the numbers off sees the sides plain, on the rule in DSG-36602.
- **Data:** the page's own print settings.
- **API and events:** none.
- **UI:** the print preview; states: numbered sides.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36600.
- **Acceptance:**
  - [ ] Number per side.
  - [ ] Turn not numbered.
  - [ ] Place named.
  - [ ] Words kept.
  - [ ] Numbers removable.
- **Test plan:** unit (number path), manual script (print four sides and check the numbers).
- **Sources:** our design.
- **Baseline:** no rule covers numbering the sides of a sheet at commit 37105ab.
- **Arabic and RTL:** Numbers sit on the reader's own outer edge.

### DSG-36603 A sheet a reader folds to put in a pocket

- **Parent / sub-features:** child of DSG-36600, children DSG-36603.1 (the fold), DSG-36603.2 (the reader), DSG-36603.3 (limits)
- **What it does:** Keeps the page's own blocks inside the fold lines of a pocket sheet, and never puts a block across a fold.
- **Rules and edge cases:**
  - 1. A pocket sheet keeps blocks inside its fold lines, on the rule in DSG-34900.
  - 2. The app never puts a block across a fold line, on the rule in DSG-36604.
  - 3. A reader who folds it sees each block on one panel, on the rule in DSG-36603.
  - 4. The app never changes the page's own words for the fold, on the rule in DSG-36603.
  - 5. A reader who reads it sees the blocks in order, on the rule in DSG-36600.
  - 6. The app never counts the fold as a second layout, on the rule in DSG-36604.
  - 7. A reader who prints it flat sees the page as before, on the rule in DSG-36603.
- **Data:** the page's own print settings.
- **API and events:** none.
- **UI:** the print preview; states: pocket fold.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36600.
- **Acceptance:**
  - [ ] Blocks inside the folds.
  - [ ] Nothing across a fold.
  - [ ] One panel each.
  - [ ] Order kept.
  - [ ] Flat print same.
- **Test plan:** unit (fold path), manual script (print a pocket sheet and fold it).
- **Sources:** our design.
- **Baseline:** no rule covers a sheet folded for a pocket at commit 37105ab.
- **Arabic and RTL:** The panels follow the reader's own reading direction.

### DSG-36604 What printing on both sides never changes

- **Parent / sub-features:** child of DSG-36600, children DSG-36604.1 (the limits), DSG-36604.2 (the user), DSG-36604.3 (limits)
- **What it does:** Keeps a two sided print a way to put a page on paper, and never a change to the page a reader opens on a screen.
- **Rules and edge cases:**
  - 1. A two sided print never changes the page's own words, on the rule in DSG-36604.
  - 2. A two sided print never changes the page's own block order, on the rule in DSG-36604.
  - 3. A two sided print never changes the page a reader opens on a screen, on the rule in DSG-36604.
  - 4. A two sided print never changes a block the user keeps off the sheet, on the rule in DSG-34900.
  - 5. A two sided print never changes the page's own tokens, on the rule in DSG-28200.
  - 6. A two sided print never changes another page's own print settings, on the rule in DSG-36604.
  - 7. A two sided print never changes what a reader's own search finds, on the rule in DSG-36604.
- **Data:** none.
- **API and events:** none.
- **UI:** the print preview; states: any two sided print.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36600.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Screen page kept.
  - [ ] Excluded blocks kept off.
  - [ ] Other pages kept.
- **Test plan:** unit (no stored change), manual script (print two sided and open the page on screen).
- **Sources:** our design.
- **Baseline:** no rule covers what printing on both sides never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
