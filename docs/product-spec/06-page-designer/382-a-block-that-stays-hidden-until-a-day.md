# 06.382 Page designer: a block that stays hidden until a day

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page shared for a fixed number of days is DSG-31300, a page a reader reaches by a short address is DSG-36400, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-38200 A block that stays hidden until a day

- **Parent / sub-features:** child of DSG-31300, children DSG-38200.1 (the day), DSG-38200.2 (the user), DSG-38200.3 (limits)
- **What it does:** Keeps a block hidden until a day the user picks, and never shows it a minute early.
- **Rules and edge cases:**
  - 1. A block stays hidden until the day the user picks, on the rule in DSG-31300.
  - 2. The app never shows the block a minute early, on the rule in DSG-38204.
  - 3. A user who sets a day sees it written out, on the rule in DSG-38200.
  - 4. The app never changes the block's own words for the day, on the rule in DSG-38200.
  - 5. A reader who looks before the day sees nothing where it sits, on the rule in DSG-38202.
  - 6. The app never counts a hidden block as a deleted one, on the rule in DSG-38204.
  - 7. A user who shows it early sees it appear at once, on the rule in DSG-38201.
- **Data:** the block's own show time.
- **API and events:** none.
- **UI:** the block editor; states: hidden until a day.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-31300.
- **Acceptance:**
  - [ ] Hidden before the day.
  - [ ] Nothing early.
  - [ ] Day shown.
  - [ ] Words kept.
  - [ ] Showing early works.
- **Test plan:** unit (day path), manual script (hide a block until tomorrow and open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a block hidden until a day.
- **Arabic and RTL:** The day reads in the user's own direction.

### DSG-38201 A block the user sets to hide again later

- **Parent / sub-features:** child of DSG-38200, children DSG-38201.1 (the hide), DSG-38201.2 (the user), DSG-38201.3 (limits)
- **What it does:** Hides a block again on a day the user picks, and never leaves it showing after that day.
- **Rules and edge cases:**
  - 1. A block hides again on a day the user picks, on the rule in DSG-31300.
  - 2. The app never leaves it showing after that day, on the rule in DSG-38204.
  - 3. A user who sets it sees both days named, on the rule in DSG-38201.
  - 4. The app never changes the block's own words for the hide, on the rule in DSG-38201.
  - 5. A reader who looks after sees the page without it, on the rule in DSG-38200.
  - 6. The app never counts the hide as a page change, on the rule in DSG-38204.
  - 7. A user who keeps it showing sees the second day cleared, on the rule in DSG-38201.
- **Data:** the block's own show time.
- **API and events:** none.
- **UI:** the block editor; states: shows for a while.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38200.
- **Acceptance:**
  - [ ] Hides on the day.
  - [ ] Nothing left showing.
  - [ ] Both days named.
  - [ ] Words kept.
  - [ ] Clearing works.
- **Test plan:** unit (hide path), manual script (set a block to show for one day).
- **Sources:** our design.
- **Baseline:** no rule covers a block hidden again later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38202 A reader who searches for a hidden block's words

- **Parent / sub-features:** child of DSG-38200, children DSG-38202.1 (the search), DSG-38202.2 (the reader), DSG-38202.3 (limits)
- **What it does:** Keeps a hidden block's words out of a reader's search, and never leaves a result that leads nowhere.
- **Rules and edge cases:**
  - 1. A hidden block's words stay out of a reader's search, on the rule in DSG-31300.
  - 2. The app never leaves a result that leads nowhere, on the rule in DSG-38204.
  - 3. A reader who searches sees no line for it, on the rule in DSG-38202.
  - 4. The app never changes the block's own words while it waits, on the rule in DSG-38202.
  - 5. A reader who searches after the day finds it, on the rule in DSG-38200.
  - 6. The app never counts the hidden block as missing content, on the rule in DSG-38204.
  - 7. A user who looks sees which blocks wait, on the rule in DSG-38202.
- **Data:** the block's own show time.
- **API and events:** none.
- **UI:** the page; states: hidden from search.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38200.
- **Acceptance:**
  - [ ] No result before.
  - [ ] Nothing dead.
  - [ ] No line.
  - [ ] Words kept.
  - [ ] Found after.
- **Test plan:** unit (search path), manual script (search a hidden block's words).
- **Sources:** our design.
- **Baseline:** no rule covers searching for a hidden block's words at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38203 A day the user moves after sharing the page

- **Parent / sub-features:** child of DSG-38200, children DSG-38203.1 (the move), DSG-38203.2 (the user), DSG-38203.3 (limits)
- **What it does:** Moves the day a hidden block appears, and never shows it to a reader who already opened the page.
- **Rules and edge cases:**
  - 1. A user moves the day a hidden block appears, on the rule in DSG-31300.
  - 2. The app never shows it to a reader who already has the page open, on the rule in DSG-38204.
  - 3. A user who moves it sees the new day written out, on the rule in DSG-38203.
  - 4. The app never changes the block's own words for the move, on the rule in DSG-38203.
  - 5. A reader who reloads sees the block on the new day, on the rule in DSG-38200.
  - 6. The app never counts the move as a new block, on the rule in DSG-38204.
  - 7. A user who moves it earlier sees it appear sooner, on the rule in DSG-38203.
- **Data:** the block's own show time.
- **API and events:** none.
- **UI:** the block editor; states: day moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38200.
- **Acceptance:**
  - [ ] New day used.
  - [ ] Nothing early on an open page.
  - [ ] Day shown.
  - [ ] Words kept.
  - [ ] Moving earlier works.
- **Test plan:** unit (move path), manual script (move a block's day and reload a reader's page).
- **Sources:** our design.
- **Baseline:** no rule covers moving a block's day after sharing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-38204 What a hidden block never changes

- **Parent / sub-features:** child of DSG-38200, children DSG-38204.1 (the limits), DSG-38204.2 (the reader), DSG-38204.3 (limits)
- **What it does:** Keeps a hidden block a block that waits, and never a change to the page, its sharing or the reader's own place.
- **Rules and edge cases:**
  - 1. A hidden block never changes the page's own words, on the rule in DSG-38204.
  - 2. A hidden block never changes the page's own block order, on the rule in DSG-38204.
  - 3. A hidden block never changes who can open the page, on the rule in DSG-38204.
  - 4. A hidden block never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A hidden block never changes a reader's own place on the page, on the rule in DSG-38204.
  - 6. A hidden block never changes the printed sheet's own blocks, on the rule in DSG-32700.
  - 7. A hidden block never changes another block's own day, on the rule in DSG-38204.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any hidden block.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38200.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Access kept.
  - [ ] Reader place kept.
  - [ ] Other days kept.
- **Test plan:** unit (no stored change), manual script (hide a block and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a hidden block never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
