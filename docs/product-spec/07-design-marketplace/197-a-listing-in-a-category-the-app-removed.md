# 07.197 Design marketplace: a listing in a category the app removed

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's category is held in `packages/core/src/plugin.ts`, the category names are MKT-12700, and a search inside a category is MKT-14500.

### MKT-19700 A listing in a category the app removed

- **Parent / sub-features:** child of MKT-12700, children MKT-19700.1 (the category), MKT-19700.2 (the reader), MKT-19700.3 (limits)
- **What it does:** Keeps a listing that sat in a removed category reachable, and never leaves it in a category the app no longer has.
- **Rules and edge cases:**
  - 1. A listing in a removed category stays listed and the app never takes it down because its category went.
  - 2. The app shows the listing under the category that replaced the removed one and never shows a category name that no longer exists.
  - 3. A listing whose category was removed and not replaced shows no category and the app never invents one, on the rule in MKT-11500.
  - 4. The app never asks the publisher to pick a new category before the listing can be opened again.
  - 5. A reader who follows a link to the listing still reaches it, on the rule in MKT-19400.
  - 6. The app never moves a listing to a category the publisher did not have in mind and never guesses from the item's name.
  - 7. The app never tells a reader that the category was removed.
- **Data:** the listing's category and the category's own state.
- **API and events:** none.
- **UI:** the item page; states: category present, category removed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's category.
- **Dependencies:** MKT-12700.
- **Acceptance:**
  - [ ] Listing stays up.
  - [ ] Replacement category used.
  - [ ] No invented category.
  - [ ] Nothing asked of the publisher.
  - [ ] Nothing said to the reader.
- **Test plan:** unit (listing under a removed category), manual script (remove a category and open a listing that sat in it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's category at commit 37105ab and no rule covers a removed category.
- **Arabic and RTL:** The category name follows the reader's language and the item's name keeps its own direction.

### MKT-19701 A reader who follows a removed category

- **Parent / sub-features:** child of MKT-19700, children MKT-19701.1 (the follow), MKT-19701.2 (the reader), MKT-19701.3 (limits)
- **What it does:** Keeps a reader's follow of a category that the app removes from turning into an empty list with no explanation.
- **Rules and edge cases:**
  - 1. A reader who followed a removed category keeps the listings they followed through it and the app never drops them.
  - 2. The app never shows the removed category in the reader's own list of follows.
  - 3. The app never adds the reader to the category that replaced it without the reader choosing.
  - 4. A reader who chooses to follow the replacement category gets the listings from then on, on the rule in MKT-16700.
  - 5. The app never sends a notice about the removed category.
  - 6. The app never keeps a follow that points at nothing and never shows an empty list in its place.
  - 7. A reader who unfollows nothing at all sees their own list as it was.
- **Data:** the reader's own follows.
- **API and events:** none.
- **UI:** the follows list; states: category present, removed.
- **Repo placement:** `packages/core/src/plugin.ts` for the categories; the follows in `apps/web/src/lib/plugins.ts`.
- **Dependencies:** MKT-19700, MKT-16700.
- **Acceptance:**
  - [ ] Listings kept.
  - [ ] No empty list.
  - [ ] No silent follow.
  - [ ] Choice offered.
  - [ ] No notice.
- **Test plan:** unit (follows after a removal), manual script (follow a category, remove it, open the follows list).
- **Sources:** our design.
- **Baseline:** no rule covers a followed category that is removed at commit 37105ab; follows live in `apps/web/src/lib/plugins.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19702 A search that still matches the removed category

- **Parent / sub-features:** child of MKT-19700, children MKT-19702.1 (the search), MKT-19702.2 (the reader), MKT-19702.3 (limits)
- **What it does:** Keeps a search from offering a category the app no longer has, and still finds the listings that sat in it.
- **Rules and edge cases:**
  - 1. A search for the removed category's name finds its listings and the app never returns nothing.
  - 2. The app never suggests the removed category in the search box, on the rule in MKT-13500.
  - 3. The app never labels a result with a category name that no longer exists.
  - 4. A filter by the removed category is not offered and the app never shows a filter that returns nothing, on the rule in MKT-5900.
  - 5. The app never renames the reader's own search words.
  - 6. A search inside the replacement category finds the same listings and the app never hides them there.
  - 7. The app never tells the reader the category was removed and never explains the change in the results.
- **Data:** the listings' categories.
- **API and events:** none.
- **UI:** search results; states: matching listings, no category label.
- **Repo placement:** `packages/core/src/plugin.ts` for the listings' categories.
- **Dependencies:** MKT-19700, MKT-13500.
- **Acceptance:**
  - [ ] Listings found.
  - [ ] No suggestion.
  - [ ] No stale label.
  - [ ] No dead filter.
  - [ ] Nothing explained.
- **Test plan:** unit (search by a removed category's name), manual script (search the old name and read the results).
- **Sources:** our design.
- **Baseline:** no rule covers a search for a removed category at commit 37105ab; categories are in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** A category name typed in Arabic is matched as written.

### MKT-19703 A publisher who picks a removed category

- **Parent / sub-features:** child of MKT-19700, children MKT-19703.1 (the picker), MKT-19703.2 (the publisher), MKT-19703.3 (limits)
- **What it does:** Keeps a removed category out of the list a publisher picks from, and leaves the listings they already put there working.
- **Rules and edge cases:**
  - 1. The publisher's own picker lists only the categories the app has now and the app never offers a removed one.
  - 2. A listing the publisher set to a removed category shows the replacement and the app never asks them to confirm it.
  - 3. The app never blocks a publisher from saving a listing because its category was removed, on the rule in MKT-4500.
  - 4. The app never changes a listing's category without a publisher action, on the rule in MKT-19700.
  - 5. A publisher who picks a category and then sees it removed keeps the listing as it is.
  - 6. The app never tells the publisher which listings were affected by the removal.
  - 7. The app never adds a category of its own for a publisher to use, on the rule in MKT-9700.
- **Data:** the categories the app has now and each listing's own category.
- **API and events:** none.
- **UI:** the publisher's listing form; states: category present, removed.
- **Repo placement:** `packages/core/src/plugin.ts` for the categories and the listing.
- **Dependencies:** MKT-19700, MKT-4500.
- **Acceptance:**
  - [ ] Only live categories offered.
  - [ ] Replacement shown.
  - [ ] Saving allowed.
  - [ ] No silent change.
  - [ ] Nothing told.
- **Test plan:** unit (picker list), manual script (remove a category and open the publisher's form).
- **Sources:** our design.
- **Baseline:** no rule covers the publisher's picker after a removal at commit 37105ab.
- **Arabic and RTL:** The picker follows the publisher's own direction.

### MKT-19704 The category a listing shows after the change

- **Parent / sub-features:** child of MKT-19700, children MKT-19704.1 (the label), MKT-19704.2 (the reader), MKT-19704.3 (limits)
- **What it does:** Draws one category on a listing whose category was replaced, and never shows the old and the new together.
- **Rules and edge cases:**
  - 1. The listing shows the category the app has now and the app never shows the old name beside it.
  - 2. The app never shows a listing in two categories because its category was replaced.
  - 3. The label follows the reader's own language, on the rule in MKT-12700.
  - 4. The app never shows a listing with no category label when the app has a category for it.
  - 5. A listing a publisher moves after the replacement shows the publisher's own choice and the app never puts it back, on the rule in MKT-18400.
  - 6. The app never keeps the old category in the listing's own file and never writes a note about the change.
  - 7. The app never counts a replaced listing twice in a category's own count, on the rule in MKT-15900.
- **Data:** the listing's category.
- **API and events:** none.
- **UI:** the item page; states: one label.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's category.
- **Dependencies:** MKT-19700, MKT-12700.
- **Acceptance:**
  - [ ] One label.
  - [ ] Reader's language.
  - [ ] Publisher's later choice kept.
  - [ ] Nothing noted.
  - [ ] Counted once.
- **Test plan:** unit (category label after a replacement), manual script (open a listing whose category was replaced).
- **Sources:** our design.
- **Baseline:** no rule covers the label on a listing after a replacement at commit 37105ab.
- **Arabic and RTL:** The label follows the reader's language and direction.
