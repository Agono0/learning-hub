# 06.349 Page designer: a block the user keeps off the printed sheet

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page printed for a meeting is DSG-32700, a heading that repeats across sheets is DSG-30500, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-34900 A block the user keeps off the printed sheet

- **Parent / sub-features:** child of DSG-32700, children DSG-34900.1 (the exclusion), DSG-34900.2 (the user), DSG-34900.3 (limits)
- **What it does:** Leaves one block off the printed sheet while keeping it on screen, and never leaves it off without the user saying so.
- **Rules and edge cases:**
  - 1. A user keeps one block off the printed sheet, on the rule in DSG-32700.
  - 2. The app never leaves a block off a sheet unless the user said so, on the rule in DSG-34904.
  - 3. A user who sets it sees which blocks stay on screen only, on the rule in DSG-34900.
  - 4. The app never changes the block's own text for the sheet, on the rule in DSG-34900.
  - 5. A reader who reads the sheet sees the rest of the page in order, on the rule in DSG-34902.
  - 6. The app never counts the block as deleted from the page, on the rule in DSG-34904.
  - 7. A user who puts it back sees it printed again, on the rule in DSG-34901.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the block menu; states: kept off the sheet.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-32700.
- **Acceptance:**
  - [ ] Off the sheet only.
  - [ ] Still on screen.
  - [ ] List shown.
  - [ ] Words kept.
  - [ ] Back on the sheet.
- **Test plan:** unit (exclusion path), manual script (keep a block off and print the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers keeping a block off a printed sheet.
- **Arabic and RTL:** Direction independent.

### DSG-34901 A page where every block is kept off

- **Parent / sub-features:** child of DSG-34900, children DSG-34901.1 (the empty sheet), DSG-34901.2 (the user), DSG-34901.3 (limits)
- **What it does:** Says plainly when a sheet would be empty, and never prints a blank page without telling the user.
- **Rules and edge cases:**
  - 1. A page where every block is kept off says so in plain words, on the rule in DSG-32700.
  - 2. The app never prints a blank sheet without saying so, on the rule in DSG-34904.
  - 3. A user who prints sees one plain line before the sheet, on the rule in DSG-34901.
  - 4. The app never changes the page's own blocks for the print, on the rule in DSG-34901.
  - 5. A user who prints anyway sees the page's own name on the sheet, on the rule in DSG-34900.
  - 6. The app never counts the line as a print error, on the rule in DSG-34904.
  - 7. A user who puts one block back sees the sheet print, on the rule in DSG-34901.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the print preview; states: empty sheet.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Never a silent blank sheet.
  - [ ] Blocks kept.
  - [ ] Name on the sheet.
  - [ ] One block back prints.
- **Test plan:** unit (empty path), manual script (keep every block off and print).
- **Sources:** our design.
- **Baseline:** no rule covers a page where every block is kept off at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-34902 A heading kept off while the table stays

- **Parent / sub-features:** child of DSG-34900, children DSG-34902.1 (the heading), DSG-34902.2 (the user), DSG-34902.3 (limits)
- **What it does:** Keeps a heading off the sheet and leaves the table it names on it, and never renumbers the sheets around it.
- **Rules and edge cases:**
  - 1. A heading kept off the sheet leaves its table on it, on the rule in DSG-30500.
  - 2. The app never renumbers the sheets around a kept off heading, on the rule in DSG-34904.
  - 3. A user who prints sees the sheets numbered as on screen, on the rule in DSG-34902.
  - 4. The app never changes the table's own words for the heading, on the rule in DSG-34902.
  - 5. A reader who reads the sheet sees the table with its own columns, on the rule in DSG-34900.
  - 6. The app never counts the kept off heading as a missing sheet, on the rule in DSG-34904.
  - 7. A user who prints a long table sees its heading repeat, on the rule in DSG-30500.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the print preview; states: heading off, table on.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34900.
- **Acceptance:**
  - [ ] Table printed.
  - [ ] Sheets numbered.
  - [ ] Table words kept.
  - [ ] Heading repeats on long tables.
  - [ ] No missing sheet.
- **Test plan:** unit (heading path), manual script (keep a heading off and print a long table).
- **Sources:** our design.
- **Baseline:** no rule covers a heading kept off a sheet at commit 37105ab.
- **Arabic and RTL:** Sheet numbers read in the reader's own direction.

### DSG-34903 A kept off block the user copies to another page

- **Parent / sub-features:** child of DSG-34900, children DSG-34903.1 (the copy), DSG-34903.2 (the user), DSG-34903.3 (limits)
- **What it does:** Copies a block to another page with its print setting kept, and never applies the setting to the other page's own blocks.
- **Rules and edge cases:**
  - 1. A copied block keeps its own print setting, on the rule in DSG-32700.
  - 2. The app never applies it to the other page's own blocks, on the rule in DSG-34904.
  - 3. A user who copies sees one plain line that the setting came too, on the rule in DSG-34903.
  - 4. The app never changes the block's own text for the copy, on the rule in DSG-34903.
  - 5. A user who prints the other page sees the block off its sheet, on the rule in DSG-34900.
  - 6. The app never counts a copied setting as a page change, on the rule in DSG-34904.
  - 7. A user who puts it back on the second page sees the first page unchanged, on the rule in DSG-34903.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: copied setting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34900.
- **Acceptance:**
  - [ ] Setting copied.
  - [ ] Other blocks untouched.
  - [ ] Line shown.
  - [ ] Text kept.
  - [ ] Pages independent.
- **Test plan:** unit (copy path), manual script (copy a kept off block to another page).
- **Sources:** our design.
- **Baseline:** no rule covers copying a kept off block at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-34904 What a print setting never changes

- **Parent / sub-features:** child of DSG-34900, children DSG-34904.1 (the limits), DSG-34904.2 (the user), DSG-34904.3 (limits)
- **What it does:** Keeps a print setting a change to one sheet, and never a change to the page a reader sees on screen.
- **Rules and edge cases:**
  - 1. A print setting never changes the page a reader sees on screen, on the rule in DSG-34904.
  - 2. A print setting never changes a block's own text, on the rule in DSG-34904.
  - 3. A print setting never changes the page's own order, on the rule in DSG-34904.
  - 4. A print setting never changes the page's own tokens, on the rule in DSG-34904.
  - 5. A print setting never changes another page's own blocks, on the rule in DSG-34904.
  - 6. A print setting never changes what a reader's own search finds, on the rule in DSG-34904.
  - 7. A print setting never changes a picture the page shows on screen, on the rule in DSG-34904.
- **Data:** none.
- **API and events:** none.
- **UI:** the block menu; states: any print setting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34900.
- **Acceptance:**
  - [ ] Screen unchanged.
  - [ ] Text kept.
  - [ ] Order kept.
  - [ ] Tokens kept.
  - [ ] Other pages kept.
- **Test plan:** unit (no stored change), manual script (keep a block off and compare the screen).
- **Sources:** our design.
- **Baseline:** no rule covers what a print setting never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
