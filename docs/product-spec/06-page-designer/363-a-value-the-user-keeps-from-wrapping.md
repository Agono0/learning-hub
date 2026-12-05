# 06.363 Page designer: a value the user keeps from wrapping

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table filled from lines is DSG-32400, numbers the user adds up are DSG-34600, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-36300 A value the user keeps from wrapping

- **Parent / sub-features:** child of DSG-32400, children DSG-36300.1 (the value), DSG-36300.2 (the user), DSG-36300.3 (limits)
- **What it does:** Keeps a phone number or a date on one line, and never breaks it across two.
- **Rules and edge cases:**
  - 1. A phone number or date stays on one line, on the rule in DSG-32400.
  - 2. The app never breaks such a value across two lines, on the rule in DSG-36304.
  - 3. A user who sets it sees which values are kept whole, on the rule in DSG-36300.
  - 4. The app never changes the value's own digits or letters, on the rule in DSG-36300.
  - 5. A reader who looks sees the value whole, on the rule in DSG-36302.
  - 6. The app never counts the value as a picture, on the rule in DSG-36304.
  - 7. A user who takes the setting off sees the value wrap as before, on the rule in DSG-36301.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: value kept whole.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-32400.
- **Acceptance:**
  - [ ] Value on one line.
  - [ ] Nothing split.
  - [ ] Values named.
  - [ ] Digits kept.
  - [ ] Setting removable.
- **Test plan:** unit (value path), manual script (put a phone number in a narrow table cell).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers keeping a value from wrapping.
- **Arabic and RTL:** A value keeps its own digits and direction, and never reverses.

### DSG-36301 A value too long for the cell it sits in

- **Parent / sub-features:** child of DSG-36300, children DSG-36301.1 (the cell), DSG-36301.2 (the user), DSG-36301.3 (limits)
- **What it does:** Says plainly when a value is wider than its cell, and never lets it push the next column off the page.
- **Rules and edge cases:**
  - 1. A value wider than its cell says so in plain words, on the rule in DSG-32400.
  - 2. The app never lets a value push the next column off the page, on the rule in DSG-36304.
  - 3. A user who sees it can widen the column or shorten the value, on the rule in DSG-36301.
  - 4. The app never changes the value's own digits to make it fit, on the rule in DSG-36301.
  - 5. A reader who looks sees every column on the page, on the rule in DSG-36300.
  - 6. The app never counts the wide value as a broken table, on the rule in DSG-36304.
  - 7. A user who widens the column sees the value whole, on the rule in DSG-36301.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: value wider than its cell.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Columns stay on the page.
  - [ ] Two ways offered.
  - [ ] Digits kept.
  - [ ] Widening works.
- **Test plan:** unit (cell path), manual script (put a long value in a narrow column).
- **Sources:** our design.
- **Baseline:** no rule covers a value too long for its cell at commit 37105ab.
- **Arabic and RTL:** The columns run in the reader's own reading direction.

### DSG-36302 A date the user writes the other way round

- **Parent / sub-features:** child of DSG-36300, children DSG-36302.1 (the date), DSG-36302.2 (the user), DSG-36302.3 (limits)
- **What it does:** Keeps a date in the order the user wrote it, and never rewrites it into another order.
- **Rules and edge cases:**
  - 1. A date stays in the order the user wrote it, on the rule in DSG-32400.
  - 2. The app never rewrites a date into another order, on the rule in DSG-36304.
  - 3. A user who writes one sees the order kept in plain words, on the rule in DSG-36302.
  - 4. The app never changes the date's own digits, on the rule in DSG-36302.
  - 5. A reader who looks sees the date as the user wrote it, on the rule in DSG-36300.
  - 6. The app never counts a rewritten date as a correction, on the rule in DSG-36304.
  - 7. A user who wants another order sees a plain way to change it, on the rule in DSG-36302.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: date order kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36300.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] Nothing rewritten.
  - [ ] Order stated.
  - [ ] Digits kept.
  - [ ] Changing it possible.
- **Test plan:** unit (date path), manual script (write a date day first and read it).
- **Sources:** our design.
- **Baseline:** no rule covers a date written the other way round at commit 37105ab.
- **Arabic and RTL:** The date reads in the reader's own direction.

### DSG-36303 A value the user copies into a printed table

- **Parent / sub-features:** child of DSG-36300, children DSG-36303.1 (the sheet), DSG-36303.2 (the user), DSG-36303.3 (limits)
- **What it does:** Prints a value whole on a sheet, and never splits it across two sheets.
- **Rules and edge cases:**
  - 1. A value prints whole on one sheet, on the rule in DSG-32700.
  - 2. The app never splits a value across two sheets, on the rule in DSG-36304.
  - 3. A user who prints sees the value on one line, on the rule in DSG-36303.
  - 4. The app never changes the value's own digits for the sheet, on the rule in DSG-36303.
  - 5. A reader who reads the sheet sees the value whole, on the rule in DSG-36300.
  - 6. The app never counts the value as a column heading, on the rule in DSG-36304.
  - 7. A user who prints a long table sees each value whole on its own sheet, on the rule in DSG-36303.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the print preview; states: value whole.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36300.
- **Acceptance:**
  - [ ] On one sheet.
  - [ ] Never split.
  - [ ] One line.
  - [ ] Digits kept.
  - [ ] Long tables too.
- **Test plan:** unit (print path), manual script (print a table with phone numbers).
- **Sources:** our design.
- **Baseline:** no rule covers a value printed in a table at commit 37105ab.
- **Arabic and RTL:** The value prints in its own direction and never reverses.

### DSG-36304 What keeping a value whole never changes

- **Parent / sub-features:** child of DSG-36300, children DSG-36304.1 (the limits), DSG-36304.2 (the user), DSG-36304.3 (limits)
- **What it does:** Keeps a value a way a block's words sit, and never a change to the words themselves or the page.
- **Rules and edge cases:**
  - 1. Keeping a value whole never changes the value's own digits, on the rule in DSG-36304.
  - 2. Keeping a value whole never changes the words around it, on the rule in DSG-36304.
  - 3. Keeping a value whole never changes the table's own columns, on the rule in DSG-36304.
  - 4. Keeping a value whole never changes the page's own order, on the rule in DSG-36304.
  - 5. Keeping a value whole never changes what a reader's own search finds, on the rule in DSG-36304.
  - 6. Keeping a value whole never changes the page's own tokens, on the rule in DSG-28200.
  - 7. Keeping a value whole never changes another block's own text, on the rule in DSG-36304.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any kept value.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36300.
- **Acceptance:**
  - [ ] Digits kept.
  - [ ] Words kept.
  - [ ] Columns kept.
  - [ ] Order kept.
  - [ ] Other blocks kept.
- **Test plan:** unit (no stored change), manual script (keep a value whole and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what keeping a value whole never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
