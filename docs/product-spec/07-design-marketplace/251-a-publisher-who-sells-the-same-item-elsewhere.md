# 07.251 Design marketplace: a publisher who sells the same item on another site

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two listings of the same item are MKT-17200, an item's own price is MKT-11000, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25100 A publisher who sells the same item on another site

- **Parent / sub-features:** child of MKT-17200, children MKT-25100.1 (the other site), MKT-25100.2 (the reader), MKT-25100.3 (limits)
- **What it does:** Lets a publisher say their item is also sold elsewhere, and never promises the reader the same price there.
- **Rules and edge cases:**
  - 1. A listing says when its own item is sold on another site, on the rule in MKT-17200.
  - 2. The app never promises the same price on the other site, on the rule in MKT-25104.
  - 3. A reader who reads the line sees the other site's own name, on the rule in MKT-25100.
  - 4. The app never takes a payment for the other site, on the rule in MKT-6000.
  - 5. A publisher who stops selling elsewhere shows no line after their own change, on the rule in MKT-25101.
  - 6. The app never counts the other site's own sales in the item's own count, on the rule in MKT-13200.
  - 7. A reader who buys here keeps this listing's own licence, on the rule in MKT-9100.
- **Data:** the listing's own other site line.
- **API and events:** none.
- **UI:** the listing; states: sold elsewhere.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-17200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No price promise.
  - [ ] Site named.
  - [ ] No payment for it.
  - [ ] This licence kept.
- **Test plan:** unit (line stored), manual script (read a listing that names another site).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own record at commit 37105ab and no rule covers selling elsewhere.
- **Arabic and RTL:** The line follows the page's own direction.

### MKT-25101 A publisher who stops selling elsewhere

- **Parent / sub-features:** child of MKT-25100, children MKT-25101.1 (the stop), MKT-25101.2 (the reader), MKT-25101.3 (limits)
- **What it does:** Takes the other site's own line off the listing and never changes what a reader already bought here.
- **Rules and edge cases:**
  - 1. A publisher who stops selling elsewhere has the line taken off, on the rule in MKT-25100.
  - 2. The app never changes a purchase a reader already made here, on the rule in MKT-9300.
  - 3. A reader who bought before the line went keeps the licence they accepted, on the rule in MKT-9100.
  - 4. The app never tells a reader why the line went, on the rule in MKT-25104.
  - 5. A publisher who sells elsewhere again shows the line again, on the rule in MKT-25100.
  - 6. The app never counts the line going as a new version of the item, on the rule in MKT-6400.
  - 7. A reader's own search results show no other site's own name, on the rule in MKT-19900.
- **Data:** the listing's own other site line.
- **API and events:** none.
- **UI:** the listing; states: line gone.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25100.
- **Acceptance:**
  - [ ] Line off.
  - [ ] Purchases kept.
  - [ ] Licence kept.
  - [ ] No reason given.
  - [ ] Not a new version.
- **Test plan:** unit (line cleared), manual script (remove the line and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who stops selling elsewhere at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25102 A reader who checks the other site

- **Parent / sub-features:** child of MKT-25100, children MKT-25102.1 (the check), MKT-25102.2 (the reader), MKT-25102.3 (limits)
- **What it does:** Keeps a reader's own look at the other site out of the marketplace, and never reports back what they found there.
- **Rules and edge cases:**
  - 1. A reader who leaves for the other site sees this listing unchanged when they come back, on the rule in MKT-25100.
  - 2. The app never asks the other site for a price, on the rule in MKT-25104.
  - 3. A reader who comes back with a different price there sees this listing's own price, on the rule in MKT-6000.
  - 4. The app never shows a comparison between the two prices, on the rule in MKT-25102.
  - 5. A reader who buys on the other site has no purchase here, on the rule in MKT-9300.
  - 6. The app never counts a reader's own look at the other site, on the rule in MKT-13200.
  - 7. A reader who asks the publisher about the other site's own price reaches the publisher's own support, on the rule in MKT-2100.
- **Data:** the listing's own other site line.
- **API and events:** none.
- **UI:** the listing; states: reader back from elsewhere.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25100.
- **Acceptance:**
  - [ ] Listing unchanged.
  - [ ] No price fetched.
  - [ ] Own price shown.
  - [ ] No comparison.
  - [ ] No purchase here.
- **Test plan:** unit (return path), manual script (leave the listing and come back).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who checks the other site at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25103 A line that names a site the reader cannot reach

- **Parent / sub-features:** child of MKT-25100, children MKT-25103.1 (the reach), MKT-25103.2 (the reader), MKT-25103.3 (limits)
- **What it does:** Shows the other site's own name plainly and never pretends the reader can buy there.
- **Rules and edge cases:**
  - 1. A line that names another site shows the name as the publisher wrote it, on the rule in MKT-25100.
  - 2. The app never makes the line look like a link the reader can follow, on the rule in MKT-25104.
  - 3. A reader who cannot reach the other site keeps buying here, on the rule in MKT-6000.
  - 4. The app never checks whether the reader can reach the other site.
  - 5. A publisher who names a site that no longer exists shows the same line until they change it, on the rule in MKT-25101.
  - 6. The app never hides the line for a reader in another country, on the rule in MKT-25100.
  - 7. A reader who asks about the line reaches the publisher's own support, on the rule in MKT-2100.
- **Data:** the listing's own other site line.
- **API and events:** none.
- **UI:** the listing; states: any line.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25100.
- **Acceptance:**
  - [ ] Name as written.
  - [ ] Not a link.
  - [ ] Buying here works.
  - [ ] No reach check.
  - [ ] Line not hidden.
- **Test plan:** unit (line text), manual script (read a listing naming another site).
- **Sources:** our design.
- **Baseline:** no rule covers a line naming a site the reader cannot reach at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25104 What a line about another site never changes

- **Parent / sub-features:** child of MKT-25100, children MKT-25104.1 (the limits), MKT-25104.2 (the reader), MKT-25104.3 (limits)
- **What it does:** Keeps the line a fact the publisher states, and never a change to the item, its price here, or a reader's own purchase.
- **Rules and edge cases:**
  - 1. The line never changes the item's own price or version here, on the rule in MKT-11000.
  - 2. The line never changes the licence here, on the rule in MKT-9100.
  - 3. The line never changes a purchase a reader made here, on the rule in MKT-9300.
  - 4. The line never changes an item's own count of installs, on the rule in MKT-13200.
  - 5. The line never changes an item's own reviews or rating, on the rule in MKT-17600.
  - 6. The line never changes what a search finds beyond its own words, on the rule in MKT-19900.
  - 7. The line never changes another listing of the same item, on the rule in MKT-17200.
- **Data:** the listing's own other site line.
- **API and events:** none.
- **UI:** the listing; states: any line.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25100.
- **Acceptance:**
  - [ ] Price untouched.
  - [ ] Licence untouched.
  - [ ] Purchase kept.
  - [ ] Count unchanged.
  - [ ] Other listing untouched.
- **Test plan:** unit (line has no other effect), manual script (read a listing with the line and one without).
- **Sources:** our design.
- **Baseline:** no rule covers what a line about another site never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
