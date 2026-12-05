# 07.211 Design marketplace: a collection with no items

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item in someone else's collection is MKT-20200, a collection the publisher hides is MKT-20500, and a collection is described in `packages/core/src/plugin.ts`.

### MKT-21100 A collection with no items

- **Parent / sub-features:** child of MKT-20200, children MKT-21100.1 (the collection), MKT-21100.2 (the reader), MKT-21100.3 (limits)
- **What it does:** Shows a collection a publisher has started with nothing in it yet, and never shows it to a reader as a broken page.
- **Rules and edge cases:**
  - 1. A collection with no items shows its own name and one line that says it is empty and the app never shows a blank page.
  - 2. The app never shows a reader a count of zero as a fault.
  - 3. A collection with no items stays out of a reader's own lists until it holds one, on the rule in MKT-21102.
  - 4. The app never fills the collection with the publisher's other items.
  - 5. The publisher sees their own empty collection and the app never hides it from them, on the rule in MKT-20500.
  - 6. The app never counts an empty collection as one a reader found an item through, on the rule in MKT-20204.
  - 7. The app never sends a reader a message about an empty collection.
- **Data:** the collection's own items.
- **API and events:** none.
- **UI:** the collection page; states: empty, with items.
- **Repo placement:** `packages/core/src/plugin.ts` for the collection.
- **Dependencies:** MKT-20200.
- **Acceptance:**
  - [ ] Name and one line.
  - [ ] No blank page.
  - [ ] Nothing filled in.
  - [ ] Publisher sees it.
  - [ ] Nothing sent.
- **Test plan:** unit (empty collection page), manual script (open a collection with no items).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` describes a collection at commit 37105ab and no rule covers an empty one.
- **Arabic and RTL:** The line follows the reader's own direction.

### MKT-21101 A collection whose items were all withdrawn

- **Parent / sub-features:** child of MKT-21100, children MKT-21101.1 (the collection), MKT-21101.2 (the reader), MKT-21101.3 (limits)
- **What it does:** Shows a reader why a collection has nothing in it, and never shows the items that were taken out.
- **Rules and edge cases:**
  - 1. A collection whose items were all withdrawn shows the same empty line as one never filled, on the rule in MKT-21100.
  - 2. The app never shows a reader the names of the items that were withdrawn, on the rule in MKT-9900.
  - 3. The app never shows a reader the publishers of the withdrawn items.
  - 4. A reader who installed an item from that collection keeps it, on the rule in MKT-19600.
  - 5. The app never counts the collection as withdrawn itself.
  - 6. The app never tells the collection's owner which items left.
  - 7. The app never keeps an empty place in the collection for a withdrawn item.
- **Data:** the collection's own items.
- **API and events:** none.
- **UI:** the collection page; states: emptied.
- **Repo placement:** `packages/core/src/plugin.ts` for the collection.
- **Dependencies:** MKT-21100.
- **Acceptance:**
  - [ ] Empty line shown.
  - [ ] Names not shown.
  - [ ] Installs kept.
  - [ ] Collection not withdrawn.
  - [ ] No empty places.
- **Test plan:** unit (collection after withdrawals), manual script (withdraw the only item in a collection).
- **Sources:** our design.
- **Baseline:** no rule covers a collection emptied by withdrawals at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21102 An empty collection in search

- **Parent / sub-features:** child of MKT-21100, children MKT-21102.1 (the search), MKT-21102.2 (the reader), MKT-21102.3 (limits)
- **What it does:** Keeps an empty collection out of search results, and never hides its publisher's items because the collection is empty.
- **Rules and edge cases:**
  - 1. Search shows no collection with no items and the app never shows its name as a match, on the rule in MKT-19900.
  - 2. The items in the publisher's other collections still appear in search.
  - 3. The app never shows a reader a count of empty collections.
  - 4. A search for an empty collection's exact name shows no result and the app never shows a near guess, on the rule in MKT-15300.
  - 5. The app never suggests an empty collection's name under the search box, on the rule in MKT-13500.
  - 6. The publisher's own search still finds their empty collection, on the rule in MKT-20503.
  - 7. The app never shows an empty collection in a followed category's list, on the rule in MKT-16700.
- **Data:** the collection's own items.
- **API and events:** none.
- **UI:** search; states: empty collection.
- **Repo placement:** `packages/core/src/plugin.ts` for the collection.
- **Dependencies:** MKT-21100.
- **Acceptance:**
  - [ ] Not shown.
  - [ ] Other items shown.
  - [ ] No count.
  - [ ] No near guess.
  - [ ] Publisher finds it.
- **Test plan:** unit (search excludes an empty collection), manual script (search an empty collection's name).
- **Sources:** our design.
- **Baseline:** no rule covers an empty collection in search at commit 37105ab.
- **Arabic and RTL:** The search follows the reader's direction.

### MKT-21103 A reader who follows an empty collection

- **Parent / sub-features:** child of MKT-21100, children MKT-21103.1 (the follow), MKT-21103.2 (the reader), MKT-21103.3 (limits)
- **What it does:** Lets a reader follow a collection before it holds anything, and never sends them a message about it.
- **Rules and edge cases:**
  - 1. A reader can follow a collection that is empty and the app never blocks the follow, on the rule in MKT-16700.
  - 2. The app never shows the follow as a subscription to something that does not exist.
  - 3. The app never tells the reader when the first item arrives, on the rule in MKT-16701.
  - 4. A reader who follows an empty collection sees it in their own list with its own name.
  - 5. The app never counts the follow as a reading of the collection.
  - 6. The app never removes the follow when the collection stays empty, on the rule in MKT-21100.
  - 7. A reader who unfollows leaves nothing behind, on the rule in MKT-16702.
- **Data:** the reader's own follows.
- **API and events:** none.
- **UI:** the collection page; states: followed.
- **Repo placement:** `packages/core/src/plugin.ts` for the collection; the reader's own list in `packages/db/src/repos/`.
- **Dependencies:** MKT-21100.
- **Acceptance:**
  - [ ] Follow allowed.
  - [ ] No message.
  - [ ] In the reader's list.
  - [ ] Not removed.
  - [ ] Unfollow clean.
- **Test plan:** unit (follow an empty collection), manual script (follow an empty collection and open the reader's list).
- **Sources:** our design.
- **Baseline:** no rule covers following an empty collection at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21104 What an empty collection never shows

- **Parent / sub-features:** child of MKT-21100, children MKT-21104.1 (the limits), MKT-21104.2 (the reader), MKT-21104.3 (limits)
- **What it does:** Keeps an empty collection honest about being empty, and never a page that invents content to fill itself.
- **Rules and edge cases:**
  - 1. An empty collection never shows a suggested item in place of its own.
  - 2. An empty collection never shows another collection's items, on the rule in MKT-20200.
  - 3. An empty collection never shows its publisher's own name as a reason to look elsewhere.
  - 4. An empty collection never shows a count of items it does not hold, on the rule in MKT-21100.
  - 5. An empty collection never appears in a list of a publisher's work as if it held something.
  - 6. An empty collection never shows a reader the date it was made, on the rule in MKT-20504.
  - 7. An empty collection never blocks a publisher from adding to it later.
- **Data:** the collection's own items.
- **API and events:** none.
- **UI:** the collection page; states: empty.
- **Repo placement:** `packages/core/src/plugin.ts` for the collection.
- **Dependencies:** MKT-21100.
- **Acceptance:**
  - [ ] Nothing suggested.
  - [ ] No other items.
  - [ ] No false count.
  - [ ] No date shown.
  - [ ] Adding works.
- **Test plan:** unit (empty collection has no content), manual script (open an empty collection and add an item).
- **Sources:** our design.
- **Baseline:** no rule covers what an empty collection never shows at commit 37105ab.
- **Arabic and RTL:** Direction independent.
