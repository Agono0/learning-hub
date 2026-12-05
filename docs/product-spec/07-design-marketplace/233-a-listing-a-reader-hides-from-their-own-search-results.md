# 07.233 Design marketplace: a listing a reader hides from their own search results

**Status:** reachable - `apps/web/src/lib/query-keys.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A search result is MKT-19900, a saved item is MKT-19200, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-23300 A listing a reader hides from their own search results

- **Parent / sub-features:** child of MKT-19900, children MKT-23300.1 (the hide), MKT-23300.2 (the reader), MKT-23300.3 (limits)
- **What it does:** Lets a reader keep one listing out of their own search results, and never takes it out of anyone else's.
- **Rules and edge cases:**
  - 1. A hidden listing stays out of that reader's own search results and the app never hides it from another reader, on the rule in MKT-19900.
  - 2. The app never removes the listing from the reader's own saved items, on the rule in MKT-19200.
  - 3. A reader who hides a listing still opens it from a link, on the rule in MKT-23301.
  - 4. The app never hides a listing the reader installed, on the rule in MKT-23302.
  - 5. A hide the reader sets twice is one hide.
  - 6. The app never tells the publisher a reader hid the listing, on the rule in MKT-23304.
  - 7. A hidden listing stays out of the reader's own search after they restart the app.
- **Data:** the reader's own hide of this listing.
- **API and events:** none.
- **UI:** search results; states: hidden, shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing; the reader's own hide in `apps/web/src/lib/query-keys.ts`.
- **Dependencies:** MKT-19900.
- **Acceptance:**
  - [ ] Out of the reader's results.
  - [ ] Shown to others.
  - [ ] Saved item kept.
  - [ ] Installed items not hidden.
  - [ ] Publisher not told.
- **Test plan:** unit (hide stored), manual script (hide a listing and search for it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing at commit 37105ab and no rule covers a reader hiding it from search.
- **Arabic and RTL:** Direction independent.

### MKT-23301 A hidden listing a reader opens from a link

- **Parent / sub-features:** child of MKT-23300, children MKT-23301.1 (the link), MKT-23301.2 (the reader), MKT-23301.3 (limits)
- **What it does:** Opens a hidden listing when a reader follows a link to it, and never tells them it was hidden.
- **Rules and edge cases:**
  - 1. A link to a hidden listing opens it, on the rule in MKT-23300.
  - 2. The app never shows the reader a line saying they hid it.
  - 3. The app never unhides the listing because the reader opened it, on the rule in MKT-23303.
  - 4. A reader who installs from a link keeps the listing hidden, on the rule in MKT-23302.
  - 5. The app never hides the listing's own reviews from the reader, on the rule in MKT-17600.
  - 6. A link that a person shared opens the same listing for a reader who hid it.
  - 7. The app never changes the listing's own facts for a reader who hid it.
- **Data:** the reader's own hide.
- **API and events:** none.
- **UI:** the listing; states: opened from a link.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-23300.
- **Acceptance:**
  - [ ] Link opens it.
  - [ ] Nothing said.
  - [ ] Still hidden.
  - [ ] Reviews shown.
  - [ ] Facts unchanged.
- **Test plan:** unit (link path), manual script (hide a listing and open its link).
- **Sources:** our design.
- **Baseline:** no rule covers a hidden listing opened from a link at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23302 A hidden listing in the reader's own saved items

- **Parent / sub-features:** child of MKT-23300, children MKT-23302.1 (the saved item), MKT-23302.2 (the reader), MKT-23302.3 (limits)
- **What it does:** Keeps a hidden listing in a reader's own saved items when they saved it, and never hides an item they installed.
- **Rules and edge cases:**
  - 1. A listing the reader saved stays in their own saved items after a hide, on the rule in MKT-19200.
  - 2. The app never hides an item the reader installed, on the rule in MKT-23300.
  - 3. A reader who hides a listing they never saved sees it nowhere in their own lists.
  - 4. The app never shows a hidden listing as saved when it is not.
  - 5. A reader who unhides a listing finds it in their saved items if they saved it, on the rule in MKT-23303.
  - 6. The app never counts a hide as a removal from the saved items, on the rule in MKT-19200.
  - 7. A page that holds an installed item keeps it after the reader hides the listing, on the rule in MKT-9300.
- **Data:** the reader's own hide and their own saved items.
- **API and events:** none.
- **UI:** the listing; states: hidden and saved.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-23300.
- **Acceptance:**
  - [ ] Saved item kept.
  - [ ] Installed never hidden.
  - [ ] Unsaved hidden everywhere.
  - [ ] Pages keep installed items.
  - [ ] Not counted as removal.
- **Test plan:** unit (saved items after a hide), manual script (save a listing, hide it, read the saved items).
- **Sources:** our design.
- **Baseline:** no rule covers a hidden listing among saved items at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23303 A hide the reader undoes

- **Parent / sub-features:** child of MKT-23300, children MKT-23303.1 (the undo), MKT-23303.2 (the reader), MKT-23303.3 (limits)
- **What it does:** Puts a hidden listing back in a reader's own search results when they undo the hide, and never changes anything else about it.
- **Rules and edge cases:**
  - 1. An undone hide puts the listing back in the reader's own results at once, on the rule in MKT-23300.
  - 2. The app never changes the listing's own order in the results beyond where it belongs, on the rule in MKT-19900.
  - 3. A reader who undoes a hide on one device undoes it everywhere, on the rule in MKT-11304.
  - 4. The app never tells the publisher a reader undid a hide, on the rule in MKT-23304.
  - 5. The app never keeps the hide in the reader's own record after an undo.
  - 6. A listing that was withdrawn while hidden does not come back, on the rule in MKT-9900.
  - 7. The app never undoes a hide the reader did not ask to undo.
- **Data:** the reader's own hide.
- **API and events:** none.
- **UI:** search results; states: hide undone.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-23300.
- **Acceptance:**
  - [ ] Back at once.
  - [ ] Own place in results.
  - [ ] Undone everywhere.
  - [ ] Publisher not told.
  - [ ] Withdrawn stays gone.
- **Test plan:** unit (hide removed), manual script (hide a listing, undo, and search again).
- **Sources:** our design.
- **Baseline:** no rule covers a hide the reader undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23304 What a hide never changes

- **Parent / sub-features:** child of MKT-23300, children MKT-23304.1 (the limits), MKT-23304.2 (the reader), MKT-23304.3 (limits)
- **What it does:** Keeps a hide the reader's own view of search, and never a change to the listing or to what anyone else sees.
- **Rules and edge cases:**
  - 1. A hide never changes the listing's own version, price, or licence line, on the rule in MKT-11000.
  - 2. A hide never changes the item's own install count, on the rule in MKT-13200.
  - 3. A hide never changes the item's own reviews or rating, on the rule in MKT-17600.
  - 4. A hide never appears in the publisher's own record, on the rule in MKT-18702.
  - 5. A hide never changes what another reader's own search shows, on the rule in MKT-23300.
  - 6. A hide never changes the listing's own saved state, on the rule in MKT-23302.
  - 7. A hide never changes what a search result shows beyond leaving the listing out, on the rule in MKT-19900.
- **Data:** none.
- **API and events:** none.
- **UI:** search results; states: any hide.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-23300.
- **Acceptance:**
  - [ ] Listing untouched.
  - [ ] Counts untouched.
  - [ ] Not in the publisher's record.
  - [ ] Others unaffected.
  - [ ] Saved state kept.
- **Test plan:** unit (no stored change to the listing), manual script (hide a listing and read its own facts).
- **Sources:** our design.
- **Baseline:** no rule covers what a hide never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
