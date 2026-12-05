# 07.300 Design marketplace: a publisher who moves an item to another category

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The categories a publisher picks are MKT-9700, a reader who hides a category is MKT-26000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-30000 A publisher who moves an item to another category

- **Parent / sub-features:** child of MKT-9700, children MKT-30000.1 (the move), MKT-30000.2 (the publisher), MKT-30000.3 (limits)
- **What it does:** Lets a publisher move an item to a category that fits it better, and never drops it out of search while the move lands.
- **Rules and edge cases:**
  - 1. A publisher moves an item to another category in one step, on the rule in MKT-9700.
  - 2. The app never drops an item out of search while its category changes, on the rule in MKT-30004.
  - 3. A publisher who moves an item sees the new category on the listing at once, on the rule in MKT-30000.
  - 4. The app never keeps an item in two categories at once, on the rule in MKT-30004.
  - 5. A reader who finds the item in the old category sees it gone from there, on the rule in MKT-30001.
  - 6. The app never counts a move as a new listing, on the rule in MKT-30004.
  - 7. A publisher who moves it back sees the old category again, on the rule in MKT-30000.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the publisher's own page; states: category moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-9700.
- **Acceptance:**
  - [ ] Move in one step.
  - [ ] Search never empty.
  - [ ] New category at once.
  - [ ] One category only.
  - [ ] Old category empty.
- **Test plan:** unit (move path), manual script (move an item and search both categories).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a publisher moving an item's category.
- **Arabic and RTL:** The category's own name reads in the publisher's direction.

### MKT-30001 A reader who has the item in a saved collection

- **Parent / sub-features:** child of MKT-30000, children MKT-30001.1 (the collection), MKT-30001.2 (the publisher), MKT-30001.3 (limits)
- **What it does:** Keeps an item in a reader's own saved collection after its category changes, and never leaves them with an empty slot.
- **Rules and edge cases:**
  - 1. A reader's saved collection keeps an item after its category changes, on the rule in MKT-30000.
  - 2. The app never leaves an empty slot where the item was, on the rule in MKT-30004.
  - 3. A reader who opens the collection sees the item with its new category, on the rule in MKT-30001.
  - 4. The app never adds the item to a collection the reader did not make, on the rule in MKT-30001.
  - 5. A publisher who moves an item sees no reader's own collection names, on the rule in MKT-30000.
  - 6. The app never counts a move as a new save for the reader, on the rule in MKT-30004.
  - 7. A reader who removes the item sees it leave only their own collection, on the rule in MKT-30001.
- **Data:** the reader's own collection.
- **API and events:** none.
- **UI:** the reader's own collection; states: category changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30000.
- **Acceptance:**
  - [ ] Item kept in the collection.
  - [ ] No empty slot.
  - [ ] New category shown.
  - [ ] No collection names shared.
  - [ ] Removal local.
- **Test plan:** unit (collection path), manual script (save an item, move its category, open the collection).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who has the item in a saved collection at commit 37105ab.
- **Arabic and RTL:** The collection's own name reads in the reader's direction.

### MKT-30002 A category the publisher empties

- **Parent / sub-features:** child of MKT-30000, children MKT-30002.1 (the empty category), MKT-30002.2 (the publisher), MKT-30002.3 (limits)
- **What it does:** Says plainly when a category has no items left, and never sends a reader to a page with nothing on it.
- **Rules and edge cases:**
  - 1. A category with no items left says so in one plain line, on the rule in MKT-30000.
  - 2. The app never sends a reader to a category page with nothing on it, on the rule in MKT-30004.
  - 3. A reader who sees the line can go back to the categories they came from, on the rule in MKT-30002.
  - 4. The app never hides the category from the reader's own browsing, on the rule in MKT-30002.
  - 5. A publisher who empties a category sees a plain note about it, on the rule in MKT-30000.
  - 6. The app never counts an empty category as a broken listing, on the rule in MKT-30004.
  - 7. A reader who returns after an item moves back sees the item again, on the rule in MKT-30002.
- **Data:** the category's own items.
- **API and events:** none.
- **UI:** the category page; states: empty.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No empty page reached.
  - [ ] Way back offered.
  - [ ] Category still browsable.
  - [ ] Item returns.
- **Test plan:** unit (empty path), manual script (move the last item out of a category and open it).
- **Sources:** our design.
- **Baseline:** no rule covers a category the publisher empties at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-30003 A move that does not fit the new category

- **Parent / sub-features:** child of MKT-30000, children MKT-30003.1 (the mismatch), MKT-30003.2 (the publisher), MKT-30003.3 (limits)
- **What it does:** Warns a publisher when an item does not fit the category they picked, and never blocks the move.
- **Rules and edge cases:**
  - 1. A publisher who moves an item to a category it does not fit sees one plain warning, on the rule in MKT-30000.
  - 2. The app never blocks a move for a category mismatch, on the rule in MKT-30004.
  - 3. A publisher who moves anyway sees the item in the new category, on the rule in MKT-30003.
  - 4. The app never changes the item's own words to fit a category, on the rule in MKT-30003.
  - 5. A reader sees no warning, only the item where it now sits, on the rule in MKT-30000.
  - 6. The app never counts a mismatch as a broken listing, on the rule in MKT-30004.
  - 7. A publisher who picks a better category sees the warning go, on the rule in MKT-30003.
- **Data:** the listing's own category.
- **API and events:** none.
- **UI:** the publisher's own page; states: warning shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30000.
- **Acceptance:**
  - [ ] Warning shown once.
  - [ ] Move not blocked.
  - [ ] Item in the new category.
  - [ ] Words unchanged.
  - [ ] No warning to readers.
- **Test plan:** unit (mismatch path), manual script (move an item into a category it does not fit).
- **Sources:** our design.
- **Baseline:** no rule covers a move that does not fit the new category at commit 37105ab.
- **Arabic and RTL:** The warning reads in the publisher's own direction.

### MKT-30004 What a category move never changes

- **Parent / sub-features:** child of MKT-30000, children MKT-30004.1 (the limits), MKT-30004.2 (the publisher), MKT-30004.3 (limits)
- **What it does:** Keeps a category move a change of one label, and never a change to the item, its price or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A move never changes an item's own price, on the rule in MKT-25600.
  - 2. A move never changes an item's own licence, on the rule in MKT-27800.
  - 3. A move never changes a reader's own purchase, on the rule in MKT-30004.
  - 4. A move never changes an item's own screenshots or words, on the rule in MKT-30004.
  - 5. A move never changes what a search finds about the item beyond its category, on the rule in MKT-28900.
  - 6. A move never changes another publisher's own listing, on the rule in MKT-30004.
  - 7. A move never changes what the marketplace stores about a reader, on the rule in MKT-30004.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any move.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30000.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Words and screenshots kept.
  - [ ] Other listings kept.
- **Test plan:** unit (no stored change), manual script (move an item and compare its own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a category move never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
