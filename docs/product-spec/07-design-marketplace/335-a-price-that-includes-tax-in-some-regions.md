# 07.335 Design marketplace: a price that includes tax in some regions

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own price is MKT-25600, a buyer's own currency at checkout is MKT-26200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33500 A price that includes tax in some regions

- **Parent / sub-features:** child of MKT-25600, children MKT-33500.1 (the tax), MKT-33500.2 (the publisher), MKT-33500.3 (limits)
- **What it does:** Shows a buyer the price with tax already in it where their own region asks for that, and never adds tax twice.
- **Rules and edge cases:**
  - 1. A buyer sees a price with tax in it where their region asks, on the rule in MKT-25600.
  - 2. The app never adds tax twice to one price, on the rule in MKT-33504.
  - 3. A buyer who looks sees one plain line saying tax is included, on the rule in MKT-33500.
  - 4. The app never changes the price a publisher set, on the rule in MKT-33500.
  - 5. A buyer who pays sees the tax they paid on their own receipt, on the rule in MKT-33502.
  - 6. The app never counts included tax as a fee the marketplace keeps, on the rule in MKT-33504.
  - 7. A publisher who looks sees the price they set and what a buyer pays, on the rule in MKT-33501.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the listing; states: tax included.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Tax in the price.
  - [ ] Never twice.
  - [ ] Line shown.
  - [ ] Price kept.
  - [ ] Tax on the receipt.
- **Test plan:** unit (tax path), manual script (buy from two regions with different tax rules).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers tax included in a price.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-33501 A price that shows tax at checkout only

- **Parent / sub-features:** child of MKT-33500, children MKT-33501.1 (the checkout), MKT-33501.2 (the publisher), MKT-33501.3 (limits)
- **What it does:** Shows a buyer the price without tax first and the tax added at checkout, and never changes the amount after they pay.
- **Rules and edge cases:**
  - 1. A buyer sees the price without tax first, on the rule in MKT-25600.
  - 2. The app never changes the amount after a buyer pays, on the rule in MKT-33504.
  - 3. A buyer who reaches checkout sees the tax and the total in plain words, on the rule in MKT-33501.
  - 4. The app never hides the tax until after a buyer commits, on the rule in MKT-33501.
  - 5. A buyer who pays sees one receipt with the tax apart, on the rule in MKT-33500.
  - 6. The app never counts the tax as a discount, on the rule in MKT-33504.
  - 7. A publisher who looks sees the price before tax, on the rule in MKT-33501.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the checkout; states: tax added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33500.
- **Acceptance:**
  - [ ] Price first.
  - [ ] Nothing changes after paying.
  - [ ] Tax and total shown.
  - [ ] Tax before commit.
  - [ ] Receipt shows tax.
- **Test plan:** unit (checkout path), manual script (buy from a region that adds tax at checkout).
- **Sources:** our design.
- **Baseline:** no rule covers a price that shows tax at checkout only at commit 37105ab.
- **Arabic and RTL:** The total reads in the buyer's own direction.

### MKT-33502 A buyer who asks for a receipt with the tax apart

- **Parent / sub-features:** child of MKT-33500, children MKT-33502.1 (the receipt), MKT-33502.2 (the buyer), MKT-33502.3 (limits)
- **What it does:** Gives a buyer a receipt that shows the price and the tax apart, and never changes the total on it.
- **Rules and edge cases:**
  - 1. A buyer gets a receipt with the price and tax apart, on the rule in MKT-25600.
  - 2. The app never changes the total on a receipt, on the rule in MKT-33504.
  - 3. A buyer who asks sees the receipt with their own name as they gave it, on the rule in MKT-33502.
  - 4. The app never adds a tax number the buyer did not give, on the rule in MKT-33502.
  - 5. A buyer who pays again sees a second receipt only for a second purchase, on the rule in MKT-33500.
  - 6. The app never counts a receipt as a licence, on the rule in MKT-33504.
  - 7. A buyer who loses it sees it again where their own purchases are, on the rule in MKT-33502.
- **Data:** the buyer's own receipt.
- **API and events:** none.
- **UI:** the buyer's own page; states: receipt.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33500.
- **Acceptance:**
  - [ ] Price and tax apart.
  - [ ] Total kept.
  - [ ] Buyer's name used.
  - [ ] No invented number.
  - [ ] Receipt reachable later.
- **Test plan:** unit (receipt path), manual script (download a receipt and check the figures).
- **Sources:** our design.
- **Baseline:** no rule covers a receipt with the tax apart at commit 37105ab.
- **Arabic and RTL:** The receipt reads in the buyer's own direction.

### MKT-33503 A buyer whose own region changes its tax

- **Parent / sub-features:** child of MKT-33500, children MKT-33503.1 (the change), MKT-33503.2 (the buyer), MKT-33503.3 (limits)
- **What it does:** Applies a change in a buyer's own region to purchases after it, and never changes a purchase already made.
- **Rules and edge cases:**
  - 1. A tax change applies to purchases after it, on the rule in MKT-25600.
  - 2. The app never changes a purchase already made for a tax change, on the rule in MKT-33504.
  - 3. A buyer who looks after the change sees the new total before paying, on the rule in MKT-33503.
  - 4. The app never keeps an old tax on a new purchase, on the rule in MKT-33503.
  - 5. A buyer who bought before sees their own receipt as it was, on the rule in MKT-33500.
  - 6. The app never counts a tax change as a price change by the publisher, on the rule in MKT-33504.
  - 7. A publisher who looks sees the price they set unchanged, on the rule in MKT-33503.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the checkout; states: tax changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33500.
- **Acceptance:**
  - [ ] New purchases changed.
  - [ ] Past purchases kept.
  - [ ] New total shown.
  - [ ] Old tax not used.
  - [ ] Publisher price kept.
- **Test plan:** unit (change path), manual script (buy before and after a tax change).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer whose own region changes its tax at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-33504 What included tax never changes

- **Parent / sub-features:** child of MKT-33500, children MKT-33504.1 (the limits), MKT-33504.2 (the buyer), MKT-33504.3 (limits)
- **What it does:** Keeps tax a part of what a buyer pays, and never a change to the price a publisher set, a licence or a buyer's own record.
- **Rules and edge cases:**
  - 1. Tax never changes the price a publisher set, on the rule in MKT-25600.
  - 2. Tax never changes the listing's own licence, on the rule in MKT-27800.
  - 3. Tax never changes a receipt a buyer already has, on the rule in MKT-29300.
  - 4. Tax never changes a buyer's own currency at checkout, on the rule in MKT-26200.
  - 5. Tax never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. Tax never changes another publisher's own listing, on the rule in MKT-33504.
  - 7. Tax never changes what the marketplace stores about a buyer, on the rule in MKT-33504.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any tax.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33500.
- **Acceptance:**
  - [ ] Publisher price kept.
  - [ ] Licence kept.
  - [ ] Receipts kept.
  - [ ] Currency kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (buy from two regions and compare the publisher's price).
- **Sources:** our design.
- **Baseline:** no rule covers what included tax never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
