# 07.231 Design marketplace: a listing whose publisher names a support address

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Publisher support is MKT-2100, who published an item is MKT-9000, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-23100 A listing whose publisher names a support address

- **Parent / sub-features:** child of MKT-2100, children MKT-23100.1 (the address), MKT-23100.2 (the reader), MKT-23100.3 (limits)
- **What it does:** Shows a buyer where to write about a problem with the item, and never sends anything there for them.
- **Rules and edge cases:**
  - 1. A support address shows on the listing beside the publisher's own name, on the rule in MKT-9000.
  - 2. The app never sends a message to the address on its own, on the rule in MKT-23102.
  - 3. A reader who presses the address opens their own mail app with it filled in, on the rule in MKT-23102.
  - 4. The app never shows an address the publisher did not name, on the rule in MKT-23104.
  - 5. A buyer sees the address after they buy, on the rule in MKT-20200.
  - 6. The app never checks whether the address works.
  - 7. An item with no address says nothing about support, on the rule in MKT-23103.
- **Data:** the listing's own support address.
- **API and events:** none.
- **UI:** the listing; states: address set, none.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's support address.
- **Dependencies:** MKT-2100.
- **Acceptance:**
  - [ ] Address shown.
  - [ ] Nothing sent.
  - [ ] Mail app filled in.
  - [ ] Nothing invented.
  - [ ] Shown after buying.
- **Test plan:** unit (address stored), manual script (read a listing with a support address and press it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own facts at commit 37105ab and no rule covers a support address.
- **Arabic and RTL:** The address reads left to right inside a right to left line.

### MKT-23101 A support address the publisher changes

- **Parent / sub-features:** child of MKT-23100, children MKT-23101.1 (the change), MKT-23101.2 (the reader), MKT-23101.3 (limits)
- **What it does:** Shows a buyer the address that is current when they write, and never keeps an old one in their own record.
- **Rules and edge cases:**
  - 1. A changed address shows on the listing at once, on the rule in MKT-23100.
  - 2. The app never keeps the old address in a buyer's own record of the purchase.
  - 3. A buyer who wrote to the old address before the change keeps their own copy of what they sent.
  - 4. The app never tells a buyer the address changed, on the rule in MKT-23104.
  - 5. The app never shows two addresses at once.
  - 6. A publisher who removes the address leaves the listing with none, on the rule in MKT-23103.
  - 7. The app never forwards a message sent to the old address, on the rule in MKT-23102.
- **Data:** the listing's own support address.
- **API and events:** none.
- **UI:** the listing; states: address changed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's support address.
- **Dependencies:** MKT-23100.
- **Acceptance:**
  - [ ] New address at once.
  - [ ] Old not kept.
  - [ ] One address.
  - [ ] Removal handled.
  - [ ] Nothing forwarded.
- **Test plan:** unit (address replaced), manual script (change an address and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a support address the publisher changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23102 A reader who writes to a support address

- **Parent / sub-features:** child of MKT-23100, children MKT-23102.1 (the write), MKT-23102.2 (the reader), MKT-23102.3 (limits)
- **What it does:** Fills a reader's own mail app with the address and the item's own name, and never sends anything itself.
- **Rules and edge cases:**
  - 1. A press fills the reader's own mail app with the address and the item's own name, on the rule in MKT-23100.
  - 2. The app never sends the message and never reads what the reader wrote.
  - 3. The app never puts the reader's own address in the message.
  - 4. A reader with no mail app sees the address as text to copy, on the rule in MKT-23104.
  - 5. The app never keeps a copy of the message in the listing.
  - 6. A reader who writes from a phone sees the same address as from a laptop, on the rule in MKT-23101.
  - 7. The app never counts a press as a support request, on the rule in MKT-2100.
- **Data:** the listing's own support address.
- **API and events:** none.
- **UI:** the listing; states: writing.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's support address.
- **Dependencies:** MKT-23100.
- **Acceptance:**
  - [ ] Mail app filled.
  - [ ] Nothing sent by the app.
  - [ ] Nothing read.
  - [ ] Copy fallback.
  - [ ] Nothing counted.
- **Test plan:** unit (mail link), manual script (press a support address on a phone and a laptop).
- **Sources:** our design.
- **Baseline:** no rule covers a reader writing to a support address at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23103 An item with no support address

- **Parent / sub-features:** child of MKT-23100, children MKT-23103.1 (the absence), MKT-23103.2 (the reader), MKT-23103.3 (limits)
- **What it does:** Keeps a listing with no support address from looking broken, and never invents one from the publisher's own account.
- **Rules and edge cases:**
  - 1. A listing with no address shows no support line at all, on the rule in MKT-23100.
  - 2. The app never fills the gap with the publisher's own account address, on the rule in MKT-9000.
  - 3. The app never tells a reader the item has no support.
  - 4. A buyer can still ask for a refund through the listing's own window, on the rule in MKT-22600.
  - 5. The app never hides the buy control because there is no address.
  - 6. A publisher who adds an address shows it at once, on the rule in MKT-23101.
  - 7. The app never shows a placeholder address.
- **Data:** the listing's own support address.
- **API and events:** none.
- **UI:** the listing; states: no address.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's support address.
- **Dependencies:** MKT-23100.
- **Acceptance:**
  - [ ] No line.
  - [ ] Nothing borrowed.
  - [ ] Refund path still there.
  - [ ] Buy control stays.
  - [ ] No placeholder.
- **Test plan:** unit (no address), manual script (read a listing with no support address).
- **Sources:** our design.
- **Baseline:** no rule covers an item with no support address at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23104 What a support address never changes

- **Parent / sub-features:** child of MKT-23100, children MKT-23104.1 (the limits), MKT-23104.2 (the reader), MKT-23104.3 (limits)
- **What it does:** Keeps an address a way to reach the publisher, and never a change to the item, its price, or what a reader's own record holds.
- **Rules and edge cases:**
  - 1. An address never changes the item's own price or version, on the rule in MKT-11000.
  - 2. An address never changes the licence line, on the rule in MKT-9100.
  - 3. An address never changes the item's own reviews or rating, on the rule in MKT-17600.
  - 4. An address never appears in a review or in the item's own figure.
  - 5. An address never reaches a reader who has not opened the listing, on the rule in MKT-23100.
  - 6. An address never changes what a search result shows, on the rule in MKT-19900.
  - 7. An address never survives the item's own withdrawal on a listing page, on the rule in MKT-9900.
- **Data:** the listing's own support address.
- **API and events:** none.
- **UI:** the listing; states: any address.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's support address.
- **Dependencies:** MKT-23100.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Licence untouched.
  - [ ] Reviews untouched.
  - [ ] Search unchanged.
  - [ ] Withdrawal handled.
- **Test plan:** unit (address has no other effect), manual script (set an address and read the listing's other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what a support address never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
