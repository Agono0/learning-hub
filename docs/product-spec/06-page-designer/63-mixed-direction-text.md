# 06.63 Page designer: text that mixes two directions in one block

Repo checked at commit 509c8bcd. Template: `../00-entry-template.md`. Baseline read from the text block code, `apps/web/app/globals.css` and the style tokens. Everything below is our design unless a Sources line says otherwise. Page direction and mirroring are DSG-200s in file 03; this covers a single block whose text runs both ways.

### DSG-6300 How a mixed line is laid out

- **Parent / sub-features:** child of DSG-200, children DSG-6300.1 (base), DSG-6300.2 (runs), DSG-6300.3 (limits)
- **What it does:** Keeps a line that mixes Arabic and Latin readable, since the browser's default direction is not enough for a sentence that quotes a Latin name.
- **Rules and edge cases:**
  - 1. A block has one base direction, taken from the page's direction unless the designer sets the block's own.
  - 2. Within the block, each run of characters follows its own script's direction, so a Latin product name inside an Arabic sentence reads left to right and the sentence still starts on the right.
  - 3. Numbers, punctuation and symbols at a boundary follow the base direction, so a full stop at the end of an Arabic sentence stays at the left end of the line.
  - 4. A designer can set a block's base direction explicitly, and the block settings state that it differs from the page.
  - 5. The layout never reorders a line's runs by guessing at meaning, and the app never inserts direction marks on its own.
  - 6. A test asserts a Latin run inside Arabic text keeps its own direction and that the sentence still starts on the right.
  - 7. A test asserts the block base direction can differ from the page's and is stated.
- **Data:** block text, base direction.
- **API and events:** none.
- **UI:** the text block and its settings.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-200.
- **Acceptance:**
  - [ ] One base direction per block.
  - [ ] Runs follow their own script.
  - [ ] Boundaries follow the base.
  - [ ] Explicit base direction with a stated difference.
- **Test plan:** unit (direction resolution), visual check in both bases.
- **Sources:** our design.
- **Baseline:** `[ ]` base direction exists at page level only.
- **Arabic and RTL:** This entry is about mixed direction.

### DSG-6301 A Latin name at the start of an Arabic line

- **Parent / sub-features:** child of DSG-6300, children DSG-6301.1 (start), DSG-6301.2 (wrap), DSG-6301.3 (limits)
- **What it does:** Handles the case that most often looks wrong, a Latin word or number at the very start of a right to left line.
- **Rules and edge cases:**
  - 1. A line that begins with a Latin name or a number keeps the base direction, so the line still begins at the right margin and the Latin run sits at the right end of the text.
  - 2. A Latin run that does not fit on the line wraps as a whole where it can, and never splits between two letters of one word.
  - 3. A wrapped line keeps the base direction on every line of the block, not only the first.
  - 4. Alignment stays at the block's start edge on all lines, including a line made only of Latin text.
  - 5. A single Latin word wider than the block is broken between letters only as a last resort, and the block states that it overflowed.
  - 6. A test asserts a wrapped block keeps its base direction on every line.
  - 7. A test asserts an overflowing word is reported.
- **Data:** block text, block width.
- **API and events:** none.
- **UI:** the text block.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-6300.
- **Acceptance:**
  - [ ] Base direction kept on every line.
  - [ ] Words not split.
  - [ ] Alignment on the start edge.
  - [ ] Overflow reported.
- **Test plan:** unit (wrapping fixtures), visual check at three widths.
- **Sources:** our design.
- **Baseline:** `[ ]` no wrap rule for mixed text.
- **Arabic and RTL:** This entry is about mixed direction.

### DSG-6302 Mixed direction in a table or a list block

- **Parent / sub-features:** child of DSG-6300, children DSG-6302.1 (columns), DSG-6302.2 (lists), DSG-6302.3 (limits)
- **What it does:** Keeps a table's columns and a list's markers in the right place when cell content runs the other way.
- **Rules and edge cases:**
  - 1. A table's column order follows the block's base direction, and the first column is at the start edge.
  - 2. A cell whose content runs the other way still aligns to the block's start edge, so a column of numbers stays readable as a column.
  - 3. Numbers in a column are aligned on the same side in every row, regardless of the digits used.
  - 4. A list marker sits at the block's start edge, and a list item's text begins after it in the same direction as the block.
  - 5. The app never flips a table's column order because most cells are Latin.
  - 6. A test asserts column order follows the base direction and that cell alignment is consistent.
  - 7. A test asserts list markers sit at the start edge.
- **Data:** block text, base direction.
- **API and events:** none.
- **UI:** table and list blocks.
- **Repo placement:** board, blocks.
- **Dependencies:** DSG-6300.
- **Acceptance:**
  - [ ] Column order from the base.
  - [ ] Consistent cell alignment.
  - [ ] Numbers aligned the same in every row.
  - [ ] Markers at the start edge.
- **Test plan:** unit (column order), visual check of a mixed table.
- **Sources:** our design.
- **Baseline:** `[ ]` no mixed direction rule for tables.
- **Arabic and RTL:** This entry is about mixed direction.

### DSG-6303 Mixed direction in a block's name and settings

- **Parent / sub-features:** child of DSG-6300, children DSG-6303.1 (names), DSG-6303.2 (inputs), DSG-6303.3 (limits)
- **What it does:** Keeps the designer's own chrome readable when a block's name mixes scripts.
- **Rules and edge cases:**
  - 1. A block name in the page tree follows the tree's direction, and a Latin run inside it keeps its own.
  - 2. A text input follows the language of what is typed where the platform supports it, and otherwise the interface direction.
  - 3. A value the designer typed is never reordered when it is shown back in a summary or a chip.
  - 4. A truncated name is cut at the end of the line, not at the start, so the beginning of an Arabic name stays visible.
  - 5. The settings panel never shows a value in a direction that differs from the input it came from.
  - 6. A test asserts truncation keeps the start of the name.
  - 7. A test asserts a typed value keeps its direction in a summary.
- **Data:** names, values.
- **API and events:** none.
- **UI:** the page tree and settings.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-6300.
- **Acceptance:**
  - [ ] Tree direction respected.
  - [ ] Typed values keep their direction.
  - [ ] Truncation keeps the start.
  - [ ] Summary matches the input.
- **Test plan:** unit (truncation), visual check with a mixed name.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for mixed names.
- **Arabic and RTL:** This entry is about mixed direction.

### DSG-6304 What the app never does with direction

- **Parent / sub-features:** child of DSG-6300, children DSG-6304.1 (no guessing), DSG-6304.2 (wording), DSG-6304.3 (limits)
- **What it does:** States that direction comes from the text and the settings, not from a guess about the content.
- **Rules and edge cases:**
  - 1. The app never sets a block's direction from the language it thinks the text is in, and never flips a block when its text changes.
  - 2. It never inserts invisible direction characters into a designer's text.
  - 3. It never mirrors an image, a screenshot or a picture of text, since that would falsify it.
  - 4. No copy says a page is automatically right to left or bilingual.
  - 5. The help states that a block can be set to its own direction, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no direction character is inserted and no image is mirrored.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6300.
- **Acceptance:**
  - [ ] No language guessing.
  - [ ] No inserted characters.
  - [ ] No mirrored images.
  - [ ] Own direction stated.
- **Test plan:** copy review, unit (no insertion).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** This entry is about mixed direction.
