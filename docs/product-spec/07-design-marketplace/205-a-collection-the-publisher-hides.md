# 07.205 Design marketplace: a collection the publisher hides

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A collection is described in `packages/core/src/plugin.ts`, an item in someone else's collection is MKT-20200, and a hidden installed item is MKT-13700.

### MKT-20500 A collection the publisher hides

- **Parent / sub-features:** child of MKT-20200, children MKT-20500.1 (the collection), MKT-20500.2 (the reader), MKT-20500.3 (limits)
- **What it does:** Lets a publisher take a collection out of sight without withdrawing the items in it, and keeps every item working for readers who already have it.
- **Rules and edge cases:**
  - 1. A hidden collection no longer appears on the publisher's own page and the app never shows it in a list of their collections.
  - 2. The items in a hidden collection stay published and keep their own pages, on the rule in MKT-20200.
  - 3. The app never withdraws an item because the collection that held it was hidden, on the rule in MKT-9900.
  - 4. The app never tells the readers of the collection that it was hidden.
  - 5. A reader who already follows the collection keeps their own list and the app never removes it from them, on the rule in MKT-16700.
  - 6. The app never counts hiding a collection as a change to any item's own page.
  - 7. The publisher can unhide the collection and the app never keeps the hidden state as a setting that blocks it, on the rule in MKT-20504.
- **Data:** the collection's own hidden state.
- **API and events:** none.
- **UI:** the publisher's page; states: shown, hidden.
- **Repo placement:** `packages/core/src/plugin.ts` for the collection.
- **Dependencies:** MKT-20200.
- **Acceptance:**
  - [ ] Gone from the publisher's page.
  - [ ] Items stay published.
  - [ ] Nothing told.
  - [ ] Followers keep it.
  - [ ] Can unhide.
- **Test plan:** unit (hidden state), manual script (hide a collection and open the publisher's page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` describes a collection at commit 37105ab and no rule covers hiding one.
- **Arabic and RTL:** The collection's own name keeps its direction on the publisher's page.

### MKT-20501 An item that is only in a hidden collection

- **Parent / sub-features:** child of MKT-20500, children MKT-20501.1 (the item), MKT-20501.2 (the reader), MKT-20501.3 (limits)
- **What it does:** Keeps an item that sits only in a hidden collection findable by its own name, and never hides the item with the collection.
- **Rules and edge cases:**
  - 1. An item in a hidden collection is still found by its own name in search, on the rule in MKT-19900.
  - 2. The app never shows the collection's name on the item's page while the collection is hidden.
  - 3. The app never takes the item out of the category it sits in, on the rule in MKT-18400.
  - 4. The app never shows the item to a reader as one that belongs to no collection.
  - 5. The app never counts the hidden collection as a place a reader found the item, on the rule in MKT-20204.
  - 6. A reader who follows the item's publisher still sees the item in a list of their work.
  - 7. The app never blocks an install because the item's only collection is hidden.
- **Data:** the collection's own hidden state.
- **API and events:** none.
- **UI:** the item page; states: collection hidden, shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the item and the collection.
- **Dependencies:** MKT-20500.
- **Acceptance:**
  - [ ] Found by name.
  - [ ] No collection name shown.
  - [ ] Category kept.
  - [ ] Install allowed.
  - [ ] Publisher list shows it.
- **Test plan:** unit (item in a hidden collection), manual script (search for an item whose only collection is hidden).
- **Sources:** our design.
- **Baseline:** no rule covers an item whose only collection is hidden at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20502 A link to a hidden collection

- **Parent / sub-features:** child of MKT-20500, children MKT-20502.1 (the link), MKT-20502.2 (the reader), MKT-20502.3 (limits)
- **What it does:** Shows a reader what a hidden collection's link means, and never shows the collection's contents as if it were still there.
- **Rules and edge cases:**
  - 1. A link to a hidden collection shows one line that says it is not available and the app never shows an empty collection, on the rule in MKT-20202.
  - 2. The app never shows the collection's own name on that line.
  - 3. The app never sends the reader to the publisher's page instead.
  - 4. The app never shows the items that were in the collection.
  - 5. A link a reader already opened keeps working for the items they installed from it, on the rule in MKT-19600.
  - 6. The app never counts a link to a hidden collection as a withdrawn item, on the rule in MKT-9900.
  - 7. The line follows the reader's own language.
- **Data:** the collection's own hidden state.
- **API and events:** none.
- **UI:** the collection page; states: available, not available.
- **Repo placement:** `packages/core/src/plugin.ts` for the collection.
- **Dependencies:** MKT-20500.
- **Acceptance:**
  - [ ] One line.
  - [ ] No empty collection.
  - [ ] No redirect.
  - [ ] Items not listed.
  - [ ] Installed items still work.
- **Test plan:** unit (hidden collection link), manual script (open a link to a collection that was hidden).
- **Sources:** our design.
- **Baseline:** no rule covers a link to a hidden collection at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's own direction.

### MKT-20503 A hidden collection in search

- **Parent / sub-features:** child of MKT-20500, children MKT-20503.1 (the search), MKT-20503.2 (the reader), MKT-20503.3 (limits)
- **What it does:** Keeps a hidden collection out of search results, and never hides the items that were only in it.
- **Rules and edge cases:**
  - 1. Search shows no collection that is hidden and the app never shows its name as a match, on the rule in MKT-19900.
  - 2. The items in a hidden collection still appear in search results as items.
  - 3. The app never shows a reader a count of hidden collections.
  - 4. A search for the collection's exact name shows the items that were in it and the app never shows an empty result.
  - 5. The app never suggests the hidden collection's name under the search box, on the rule in MKT-13500.
  - 6. A publisher's own search still finds their hidden collection.
  - 7. The app never shows a hidden collection in a followed category's list, on the rule in MKT-16700.
- **Data:** the collection's own hidden state.
- **API and events:** none.
- **UI:** search; states: hidden collection, its items.
- **Repo placement:** `packages/core/src/plugin.ts` for the collection.
- **Dependencies:** MKT-20500.
- **Acceptance:**
  - [ ] Collection not shown.
  - [ ] Items shown.
  - [ ] No count.
  - [ ] No suggestion.
  - [ ] Publisher finds it.
- **Test plan:** unit (search excluding a hidden collection), manual script (search a hidden collection's name).
- **Sources:** our design.
- **Baseline:** no rule covers a hidden collection in search at commit 37105ab.
- **Arabic and RTL:** The search follows the reader's direction and matches the name as written.

### MKT-20504 Unhiding a collection

- **Parent / sub-features:** child of MKT-20500, children MKT-20504.1 (the change), MKT-20504.2 (the publisher), MKT-20504.3 (limits)
- **What it does:** Puts a hidden collection back in front of readers, and never sends them a message about it.
- **Rules and edge cases:**
  - 1. An unhidden collection appears on the publisher's page again with its own items in their own order, on the rule in MKT-20203.
  - 2. The app never tells a reader that a collection came back.
  - 3. The app never shows the collection's old link as new and the same link works again, on the rule in MKT-20502.
  - 4. The app never re-dates the items in the collection because it was hidden.
  - 5. A reader who followed the collection before it was hidden sees it in their own list again.
  - 6. The app never counts an unhidden collection as a new collection, on the rule in MKT-20500.
  - 7. The publisher can hide it again in one step and the app never asks them to confirm twice.
- **Data:** the collection's own hidden state.
- **API and events:** none.
- **UI:** the publisher's page; states: hidden, shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the collection.
- **Dependencies:** MKT-20500.
- **Acceptance:**
  - [ ] Shown again.
  - [ ] Order kept.
  - [ ] Nothing told.
  - [ ] Old link works.
  - [ ] Hide again in one step.
- **Test plan:** unit (unhide), manual script (unhide a collection and open its old link).
- **Sources:** our design.
- **Baseline:** no rule covers unhiding a collection at commit 37105ab.
- **Arabic and RTL:** Direction independent.
