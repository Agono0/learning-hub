# 06.384 Page designer: a block the user gives a fixed height

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page the user reads on a very wide screen is DSG-34800, a table whose heading stays while a reader scrolls is DSG-34300, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-38400 A block the user gives a fixed height

- **Parent / sub-features:** child of DSG-34800, children DSG-38400.1 (the height), DSG-38400.2 (the user), DSG-38400.3 (limits)
- **What it does:** Keeps a block at a height the user sets and lets a reader scroll inside it, and never cuts the block's own words.
- **Rules and edge cases:**
  - 1. A user sets a block's own height, on the rule in DSG-34800.
  - 2. The app never cuts a block's own words to fit the height, on the rule in DSG-38404.
  - 3. A user who sets one sees the height in plain words, on the rule in DSG-38400.
  - 4. The app never changes the block's own words for the height, on the rule in DSG-38400.
  - 5. A reader who looks sees the block with a scroll inside, on the rule in DSG-38402.
  - 6. The app never counts the scroll as a separate page, on the rule in DSG-38404.
  - 7. A user who takes the height off sees the block grow again, on the rule in DSG-38401.
- **Data:** the block's own height.
- **API and events:** none.
- **UI:** the block editor; states: fixed height.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34800.
- **Acceptance:**
  - [ ] Height set.
  - [ ] Nothing cut.
  - [ ] Height named.
  - [ ] Words kept.
  - [ ] Removing works.
- **Test plan:** unit (height path), manual script (set a table to a fixed height and scroll it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a fixed block height.
- **Arabic and RTL:** Direction independent.

### DSG-38401 A block whose own words overflow the height

- **Parent / sub-features:** child of DSG-38400, children DSG-38401.1 (the overflow), DSG-38401.2 (the user), DSG-38401.3 (limits)
- **What it does:** Says plainly when a block's own words run past its height, and never hides the rest behind a scroll a reader cannot see.
- **Rules and edge cases:**
  - 1. A block whose words run past its height says so, on the rule in DSG-34800.
  - 2. The app never hides the rest behind a scroll a reader cannot see, on the rule in DSG-38404.
  - 3. A user who looks sees which blocks overflow, on the rule in DSG-38401.
  - 4. The app never changes the block's own words for the line, on the rule in DSG-38401.
  - 5. A reader who looks sees a plain mark that there is more, on the rule in DSG-38400.
  - 6. The app never counts the overflow as a fault in the user, on the rule in DSG-38404.
  - 7. A user who raises the height sees the mark go, on the rule in DSG-38401.
- **Data:** the block's own height.
- **API and events:** none.
- **UI:** the block editor; states: overflow.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38400.
- **Acceptance:**
  - [ ] Overflow named.
  - [ ] Nothing hidden silently.
  - [ ] Blocks listed.
  - [ ] Mark shown.
  - [ ] Raising works.
- **Test plan:** unit (overflow path), manual script (put long text in a short block).
- **Sources:** our design.
- **Baseline:** no rule covers words overflowing a fixed height at commit 37105ab.
- **Arabic and RTL:** The mark sits on the reader's own side of the block.

### DSG-38402 A table with a fixed height and a heading that stays

- **Parent / sub-features:** child of DSG-38400, children DSG-38402.1 (the heading), DSG-38402.2 (the reader), DSG-38402.3 (limits)
- **What it does:** Keeps a table's heading in view inside a fixed height, and never lets a reader scroll the heading away.
- **Rules and edge cases:**
  - 1. A table's heading stays in view inside a fixed height, on the rule in DSG-34300.
  - 2. The app never lets a reader scroll the heading away, on the rule in DSG-38404.
  - 3. A reader who scrolls sees the heading above the rows, on the rule in DSG-38402.
  - 4. The app never changes the table's own values for the heading, on the rule in DSG-38402.
  - 5. A reader who reaches the end sees the last row whole, on the rule in DSG-38400.
  - 6. The app never counts the heading as a row, on the rule in DSG-38404.
  - 7. A reader who prints it sees the heading on each sheet, on the rule in DSG-38402.
- **Data:** the block's own height.
- **API and events:** none.
- **UI:** the page; states: heading fixed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38400.
- **Acceptance:**
  - [ ] Heading stays.
  - [ ] Nothing scrolled away.
  - [ ] Last row whole.
  - [ ] Values kept.
  - [ ] Print keeps it.
- **Test plan:** unit (heading path), manual script (scroll a fixed table to its end).
- **Sources:** our design.
- **Baseline:** no rule covers a fixed height table whose heading stays at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38403 A fixed height on a phone

- **Parent / sub-features:** child of DSG-38400, children DSG-38403.1 (the phone), DSG-38403.2 (the reader), DSG-38403.3 (limits)
- **What it does:** Keeps a block's own height on a phone in proportion, and never makes a reader scroll inside a block that fits the screen.
- **Rules and edge cases:**
  - 1. A fixed height keeps its proportion on a phone, on the rule in DSG-34800.
  - 2. The app never makes a reader scroll inside a block that fits, on the rule in DSG-38404.
  - 3. A reader who looks sees the block fit the screen, on the rule in DSG-38403.
  - 4. The app never changes the block's own words for the phone, on the rule in DSG-38403.
  - 5. A reader who scrolls the page sees the block stay put, on the rule in DSG-38400.
  - 6. The app never counts the fit as a removed height, on the rule in DSG-38404.
  - 7. A reader who turns the phone sees the block keep its height, on the rule in DSG-38403.
- **Data:** the block's own height.
- **API and events:** none.
- **UI:** the page on a phone; states: fits the screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38400.
- **Acceptance:**
  - [ ] Proportion kept.
  - [ ] No needless scroll.
  - [ ] Fits the screen.
  - [ ] Words kept.
  - [ ] Turning keeps it.
- **Test plan:** unit (phone path), manual script (open a fixed height page on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a fixed height on a phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38404 What a fixed height never changes

- **Parent / sub-features:** child of DSG-38400, children DSG-38404.1 (the limits), DSG-38404.2 (the reader), DSG-38404.3 (limits)
- **What it does:** Keeps a height a way a block sits on a page, and never a change to the block's words, the page or the print.
- **Rules and edge cases:**
  - 1. A height never changes the block's own words, on the rule in DSG-38404.
  - 2. A height never changes the page's own block order, on the rule in DSG-38404.
  - 3. A height never changes a table's own values, on the rule in DSG-38404.
  - 4. A height never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A height never changes what a reader's own search finds, on the rule in DSG-38404.
  - 6. A height never changes the printed sheet's own blocks, on the rule in DSG-32700.
  - 7. A height never changes another block's own height, on the rule in DSG-38404.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any height.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38400.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Values kept.
  - [ ] Search kept.
  - [ ] Print kept.
- **Test plan:** unit (no stored change), manual script (set a height and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a fixed height never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
