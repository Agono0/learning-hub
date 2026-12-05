# 06.358 Page designer: a page a reader hears with a screen reader

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A heading a reader can link to is DSG-33600, a block pinned while a reader scrolls is DSG-31500, and the app's own accessibility helpers are in `packages/core/src/a11y.ts`.

### DSG-35800 A page a reader hears with a screen reader

- **Parent / sub-features:** child of DSG-33600, children DSG-35800.1 (the hearing), DSG-35800.2 (the reader), DSG-35800.3 (limits)
- **What it does:** Gives a reader who hears the page each block's kind and place in words, and never reads out a picture's file name.
- **Rules and edge cases:**
  - 1. A reader who hears the page gets each block's kind in words, on the rule in DSG-33600.
  - 2. The app never reads out a picture's own file name, on the rule in DSG-35804.
  - 3. A reader who hears it hears the page's own name first, on the rule in DSG-35800.
  - 4. The app never changes the page's own words to make them heard, on the rule in DSG-35800.
  - 5. A reader who moves block by block hears the blocks in the page's own order, on the rule in DSG-35802.
  - 6. The app never counts the hearing as a different page, on the rule in DSG-35804.
  - 7. A reader who stops hears where they were when they come back, on the rule in DSG-35801.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: heard.
- **Repo placement:** `packages/core/src/a11y.ts` for accessibility helpers.
- **Dependencies:** DSG-33600.
- **Acceptance:**
  - [ ] Kinds read out.
  - [ ] No file names.
  - [ ] Page name first.
  - [ ] Words kept.
  - [ ] Place kept.
- **Test plan:** unit (hearing path), manual script (read a page with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` holds the app's accessibility helpers at commit 37105ab and no rule covers a page heard with a screen reader.
- **Arabic and RTL:** The reading follows the page's own language and direction.

### DSG-35801 A picture a reader who hears the page cannot see

- **Parent / sub-features:** child of DSG-35800, children DSG-35801.1 (the picture), DSG-35801.2 (the reader), DSG-35801.3 (limits)
- **What it does:** Reads a picture's own description to a reader who cannot see it, and never invents a description the user did not write.
- **Rules and edge cases:**
  - 1. A picture with a description has it read out, on the rule in DSG-33600.
  - 2. The app never invents a description the user did not write, on the rule in DSG-35804.
  - 3. A user who leaves it out sees one plain line that readers will hear nothing for it, on the rule in DSG-35801.
  - 4. The app never changes the picture's own file for a description, on the rule in DSG-35801.
  - 5. A reader who hears it hears the description where the picture sits, on the rule in DSG-35800.
  - 6. The app never counts a described picture as a text block, on the rule in DSG-35804.
  - 7. A user who writes one later sees it read from then on, on the rule in DSG-35801.
- **Data:** the page's own pictures.
- **API and events:** none.
- **UI:** the block editor; states: description set.
- **Repo placement:** `packages/core/src/a11y.ts` for accessibility helpers.
- **Dependencies:** DSG-35800.
- **Acceptance:**
  - [ ] Description read.
  - [ ] Nothing invented.
  - [ ] Missing one stated.
  - [ ] File kept.
  - [ ] Later description works.
- **Test plan:** unit (description path), manual script (add a description and hear the page).
- **Sources:** our design.
- **Baseline:** no rule covers a picture heard through a description at commit 37105ab.
- **Arabic and RTL:** The description follows the page's own language and direction.

### DSG-35802 A table a reader who hears the page reads

- **Parent / sub-features:** child of DSG-35800, children DSG-35802.1 (the table), DSG-35802.2 (the reader), DSG-35802.3 (limits)
- **What it does:** Reads a table's heading with each cell it belongs to, and never reads a row of numbers with no headings.
- **Rules and edge cases:**
  - 1. Each cell is read with its column's own heading, on the rule in DSG-33600.
  - 2. The app never reads a row of numbers with no headings, on the rule in DSG-35804.
  - 3. A reader who hears it hears the row's own first cell first, on the rule in DSG-35802.
  - 4. The app never changes the table's own rows for the reading, on the rule in DSG-35802.
  - 5. A reader who jumps between cells hears where they are, on the rule in DSG-35800.
  - 6. The app never counts the reading as a filtered table, on the rule in DSG-35804.
  - 7. A user who adds a heading sees it read with the cells, on the rule in DSG-35802.
- **Data:** the table's own rows.
- **API and events:** none.
- **UI:** the page; states: table heard.
- **Repo placement:** `packages/core/src/a11y.ts` for accessibility helpers.
- **Dependencies:** DSG-35800.
- **Acceptance:**
  - [ ] Headings with cells.
  - [ ] Nothing bare.
  - [ ] Row read in order.
  - [ ] Rows kept.
  - [ ] Position stated.
- **Test plan:** unit (table path), manual script (read a table with a screen reader).
- **Sources:** our design.
- **Baseline:** no rule covers a table read by a screen reader at commit 37105ab.
- **Arabic and RTL:** The cells read in the table's own direction.

### DSG-35803 A block pinned while a reader who hears the page scrolls

- **Parent / sub-features:** child of DSG-35800, children DSG-35803.1 (the pin), DSG-35803.2 (the reader), DSG-35803.3 (limits)
- **What it does:** Says where a pinned block sits when a reader hears the page, and never reads it again at every step.
- **Rules and edge cases:**
  - 1. A pinned block is named once where it first sits, on the rule in DSG-31500.
  - 2. The app never reads a pinned block again at every step, on the rule in DSG-35804.
  - 3. A reader who hears it hears one plain line that it stays in place, on the rule in DSG-35803.
  - 4. The app never changes the block's own text for the pin, on the rule in DSG-35803.
  - 5. A reader who moves on hears the rest of the page in order, on the rule in DSG-35800.
  - 6. The app never counts the pin as a repeated block, on the rule in DSG-35804.
  - 7. A user who takes the pin off sees it read once in its place, on the rule in DSG-35803.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: pin heard once.
- **Repo placement:** `packages/core/src/a11y.ts` for accessibility helpers.
- **Dependencies:** DSG-35800.
- **Acceptance:**
  - [ ] Named once.
  - [ ] Not repeated.
  - [ ] Line shown.
  - [ ] Text kept.
  - [ ] Unpinned reads once.
- **Test plan:** unit (pin path), manual script (hear a page with a pinned block).
- **Sources:** our design.
- **Baseline:** no rule covers a pinned block heard with a screen reader at commit 37105ab.
- **Arabic and RTL:** The line reads in the page's own language and direction.

### DSG-35804 What hearing a page never changes

- **Parent / sub-features:** child of DSG-35800, children DSG-35804.1 (the limits), DSG-35804.2 (the reader), DSG-35804.3 (limits)
- **What it does:** Keeps hearing a way to read the page, and never a change to its words, its order or what other readers see.
- **Rules and edge cases:**
  - 1. Hearing a page never changes the page's own words, on the rule in DSG-35804.
  - 2. Hearing a page never changes the page's own order, on the rule in DSG-35804.
  - 3. Hearing a page never changes the page's own tokens, on the rule in DSG-28200.
  - 4. Hearing a page never changes what a reader who looks sees, on the rule in DSG-35804.
  - 5. Hearing a page never changes another page's own blocks, on the rule in DSG-35804.
  - 6. Hearing a page never changes what a reader's own search finds, on the rule in DSG-35804.
  - 7. Hearing a page never changes the pictures' own files, on the rule in DSG-35804.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any hearing.
- **Repo placement:** `packages/core/src/a11y.ts` for accessibility helpers.
- **Dependencies:** DSG-35800.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Tokens kept.
  - [ ] Looking unchanged.
  - [ ] Other pages kept.
- **Test plan:** unit (no stored change), manual script (hear a page and compare it with the screen).
- **Sources:** our design.
- **Baseline:** no rule covers what hearing a page never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
