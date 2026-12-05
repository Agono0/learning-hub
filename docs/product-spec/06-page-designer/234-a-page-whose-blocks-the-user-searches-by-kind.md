# 06.234 Page designer: a page whose blocks the user searches by kind

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A search inside a page is DSG-21101, the block kind picker is DSG-8800, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-23400 A page whose blocks the user searches by kind

- **Parent / sub-features:** child of DSG-21101, children DSG-23400.1 (the search), DSG-23400.2 (the user), DSG-23400.3 (limits)
- **What it does:** Lets a user find every block of one kind on a page, and never shows them a block of another kind.
- **Rules and edge cases:**
  - 1. A search by kind shows every block of that kind and the app never leaves one out, on the rule in DSG-21101.
  - 2. The app never counts a block of another kind in the result.
  - 3. A user who picks two kinds sees both, and the app never merges them into one list without saying so.
  - 4. The app never searches a block the user cannot see, on the rule in DSG-21503.
  - 5. A block whose kind the app cannot name is not offered in the search, on the rule in DSG-8800.
  - 6. A user who finds a block by kind jumps to it in the page, on the rule in DSG-21101.
  - 7. The app never changes a block's own kind through the search.
- **Data:** the page's own blocks and their kinds.
- **API and events:** none.
- **UI:** the page; states: searching by kind.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-21101.
- **Acceptance:**
  - [ ] Every block of the kind.
  - [ ] Nothing else.
  - [ ] Two kinds kept apart.
  - [ ] Jump works.
  - [ ] Kind unchanged.
- **Test plan:** unit (search by kind), manual script (search a page for every image block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own kind at commit 37105ab and no rule covers a search by kind.
- **Arabic and RTL:** Direction independent.

### DSG-23401 A page with no block of the kind the user searches

- **Parent / sub-features:** child of DSG-23400, children DSG-23401.1 (the empty result), DSG-23401.2 (the user), DSG-23401.3 (limits)
- **What it does:** Tells a user plainly that a page holds no block of the kind they searched, and never leaves the search looking broken.
- **Rules and edge cases:**
  - 1. A search that finds nothing says so in plain words and the app never shows an empty list, on the rule in DSG-23400.
  - 2. The app never hides the kinds the page does hold.
  - 3. A user who searches a kind the page cannot hold sees the same plain words, on the rule in DSG-8800.
  - 4. The app never counts the search as a change to the page, on the rule in DSG-4300.
  - 5. A reader who searches and finds nothing keeps their own place in the page, on the rule in DSG-21900.
  - 6. The app never offers to add a block of that kind from the search.
  - 7. The app never shows the same plain words twice for one search.
- **Data:** the page's own blocks and their kinds.
- **API and events:** none.
- **UI:** the page; states: empty result.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-23400.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Kinds shown.
  - [ ] No change recorded.
  - [ ] Place kept.
  - [ ] Nothing offered.
- **Test plan:** unit (empty result), manual script (search a page for a kind it does not hold).
- **Sources:** our design.
- **Baseline:** no rule covers a search that finds no block of the kind at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23402 A search by kind in a very long page

- **Parent / sub-features:** child of DSG-23400, children DSG-23402.1 (the page), DSG-23402.2 (the user), DSG-23402.3 (limits)
- **What it does:** Finds every block of a kind in a page too long to scroll, and never makes the user read it all.
- **Rules and edge cases:**
  - 1. A search by kind covers the whole page and the app never stops at the part the user has scrolled to, on the rule in DSG-23400.
  - 2. The app never loads every block of the page to answer the search, on the rule in DSG-9800.
  - 3. A user who jumps to a result finds the block loaded and in its place, on the rule in DSG-16900.
  - 4. The app never shows a result's own block without the blocks above it when the user scrolls up.
  - 5. A search that finds many blocks shows how many there are, on the rule in DSG-23403.
  - 6. The app never changes the page's own order to put results together.
  - 7. A user who searches again finds the same blocks, on the rule in DSG-23400.
- **Data:** the page's own blocks and their kinds.
- **API and events:** none.
- **UI:** the page; states: long page.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-23400.
- **Acceptance:**
  - [ ] Whole page searched.
  - [ ] Not all loaded.
  - [ ] Jump works.
  - [ ] Count shown.
  - [ ] Order unchanged.
- **Test plan:** unit (search over a long page), manual script (search a page of a thousand blocks for text blocks).
- **Sources:** our design.
- **Baseline:** no rule covers a search by kind in a very long page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23403 A search that finds many blocks of a kind

- **Parent / sub-features:** child of DSG-23400, children DSG-23403.1 (the count), DSG-23403.2 (the user), DSG-23403.3 (limits)
- **What it does:** Shows how many blocks of a kind a page holds, and never makes the user count them by scrolling.
- **Rules and edge cases:**
  - 1. A search shows how many blocks it found and the app never shows a count it did not work out from the page, on the rule in DSG-23400.
  - 2. The app never counts a block the user cannot see, on the rule in DSG-21503.
  - 3. A user who deletes one of the blocks sees the count fall by one, on the rule in DSG-4400.
  - 4. The app never shows a count in a place a reader who is not searching can see.
  - 5. A count over a page the app only partly loaded is worked out from the whole page, on the rule in DSG-23402.
  - 6. The app never shows the count as a number alone without the kind's own name.
  - 7. A user who searches two kinds sees each count on its own, on the rule in DSG-23400.
- **Data:** the page's own blocks and their kinds.
- **API and events:** none.
- **UI:** the page; states: count shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-23400.
- **Acceptance:**
  - [ ] Count shown.
  - [ ] Worked out from the page.
  - [ ] Falls on delete.
  - [ ] Not shown to readers.
  - [ ] Kind named.
- **Test plan:** unit (count), manual script (search a page and delete one result).
- **Sources:** our design.
- **Baseline:** no rule covers a count of blocks of a kind at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23404 What a search by kind never changes

- **Parent / sub-features:** child of DSG-23400, children DSG-23404.1 (the limits), DSG-23404.2 (the user), DSG-23404.3 (limits)
- **What it does:** Keeps a search a way of looking, and never a change to the page or to what another reader sees.
- **Rules and edge cases:**
  - 1. A search by kind never changes a block's own kind, text, or place, on the rule in DSG-23400.
  - 2. A search by kind never changes the page's own history, on the rule in DSG-4300.
  - 3. A search by kind never changes the page's own outline, on the rule in DSG-14500.
  - 4. A search by kind never reaches another reader, on the rule in DSG-21503.
  - 5. A search by kind never changes what a copy or a printout holds, on the rule in DSG-20104.
  - 6. A search by kind never changes the page's own count of words, on the rule in DSG-16104.
  - 7. A search by kind never changes a reader's own place in the page, on the rule in DSG-21900.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any search.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-23400.
- **Acceptance:**
  - [ ] Blocks untouched.
  - [ ] History clean.
  - [ ] Outline unchanged.
  - [ ] Nothing reaches readers.
  - [ ] Print unchanged.
- **Test plan:** unit (no stored change), manual script (search a page and read its blocks after).
- **Sources:** our design.
- **Baseline:** no rule covers what a search by kind never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
