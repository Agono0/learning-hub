# 06.352 Page designer: a page whose own blocks the user orders by a value

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Blocks grouped so they move together are DSG-31600, a page folded into sections is DSG-32100, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-35200 A page whose own blocks the user orders by a value

- **Parent / sub-features:** child of DSG-31600, children DSG-35200.1 (the order), DSG-35200.2 (the user), DSG-35200.3 (limits)
- **What it does:** Orders a page's blocks by a value the user fills in each one, and never moves a block the user placed by hand.
- **Rules and edge cases:**
  - 1. A user orders blocks by a value they fill in, on the rule in DSG-31600.
  - 2. The app never moves a block the user placed by hand, on the rule in DSG-35204.
  - 3. A user who orders sees the value each block carries, on the rule in DSG-35200.
  - 4. The app never changes the values the user filled in, on the rule in DSG-35200.
  - 5. A reader who opens the page sees the blocks in that order, on the rule in DSG-35202.
  - 6. The app never counts the order as a new page, on the rule in DSG-35204.
  - 7. A user who clears the order sees the blocks as they were placed, on the rule in DSG-35201.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: ordered by a value.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-31600.
- **Acceptance:**
  - [ ] Order applied.
  - [ ] Hand placed blocks stay.
  - [ ] Values shown.
  - [ ] Values kept.
  - [ ] Order clearable.
- **Test plan:** unit (order path), manual script (order a page by a value and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers ordering blocks by a value.
- **Arabic and RTL:** The order runs in the reader's own reading direction.

### DSG-35201 Two blocks with the same value

- **Parent / sub-features:** child of DSG-35200, children DSG-35201.1 (the tie), DSG-35201.2 (the user), DSG-35201.3 (limits)
- **What it does:** Keeps two blocks with the same value in the order the user placed them, and never swaps them between looks.
- **Rules and edge cases:**
  - 1. Two blocks with the same value keep their placed order, on the rule in DSG-31600.
  - 2. The app never swaps them between one look and the next, on the rule in DSG-35204.
  - 3. A user who looks sees the tie broken the same way twice, on the rule in DSG-35201.
  - 4. The app never changes either block's own value to break the tie, on the rule in DSG-35201.
  - 5. A reader who opens the page sees the same order as the user, on the rule in DSG-35200.
  - 6. The app never counts the tie as an error, on the rule in DSG-35204.
  - 7. A user who gives one a new value sees it move, on the rule in DSG-35201.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: two equal values.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35200.
- **Acceptance:**
  - [ ] Placed order kept.
  - [ ] Nothing swaps.
  - [ ] Same twice.
  - [ ] Values kept.
  - [ ] New value moves it.
- **Test plan:** unit (tie path), manual script (give two blocks the same value).
- **Sources:** our design.
- **Baseline:** no rule covers two blocks with the same value at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own reading direction.

### DSG-35202 A block with no value filled in

- **Parent / sub-features:** child of DSG-35200, children DSG-35202.1 (the empty one), DSG-35202.2 (the user), DSG-35202.3 (limits)
- **What it does:** Puts a block with no value at the end of the order and says so plainly, and never leaves it out of the page.
- **Rules and edge cases:**
  - 1. A block with no value sits at the end, on the rule in DSG-31600.
  - 2. The app never leaves such a block out of the page, on the rule in DSG-35204.
  - 3. A user who looks sees one plain line naming it, on the rule in DSG-35202.
  - 4. The app never fills a value in for it, on the rule in DSG-35202.
  - 5. A reader who opens the page sees it at the end, on the rule in DSG-35200.
  - 6. The app never counts it as a deleted block, on the rule in DSG-35204.
  - 7. A user who fills a value sees it move into place, on the rule in DSG-35202.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: block with no value.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35200.
- **Acceptance:**
  - [ ] Sits at the end.
  - [ ] Nothing dropped.
  - [ ] Block named.
  - [ ] No value invented.
  - [ ] Filling moves it.
- **Test plan:** unit (empty path), manual script (order a page with one block left blank).
- **Sources:** our design.
- **Baseline:** no rule covers a block with no value at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-35203 An order that changes while a reader reads

- **Parent / sub-features:** child of DSG-35200, children DSG-35203.1 (the change), DSG-35203.2 (the reader), DSG-35203.3 (limits)
- **What it does:** Leaves a reader on the block they were reading when the order changes, and never jumps them somewhere else.
- **Rules and edge cases:**
  - 1. A reader stays on their own block when the order changes, on the rule in DSG-31600.
  - 2. The app never jumps a reader to another block mid read, on the rule in DSG-35204.
  - 3. A reader who looks after sees one plain line that the page was reordered, on the rule in DSG-35203.
  - 4. The app never changes the reader's own place in the page, on the rule in DSG-35203.
  - 5. A user who reorders sees the reader's place kept, on the rule in DSG-35200.
  - 6. The app never counts the change as a page reload, on the rule in DSG-35204.
  - 7. A reader who reloads sees the new order from the top, on the rule in DSG-35203.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: reordered mid read.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35200.
- **Acceptance:**
  - [ ] Reader stays put.
  - [ ] No jump.
  - [ ] Line shown.
  - [ ] Place kept.
  - [ ] Reload shows new order.
- **Test plan:** unit (change path), manual script (reorder while a reader reads).
- **Sources:** our design.
- **Baseline:** no rule covers an order changing while a reader reads at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-35204 What an order never changes

- **Parent / sub-features:** child of DSG-35200, children DSG-35204.1 (the limits), DSG-35204.2 (the user), DSG-35204.3 (limits)
- **What it does:** Keeps an order a change to where blocks sit, and never a change to their own values, their text or the page.
- **Rules and edge cases:**
  - 1. An order never changes a block's own value, on the rule in DSG-35204.
  - 2. An order never changes a block's own text, on the rule in DSG-35204.
  - 3. An order never changes the page's own name or address, on the rule in DSG-35204.
  - 4. An order never changes the page's own tokens, on the rule in DSG-28200.
  - 5. An order never changes another page's own blocks, on the rule in DSG-35204.
  - 6. An order never changes what a reader's own search finds, on the rule in DSG-35204.
  - 7. An order never changes the blocks' own kinds, on the rule in DSG-28600.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any order.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35200.
- **Acceptance:**
  - [ ] Values kept.
  - [ ] Text kept.
  - [ ] Address kept.
  - [ ] Other pages kept.
  - [ ] Kinds kept.
- **Test plan:** unit (no stored change), manual script (order a page and compare the blocks).
- **Sources:** our design.
- **Baseline:** no rule covers what an order never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
