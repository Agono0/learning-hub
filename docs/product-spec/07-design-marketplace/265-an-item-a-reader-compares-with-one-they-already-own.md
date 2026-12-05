# 07.265 Design marketplace: an item a reader compares with one they already own

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Comparing two items is MKT-22100, an item's last update and version is MKT-6400, and the listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-26500 An item a reader compares with one they already own

- **Parent / sub-features:** child of MKT-22100, children MKT-26500.1 (the comparison), MKT-26500.2 (the user), MKT-26500.3 (limits)
- **What it does:** Puts an item's own facts beside one the reader already owns, and never calls the owned item better or worse.
- **Rules and edge cases:**
  - 1. A comparison shows the same facts for both items, on the rule in MKT-22100.
  - 2. The app never scores one item above the other, on the rule in MKT-26504.
  - 3. A reader who compares sees which one they already own, on the rule in MKT-26500.
  - 4. The app never leaves a fact blank for the item the reader owns, on the rule in MKT-26500.
  - 5. A reader who compares an owned item with a free one sees the price line for both, on the rule in MKT-6000.
  - 6. The app never counts a comparison as an install, on the rule in MKT-26504.
  - 7. A reader who compares two items they own sees them side by side as any others, on the rule in MKT-26500.
- **Data:** both items' own facts.
- **API and events:** none.
- **UI:** the comparison view; states: owned item beside a listing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own facts.
- **Dependencies:** MKT-22100.
- **Acceptance:**
  - [ ] Same facts both sides.
  - [ ] No score.
  - [ ] Owned one marked.
  - [ ] No blank facts.
  - [ ] Price for both.
- **Test plan:** unit (comparison path), manual script (compare an owned item with a listing and read both columns).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a listing's own facts at commit 37105ab and no rule covers comparing with an owned item.
- **Arabic and RTL:** The two columns keep their order in either direction, and each item's own text reads in its own direction.

### MKT-26501 A comparison where the owned item is newer

- **Parent / sub-features:** child of MKT-26500, children MKT-26501.1 (the newer), MKT-26501.2 (the user), MKT-26501.3 (limits)
- **What it does:** Shows when the item the reader owns is the newer one, and never pushes them to install the older listing.
- **Rules and edge cases:**
  - 1. A comparison shows each item's own version and its date, on the rule in MKT-6400.
  - 2. The app never hides that the owned item is newer, on the rule in MKT-26504.
  - 3. A reader who compares sees the newer one marked plainly, on the rule in MKT-26501.
  - 4. The app never offers the older listing's install as the main action, on the rule in MKT-26504.
  - 5. A reader who owns the newer item sees no update offered, on the rule in MKT-26501.
  - 6. The app never counts the older listing as an update for the owned item, on the rule in MKT-6400.
  - 7. A reader who compares after an update sees both dates change with it, on the rule in MKT-26500.
- **Data:** both items' own versions and dates.
- **API and events:** none.
- **UI:** the comparison view; states: owned item newer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own facts.
- **Dependencies:** MKT-26500.
- **Acceptance:**
  - [ ] Both versions shown.
  - [ ] Newer one marked.
  - [ ] No install push.
  - [ ] No false update.
  - [ ] Dates current.
- **Test plan:** unit (newer path), manual script (compare an owned item updated last week with an older listing).
- **Sources:** our design.
- **Baseline:** no rule covers a comparison where the owned item is newer at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26502 A comparison of two items in different currencies

- **Parent / sub-features:** child of MKT-26500, children MKT-26502.1 (the currencies), MKT-26502.2 (the user), MKT-26502.3 (limits)
- **What it does:** Shows two prices in the reader's own currency in a comparison, and never converts one without saying so.
- **Rules and edge cases:**
  - 1. A comparison shows both prices in the reader's own currency, on the rule in MKT-26500.
  - 2. The app never converts a price without showing the rate it used, on the rule in MKT-26504.
  - 3. A reader who compares sees which price is the publisher's own and which is converted, on the rule in MKT-26502.
  - 4. The app never adds two prices in different currencies into one figure, on the rule in MKT-26504.
  - 5. A reader whose own currency the marketplace does not show sees the publisher's own and that it is not theirs, on the rule in MKT-17000.
  - 6. The app never changes a listing's own price through a comparison, on the rule in MKT-26502.
  - 7. A reader who compares after a price change sees the new figure at once, on the rule in MKT-26500.
- **Data:** both items' own prices and currencies.
- **API and events:** none.
- **UI:** the comparison view; states: two currencies.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own price.
- **Dependencies:** MKT-26500.
- **Acceptance:**
  - [ ] Both in one currency.
  - [ ] Rate shown.
  - [ ] Converted price marked.
  - [ ] No summed figure.
  - [ ] New price at once.
- **Test plan:** unit (currency path), manual script (compare a listing priced in euros with one priced in pounds).
- **Sources:** our design.
- **Baseline:** no rule covers a comparison of two items in different currencies at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26503 A comparison the reader keeps

- **Parent / sub-features:** child of MKT-26500, children MKT-26503.1 (the kept view), MKT-26503.2 (the user), MKT-26503.3 (limits)
- **What it does:** Lets a reader come back to a comparison later and sees the items as they are then, and never a copy saved at the time.
- **Rules and edge cases:**
  - 1. A kept comparison reopens with the items as they are now, on the rule in MKT-26500.
  - 2. The app never shows a copy of the facts saved when the reader first compared, on the rule in MKT-26504.
  - 3. A reader who keeps a comparison sees both items' own names in their list, on the rule in MKT-26503.
  - 4. The app never keeps a comparison of an item that was withdrawn, on the rule in MKT-26503.
  - 5. A reader whose kept item was removed sees the comparison with one side gone and says so, on the rule in MKT-26503.
  - 6. The app never counts a kept comparison as a saved item, on the rule in MKT-26504.
  - 7. A reader who deletes a kept comparison leaves both items' own listings as they were, on the rule in MKT-26500.
- **Data:** the kept comparison and both items' own facts.
- **API and events:** none.
- **UI:** the comparison view; states: kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own facts.
- **Dependencies:** MKT-26500.
- **Acceptance:**
  - [ ] Current facts on reopen.
  - [ ] Nothing stale.
  - [ ] Names listed.
  - [ ] Withdrawn item handled.
  - [ ] Not a saved item.
- **Test plan:** unit (kept path), manual script (keep a comparison, change a price, reopen it).
- **Sources:** our design.
- **Baseline:** no rule covers a comparison the reader keeps at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26504 What comparing never changes

- **Parent / sub-features:** child of MKT-26500, children MKT-26504.1 (the limits), MKT-26504.2 (the user), MKT-26504.3 (limits)
- **What it does:** Keeps a comparison a way to read two items, and never a change to either listing, the reader's own installs, or the order a search shows.
- **Rules and edge cases:**
  - 1. A comparison never changes either listing's own price, files, or screenshots, on the rule in MKT-26500.
  - 2. A comparison never changes the reader's own installed list, on the rule in MKT-26501.
  - 3. A comparison never changes the order a search shows the two items in, on the rule in MKT-26504.
  - 4. A comparison never changes either publisher's own counts, on the rule in MKT-13200.
  - 5. A comparison never changes the reader's own saved items list, on the rule in MKT-26503.
  - 6. A comparison never changes what another reader sees of either listing, on the rule in MKT-26502.
  - 7. A comparison never changes the licence a reader would accept, on the rule in MKT-16200.
- **Data:** none.
- **API and events:** none.
- **UI:** the comparison view; states: any comparison.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own facts.
- **Dependencies:** MKT-26500.
- **Acceptance:**
  - [ ] Listings kept.
  - [ ] Installs kept.
  - [ ] Search order kept.
  - [ ] Counts kept.
  - [ ] Licence kept.
- **Test plan:** unit (no stored change), manual script (compare two items and read both listings).
- **Sources:** our design.
- **Baseline:** no rule covers what comparing never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
