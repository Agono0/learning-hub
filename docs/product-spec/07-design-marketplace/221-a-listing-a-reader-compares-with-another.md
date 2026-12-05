# 07.221 Design marketplace: a listing a reader compares with another

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Comparing items is MKT-13500, a listing's own figure is MKT-17600, and a listing's record is described in `packages/core/src/plugin.ts`.

### MKT-22100 A listing a reader compares with another

- **Parent / sub-features:** child of MKT-13500, children MKT-22100.1 (the comparison), MKT-22100.2 (the reader), MKT-22100.3 (limits)
- **What it does:** Lets a reader hold two listings side by side, and never lets the comparison become a claim about which item is better.
- **Rules and edge cases:**
  - 1. A comparison shows each item's own price, version, licence line and publisher, and the app never fills a gap with another item's value, on the rule in MKT-13500.
  - 2. The app never ranks the two items or marks one as the better one.
  - 3. A reader who compares two items sees the same facts on both sides.
  - 4. The app never compares items from two different categories without showing that they differ, on the rule in MKT-18400.
  - 5. The app never shows a comparison of one item.
  - 6. A reader who leaves the comparison keeps nothing on the listing, on the rule in MKT-21900.
  - 7. The app never counts a comparison as a download or an install.
- **Data:** the two listings' own facts.
- **API and events:** none.
- **UI:** the marketplace; states: one item, two items.
- **Repo placement:** `packages/core/src/plugin.ts` for the listings' facts.
- **Dependencies:** MKT-13500.
- **Acceptance:**
  - [ ] Facts side by side.
  - [ ] No ranking.
  - [ ] Same facts both sides.
  - [ ] Category difference shown.
  - [ ] Nothing counted.
- **Test plan:** unit (comparison fields), manual script (compare two items from the same category).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's facts at commit 37105ab and no rule covers comparing two.
- **Arabic and RTL:** The two sides follow the page's direction.

### MKT-22101 A comparison whose price differs by licence

- **Parent / sub-features:** child of MKT-22100, children MKT-22101.1 (the price), MKT-22101.2 (the reader), MKT-22101.3 (limits)
- **What it does:** Shows each item's price against its own licence line in a comparison, and never compares a price with a price for something else.
- **Rules and edge cases:**
  - 1. A comparison shows a price beside the licence line it belongs to and the app never puts a price beside another licence line, on the rule in MKT-9100.
  - 2. The app never adds two prices together or works out a difference.
  - 3. A reader who compares a free item with a paid one sees both as they are, on the rule in MKT-6000.
  - 4. The app never shows a price in the reader's own currency if the publisher set another, on the rule in MKT-20900.
  - 5. The app never marks the cheaper item as the one to choose.
  - 6. A price the publisher changed shows the new one on both sides.
  - 7. The app never shows a price the reader cannot pay, on the rule in MKT-20200.
- **Data:** each listing's own price and licence line.
- **API and events:** none.
- **UI:** the marketplace; states: prices differ.
- **Repo placement:** `packages/core/src/plugin.ts` for the listings' prices.
- **Dependencies:** MKT-22100.
- **Acceptance:**
  - [ ] Price beside its licence.
  - [ ] No arithmetic.
  - [ ] Free shown as free.
  - [ ] Currency as set.
  - [ ] No choice marked.
- **Test plan:** unit (price and licence pair), manual script (compare a free item with a paid one).
- **Sources:** our design.
- **Baseline:** no rule covers a comparison whose prices differ by licence at commit 37105ab.
- **Arabic and RTL:** Prices follow the page's direction.

### MKT-22102 A comparison the reader shares

- **Parent / sub-features:** child of MKT-22100, children MKT-22102.1 (the share), MKT-22102.2 (the reader), MKT-22102.3 (limits)
- **What it does:** Lets a reader show a comparison to another person, and never shows that person anything the reader did not see.
- **Rules and edge cases:**
  - 1. A shared comparison shows the same two items and the same facts and the app never adds a third, on the rule in MKT-22100.
  - 2. The app never shows the reader's own name to the person they shared it with, on the rule in MKT-21800.
  - 3. A person who opens it sees each item's own listing link, on the rule in MKT-17600.
  - 4. The app never shows a comparison of an item that has since been withdrawn, on the rule in MKT-9900.
  - 5. The app never keeps the comparison after both items change beyond what it showed, on the rule in MKT-11000.
  - 6. The app never counts a share as a download.
  - 7. A person who opens it cannot change it.
- **Data:** the two listings' own facts.
- **API and events:** none.
- **UI:** the marketplace; states: shared.
- **Repo placement:** `packages/core/src/plugin.ts` for the listings' facts.
- **Dependencies:** MKT-22100.
- **Acceptance:**
  - [ ] Same two items.
  - [ ] Reader not named.
  - [ ] Links present.
  - [ ] Withdrawn handled.
  - [ ] Read only.
- **Test plan:** unit (shared facts), manual script (share a comparison and open it signed out).
- **Sources:** our design.
- **Baseline:** no rule covers a shared comparison at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22103 A comparison on a small screen

- **Parent / sub-features:** child of MKT-22100, children MKT-22103.1 (the screen), MKT-22103.2 (the reader), MKT-22103.3 (limits)
- **What it does:** Shows two items on a screen too narrow for two columns, and never hides one item's facts to fit.
- **Rules and edge cases:**
  - 1. A narrow screen shows the two items one under the other and the app never drops a fact to fit, on the rule in MKT-22100.
  - 2. The app never cuts a fact's own words on a narrow screen.
  - 3. A reader who scrolls keeps each item's own name in view, on the rule in MKT-21900.
  - 4. The app never shows a fact for one item under the other item's name.
  - 5. The app never loads the second item's own figure before the reader reaches it, on the rule in MKT-17600.
  - 6. A reader who turns the phone finds the same facts in two columns.
  - 7. The app never shows a comparison as an image.
- **Data:** the two listings' own facts.
- **API and events:** none.
- **UI:** the marketplace; states: narrow, wide.
- **Repo placement:** `packages/core/src/plugin.ts` for the listings' facts; the layout in `apps/web/src/components`.
- **Dependencies:** MKT-22100.
- **Acceptance:**
  - [ ] One under the other.
  - [ ] No fact dropped.
  - [ ] Names in view.
  - [ ] Facts with their item.
  - [ ] Same on turn.
- **Test plan:** unit (narrow layout), manual script (compare two items on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a comparison on a small screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22104 What a comparison never changes

- **Parent / sub-features:** child of MKT-22100, children MKT-22104.1 (the limits), MKT-22104.2 (the reader), MKT-22104.3 (limits)
- **What it does:** Keeps a comparison a view a reader asked for, and never a change to either listing or to their own counts.
- **Rules and edge cases:**
  - 1. A comparison never changes either item's own version, price, or licence line, on the rule in MKT-11000.
  - 2. A comparison never changes either publisher's own figures, on the rule in MKT-17600.
  - 3. A comparison never changes an item's own install count, on the rule in MKT-13200.
  - 4. A comparison never appears in a review or in a publisher's own record, on the rule in MKT-18702.
  - 5. A comparison never reaches another person except by the reader's own share, on the rule in MKT-22102.
  - 6. A comparison never changes what a search finds, on the rule in MKT-19900.
  - 7. A comparison never keeps the reader's own place after they leave it, on the rule in MKT-21900.
- **Data:** none.
- **API and events:** none.
- **UI:** the marketplace; states: any comparison.
- **Repo placement:** `packages/core/src/plugin.ts` for the listings' facts.
- **Dependencies:** MKT-22100.
- **Acceptance:**
  - [ ] Listings untouched.
  - [ ] Figures untouched.
  - [ ] Counts untouched.
  - [ ] Nothing shared but by the reader.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (compare two items and read both listings after).
- **Sources:** our design.
- **Baseline:** no rule covers what a comparison never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
