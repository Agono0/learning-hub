# 07.131 Design marketplace: the same design from two publishers

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Items are shaped by `communityItemSchema` and checked by `filterContentSafety` in `packages/core/src/online/index.ts`. Search order is MKT-9400 and installing an item is MKT-9300.

### MKT-13100 Two publishers listing the same design

- **Parent / sub-features:** child of MKT-9000, children MKT-13100.1 (the listing), MKT-13100.2 (the page), MKT-13100.3 (limits)
- **What it does:** Keeps two identical listings from confusing a user who is trying to pick one.
- **Rules and edge cases:**
  - 1. Two listings of the same design both stay in the marketplace and the app never hides one for being the same.
  - 2. The app never merges two listings into one and never moves installs from one to the other.
  - 3. A search shows both and the app never puts one above the other for being first.
  - 4. The app never marks either listing as a copy.
  - 5. The app never compares two listings for the user and never picks one for them.
  - 6. The app never shows a count of identical listings.
  - 7. The app never shows a line about a design appearing twice.
- **Data:** items carries no duplicate flag; the app keeps each item's own id.
- **API and events:** GET `/api/marketplace/search` returns both items.
- **UI:** search results; states: two results, same name, different publishers.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-9000, MKT-9400.
- **Acceptance:**
  - [ ] Both listings stay.
  - [ ] No merge.
  - [ ] Both in results.
  - [ ] No copy mark.
  - [ ] No line shown.
- **Test plan:** unit (two items with the same design), manual script (search for the design).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` keys items by id at commit 37105ab and carries no duplicate rule.
- **Arabic and RTL:** Direction independent.

### MKT-13101 A user who installs the same design twice

- **Parent / sub-features:** child of MKT-13100, children MKT-13101.1 (the second install), MKT-13101.2 (the page), MKT-13101.3 (limits)
- **What it does:** Keeps a page honest when the user installs the same design from two listings.
- **Rules and edge cases:**
  - 1. A second install of the same design makes a new item on the page and the app never replaces the first.
  - 2. The app never says the user already has the design.
  - 3. Each copy keeps its own settings and the app never copies settings from one to the other.
  - 4. The app keeps both copies when the page is reopened.
  - 5. Removing one copy never removes the other, on the rule in MKT-9600.
  - 6. The app never counts two copies as one in anything the user sees.
  - 7. The app never shows a line after the second install.
- **Data:** page items carry their own id and their own settings json.
- **API and events:** POST `/api/pages/:id/items` with the item id; emits `page.item.added`.
- **UI:** the page body; states: two copies, settings apart.
- **Repo placement:** core marketplace module, db repo for page items (path unknown).
- **Dependencies:** MKT-13100, MKT-9300, MKT-9600.
- **Acceptance:**
  - [ ] Second copy added.
  - [ ] First copy kept.
  - [ ] Settings separate.
  - [ ] Both survive a reopen.
  - [ ] Removal is separate.
- **Test plan:** unit (two copies of one item), manual script (install twice, change one).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a second install of the same design at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13102 Which listing a search shows first

- **Parent / sub-features:** child of MKT-13100, children MKT-13102.1 (the order), MKT-13102.2 (the words), MKT-13102.3 (limits)
- **What it does:** Gives the user a plain order for two listings of one design, so the first result is not a matter of chance.
- **Rules and edge cases:**
  - 1. Two listings of one design come back in an order the app can repeat and the app never shuffles them between two searches.
  - 2. The order follows the listing's name and then its id, proposal, and the app never follows who published first.
  - 3. The app never shows a paid or promoted listing above another, on the rule in MKT-9400.
  - 4. The app never reorders results because one item has more installs.
  - 5. The app never shows the user why one listing came first.
  - 6. A user who searches again with the same words sees the same order.
  - 7. The app never hides a listing to keep the results short.
- **Data:** items.name and items.id used for the sort; no new column.
- **API and events:** GET `/api/marketplace/search` sorts by name then id.
- **UI:** search results; states: same words, same order.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13100, MKT-9400.
- **Acceptance:**
  - [ ] Repeatable order.
  - [ ] No promotion.
  - [ ] No install count in the order.
  - [ ] Nothing explained.
  - [ ] Same order on a second search.
- **Test plan:** unit (sort with equal names), manual script (search twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no sort rule for equal names exists at commit 37105ab.
- **Arabic and RTL:** Names sort by the app's own collation for the page's language, and a Latin name keeps its own direction inside an Arabic list.

### MKT-13103 Two listings that share a name

- **Parent / sub-features:** child of MKT-13100, children MKT-13103.1 (the name), MKT-13103.2 (the page), MKT-13103.3 (limits)
- **What it does:** Lets two publishers use the same name without the app making one of them change it.
- **Rules and edge cases:**
  - 1. Two publishers can list items with the same name and the app never refuses the second.
  - 2. The app never adds a number or a suffix to either name.
  - 3. The app shows the publisher's name beside the item's name so the user can tell them apart, on the rule in MKT-9200.
  - 4. The app never changes a name another publisher already uses.
  - 5. A name is compared as the user typed it and the app never treats two names that differ in case as one.
  - 6. The app never blocks a name for being close to another.
  - 7. The app never shows a line about a name being taken.
- **Data:** items.name (text, no unique constraint), migration 040.
- **API and events:** POST `/api/marketplace/items` accepts a duplicate name.
- **UI:** the publisher's item screen; states: name taken by another, saved.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13100, MKT-9200.
- **Acceptance:**
  - [ ] Second name accepted.
  - [ ] No suffix added.
  - [ ] Publisher shown beside the name.
  - [ ] Case kept.
  - [ ] No line about the name.
- **Test plan:** handler test (two items with one name), copy review, manual script (list a duplicate name).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries a name at commit 37105ab and no rule covers a duplicate.
- **Arabic and RTL:** A name is stored and drawn as typed, with no folding of Arabic letters and no change of direction.

### MKT-13104 What two listings never do to each other

- **Parent / sub-features:** child of MKT-13100, children MKT-13104.1 (no link), MKT-13104.2 (no report), MKT-13104.3 (limits)
- **What it does:** Keeps one listing from reaching into another's page, settings or publisher.
- **Rules and edge cases:**
  - 1. An update to one listing never changes an installed copy of the other.
  - 2. The app never links two listings so that removing one removes the other.
  - 3. The app never moves a user's saved item from one listing to the other, on the rule in MKT-9500.
  - 4. The app never reports one publisher to another and never shows one publisher's name to the other.
  - 5. The app never counts two listings as one in a total.
  - 6. The app never shows a line comparing two listings.
  - 7. The help states in one sentence that each listing stands on its own.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13100, MKT-9500.
- **Acceptance:**
  - [ ] Updates stay apart.
  - [ ] Removal stays apart.
  - [ ] Saved item stays with its listing.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (update one listing, open the other's copy).
- **Sources:** our design.
- **Baseline:** `[ ]` no help sentence about two listings exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
