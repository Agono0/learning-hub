# 07.345 Design marketplace: a reader who needs a receipt

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A refund a reader takes as credit is MKT-33400, a price that includes tax in some regions is MKT-33500, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34500 A reader who needs a receipt

- **Parent / sub-features:** child of MKT-33400, children MKT-34500.1 (the receipt), MKT-34500.2 (the reader), MKT-34500.3 (limits)
- **What it does:** Gives a buyer a receipt for what they paid, and never puts anything on it they did not pay.
- **Rules and edge cases:**
  - 1. A buyer gets a receipt for what they paid, on the rule in MKT-33500.
  - 2. The app never puts an amount on it the buyer did not pay, on the rule in MKT-34504.
  - 3. A buyer who looks sees the item, the amount and the date in plain words, on the rule in MKT-34500.
  - 4. The app never changes the amount after the fact, on the rule in MKT-34500.
  - 5. A buyer who reads it later sees the same receipt, on the rule in MKT-34502.
  - 6. The app never counts a receipt as a new purchase, on the rule in MKT-34504.
  - 7. A buyer who asks again sees the same receipt, not a second one, on the rule in MKT-34501.
- **Data:** the buyer's own purchase.
- **API and events:** none.
- **UI:** the purchase record; states: receipt.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33400.
- **Acceptance:**
  - [ ] Receipt made.
  - [ ] Nothing extra on it.
  - [ ] Item, amount, date shown.
  - [ ] Amount kept.
  - [ ] Same receipt again.
- **Test plan:** unit (receipt path), manual script (buy an item and open its receipt).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a receipt for a purchase.
- **Arabic and RTL:** Amounts and dates read in the buyer's own direction.

### MKT-34501 A receipt for a purchase made in another currency

- **Parent / sub-features:** child of MKT-34500, children MKT-34501.1 (the currency), MKT-34501.2 (the buyer), MKT-34501.3 (limits)
- **What it does:** Shows a receipt in the currency the buyer paid in, and never rewrites it in another currency later.
- **Rules and edge cases:**
  - 1. A receipt shows the currency the buyer paid in, on the rule in MKT-31700.
  - 2. The app never rewrites a receipt in another currency later, on the rule in MKT-34504.
  - 3. A buyer who reads it sees the currency and the amount together, on the rule in MKT-34501.
  - 4. The app never changes the rate shown on the day of payment, on the rule in MKT-34501.
  - 5. A buyer who reads it a year later sees the same currency, on the rule in MKT-34500.
  - 6. The app never counts a rewritten receipt as a refund, on the rule in MKT-34504.
  - 7. A buyer whose currency changed sees one plain line about which one stands, on the rule in MKT-34501.
- **Data:** the buyer's own purchase.
- **API and events:** none.
- **UI:** the purchase record; states: receipt in the paid currency.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34500.
- **Acceptance:**
  - [ ] Paid currency shown.
  - [ ] Never rewritten.
  - [ ] Currency with amount.
  - [ ] Day rate kept.
  - [ ] Same a year later.
- **Test plan:** unit (currency path), manual script (buy in one currency and read the receipt later).
- **Sources:** our design.
- **Baseline:** no rule covers a receipt in another currency at commit 37105ab.
- **Arabic and RTL:** The currency and amount read in the buyer's own direction.

### MKT-34502 A receipt a buyer's employer needs

- **Parent / sub-features:** child of MKT-34500, children MKT-34502.1 (the employer), MKT-34502.2 (the buyer), MKT-34502.3 (limits)
- **What it does:** Lets a buyer put a company's own name on a receipt, and never shows that name to other readers.
- **Rules and edge cases:**
  - 1. A buyer puts a company's own name on a receipt, on the rule in MKT-33500.
  - 2. The app never shows that name to other readers, on the rule in MKT-34504.
  - 3. A buyer who adds it sees the name on the receipt in plain words, on the rule in MKT-34502.
  - 4. The app never changes the amount for a company name, on the rule in MKT-34502.
  - 5. A buyer who shares the receipt sees only the receipt, not their own account, on the rule in MKT-34500.
  - 6. The app never counts a company name as a second buyer, on the rule in MKT-34504.
  - 7. A buyer who removes it sees the receipt without the name, on the rule in MKT-34502.
- **Data:** the buyer's own purchase.
- **API and events:** none.
- **UI:** the purchase record; states: company name added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34500.
- **Acceptance:**
  - [ ] Name on the receipt.
  - [ ] Nothing public.
  - [ ] Name shown plainly.
  - [ ] Amount kept.
  - [ ] Share holds only the receipt.
- **Test plan:** unit (employer path), manual script (add a company name and share the receipt).
- **Sources:** our design.
- **Baseline:** no rule covers a receipt with a company's own name at commit 37105ab.
- **Arabic and RTL:** The name reads in its own direction.

### MKT-34503 A receipt after a refund

- **Parent / sub-features:** child of MKT-34500, children MKT-34503.1 (the refund), MKT-34503.2 (the buyer), MKT-34503.3 (limits)
- **What it does:** Shows the refund on the same receipt, and never leaves a receipt that says the buyer paid in full after their money came back.
- **Rules and edge cases:**
  - 1. A refund shows on the same receipt, on the rule in MKT-32500.
  - 2. The app never leaves a receipt saying paid in full after a refund, on the rule in MKT-34504.
  - 3. A buyer who looks sees what came back and when, on the rule in MKT-34503.
  - 4. The app never changes the amount the buyer first paid, on the rule in MKT-34503.
  - 5. A buyer who keeps the receipt sees both amounts, on the rule in MKT-34500.
  - 6. The app never counts a refunded purchase as a sale on the listing, on the rule in MKT-34504.
  - 7. A buyer who refunded to credit sees the credit named, on the rule in MKT-33400.
- **Data:** the buyer's own purchase.
- **API and events:** none.
- **UI:** the purchase record; states: refunded.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34500.
- **Acceptance:**
  - [ ] Refund on the same receipt.
  - [ ] Never says paid in full.
  - [ ] What came back shown.
  - [ ] First amount kept.
  - [ ] Credit named.
- **Test plan:** unit (refund path), manual script (refund a purchase and read the receipt).
- **Sources:** our design.
- **Baseline:** no rule covers a receipt after a refund at commit 37105ab.
- **Arabic and RTL:** The amounts read in the buyer's own direction.

### MKT-34504 What a receipt never changes

- **Parent / sub-features:** child of MKT-34500, children MKT-34504.1 (the limits), MKT-34504.2 (the buyer), MKT-34504.3 (limits)
- **What it does:** Keeps a receipt a record of one payment, and never a change to the purchase, the listing or the buyer's own licence.
- **Rules and edge cases:**
  - 1. A receipt never changes the amount the buyer paid, on the rule in MKT-34504.
  - 2. A receipt never changes the listing's own price, on the rule in MKT-25600.
  - 3. A receipt never changes the buyer's own licence, on the rule in MKT-26200.
  - 4. A receipt never changes the support period, on the rule in MKT-33300.
  - 5. A receipt never changes another buyer's own purchase, on the rule in MKT-34504.
  - 6. A receipt never changes what a search finds about the item, on the rule in MKT-28900.
  - 7. A receipt never changes the refund window, on the rule in MKT-32500.
- **Data:** none.
- **API and events:** none.
- **UI:** the purchase record; states: any receipt.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34500.
- **Acceptance:**
  - [ ] Amount kept.
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Support kept.
  - [ ] Refund window kept.
- **Test plan:** unit (no stored change), manual script (open a receipt and compare the purchase).
- **Sources:** our design.
- **Baseline:** no rule covers what a receipt never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
