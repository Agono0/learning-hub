# 07.376 Design marketplace: a reader who pays in another currency

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own price is MKT-25600, a reader who needs a receipt is MKT-34500, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37600 A reader who pays in another currency

- **Parent / sub-features:** child of MKT-25600, children MKT-37600.1 (the currency), MKT-37600.2 (the reader), MKT-37600.3 (limits)
- **What it does:** Shows a reader the amount in their own currency before they pay, and never charges a converted amount they did not see.
- **Rules and edge cases:**
  - 1. A reader sees the amount in their own currency, on the rule in MKT-25600.
  - 2. The app never charges a converted amount the reader did not see, on the rule in MKT-37604.
  - 3. A reader who looks sees both amounts named, on the rule in MKT-37600.
  - 4. The app never changes the listing's own price for the currency, on the rule in MKT-37600.
  - 5. A reader who pays sees the amount they agreed, on the rule in MKT-37602.
  - 6. The app never counts the conversion as a price change, on the rule in MKT-37604.
  - 7. A reader who looks later sees the same converted amount kept on their record, on the rule in MKT-37601.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the basket; states: own currency.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Own currency shown.
  - [ ] Nothing charged unseen.
  - [ ] Both amounts named.
  - [ ] Price kept.
  - [ ] Record keeps it.
- **Test plan:** unit (currency path), manual script (buy from a reader in another country).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers paying in another currency.
- **Arabic and RTL:** Amounts read in the reader's own number format.

### MKT-37601 A conversion that moves between basket and payment

- **Parent / sub-features:** child of MKT-37600, children MKT-37601.1 (the move), MKT-37601.2 (the reader), MKT-37601.3 (limits)
- **What it does:** Says plainly when a converted amount moves before a reader pays, and never charges the higher one without a word.
- **Rules and edge cases:**
  - 1. A moved amount says so plainly before paying, on the rule in MKT-25600.
  - 2. The app never charges the higher amount without a word, on the rule in MKT-37604.
  - 3. A reader who sees it can pay or leave, on the rule in MKT-37601.
  - 4. The app never changes the listing's own price for the move, on the rule in MKT-37601.
  - 5. A reader who leaves sees nothing charged, on the rule in MKT-37600.
  - 6. The app never counts the move as a new price, on the rule in MKT-37604.
  - 7. A reader who pays sees the amount they saw last, on the rule in MKT-37601.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the basket; states: amount moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37600.
- **Acceptance:**
  - [ ] Move named.
  - [ ] Nothing charged silently.
  - [ ] Pay or leave.
  - [ ] Price kept.
  - [ ] Amount held.
- **Test plan:** unit (move path), manual script (leave a basket open across a rate change).
- **Sources:** our design.
- **Baseline:** no rule covers a conversion that moves before payment at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37602 A receipt in the currency the reader paid

- **Parent / sub-features:** child of MKT-37600, children MKT-37602.1 (the receipt), MKT-37602.2 (the reader), MKT-37602.3 (limits)
- **What it does:** Gives a receipt in the currency the reader paid, and never shows only the publisher's own.
- **Rules and edge cases:**
  - 1. A receipt shows the currency the reader paid, on the rule in MKT-34500.
  - 2. The app never shows only the publisher's own currency, on the rule in MKT-37604.
  - 3. A reader who looks sees both amounts on the receipt, on the rule in MKT-37602.
  - 4. The app never changes the amount the reader paid, on the rule in MKT-37602.
  - 5. A reader who keeps it sees it in their library, on the rule in MKT-31000.
  - 6. The app never counts the receipt as a new purchase, on the rule in MKT-37604.
  - 7. A reader who needs it for an expense sees the day and amount, on the rule in MKT-37602.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the library; states: receipt.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37600.
- **Acceptance:**
  - [ ] Paid currency shown.
  - [ ] Not only theirs.
  - [ ] Both amounts.
  - [ ] Paid amount kept.
  - [ ] Day shown.
- **Test plan:** unit (receipt path), manual script (open a receipt from another country).
- **Sources:** our design.
- **Baseline:** no rule covers a receipt in the reader's own currency at commit 37105ab.
- **Arabic and RTL:** The receipt reads in the reader's own direction.

### MKT-37603 A currency the reader's own bank refuses

- **Parent / sub-features:** child of MKT-37600, children MKT-37603.1 (the refusal), MKT-37603.2 (the reader), MKT-37603.3 (limits)
- **What it does:** Says plainly when a reader's own bank refuses the currency, and never leaves them retrying a payment that cannot work.
- **Rules and edge cases:**
  - 1. A refused currency says so plainly, on the rule in MKT-25600.
  - 2. The app never leaves a reader retrying a payment that cannot work, on the rule in MKT-37604.
  - 3. A reader who sees it gets another way to pay offered, on the rule in MKT-37603.
  - 4. The app never changes the listing's own price for the refusal, on the rule in MKT-37603.
  - 5. A reader who looks sees nothing charged, on the rule in MKT-37600.
  - 6. The app never counts the refusal as a fault in the reader, on the rule in MKT-37604.
  - 7. A reader who pays another way sees the same item in their library, on the rule in MKT-37603.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the basket; states: currency refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37600.
- **Acceptance:**
  - [ ] Refusal plain.
  - [ ] No pointless retries.
  - [ ] Another way offered.
  - [ ] Nothing charged.
  - [ ] Item arrives.
- **Test plan:** unit (refusal path), manual script (pay with a card that refuses the currency).
- **Sources:** our design.
- **Baseline:** no rule covers a currency a reader's own bank refuses at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-37604 What a currency never changes

- **Parent / sub-features:** child of MKT-37600, children MKT-37604.1 (the limits), MKT-37604.2 (the reader), MKT-37604.3 (limits)
- **What it does:** Keeps a currency a way an amount is shown, and never a change to the listing's own price, its licence or what a buyer gets.
- **Rules and edge cases:**
  - 1. A currency never changes the listing's own price, on the rule in MKT-25600.
  - 2. A currency never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A currency never changes what a buyer gets, on the rule in MKT-37604.
  - 4. A currency never changes another buyer's own record, on the rule in MKT-37604.
  - 5. A currency never changes the publisher's own earnings record, on the rule in MKT-37604.
  - 6. A currency never changes the support period, on the rule in MKT-33300.
  - 7. A currency never changes the listing's own reviews, on the rule in MKT-37604.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any currency.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37600.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Buyer files kept.
  - [ ] Other records kept.
  - [ ] Support kept.
- **Test plan:** unit (no stored change), manual script (buy in another currency and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a currency never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
