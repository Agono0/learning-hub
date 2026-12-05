# 06.311 Page designer: a block the user copies out as plain text

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block copied to another page is DSG-9400, a block whose pasted text keeps its formatting is DSG-28800, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-31100 A block the user copies out as plain text

- **Parent / sub-features:** child of DSG-9400, children DSG-31100.1 (the copy), DSG-31100.2 (the reader), DSG-31100.3 (limits)
- **What it does:** Copies a block's own words without its formatting, and never brings a hidden part along.
- **Rules and edge cases:**
  - 1. A user copies a block out as plain text in one step, on the rule in DSG-9400.
  - 2. The app never brings a hidden part of a block into a plain copy, on the rule in DSG-31104.
  - 3. A user who copies sees the words before they leave the page, on the rule in DSG-31100.
  - 4. The app never copies a block's own picture as words, on the rule in DSG-31100.
  - 5. A user who pastes the words elsewhere sees no formatting, on the rule in DSG-31102.
  - 6. The app never counts a plain copy as a share of the page, on the rule in DSG-31104.
  - 7. A user who copies a table sees its own cells in order, on the rule in DSG-31101.
- **Data:** the block's own words.
- **API and events:** none.
- **UI:** the block editor; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-9400.
- **Acceptance:**
  - [ ] One step to copy.
  - [ ] No hidden parts.
  - [ ] Words shown before copying.
  - [ ] No picture turned into words.
  - [ ] Cells in order.
- **Test plan:** unit (copy path), manual script (copy a formatted block into a plain text editor).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers copying a block out as plain text.
- **Arabic and RTL:** Copied words keep their own direction.

### DSG-31101 A table copied out as plain text

- **Parent / sub-features:** child of DSG-31100, children DSG-31101.1 (the table), DSG-31101.2 (the reader), DSG-31101.3 (limits)
- **What it does:** Copies a table's own rows as lines of separated cells, and never drops a column or a header.
- **Rules and edge cases:**
  - 1. A copied table comes out one row per line, on the rule in DSG-31100.
  - 2. The app never drops a column from a plain copy, on the rule in DSG-31104.
  - 3. A user who copies a table sees its own header row first, on the rule in DSG-31101.
  - 4. The app never adds a column the table did not have, on the rule in DSG-31101.
  - 5. A user who pastes the rows into a spreadsheet sees cells in the right places, on the rule in DSG-31100.
  - 6. The app never counts a copied table as a printed one, on the rule in DSG-31104.
  - 7. A user who copies a grouped table sees both header rows, on the rule in DSG-31101.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the block editor; states: table copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the table's own rows.
- **Dependencies:** DSG-31100.
- **Acceptance:**
  - [ ] One row per line.
  - [ ] No column dropped.
  - [ ] Header first.
  - [ ] No extra column.
  - [ ] Both header rows.
- **Test plan:** unit (table path), manual script (copy a table into a spreadsheet).
- **Sources:** our design.
- **Baseline:** no rule covers a table copied out as plain text at commit 37105ab.
- **Arabic and RTL:** The cells keep their own direction.

### DSG-31102 Words pasted from a plain copy

- **Parent / sub-features:** child of DSG-31100, children DSG-31102.1 (the paste), DSG-31102.2 (the reader), DSG-31102.3 (limits)
- **What it does:** Pastes plain words into a block without inventing formatting, and never turns a line into a heading on its own.
- **Rules and edge cases:**
  - 1. Plain words pasted into a block keep their own line breaks, on the rule in DSG-31100.
  - 2. The app never turns a pasted line into a heading on its own, on the rule in DSG-31104.
  - 3. A user who pastes sees the words in the block at once, on the rule in DSG-31102.
  - 4. The app never adds a list number to pasted lines, on the rule in DSG-31102.
  - 5. A reader sees the pasted words as the user left them, on the rule in DSG-31100.
  - 6. The app never counts a paste as a copied block, on the rule in DSG-31104.
  - 7. A user who pastes twice sees one block with both, on the rule in DSG-31102.
- **Data:** the block's own words.
- **API and events:** none.
- **UI:** the block editor; states: pasted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31100.
- **Acceptance:**
  - [ ] Line breaks kept.
  - [ ] No headings invented.
  - [ ] Words at once.
  - [ ] No list numbers.
  - [ ] Two pastes in one block.
- **Test plan:** unit (paste path), manual script (paste plain words into an empty block).
- **Sources:** our design.
- **Baseline:** no rule covers words pasted from a plain copy at commit 37105ab.
- **Arabic and RTL:** The words keep their own direction.

### DSG-31103 A copy that loses a character

- **Parent / sub-features:** child of DSG-31100, children DSG-31103.1 (the loss), DSG-31103.2 (the reader), DSG-31103.3 (limits)
- **What it does:** Keeps a copied block's own characters whole, and never swaps one for a plain stand-in.
- **Rules and edge cases:**
  - 1. A copied block keeps its own characters as the user wrote them, on the rule in DSG-31100.
  - 2. The app never swaps a character for a plain stand-in in a copy, on the rule in DSG-31104.
  - 3. A user who copies words in another script sees them unchanged, on the rule in DSG-31103.
  - 4. The app never drops a character a plain text editor cannot show, on the rule in DSG-31103.
  - 5. A reader who sees a pasted block sees the same characters, on the rule in DSG-31100.
  - 6. The app never counts a lost character as a broken block, on the rule in DSG-31104.
  - 7. A user who copies a block with a symbol sees the symbol kept, on the rule in DSG-31103.
- **Data:** the block's own words.
- **API and events:** none.
- **UI:** the block editor; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31100.
- **Acceptance:**
  - [ ] Characters kept.
  - [ ] No stand-ins.
  - [ ] Other scripts kept.
  - [ ] Symbols kept.
  - [ ] Same on paste.
- **Test plan:** unit (character path), manual script (copy a block with Arabic and a symbol into a plain editor).
- **Sources:** our design.
- **Baseline:** no rule covers a copy that loses a character at commit 37105ab.
- **Arabic and RTL:** Copied words keep their own direction.

### DSG-31104 What a plain copy never changes

- **Parent / sub-features:** child of DSG-31100, children DSG-31104.1 (the limits), DSG-31104.2 (the reader), DSG-31104.3 (limits)
- **What it does:** Keeps a plain copy a way to take words out, and never a change to the block, the page or a reader's own view.
- **Rules and edge cases:**
  - 1. A plain copy never changes the block's own words, on the rule in DSG-31104.
  - 2. A plain copy never changes the block's own formatting, on the rule in DSG-28800.
  - 3. A plain copy never changes the page's own blocks, on the rule in DSG-31104.
  - 4. A plain copy never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A plain copy never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A plain copy never changes a guest's own view of the page, on the rule in DSG-31104.
  - 7. A plain copy never changes what the app stores about a reader, on the rule in DSG-31104.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31100.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Formatting kept.
  - [ ] Page kept.
  - [ ] Search kept.
  - [ ] Guest view kept.
- **Test plan:** unit (no stored change), manual script (copy a block out and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a plain copy never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
