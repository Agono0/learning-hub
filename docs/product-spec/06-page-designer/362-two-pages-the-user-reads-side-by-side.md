# 06.362 Page designer: two pages the user reads side by side

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page open in two windows is DSG-30900, a page whose earlier version the user keeps is DSG-35300, and page data lives in `packages/db/src/repos/canvas.ts`.

### DSG-36200 Two pages the user reads side by side

- **Parent / sub-features:** child of DSG-30900, children DSG-36200.1 (the pair), DSG-36200.2 (the user), DSG-36200.3 (limits)
- **What it does:** Shows two pages beside each other, and never lets an edit on one change the other.
- **Rules and edge cases:**
  - 1. A user reads two pages side by side, on the rule in DSG-30900.
  - 2. The app never lets an edit on one page change the other, on the rule in DSG-36204.
  - 3. A user who opens the pair sees both names in plain words, on the rule in DSG-36200.
  - 4. The app never changes either page's own order for the pairing, on the rule in DSG-36200.
  - 5. A reader who looks sees each page in its own half, on the rule in DSG-36202.
  - 6. The app never counts the pair as a new page, on the rule in DSG-36204.
  - 7. A user who closes one sees the other stay open, on the rule in DSG-36201.
- **Data:** the two pages' own blocks.
- **API and events:** none.
- **UI:** the page; states: side by side.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-30900.
- **Acceptance:**
  - [ ] Both shown.
  - [ ] Edits stay apart.
  - [ ] Names shown.
  - [ ] Order kept.
  - [ ] Closing one works.
- **Test plan:** unit (pair path), manual script (open two pages side by side and edit one).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores pages at commit 37105ab and no rule covers two pages read side by side.
- **Arabic and RTL:** The two halves follow the reader's own reading direction.

### DSG-36201 A pair on a screen too narrow for two

- **Parent / sub-features:** child of DSG-36200, children DSG-36201.1 (the narrow screen), DSG-36201.2 (the user), DSG-36201.3 (limits)
- **What it does:** Says plainly when a screen is too narrow for two pages, and never squeezes both into unreadable halves.
- **Rules and edge cases:**
  - 1. A screen too narrow for two says so in plain words, on the rule in DSG-30900.
  - 2. The app never squeezes two pages into unreadable halves, on the rule in DSG-36204.
  - 3. A user who sees it can read them one after the other, on the rule in DSG-36201.
  - 4. The app never changes either page's own text for the narrow screen, on the rule in DSG-36201.
  - 5. A reader who looks sees one page at a readable width, on the rule in DSG-36200.
  - 6. The app never counts the narrow screen as a lost pair, on the rule in DSG-36204.
  - 7. A user who turns the screen sideways sees both again, on the rule in DSG-36201.
- **Data:** the two pages' own blocks.
- **API and events:** none.
- **UI:** the page; states: too narrow.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-36200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing squeezed.
  - [ ] One after another offered.
  - [ ] Text kept.
  - [ ] Sideways restores.
- **Test plan:** unit (narrow path), manual script (open a pair on a small phone).
- **Sources:** our design.
- **Baseline:** no rule covers a pair on a screen too narrow for two at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-36202 A block the user moves between the two pages

- **Parent / sub-features:** child of DSG-36200, children DSG-36202.1 (the move), DSG-36202.2 (the user), DSG-36202.3 (limits)
- **What it does:** Lets a user move a block from one page of the pair to the other, and never leaves a copy on both.
- **Rules and edge cases:**
  - 1. A block moves from one page of the pair to the other, on the rule in DSG-30900.
  - 2. The app never leaves a copy on both pages, on the rule in DSG-36204.
  - 3. A user who moves it sees where it landed, on the rule in DSG-36202.
  - 4. The app never changes the block's own text on the way, on the rule in DSG-36202.
  - 5. A reader who looks sees it on the page it moved to, on the rule in DSG-36200.
  - 6. The app never counts the move as a copy, on the rule in DSG-36204.
  - 7. A user who moves it back sees the first page as it was, on the rule in DSG-36202.
- **Data:** the two pages' own blocks.
- **API and events:** none.
- **UI:** the page; states: block moved across.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-36200.
- **Acceptance:**
  - [ ] Moved.
  - [ ] One copy only.
  - [ ] Landing shown.
  - [ ] Text kept.
  - [ ] Move back works.
- **Test plan:** unit (move path), manual script (move a block between the pair).
- **Sources:** our design.
- **Baseline:** no rule covers moving a block between two pages read side by side at commit 37105ab.
- **Arabic and RTL:** Direction follows the pages' own reading direction.

### DSG-36203 A pair where one page is deleted

- **Parent / sub-features:** child of DSG-36200, children DSG-36203.1 (the deletion), DSG-36203.2 (the user), DSG-36203.3 (limits)
- **What it does:** Says plainly when one page of a pair is deleted, and never leaves the empty half on screen.
- **Rules and edge cases:**
  - 1. A deleted page of a pair says so in plain words, on the rule in DSG-30900.
  - 2. The app never leaves an empty half on screen, on the rule in DSG-36204.
  - 3. A user who sees it can close the half or open another page, on the rule in DSG-36203.
  - 4. The app never changes the remaining page's own blocks, on the rule in DSG-36203.
  - 5. A user who opens another page sees the pair again, on the rule in DSG-36200.
  - 6. The app never counts the deletion as an edit on the remaining page, on the rule in DSG-36204.
  - 7. A user who opens the deleted page's own kept version sees it as it stood, on the rule in DSG-35300.
- **Data:** the two pages' own blocks.
- **API and events:** none.
- **UI:** the page; states: one half empty.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-36200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No empty half.
  - [ ] Two ways offered.
  - [ ] Remaining page kept.
  - [ ] Kept version opens.
- **Test plan:** unit (deletion path), manual script (delete one page of a pair).
- **Sources:** our design.
- **Baseline:** no rule covers a pair where one page is deleted at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-36204 What a pair never changes

- **Parent / sub-features:** child of DSG-36200, children DSG-36204.1 (the limits), DSG-36204.2 (the user), DSG-36204.3 (limits)
- **What it does:** Keeps a pair a way to read two pages, and never a change to either page or to what a reader sees.
- **Rules and edge cases:**
  - 1. A pair never changes either page's own blocks, on the rule in DSG-36204.
  - 2. A pair never changes either page's own order, on the rule in DSG-36204.
  - 3. A pair never changes either page's own tokens, on the rule in DSG-28200.
  - 4. A pair never changes either page's own address, on the rule in DSG-36204.
  - 5. A pair never changes what a reader's own search finds, on the rule in DSG-36204.
  - 6. A pair never changes who can open either page, on the rule in DSG-36204.
  - 7. A pair never changes a third page's own blocks, on the rule in DSG-36204.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any pair.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page data.
- **Dependencies:** DSG-36200.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Order kept.
  - [ ] Tokens kept.
  - [ ] Addresses kept.
  - [ ] Access kept.
- **Test plan:** unit (no stored change), manual script (open a pair and compare both pages).
- **Sources:** our design.
- **Baseline:** no rule covers what a pair never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
