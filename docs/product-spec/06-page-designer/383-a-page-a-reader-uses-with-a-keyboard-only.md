# 06.383 Page designer: a page a reader uses with a keyboard only

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page a reader hears with a screen reader is DSG-35800, a block a reader folds away is DSG-36500, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-38300 A page a reader uses with a keyboard only

- **Parent / sub-features:** child of DSG-35800, children DSG-38300.1 (the keys), DSG-38300.2 (the reader), DSG-38300.3 (limits)
- **What it does:** Lets a reader move through a page with the tab key alone, and never traps them in a block.
- **Rules and edge cases:**
  - 1. A reader moves through the page with the tab key, on the rule in DSG-35800.
  - 2. The app never traps a reader inside a block, on the rule in DSG-38304.
  - 3. A reader who tabs sees where they are in plain words, on the rule in DSG-38300.
  - 4. The app never changes the page's own words for the keys, on the rule in DSG-38300.
  - 5. A reader who tabs on reaches the next block, on the rule in DSG-38302.
  - 6. The app never counts a block without a control as a stop, on the rule in DSG-38304.
  - 7. A reader who presses back sees the stop before, on the rule in DSG-38301.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: keyboard only.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-35800.
- **Acceptance:**
  - [ ] Tab moves on.
  - [ ] Nothing traps.
  - [ ] Place shown.
  - [ ] Words kept.
  - [ ] Back works.
- **Test plan:** unit (keys path), manual script (tab through a page without a mouse).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` covers reader state at commit 37105ab and no rule covers a page used by keyboard only.
- **Arabic and RTL:** The tab order follows the reader's own reading direction.

### DSG-38301 A folded block a reader opens with a key

- **Parent / sub-features:** child of DSG-38300, children DSG-38301.1 (the fold), DSG-38301.2 (the reader), DSG-38301.3 (limits)
- **What it does:** Opens a folded block with one key, and never leaves a reader pressing a key that does nothing.
- **Rules and edge cases:**
  - 1. A folded block opens with one key, on the rule in DSG-36500.
  - 2. The app never leaves a reader on a key that does nothing, on the rule in DSG-38304.
  - 3. A reader who presses it sees the fold open, on the rule in DSG-38301.
  - 4. The app never changes the block's own words for the key, on the rule in DSG-38301.
  - 5. A reader who tabs on reaches the first block inside, on the rule in DSG-38300.
  - 6. The app never counts the fold as a block of its own, on the rule in DSG-38304.
  - 7. A reader who presses it again sees the fold close, on the rule in DSG-38301.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: fold by key.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-38300.
- **Acceptance:**
  - [ ] One key opens.
  - [ ] Nothing dead.
  - [ ] Inside reachable.
  - [ ] Words kept.
  - [ ] Closing works.
- **Test plan:** unit (fold path), manual script (open and close a fold with the keyboard).
- **Sources:** our design.
- **Baseline:** no rule covers opening a folded block with a key at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38302 A table a reader sorts with a key

- **Parent / sub-features:** child of DSG-38300, children DSG-38302.1 (the sort), DSG-38302.2 (the reader), DSG-38302.3 (limits)
- **What it does:** Sorts a table with the keyboard, and never sorts it without saying which column is in charge.
- **Rules and edge cases:**
  - 1. A reader sorts a table with the keyboard, on the rule in DSG-35800.
  - 2. The app never sorts a table without naming the column, on the rule in DSG-38304.
  - 3. A reader who sorts hears the column named, on the rule in DSG-38302.
  - 4. The app never changes the table's own values for the sort, on the rule in DSG-38302.
  - 5. A reader who tabs on reaches the next row, on the rule in DSG-38300.
  - 6. The app never counts the sort as an edit, on the rule in DSG-38304.
  - 7. A reader who sorts again sees the order turn around, on the rule in DSG-38302.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: sorted by key.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-38300.
- **Acceptance:**
  - [ ] Sort works.
  - [ ] Column named.
  - [ ] Values kept.
  - [ ] Next row reachable.
  - [ ] Reverse works.
- **Test plan:** unit (sort path), manual script (sort a table with the keyboard only).
- **Sources:** our design.
- **Baseline:** no rule covers sorting a table with a key at commit 37105ab.
- **Arabic and RTL:** The sort follows the reader's own reading direction.

### DSG-38303 A page with a block the keyboard cannot reach

- **Parent / sub-features:** child of DSG-38300, children DSG-38303.1 (the block), DSG-38303.2 (the user), DSG-38303.3 (limits)
- **What it does:** Says plainly when a block cannot be reached by keyboard, and never leaves it in a page a keyboard reader needs.
- **Rules and edge cases:**
  - 1. A block the keyboard cannot reach says so plainly, on the rule in DSG-35800.
  - 2. The app never leaves such a block in a page unchecked, on the rule in DSG-38304.
  - 3. A user who looks sees the block named, on the rule in DSG-38303.
  - 4. The app never changes the block's own words for the check, on the rule in DSG-38303.
  - 5. A reader who tabs past it sees the next block, on the rule in DSG-38300.
  - 6. The app never counts the block as deleted, on the rule in DSG-38304.
  - 7. A user who replaces it sees it reachable, on the rule in DSG-38303.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: unreachable block.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-38300.
- **Acceptance:**
  - [ ] Named.
  - [ ] Nothing left unchecked.
  - [ ] Tabbing passes it.
  - [ ] Words kept.
  - [ ] Replacing works.
- **Test plan:** unit (unreachable path), manual script (tab through a page with an unreachable block).
- **Sources:** our design.
- **Baseline:** no rule covers a block the keyboard cannot reach at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38304 What a keyboard never changes

- **Parent / sub-features:** child of DSG-38300, children DSG-38304.1 (the limits), DSG-38304.2 (the reader), DSG-38304.3 (limits)
- **What it does:** Keeps the keyboard a way through a page, and never a change to the page, its blocks or another reader's view.
- **Rules and edge cases:**
  - 1. The keyboard never changes the page's own words, on the rule in DSG-38304.
  - 2. The keyboard never changes the page's own block order, on the rule in DSG-38304.
  - 3. The keyboard never changes a table's own values, on the rule in DSG-38304.
  - 4. The keyboard never changes the page's own tokens, on the rule in DSG-28200.
  - 5. The keyboard never changes another reader's own view, on the rule in DSG-38304.
  - 6. The keyboard never changes what a reader's own search finds, on the rule in DSG-38304.
  - 7. The keyboard never changes the printed sheet's own blocks, on the rule in DSG-32700.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any keyboard use.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-38300.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Values kept.
  - [ ] Other readers kept.
  - [ ] Print kept.
- **Test plan:** unit (no stored change), manual script (tab through a page and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a keyboard never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
