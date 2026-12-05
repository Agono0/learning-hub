# 07.202 Design marketplace: an item in someone else's collection

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a collection is is MKT-1400 and its pages and sharing are MKT-1402. A listing is held in `packages/core/src/plugin.ts`.

### MKT-20200 An item in someone else's collection

- **Parent / sub-features:** child of MKT-1400, children MKT-20200.1 (the collection), MKT-20200.2 (the reader), MKT-20200.3 (limits)
- **What it does:** Shows a reader that an item sits in another person's collection, without putting that person's own words about the item on the item's page.
- **Rules and edge cases:**
  - 1. The item's page shows the item's own text and the app never puts the collection owner's words there.
  - 2. The app never names the collection on the item's page unless the owner shared it, on the rule in MKT-1402.
  - 3. The app never tells the item's publisher that it sits in someone's collection.
  - 4. The app never counts how many collections hold an item and never shows such a number.
  - 5. A reader who opens the item from a collection sees the item's own page and the app never keeps them inside the collection.
  - 6. The app never adds the item to the reader's own collection on its own.
  - 7. The app never shows the collection owner's name to a reader who opened the item from search.
- **Data:** the collection and the items in it.
- **API and events:** none.
- **UI:** the item page; states: in a collection, not.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing; the collection in `apps/web/src/lib/plugins.ts`.
- **Dependencies:** MKT-1400.
- **Acceptance:**
  - [ ] Item's own text.
  - [ ] Collection unnamed.
  - [ ] Publisher not told.
  - [ ] No count.
  - [ ] Nothing added.
- **Test plan:** unit (page text), manual script (open an item that sits in a shared collection).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the listing at commit 37105ab and no rule covers an item inside someone's collection.
- **Arabic and RTL:** The item's own name keeps its direction on the collection's page.

### MKT-20201 A collection whose owner removes an item

- **Parent / sub-features:** child of MKT-20200, children MKT-20201.1 (the removal), MKT-20201.2 (the reader), MKT-20201.3 (limits)
- **What it does:** Keeps an item a reader installed from a collection working when the collection's owner removes it.
- **Rules and edge cases:**
  - 1. An item removed from a collection stays installed for a reader who installed it and the app never takes it out.
  - 2. The item's page shows the item as installed and the app never shows the collection's removal.
  - 3. A reader who had not installed it loses the way they found it and the app says nothing about it.
  - 4. The app never tells the item's publisher that a collection dropped it.
  - 5. The app never marks the item as unavailable because a collection changed, on the rule in MKT-9900.
  - 6. The app never keeps the collection's own order for a reader who comes back after the removal.
  - 7. The app never counts the removal as the reader taking the item out, on the rule in MKT-19301.
- **Data:** the collection and the reader's own installs.
- **API and events:** none.
- **UI:** the collection page; states: item in it, removed.
- **Repo placement:** `apps/web/src/lib/plugins.ts` for the install records; the collection in `apps/web/src/lib/plugins.ts`.
- **Dependencies:** MKT-20200.
- **Acceptance:**
  - [ ] Install kept.
  - [ ] Page state right.
  - [ ] Nothing said.
  - [ ] Publisher not told.
  - [ ] Not counted as a removal.
- **Test plan:** unit (install after a collection change), manual script (install from a collection, then have the owner remove it).
- **Sources:** our design.
- **Baseline:** no rule covers an item removed from a collection at commit 37105ab; installs are recorded in `apps/web/src/lib/plugins.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-20202 A collection shared with a link

- **Parent / sub-features:** child of MKT-20200, children MKT-20202.1 (the link), MKT-20202.2 (the reader), MKT-20202.3 (limits)
- **What it does:** Keeps a collection's shared link working while its owner changes the items in it, and never shows a reader an item the owner took out.
- **Rules and edge cases:**
  - 1. A shared collection's link opens the collection as it is now and the app never shows a copy from the day it was shared.
  - 2. An item the owner takes out leaves the page and the app never keeps it in the shared list.
  - 3. The app never tells a reader that the collection changed.
  - 4. A link the owner stops sharing shows the app's own page and the app never shows the collection, on the rule in MKT-1402.
  - 5. The app never shows a reader who owns nothing in the collection the owner's own notes about it.
  - 6. The app never asks a reader to sign in to open a shared collection.
  - 7. The app never counts readers of a shared collection and never shows the owner a number, on the rule in MKT-15900.
- **Data:** the collection and its own sharing state.
- **API and events:** none.
- **UI:** the shared collection; states: shared, stopped.
- **Repo placement:** `apps/web/src/lib/plugins.ts` for the collection.
- **Dependencies:** MKT-20200.
- **Acceptance:**
  - [ ] Current items shown.
  - [ ] Removed items gone.
  - [ ] Nothing said.
  - [ ] Stopped link closed.
  - [ ] No reader count.
- **Test plan:** unit (shared collection after a change), manual script (share a collection, change it, open the link).
- **Sources:** our design.
- **Baseline:** no rule covers a shared collection's link at commit 37105ab; collections are in `apps/web/src/lib/plugins.ts`.
- **Arabic and RTL:** The collection's own page follows the reader's direction.

### MKT-20203 The order items appear in a collection

- **Parent / sub-features:** child of MKT-20200, children MKT-20203.1 (the order), MKT-20203.2 (the reader), MKT-20203.3 (limits)
- **What it does:** Keeps the order the collection's owner chose, and never reorders a collection by installs or by name.
- **Rules and edge cases:**
  - 1. The collection shows its items in the owner's own order and the app never sorts them.
  - 2. The app never moves an item to the top because it is popular, on the rule in MKT-9400.
  - 3. An item the owner adds goes where they put it and the app never appends it to the end on its own.
  - 4. The app never renumbers the items and never shows a position beside them.
  - 5. A reader who opens the collection later sees the same order the owner set.
  - 6. The app never keeps one reader's own order for a collection they do not own.
  - 7. The order stays the same when the reader's language changes, on the rule in MKT-19900.
- **Data:** the collection's own order.
- **API and events:** none.
- **UI:** the collection page; states: order set, empty.
- **Repo placement:** `apps/web/src/lib/plugins.ts` for the collection.
- **Dependencies:** MKT-20200.
- **Acceptance:**
  - [ ] Owner's order.
  - [ ] No sorting.
  - [ ] No appending.
  - [ ] No positions shown.
  - [ ] Same on later visits.
- **Test plan:** unit (order kept), manual script (reorder a collection and open it as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a collection's order at commit 37105ab.
- **Arabic and RTL:** The order is the owner's and the app never reverses it for a right to left reader.

### MKT-20204 An item a reader finds only through a collection

- **Parent / sub-features:** child of MKT-20200, children MKT-20204.1 (the find), MKT-20204.2 (the reader), MKT-20204.3 (limits)
- **What it does:** Keeps a collection from being the only way to reach an item, and never hides an item from search because it sits in one.
- **Rules and edge cases:**
  - 1. An item in a collection still appears in search and in its own category, on the rule in MKT-9400.
  - 2. The app never hides an item because a collection is the only place that lists it.
  - 3. A reader who found the item through a collection can search for it by name afterwards, on the rule in MKT-19900.
  - 4. The app never makes a collection the only link to an item the publisher listed.
  - 5. The app never shows the collection's name in the search result.
  - 6. An item the collection's owner removes stays in search and in its category, on the rule in MKT-20201.
  - 7. The app never counts a collection's items as the collection's own installs.
- **Data:** the listing and the collections that hold it.
- **API and events:** none.
- **UI:** search results; states: found by search, found by collection.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-20200.
- **Acceptance:**
  - [ ] Still in search.
  - [ ] Still in its category.
  - [ ] Findable by name.
  - [ ] No collection name.
  - [ ] Not counted as installs.
- **Test plan:** unit (search for a collected item), manual script (search an item's name that sits only in a collection).
- **Sources:** our design.
- **Baseline:** no rule covers an item reached only through a collection at commit 37105ab.
- **Arabic and RTL:** Direction independent.
