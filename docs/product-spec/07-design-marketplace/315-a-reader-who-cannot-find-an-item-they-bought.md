# 07.315 Design marketplace: a reader who cannot find an item they bought

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who moves an item to another device is MKT-25900, a reader who gets two receipts is MKT-29300, and purchase records live in `packages/db/src/repos/canvas.ts`.

### MKT-31500 A reader who cannot find an item they bought

- **Parent / sub-features:** child of MKT-29300, children MKT-31500.1 (the search), MKT-31500.2 (the publisher), MKT-31500.3 (limits)
- **What it does:** Finds a bought item by the receipt even when the publisher has renamed it or taken it down, and never leaves the reader with a dead end.
- **Rules and edge cases:**
  - 1. A reader finds a bought item through their own receipt list, on the rule in MKT-29300.
  - 2. The app never leaves a reader with a dead end for an item they bought, on the rule in MKT-31504.
  - 3. A reader who searches the old name sees the item under its new one, on the rule in MKT-31500.
  - 4. The app never hides a withdrawn item from its own buyers, on the rule in MKT-31500.
  - 5. A publisher who withdrew an item sees no change to a buyer's own access, on the rule in MKT-31501.
  - 6. The app never counts a receipt as a new purchase, on the rule in MKT-31504.
  - 7. A reader who finds the item can install it again on their own device, on the rule in MKT-31502.
- **Data:** the reader's own purchases.
- **API and events:** none.
- **UI:** the reader's own receipts; states: found.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-29300.
- **Acceptance:**
  - [ ] Receipt list finds it.
  - [ ] Old name search works.
  - [ ] Withdrawn item reachable.
  - [ ] Buyer access unchanged.
  - [ ] Install again works.
- **Test plan:** unit (search path), manual script (rename an item and find it through a receipt).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds purchase records at commit 37105ab and no rule covers finding a bought item after a rename.
- **Arabic and RTL:** The receipt's own words read in the reader's direction.

### MKT-31501 A receipt whose own item name changed

- **Parent / sub-features:** child of MKT-31500, children MKT-31501.1 (the name), MKT-31501.2 (the publisher), MKT-31501.3 (limits)
- **What it does:** Keeps a receipt's own name as it was on the day of the sale, and never rewrites it with a later name.
- **Rules and edge cases:**
  - 1. A receipt keeps the item's own name as it was on the day of the sale, on the rule in MKT-31500.
  - 2. The app never rewrites a receipt with a later name, on the rule in MKT-31504.
  - 3. A reader who opens the receipt sees the old name and a way to the item, on the rule in MKT-31501.
  - 4. The app never changes the receipt's own date or price, on the rule in MKT-31501.
  - 5. A publisher who renames sees no change to receipts already given, on the rule in MKT-31500.
  - 6. The app never counts a renamed item as a second sale, on the rule in MKT-31504.
  - 7. A reader who opens the item sees its current name, on the rule in MKT-31501.
- **Data:** the receipt's own record.
- **API and events:** none.
- **UI:** the reader's own receipts; states: old name.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-31500.
- **Acceptance:**
  - [ ] Old name kept.
  - [ ] Nothing rewritten.
  - [ ] Way to the item.
  - [ ] Date and price kept.
  - [ ] Current name on the item.
- **Test plan:** unit (rename path), manual script (rename an item and open the receipt).
- **Sources:** our design.
- **Baseline:** no rule covers a receipt whose own item name changed at commit 37105ab.
- **Arabic and RTL:** Both names read in their own direction.

### MKT-31502 An item a reader cannot install again

- **Parent / sub-features:** child of MKT-31500, children MKT-31502.1 (the reinstall), MKT-31502.2 (the publisher), MKT-31502.3 (limits)
- **What it does:** Lets a reader install a bought item again on a device they still own, and never asks them to pay twice.
- **Rules and edge cases:**
  - 1. A reader installs a bought item again on their own device, on the rule in MKT-31500.
  - 2. The app never asks a reader to pay twice for a reinstall, on the rule in MKT-31504.
  - 3. A reader who reinstalls sees the item on their own list at once, on the rule in MKT-31502.
  - 4. The app never counts a reinstall as a new device, on the rule in MKT-31502.
  - 5. A publisher who sees the reinstall sees one sale, on the rule in MKT-31501.
  - 6. The app never blocks a reinstall for a withdrawn item, on the rule in MKT-31504.
  - 7. A reader over their own device count sees the device list, on the rule in MKT-29702.
- **Data:** the reader's own purchases.
- **API and events:** none.
- **UI:** the item page; states: reinstalled.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-31500.
- **Acceptance:**
  - [ ] Reinstall works.
  - [ ] No second payment.
  - [ ] Item on the list.
  - [ ] One sale.
  - [ ] Withdrawn items allowed.
- **Test plan:** unit (reinstall path), manual script (remove an item and install it again).
- **Sources:** our design.
- **Baseline:** no rule covers an item a reader cannot install again at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-31503 A reader who bought under an address they no longer use

- **Parent / sub-features:** child of MKT-31500, children MKT-31503.1 (the old address), MKT-31503.2 (the publisher), MKT-31503.3 (limits)
- **What it does:** Finds a reader's own purchases under an address they no longer use, and never asks the publisher for them.
- **Rules and edge cases:**
  - 1. A reader finds their own purchases under an older address they still control, on the rule in MKT-31500.
  - 2. The app never asks a publisher to hand over a reader's own purchases, on the rule in MKT-31504.
  - 3. A reader who confirms the older address sees the purchases on their own list, on the rule in MKT-31503.
  - 4. The app never merges two accounts on a guess, on the rule in MKT-31503.
  - 5. A publisher who sees the purchases sees no address change, on the rule in MKT-31501.
  - 6. The app never counts a found purchase as a new one, on the rule in MKT-31504.
  - 7. A reader who moves an item to their current account sees it there, on the rule in MKT-25900.
- **Data:** the reader's own purchases.
- **API and events:** none.
- **UI:** the reader's own receipts; states: older address.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-31500.
- **Acceptance:**
  - [ ] Older address works.
  - [ ] Publisher not asked.
  - [ ] Confirmation required.
  - [ ] No guessed merge.
  - [ ] Move works.
- **Test plan:** unit (address path), manual script (find a purchase under an older address).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who bought under an address they no longer use at commit 37105ab.
- **Arabic and RTL:** The address reads left to right.

### MKT-31504 What finding a purchase never changes

- **Parent / sub-features:** child of MKT-31500, children MKT-31504.1 (the limits), MKT-31504.2 (the publisher), MKT-31504.3 (limits)
- **What it does:** Keeps a search through receipts a way to reach what a reader owns, and never a change to the item, its price or anyone's own record.
- **Rules and edge cases:**
  - 1. Finding a purchase never changes an item's own price, on the rule in MKT-25600.
  - 2. Finding a purchase never changes an item's own licence, on the rule in MKT-27800.
  - 3. Finding a purchase never changes a reader's own purchases, on the rule in MKT-31504.
  - 4. Finding a purchase never changes a receipt's own record, on the rule in MKT-31504.
  - 5. Finding a purchase never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. Finding a purchase never changes a publisher's own record, on the rule in MKT-31504.
  - 7. Finding a purchase never changes what the marketplace stores about a reader beyond their receipts, on the rule in MKT-31504.
- **Data:** none.
- **API and events:** none.
- **UI:** the reader's own receipts; states: any search.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for purchase records.
- **Dependencies:** MKT-31500.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Receipts kept.
  - [ ] Publisher record kept.
- **Test plan:** unit (no stored change), manual script (search receipts and compare the item's own page).
- **Sources:** our design.
- **Baseline:** no rule covers what finding a purchase never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
