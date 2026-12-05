# 07.304 Design marketplace: an item whose name another publisher already uses

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Long item names are MKT-8800, a reader who filters by a tag they typed is MKT-28800, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-30400 An item whose name another publisher already uses

- **Parent / sub-features:** child of MKT-28800, children MKT-30400.1 (the name), MKT-30400.2 (the publisher), MKT-30400.3 (limits)
- **What it does:** Lets a publisher use a name another item already has, and never lets a reader confuse the two in search.
- **Rules and edge cases:**
  - 1. A publisher can use a name another item already has, on the rule in MKT-28800.
  - 2. The app never hides the other item with the same name from a search, on the rule in MKT-30404.
  - 3. A publisher who types a name another item has sees a plain note, on the rule in MKT-30400.
  - 4. The app never renames the other item to make room, on the rule in MKT-30400.
  - 5. A reader who searches the name sees both items with their own publishers, on the rule in MKT-30402.
  - 6. The app never counts a shared name as a copy of an item, on the rule in MKT-30404.
  - 7. A publisher who picks a different name sees the note go, on the rule in MKT-30401.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** the publisher's own page; states: name taken.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-28800.
- **Acceptance:**
  - [ ] Name allowed.
  - [ ] Both items in search.
  - [ ] Note shown.
  - [ ] Other item untouched.
  - [ ] Note gone on another name.
- **Test plan:** unit (name path), manual script (publish an item with an existing name and search it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a name another publisher already uses.
- **Arabic and RTL:** The name reads in its own direction.

### MKT-30401 A name that differs only in its letters' case

- **Parent / sub-features:** child of MKT-30400, children MKT-30401.1 (the case), MKT-30401.2 (the publisher), MKT-30401.3 (limits)
- **What it does:** Treats two names that differ only in capital letters as the same name, and never merges the two items.
- **Rules and edge cases:**
  - 1. A name that differs only in capital letters is treated as taken, on the rule in MKT-30400.
  - 2. The app never merges two items with names that differ only in case, on the rule in MKT-30404.
  - 3. A publisher who types such a name sees the same plain note, on the rule in MKT-30401.
  - 4. The app never changes the letters the publisher typed, on the rule in MKT-30401.
  - 5. A reader who searches the name in any case sees both items, on the rule in MKT-30400.
  - 6. The app never counts a case change as a new name, on the rule in MKT-30404.
  - 7. A publisher who adds a word to the name sees the note go, on the rule in MKT-30401.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** the publisher's own page; states: name taken.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30400.
- **Acceptance:**
  - [ ] Case ignored for the check.
  - [ ] Items not merged.
  - [ ] Letters kept.
  - [ ] Both found in any case.
  - [ ] Note gone with a new word.
- **Test plan:** unit (case path), manual script (publish with the same name in capitals).
- **Sources:** our design.
- **Baseline:** no rule covers a name that differs only in case at commit 37105ab.
- **Arabic and RTL:** Direction follows the name's own letters.

### MKT-30402 A reader who sees two items with one name

- **Parent / sub-features:** child of MKT-30400, children MKT-30402.1 (the two items), MKT-30402.2 (the publisher), MKT-30402.3 (limits)
- **What it does:** Shows each item with its own publisher beside a shared name, and never lets a reader buy the wrong one by accident.
- **Rules and edge cases:**
  - 1. Two items with one name show their own publishers beside it, on the rule in MKT-30400.
  - 2. The app never hides which publisher made which item, on the rule in MKT-30404.
  - 3. A reader who opens one sees that item's own page, on the rule in MKT-30402.
  - 4. The app never swaps one item's screenshots for the other's, on the rule in MKT-30402.
  - 5. A publisher who sees the other item sees no reader's own searches, on the rule in MKT-30400.
  - 6. The app never counts a shared name as a sale of both, on the rule in MKT-30404.
  - 7. A reader who buys one sees only that item on their own list, on the rule in MKT-30402.
- **Data:** the item's own name and publisher.
- **API and events:** none.
- **UI:** the search results; states: two items.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30400.
- **Acceptance:**
  - [ ] Publishers shown.
  - [ ] Right page opens.
  - [ ] No swapped screenshots.
  - [ ] No search data shared.
  - [ ] One item bought.
- **Test plan:** unit (two-item path), manual script (search a shared name and buy one item).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who sees two items with one name at commit 37105ab.
- **Arabic and RTL:** Each name reads in its own direction.

### MKT-30403 A publisher who renames an item after sales

- **Parent / sub-features:** child of MKT-30400, children MKT-30403.1 (the rename), MKT-30403.2 (the publisher), MKT-30403.3 (limits)
- **What it does:** Lets a publisher rename an item to a free name after sales, and never breaks a reader's own link to it.
- **Rules and edge cases:**
  - 1. A publisher renames an item after sales in one step, on the rule in MKT-30400.
  - 2. The app never breaks a reader's own link to the item through a rename, on the rule in MKT-30404.
  - 3. A publisher who renames sees the new name on the listing at once, on the rule in MKT-30403.
  - 4. The app never changes a reader's own receipt for a rename, on the rule in MKT-30403.
  - 5. A reader who had the old name saved sees the item under the new one, on the rule in MKT-30400.
  - 6. The app never counts a rename as a new listing, on the rule in MKT-30404.
  - 7. A publisher who renames twice sees one name on the listing, on the rule in MKT-30403.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** the publisher's own page; states: renamed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30400.
- **Acceptance:**
  - [ ] Rename in one step.
  - [ ] Links still work.
  - [ ] New name at once.
  - [ ] Receipts unchanged.
  - [ ] One name shown.
- **Test plan:** unit (rename path), manual script (rename an item a reader already bought and open the old link).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who renames an item after sales at commit 37105ab.
- **Arabic and RTL:** The new name reads in its own direction.

### MKT-30404 What a shared name never changes

- **Parent / sub-features:** child of MKT-30400, children MKT-30404.1 (the limits), MKT-30404.2 (the publisher), MKT-30404.3 (limits)
- **What it does:** Keeps a shared name a label two items can carry, and never a change to either item, its price or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A shared name never changes either item's own price, on the rule in MKT-25600.
  - 2. A shared name never changes either item's own licence, on the rule in MKT-27800.
  - 3. A shared name never changes a reader's own purchase, on the rule in MKT-30404.
  - 4. A shared name never changes either item's own screenshots or words, on the rule in MKT-30404.
  - 5. A shared name never changes what a search finds beyond both items' own names, on the rule in MKT-28900.
  - 6. A shared name never changes another publisher's own record, on the rule in MKT-30404.
  - 7. A shared name never changes what the marketplace stores about a reader, on the rule in MKT-30404.
- **Data:** none.
- **API and events:** none.
- **UI:** the search results; states: any shared name.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30400.
- **Acceptance:**
  - [ ] Prices kept.
  - [ ] Licences kept.
  - [ ] Purchases kept.
  - [ ] Listing words kept.
  - [ ] Other publishers kept.
- **Test plan:** unit (no stored change), manual script (publish a shared name and compare both items).
- **Sources:** our design.
- **Baseline:** no rule covers what a shared name never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
