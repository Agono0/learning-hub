# 07.313 Design marketplace: an item a reader finds in two collections

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a reader finds in a collection they follow is MKT-27900, a reader who moves an item between collections is MKT-28400, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-31300 An item a reader finds in two collections

- **Parent / sub-features:** child of MKT-27900, children MKT-31300.1 (the two collections), MKT-31300.2 (the publisher), MKT-31300.3 (limits)
- **What it does:** Shows one item once when it sits in two collections a reader follows, and never hides which collection put it there.
- **Rules and edge cases:**
  - 1. An item in two followed collections appears once in a reader's own results, on the rule in MKT-27900.
  - 2. The app never shows the same item twice in one list, on the rule in MKT-31304.
  - 3. A reader who sees it sees both collections named, on the rule in MKT-31300.
  - 4. The app never hides one collection's own name, on the rule in MKT-31300.
  - 5. A publisher who sees the item in a collection sees no reader's own follows, on the rule in MKT-31301.
  - 6. The app never counts one item as two sales, on the rule in MKT-31304.
  - 7. A reader who stops following one collection sees the item once from the other, on the rule in MKT-31302.
- **Data:** the reader's own follows.
- **API and events:** none.
- **UI:** the reader's own results; states: two collections.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-27900.
- **Acceptance:**
  - [ ] Shown once.
  - [ ] Both collections named.
  - [ ] No duplicate row.
  - [ ] One sale counted.
  - [ ] Once after a stop.
- **Test plan:** unit (two-collection path), manual script (follow two collections holding one item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers an item in two collections.
- **Arabic and RTL:** Each collection's own name reads in the reader's direction.

### MKT-31301 A collection whose own curator adds the item twice

- **Parent / sub-features:** child of MKT-31300, children MKT-31301.1 (the double add), MKT-31301.2 (the publisher), MKT-31301.3 (limits)
- **What it does:** Keeps one item in a collection once when its curator adds it twice, and never reorders the collection for them.
- **Rules and edge cases:**
  - 1. A curator who adds the same item twice sees it once in the collection, on the rule in MKT-31300.
  - 2. The app never shows one item twice in a collection, on the rule in MKT-31304.
  - 3. A curator who adds it twice sees one plain line, on the rule in MKT-31301.
  - 4. The app never removes another item from the collection, on the rule in MKT-31301.
  - 5. A reader sees the collection's own order with one of the item, on the rule in MKT-31300.
  - 6. The app never counts a second add as a new item, on the rule in MKT-31304.
  - 7. A curator who removes it once sees it gone, on the rule in MKT-31301.
- **Data:** the collection's own items.
- **API and events:** none.
- **UI:** the curator's own page; states: added twice.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31300.
- **Acceptance:**
  - [ ] Item once.
  - [ ] No duplicate row.
  - [ ] Line shown.
  - [ ] Other items kept.
  - [ ] One removal clears it.
- **Test plan:** unit (double-add path), manual script (add one item twice to a collection).
- **Sources:** our design.
- **Baseline:** no rule covers a curator who adds the item twice at commit 37105ab.
- **Arabic and RTL:** The line reads in the curator's own direction.

### MKT-31302 A reader who follows a collection and its curator

- **Parent / sub-features:** child of MKT-31300, children MKT-31302.1 (the follow), MKT-31302.2 (the publisher), MKT-31302.3 (limits)
- **What it does:** Shows an item once when a reader follows both a collection and the person who keeps it, and never doubles their notices.
- **Rules and edge cases:**
  - 1. A reader who follows a collection and its own curator sees one notice per item, on the rule in MKT-31300.
  - 2. The app never sends two notices for one item, on the rule in MKT-31304.
  - 3. A reader who stops following the curator still sees the collection's own items, on the rule in MKT-31302.
  - 4. The app never drops a collection's own items on a curator stop, on the rule in MKT-31302.
  - 5. A curator who sees a follow sees no reader's own name, on the rule in MKT-31300.
  - 6. The app never counts a curator follow as a collection follow, on the rule in MKT-31304.
  - 7. A reader who stops following the collection keeps the curator's own notices, on the rule in MKT-31302.
- **Data:** the reader's own follows.
- **API and events:** none.
- **UI:** the reader's own notices; states: two follows.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31300.
- **Acceptance:**
  - [ ] One notice.
  - [ ] Nothing doubled.
  - [ ] Collection items kept.
  - [ ] No reader names.
  - [ ] Curator notices kept.
- **Test plan:** unit (two-follow path), manual script (follow a collection and its curator).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who follows a collection and its curator at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-31303 An item removed from one of two collections

- **Parent / sub-features:** child of MKT-31300, children MKT-31303.1 (the removal), MKT-31303.2 (the publisher), MKT-31303.3 (limits)
- **What it does:** Keeps an item in the other collection when one curator removes it, and never shows the reader an empty slot.
- **Rules and edge cases:**
  - 1. An item removed from one collection stays in the other, on the rule in MKT-31300.
  - 2. The app never shows a reader an empty slot where it was, on the rule in MKT-31304.
  - 3. A reader who opens the first collection sees it gone from there, on the rule in MKT-31303.
  - 4. The app never tells a reader why a curator removed it, on the rule in MKT-31303.
  - 5. A publisher who sees the removal sees no curator's own name, on the rule in MKT-31300.
  - 6. The app never counts a removal from a collection as a withdrawal, on the rule in MKT-31304.
  - 7. A curator who adds it back sees the reader's own results as before, on the rule in MKT-31303.
- **Data:** the collections' own items.
- **API and events:** none.
- **UI:** the reader's own collection; states: one left.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31300.
- **Acceptance:**
  - [ ] Other collection kept.
  - [ ] No empty slot.
  - [ ] Gone from the first only.
  - [ ] No reason given.
  - [ ] Back on re-adding.
- **Test plan:** unit (removal path), manual script (remove an item from one of two collections).
- **Sources:** our design.
- **Baseline:** no rule covers an item removed from one of two collections at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-31304 What two collections never change

- **Parent / sub-features:** child of MKT-31300, children MKT-31304.1 (the limits), MKT-31304.2 (the publisher), MKT-31304.3 (limits)
- **What it does:** Keeps collections a way a reader finds items, and never a change to the item, its price or a publisher's own record.
- **Rules and edge cases:**
  - 1. Two collections never change an item's own price, on the rule in MKT-25600.
  - 2. Two collections never change an item's own licence, on the rule in MKT-27800.
  - 3. Two collections never change a reader's own purchase, on the rule in MKT-31304.
  - 4. Two collections never change a publisher's own record of sales, on the rule in MKT-31304.
  - 5. Two collections never change what a search finds about the item, on the rule in MKT-28900.
  - 6. Two collections never change another reader's own results, on the rule in MKT-31304.
  - 7. Two collections never change what the marketplace stores about a reader beyond their follows, on the rule in MKT-31304.
- **Data:** none.
- **API and events:** none.
- **UI:** the reader's own results; states: any collections.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31300.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Sales kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (follow two collections and compare the item's own page).
- **Sources:** our design.
- **Baseline:** no rule covers what two collections never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
