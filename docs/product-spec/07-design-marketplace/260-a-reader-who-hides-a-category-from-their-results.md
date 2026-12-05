# 07.260 Design marketplace: a reader who hides a category from their own results

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a reader hides is MKT-23300, following a category is MKT-16700, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-26000 A reader who hides a category from their own results

- **Parent / sub-features:** child of MKT-23300, children MKT-26000.1 (the hide), MKT-26000.2 (the reader), MKT-26000.3 (limits)
- **What it does:** Lets a reader keep a whole category out of their own results, and never changes what that category holds for anyone else.
- **Rules and edge cases:**
  - 1. A hidden category's own items stay out of the reader's own results, on the rule in MKT-19900.
  - 2. The app never hides a category from another reader, on the rule in MKT-26004.
  - 3. A reader who hides a category sees their results change at once, on the rule in MKT-23300.
  - 4. The app never tells a publisher that their category was hidden, on the rule in MKT-26003.
  - 5. A reader who hides a category keeps every item they already bought in it, on the rule in MKT-9300.
  - 6. The app never stops a reader following a category they hid, on the rule in MKT-16700.
  - 7. A reader who hides two categories keeps their other categories' own items, on the rule in MKT-26001.
- **Data:** the reader's own hide.
- **API and events:** none.
- **UI:** the listing; states: category hidden.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-23300.
- **Acceptance:**
  - [ ] Items out of results.
  - [ ] Others unaffected.
  - [ ] Changed at once.
  - [ ] Publisher not told.
  - [ ] Purchases kept.
- **Test plan:** unit (hide stored), manual script (hide a category and search).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a reader's own record at commit 37105ab and no rule covers hiding a category.
- **Arabic and RTL:** Direction independent.

### MKT-26001 A hidden category a listing moves into

- **Parent / sub-features:** child of MKT-26000, children MKT-26001.1 (the move), MKT-26001.2 (the reader), MKT-26001.3 (limits)
- **What it does:** Keeps a hidden category's own items out of a reader's results when a listing moves into it, and never shows it to them because of the move.
- **Rules and edge cases:**
  - 1. A listing moved into a hidden category leaves the reader's own results, on the rule in MKT-18400.
  - 2. The app never shows a listing in a reader's results because it changed category, on the rule in MKT-26004.
  - 3. A reader who saved the listing before the move still has it, on the rule in MKT-14400.
  - 4. The app never counts the move as a hide of the listing, on the rule in MKT-26000.
  - 5. A listing moved out of a hidden category shows in the reader's results again, on the rule in MKT-18400.
  - 6. The app never tells the reader that a listing moved.
  - 7. A reader who hides the category the listing moved to loses it from their results, on the rule in MKT-26000.
- **Data:** the reader's own hide.
- **API and events:** none.
- **UI:** the listing; states: listing moved into a hidden category.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Leaves results.
  - [ ] Nothing shown for the move.
  - [ ] Saved copy kept.
  - [ ] Back on a move out.
  - [ ] Hide applies.
- **Test plan:** unit (move path), manual script (move a listing into a hidden category).
- **Sources:** our design.
- **Baseline:** no rule covers a hidden category a listing moves into at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26002 A category the reader shows again

- **Parent / sub-features:** child of MKT-26000, children MKT-26002.1 (the show), MKT-26002.2 (the reader), MKT-26002.3 (limits)
- **What it does:** Puts a category's own items back in a reader's results, and never brings back a hide the reader set on a listing.
- **Rules and edge cases:**
  - 1. Showing a category again puts its items in the reader's results, on the rule in MKT-26000.
  - 2. The app never lifts a reader's own hide of a single listing at the same time, on the rule in MKT-23300.
  - 3. A reader who shows a category finds its items in the order a search gives, on the rule in MKT-19900.
  - 4. The app never counts showing a category as following it, on the rule in MKT-16700.
  - 5. A reader who shows a category and hides it again gets the same hide back, on the rule in MKT-26000.
  - 6. The app never tells a publisher that a category was shown again, on the rule in MKT-26003.
  - 7. A reader who shows a category keeps the items they saved while it was hidden, on the rule in MKT-14400.
- **Data:** the reader's own hide.
- **API and events:** none.
- **UI:** the listing; states: category shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Items back.
  - [ ] Listing hides kept.
  - [ ] Order as search gives.
  - [ ] Not a follow.
  - [ ] Re-hide works.
- **Test plan:** unit (show path), manual script (show a hidden category).
- **Sources:** our design.
- **Baseline:** no rule covers a category the reader shows again at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26003 A hidden category the reader still follows

- **Parent / sub-features:** child of MKT-26000, children MKT-26003.1 (the follow), MKT-26003.2 (the reader), MKT-26003.3 (limits)
- **What it does:** Keeps a reader's own follow of a hidden category working and never shows them its items in their results.
- **Rules and edge cases:**
  - 1. A reader who follows a hidden category still gets its own updates, on the rule in MKT-16700.
  - 2. The app never shows a hidden category's own items in the reader's search results, on the rule in MKT-26000.
  - 3. A reader who follows a hidden category sees a new listing there on its own page, on the rule in MKT-16700.
  - 4. The app never tells the publisher that the reader follows the category while hiding it.
  - 5. A reader who shows the category again finds their follow still set, on the rule in MKT-26002.
  - 6. The app never counts a hidden category as unfollowed, on the rule in MKT-16700.
  - 7. A reader who stops following a hidden category loses its own updates and its hide stays, on the rule in MKT-26000.
- **Data:** the reader's own hide and follow.
- **API and events:** none.
- **UI:** the listing; states: followed and hidden.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Updates still come.
  - [ ] Results stay clean.
  - [ ] Follow kept.
  - [ ] Nothing told.
  - [ ] Hide kept.
- **Test plan:** unit (follow path), manual script (follow and hide one category).
- **Sources:** our design.
- **Baseline:** no rule covers a hidden category the reader still follows at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26004 What hiding a category never changes

- **Parent / sub-features:** child of MKT-26000, children MKT-26004.1 (the limits), MKT-26004.2 (the reader), MKT-26004.3 (limits)
- **What it does:** Keeps a hide a choice about one reader's own results, and never a change to a category, its listings, or another reader's view.
- **Rules and edge cases:**
  - 1. A hide never changes a category's own name or its listings, on the rule in MKT-18400.
  - 2. A hide never changes what another reader sees, on the rule in MKT-26000.
  - 3. A hide never changes an item's own price or version, on the rule in MKT-11000.
  - 4. A hide never changes an item's own count of installs, on the rule in MKT-13200.
  - 5. A hide never changes a reader's own purchases or collections, on the rule in MKT-9300.
  - 6. A hide never changes a publisher's own record, on the rule in MKT-9000.
  - 7. A hide never changes what the marketplace's own staff can see, on the rule in MKT-11200.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any hide.
- **Repo placement:** `packages/core/src/plugin.ts` for the reader's own record.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Category untouched.
  - [ ] Others unaffected.
  - [ ] Item untouched.
  - [ ] Purchases kept.
  - [ ] Staff view unchanged.
- **Test plan:** unit (no stored change beyond the hide), manual script (hide a category and search as two readers).
- **Sources:** our design.
- **Baseline:** no rule covers what hiding a category never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
