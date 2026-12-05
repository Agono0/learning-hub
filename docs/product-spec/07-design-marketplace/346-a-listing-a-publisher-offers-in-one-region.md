# 07.346 Design marketplace: a listing a publisher offers in one region

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A price that includes tax in some regions is MKT-33500, a listing offered in two currencies is MKT-31700, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34600 A listing a publisher offers in one region

- **Parent / sub-features:** child of MKT-33500, children MKT-34600.1 (the region), MKT-34600.2 (the publisher), MKT-34600.3 (limits)
- **What it does:** Offers a listing in the regions a publisher picks, and never sells it in a region they left out.
- **Rules and edge cases:**
  - 1. A publisher offers a listing in the regions they pick, on the rule in MKT-33500.
  - 2. The app never sells it in a region left out, on the rule in MKT-34604.
  - 3. A publisher who sets it sees the regions in plain words, on the rule in MKT-34600.
  - 4. The app never changes the listing's own price per region, on the rule in MKT-34600.
  - 5. A reader outside the regions sees one plain line and no way to pay, on the rule in MKT-34602.
  - 6. The app never counts a region limit as a paused listing, on the rule in MKT-34604.
  - 7. A publisher who adds a region sees the listing sell there at once, on the rule in MKT-34601.
- **Data:** the listing's own regions.
- **API and events:** none.
- **UI:** the publisher's own page; states: regions set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33500.
- **Acceptance:**
  - [ ] Regions set.
  - [ ] Nothing sold outside.
  - [ ] Regions shown.
  - [ ] Prices kept.
  - [ ] Adding a region works.
- **Test plan:** unit (region path), manual script (limit a listing to one region and look from another).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing offered in one region.
- **Arabic and RTL:** Direction independent.

### MKT-34601 A reader who moves to another region

- **Parent / sub-features:** child of MKT-34600, children MKT-34601.1 (the move), MKT-34601.2 (the reader), MKT-34601.3 (limits)
- **What it does:** Keeps a buyer's own item working when they move to a region the listing is not sold in, and never takes it away.
- **Rules and edge cases:**
  - 1. A buyer who moves keeps the item they bought, on the rule in MKT-33500.
  - 2. The app never takes an item away for a move, on the rule in MKT-34604.
  - 3. A buyer who moves sees one plain line that the item stays theirs, on the rule in MKT-34601.
  - 4. The app never changes the buyer's own licence for the move, on the rule in MKT-26200.
  - 5. A buyer who looks sees the listing closed to them now, on the rule in MKT-34600.
  - 6. The app never counts a moved buyer as a new one, on the rule in MKT-34604.
  - 7. A buyer who moves back sees the listing open again, on the rule in MKT-34601.
- **Data:** the listing's own regions.
- **API and events:** none.
- **UI:** the listing; states: bought, then moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34600.
- **Acceptance:**
  - [ ] Item kept.
  - [ ] Nothing taken away.
  - [ ] Line shown.
  - [ ] Licence kept.
  - [ ] Open again on return.
- **Test plan:** unit (move path), manual script (buy, then change region).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer who moves to another region at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-34602 A reader outside the region who asks why

- **Parent / sub-features:** child of MKT-34600, children MKT-34602.1 (the ask), MKT-34602.2 (the reader), MKT-34602.3 (limits)
- **What it does:** Says plainly that the listing is not offered there, and never suggests a way around the publisher's own choice.
- **Rules and edge cases:**
  - 1. A reader outside the region sees one plain line, on the rule in MKT-33500.
  - 2. The app never suggests a way around the publisher's choice, on the rule in MKT-34604.
  - 3. A reader who asks sees no promise of when it may come, on the rule in MKT-34602.
  - 4. The app never changes the listing's own regions for an ask, on the rule in MKT-34602.
  - 5. A publisher who looks sees how many asked, not who, on the rule in MKT-34600.
  - 6. The app never counts an ask as a sale, on the rule in MKT-34604.
  - 7. A reader who asks twice sees one ask kept, on the rule in MKT-34602.
- **Data:** the listing's own regions.
- **API and events:** none.
- **UI:** the listing; states: not offered here.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No workaround.
  - [ ] No promise.
  - [ ] Regions kept.
  - [ ] Count only to the publisher.
- **Test plan:** unit (ask path), manual script (ask from outside the region).
- **Sources:** our design.
- **Baseline:** no rule covers a reader outside the region who asks at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-34603 A listing sold in one region and taxed in another

- **Parent / sub-features:** child of MKT-34600, children MKT-34603.1 (the tax), MKT-34603.2 (the publisher), MKT-34603.3 (limits)
- **What it does:** Works out tax by the buyer's own region, and never adds tax from a region the buyer is not in.
- **Rules and edge cases:**
  - 1. Tax follows the buyer's own region, on the rule in MKT-33500.
  - 2. The app never adds tax from another region, on the rule in MKT-34604.
  - 3. A buyer who pays sees the tax as its own line, on the rule in MKT-34603.
  - 4. The app never changes the listing's own price for the tax, on the rule in MKT-34603.
  - 5. A publisher who looks sees the tax taken by region, on the rule in MKT-34600.
  - 6. The app never counts tax as the publisher's own price, on the rule in MKT-34604.
  - 7. A buyer whose region has no tax sees no tax line, on the rule in MKT-34603.
- **Data:** the listing's own regions.
- **API and events:** none.
- **UI:** the checkout; states: tax by region.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34600.
- **Acceptance:**
  - [ ] Tax by buyer's region.
  - [ ] No foreign tax.
  - [ ] Tax on its own line.
  - [ ] Price kept.
  - [ ] No tax line where none applies.
- **Test plan:** unit (tax path), manual script (buy from two regions and compare the tax).
- **Sources:** our design.
- **Baseline:** no rule covers tax worked out by the buyer's region at commit 37105ab.
- **Arabic and RTL:** The amount and its tax line read in the buyer's own direction.

### MKT-34604 What a region never changes

- **Parent / sub-features:** child of MKT-34600, children MKT-34604.1 (the limits), MKT-34604.2 (the buyer), MKT-34604.3 (limits)
- **What it does:** Keeps a region a place a listing is sold, and never a change to the item, its licence or a buyer's own record.
- **Rules and edge cases:**
  - 1. A region never changes the item's own files, on the rule in MKT-34604.
  - 2. A region never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A region never changes the support period, on the rule in MKT-33300.
  - 4. A region never changes a buyer's own record of what they paid, on the rule in MKT-34604.
  - 5. A region never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A region never changes another listing's own regions, on the rule in MKT-34604.
  - 7. A region never changes the refund window, on the rule in MKT-32500.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any region.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34600.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Support kept.
  - [ ] Paid amounts kept.
  - [ ] Refund window kept.
- **Test plan:** unit (no stored change), manual script (limit a listing to a region and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a region never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
