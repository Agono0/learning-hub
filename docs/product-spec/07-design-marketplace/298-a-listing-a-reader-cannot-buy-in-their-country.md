# 07.298 Design marketplace: a listing a reader cannot buy in their country

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing in another language is MKT-9200, a price the publisher shows as a range is MKT-26200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-29800 A listing a reader cannot buy in their country

- **Parent / sub-features:** child of MKT-26200, children MKT-29800.1 (the block), MKT-29800.2 (the publisher), MKT-29800.3 (limits)
- **What it does:** Shows a listing with a plain line when the reader's own country cannot buy it, and never hides the item's own words from them.
- **Rules and edge cases:**
  - 1. A listing a reader's own country cannot buy shows one plain line, on the rule in MKT-26200.
  - 2. The app never hides the item's own words from that reader, on the rule in MKT-29804.
  - 3. A reader who sees the line can still read the item's own page and reviews, on the rule in MKT-29800.
  - 4. The app never offers a buy button that cannot work, on the rule in MKT-29804.
  - 5. A publisher who sets countries sees them in a plain list, on the rule in MKT-29801.
  - 6. The app never counts a blocked reader as a lost sale in the publisher's own record, on the rule in MKT-29804.
  - 7. A reader who moves country sees the listing become buyable after their own change, on the rule in MKT-29800.
- **Data:** the listing's own countries.
- **API and events:** none.
- **UI:** the item page; states: not sold here.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Item words still readable.
  - [ ] No dead buy button.
  - [ ] Countries listed plainly.
  - [ ] Buyable after a move.
- **Test plan:** unit (country path), manual script (open a listing from a country it is not sold in).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing a reader cannot buy in their country.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-29801 A publisher who sets the countries an item is sold in

- **Parent / sub-features:** child of MKT-29800, children MKT-29801.1 (the countries), MKT-29801.2 (the publisher), MKT-29801.3 (limits)
- **What it does:** Lets a publisher pick countries in one plain list, and never applies a new list to readers who already bought.
- **Rules and edge cases:**
  - 1. A publisher picks countries for an item in one plain list, on the rule in MKT-29800.
  - 2. The app never applies a new list to readers who already bought, on the rule in MKT-29804.
  - 3. A publisher who picks countries sees them on the listing in the reader's own words, on the rule in MKT-29801.
  - 4. The app never adds a country the publisher did not pick, on the rule in MKT-29801.
  - 5. A reader who bought before the change keeps the item, on the rule in MKT-29800.
  - 6. The app never counts a changed list as a new version of the item, on the rule in MKT-29804.
  - 7. A publisher who picks no country sees the item sold nowhere until they do, on the rule in MKT-29801.
- **Data:** the listing's own countries.
- **API and events:** none.
- **UI:** the publisher's own page; states: countries set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-29800.
- **Acceptance:**
  - [ ] One list.
  - [ ] Earlier buyers kept.
  - [ ] Countries shown on the listing.
  - [ ] Nothing added.
  - [ ] Sold nowhere when empty.
- **Test plan:** unit (countries path), manual script (set a short list and check the listing from outside it).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who sets the countries at commit 37105ab.
- **Arabic and RTL:** Country names read in the publisher's own direction.

### MKT-29802 A reader who asks to buy from outside the list

- **Parent / sub-features:** child of MKT-29800, children MKT-29802.1 (the ask), MKT-29802.2 (the publisher), MKT-29802.3 (limits)
- **What it does:** Lets a reader ask to buy from a country the publisher left out, and never promises them a sale.
- **Rules and edge cases:**
  - 1. A reader outside the list can send the publisher one short ask, on the rule in MKT-29800.
  - 2. The app never promises a reader a sale through the ask, on the rule in MKT-29804.
  - 3. A reader who asks sees the ask reach the publisher's own page, on the rule in MKT-29802.
  - 4. The app never shows a reader the publisher's own answer time, on the rule in MKT-29802.
  - 5. A publisher who answers sees the reader's own country and nothing else, on the rule in MKT-29800.
  - 6. The app never counts an ask as a sale, on the rule in MKT-29804.
  - 7. A reader who is added to the list sees the buy button on the next open, on the rule in MKT-29802.
- **Data:** the reader's own ask.
- **API and events:** none.
- **UI:** the item page; states: asked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-29800.
- **Acceptance:**
  - [ ] Ask available once.
  - [ ] No promise.
  - [ ] Ask reaches the publisher.
  - [ ] Country only.
  - [ ] Buy button after adding.
- **Test plan:** unit (ask path), manual script (send an ask and answer it as the publisher).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who asks to buy from outside the list at commit 37105ab.
- **Arabic and RTL:** The ask reads in the reader's own direction.

### MKT-29803 A country name the publisher sets that the reader does not know

- **Parent / sub-features:** child of MKT-29800, children MKT-29803.1 (the name), MKT-29803.2 (the publisher), MKT-29803.3 (limits)
- **What it does:** Shows a country by a name the reader can find in their own language, and never shows a code alone.
- **Rules and edge cases:**
  - 1. A country shows by a name the reader can read in their own language, on the rule in MKT-29800.
  - 2. The app never shows a bare country code to a reader, on the rule in MKT-29804.
  - 3. A publisher who picks a country sees the same name the reader will, on the rule in MKT-29803.
  - 4. The app never guesses a reader's own country from their language, on the rule in MKT-29803.
  - 5. A reader who changes their own language sees the names change with it, on the rule in MKT-29800.
  - 6. The app never counts a country name as a change to the listing, on the rule in MKT-29804.
  - 7. A publisher who picks a country with two common names sees the one their own language uses, on the rule in MKT-29803.
- **Data:** the listing's own countries.
- **API and events:** none.
- **UI:** the listing; states: names shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-29800.
- **Acceptance:**
  - [ ] Readable names.
  - [ ] No bare codes.
  - [ ] Same name both sides.
  - [ ] No country guessed.
  - [ ] Names follow language.
- **Test plan:** unit (name path), manual script (view a listing in two languages).
- **Sources:** our design.
- **Baseline:** no rule covers a country name the reader does not know at commit 37105ab.
- **Arabic and RTL:** Country names read in the reader's own direction.

### MKT-29804 What a country list never changes

- **Parent / sub-features:** child of MKT-29800, children MKT-29804.1 (the limits), MKT-29804.2 (the publisher), MKT-29804.3 (limits)
- **What it does:** Keeps a country list a rule about who can buy, and never a change to the item, its price or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A country list never changes an item's own price, on the rule in MKT-25600.
  - 2. A country list never changes an item's own licence, on the rule in MKT-27800.
  - 3. A country list never changes a reader's own purchase, on the rule in MKT-29804.
  - 4. A country list never changes an item's own words, on the rule in MKT-29804.
  - 5. A country list never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A country list never changes another publisher's own listing, on the rule in MKT-29804.
  - 7. A country list never changes what the marketplace stores about a reader beyond their own country, on the rule in MKT-29804.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any list.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-29800.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Words kept.
  - [ ] Other listings kept.
- **Test plan:** unit (no stored change), manual script (change the list and compare the item's own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a country list never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
