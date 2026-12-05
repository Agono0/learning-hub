# 06.267 Page designer: a block whose own text the user pastes from a spreadsheet

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Pasting content into a page is DSG-4300, a table inside a block is DSG-10300, and text editing inside blocks is DSG-3400.

### DSG-26700 A block whose own text the user pastes from a spreadsheet

- **Parent / sub-features:** child of DSG-4300, children DSG-26700.1 (the paste), DSG-26700.2 (the user), DSG-26700.3 (limits)
- **What it does:** Pastes a range of cells into a block as text and keeps the rows and columns the user copied, and never brings the spreadsheet's own formulas.
- **Rules and edge cases:**
  - 1. A pasted range keeps its rows and columns in the block, on the rule in DSG-4300.
  - 2. The app never brings a formula's own result as a live value, on the rule in DSG-26704.
  - 3. A user who pastes a range into a table block gets one cell per value, on the rule in DSG-10300.
  - 4. The app never merges two pasted cells into one, on the rule in DSG-26700.
  - 5. A pasted cell that held a date keeps the words the user copied, on the rule in DSG-26700.
  - 6. The app never keeps the spreadsheet's own formatting beyond plain text, on the rule in DSG-26704.
  - 7. A user who pastes into a block that already holds text sees the paste land where the cursor was, on the rule in DSG-3400.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: paste from a spreadsheet.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-4300.
- **Acceptance:**
  - [ ] Rows and columns kept.
  - [ ] No live formulas.
  - [ ] One cell per value.
  - [ ] Dates as words.
  - [ ] Paste at the cursor.
- **Test plan:** unit (paste path), manual script (paste a three by three range from a spreadsheet).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers a paste from a spreadsheet.
- **Arabic and RTL:** A pasted range keeps the direction of the cells the user copied, so a right to left range stays right to left in the block.

### DSG-26701 A pasted row of numbers the page keeps as words

- **Parent / sub-features:** child of DSG-26700, children DSG-26701.1 (the numbers), DSG-26701.2 (the user), DSG-26701.3 (limits)
- **What it does:** Keeps a pasted row of numbers as the words the user copied, and never rounds, formats, or recalculates them.
- **Rules and edge cases:**
  - 1. A pasted number keeps the digits the user copied, on the rule in DSG-26700.
  - 2. The app never rounds a pasted number or adds a separator, on the rule in DSG-26704.
  - 3. A user who pastes a number with a leading zero keeps the zero, on the rule in DSG-26701.
  - 4. The app never turns a pasted number into a value the page calculates with, on the rule in DSG-10300.
  - 5. A user who pastes a number with a decimal comma keeps the comma, on the rule in DSG-26701.
  - 6. The app never changes the number's own direction inside a right to left line, on the rule in DSG-26704.
  - 7. A user who edits a pasted number after the paste changes the words only, on the rule in DSG-3400.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: numbers pasted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-26700.
- **Acceptance:**
  - [ ] Digits kept.
  - [ ] Nothing rounded.
  - [ ] Leading zero kept.
  - [ ] Comma kept.
  - [ ] Edits stay words.
- **Test plan:** unit (number path), manual script (paste a row with a leading zero and a decimal comma).
- **Sources:** our design.
- **Baseline:** no rule covers a pasted row of numbers the page keeps as words at commit 37105ab.
- **Arabic and RTL:** A number inside a right to left line keeps its own order, as any other number in a block does.

### DSG-26702 A paste larger than the block can hold

- **Parent / sub-features:** child of DSG-26700, children DSG-26702.1 (the overflow), DSG-26702.2 (the user), DSG-26702.3 (limits)
- **What it does:** Tells the user when a paste is larger than one block can hold, and never splits the paste into blocks without their word.
- **Rules and edge cases:**
  - 1. A paste larger than one block can hold is refused with a plain line, on the rule in DSG-26700.
  - 2. The app never splits a paste across several blocks on its own, on the rule in DSG-26704.
  - 3. A user who accepts the split sees the blocks created in the order of the rows, on the rule in DSG-26702.
  - 4. The app never drops the rows past the limit, on the rule in DSG-26702.
  - 5. A user who pastes a range just under the limit gets one block, on the rule in DSG-26700.
  - 6. The app never counts a refused paste as a change to the page, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who splits a paste and undoes it gets one block back as it was, on the rule in DSG-26702.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: paste too large.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-26700.
- **Acceptance:**
  - [ ] Plain line.
  - [ ] Nothing split alone.
  - [ ] Split keeps order.
  - [ ] Nothing dropped.
  - [ ] Undo restores one block.
- **Test plan:** unit (overflow path), manual script (paste a range over the block limit).
- **Sources:** our design.
- **Baseline:** no rule covers a paste larger than the block can hold at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26703 A paste of a range with two directions

- **Parent / sub-features:** child of DSG-26700, children DSG-26703.1 (the mixed range), DSG-26703.2 (the user), DSG-26703.3 (limits)
- **What it does:** Keeps each pasted cell's own direction when a range mixes two, and never forces one direction on the whole paste.
- **Rules and edge cases:**
  - 1. A pasted range that mixes two directions keeps each cell's own direction, on the rule in DSG-26700.
  - 2. The app never sets one direction on the whole paste, on the rule in DSG-26704.
  - 3. A user who pastes such a range sees each cell read in its own direction, on the rule in DSG-26703.
  - 4. The app never reorders the cells of a right to left row, on the rule in DSG-26703.
  - 5. A user who pastes a range into a table block sees the columns keep their own order, on the rule in DSG-10300.
  - 6. The app never changes a pasted cell's own direction when the user edits it, on the rule in DSG-3400.
  - 7. A user who copies the block to another page keeps each cell's direction, on the rule in DSG-26700.
- **Data:** the block's own text and its directions.
- **API and events:** none.
- **UI:** the block editor; states: mixed directions.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-26700.
- **Acceptance:**
  - [ ] Each cell keeps its direction.
  - [ ] Nothing forced.
  - [ ] Columns keep their order.
  - [ ] Edits keep direction.
  - [ ] Copies keep direction.
- **Test plan:** unit (mixed path), manual script (paste a range with one right to left row and one left to right row).
- **Sources:** our design.
- **Baseline:** no rule covers a paste of a range with two directions at commit 37105ab.
- **Arabic and RTL:** This entry is the right to left case itself: the pasted cells keep the direction they had in the spreadsheet.

### DSG-26704 What a paste from a spreadsheet never changes

- **Parent / sub-features:** child of DSG-26700, children DSG-26704.1 (the limits), DSG-26704.2 (the user), DSG-26704.3 (limits)
- **What it does:** Keeps a paste an insert of words, and never a change to the block's kind, the page's layout, or the spreadsheet it came from.
- **Rules and edge cases:**
  - 1. A paste never changes the block's own kind, on the rule in DSG-26700.
  - 2. A paste never changes the page's own layout or the block's place on it, on the rule in `packages/db/src/repos/canvas.ts`.
  - 3. A paste never changes the spreadsheet the user copied from, on the rule in DSG-26704.
  - 4. A paste never brings a formula, a link to a sheet, or a live value, on the rule in DSG-26701.
  - 5. A paste never changes the block's own direction, on the rule in DSG-26703.
  - 6. A paste never changes another block's own text, on the rule in DSG-3400.
  - 7. A paste never changes what the user's own clipboard holds, on the rule in DSG-26704.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any paste.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-26700.
- **Acceptance:**
  - [ ] Kind kept.
  - [ ] Layout kept.
  - [ ] Spreadsheet untouched.
  - [ ] No live values.
  - [ ] Clipboard kept.
- **Test plan:** unit (no stored change beyond the text), manual script (paste a range and check the block kind and the layout).
- **Sources:** our design.
- **Baseline:** no rule covers what a paste from a spreadsheet never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
