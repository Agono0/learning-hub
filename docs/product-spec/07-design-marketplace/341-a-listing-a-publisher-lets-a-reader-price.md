# 07.341 Design marketplace: a listing a publisher lets a reader price

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who changes a price is MKT-25600, a listing priced in instalments is MKT-33100, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34100 A listing a publisher lets a reader price

- **Parent / sub-features:** child of MKT-25600, children MKT-34100.1 (the open price), MKT-34100.2 (the publisher), MKT-34100.3 (limits)
- **What it does:** Lets a publisher offer a listing where the reader picks what to pay, and never lets a payment below the publisher's own floor through.
- **Rules and edge cases:**
  - 1. A publisher offers a listing with an open price and a floor, on the rule in MKT-25600.
  - 2. The app never takes a payment below the publisher's own floor, on the rule in MKT-34104.
  - 3. A publisher who sets it sees the floor in plain words, on the rule in MKT-34100.
  - 4. The app never changes the floor for a reader's own pick, on the rule in MKT-34100.
  - 5. A reader who picks sees the floor before they pay, on the rule in MKT-34102.
  - 6. The app never counts a pick as a discount, on the rule in MKT-34104.
  - 7. A publisher who closes it sees the last price stand for buyers, on the rule in MKT-34101.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the publisher's own page; states: open price set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Floor set.
  - [ ] Nothing below it.
  - [ ] Floor shown.
  - [ ] Pick kept.
  - [ ] Buyers keep their price.
- **Test plan:** unit (open price path), manual script (set a floor and try a payment below it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a price the reader picks.
- **Arabic and RTL:** The amount reads in the reader's own direction.

### MKT-34101 A reader who pays more than the floor

- **Parent / sub-features:** child of MKT-34100, children MKT-34101.1 (the larger payment), MKT-34101.2 (the reader), MKT-34101.3 (limits)
- **What it does:** Takes a larger payment and gives the same item, and never promises the reader anything more for it.
- **Rules and edge cases:**
  - 1. A reader pays more than the floor and gets the same item, on the rule in MKT-25600.
  - 2. The app never promises more for a larger payment, on the rule in MKT-34104.
  - 3. A reader who pays more sees one plain line that the item is the same, on the rule in MKT-34101.
  - 4. The app never changes the listing's own licence for a larger payment, on the rule in MKT-26200.
  - 5. A publisher who looks sees what each reader chose, on the rule in MKT-34100.
  - 6. The app never counts a larger payment as a licence upgrade, on the rule in MKT-34104.
  - 7. A reader who pays the floor sees the same item as any other, on the rule in MKT-34101.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the checkout; states: paid above the floor.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34100.
- **Acceptance:**
  - [ ] Same item.
  - [ ] Nothing promised extra.
  - [ ] Line shown.
  - [ ] Licence kept.
  - [ ] Floor payment same item.
- **Test plan:** unit (larger path), manual script (pay twice the floor).
- **Sources:** our design.
- **Baseline:** no rule covers a payment above the floor at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-34102 A reader who types a price in another currency

- **Parent / sub-features:** child of MKT-34100, children MKT-34102.1 (the currency), MKT-34102.2 (the reader), MKT-34102.3 (limits)
- **What it does:** Shows the reader what their own pick comes to in the currency they pay in, and never works the floor out at a rate it does not show.
- **Rules and edge cases:**
  - 1. A reader's pick shows in the currency they pay in, on the rule in MKT-31700.
  - 2. The app never works the floor out at a rate it does not show, on the rule in MKT-34104.
  - 3. A reader who types a price sees the amount they will be charged, on the rule in MKT-34102.
  - 4. The app never changes the publisher's own floor currency, on the rule in MKT-34102.
  - 5. A reader who pays sees the same amount on their own record, on the rule in MKT-34100.
  - 6. The app never counts a converted pick as a different listing, on the rule in MKT-34104.
  - 7. A reader whose pick falls below the floor after conversion sees one plain line and no charge, on the rule in MKT-34102.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the checkout; states: price in the reader's currency.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34100.
- **Acceptance:**
  - [ ] Currency shown.
  - [ ] Rate shown.
  - [ ] Charge amount shown.
  - [ ] Floor currency kept.
  - [ ] Below floor refused.
- **Test plan:** unit (currency path), manual script (pick a price in another currency).
- **Sources:** our design.
- **Baseline:** no rule covers a pick typed in another currency at commit 37105ab.
- **Arabic and RTL:** The amount and its currency read in the reader's own direction.

### MKT-34103 A publisher who stops taking open prices

- **Parent / sub-features:** child of MKT-34100, children MKT-34103.1 (the change), MKT-34103.2 (the publisher), MKT-34103.3 (limits)
- **What it does:** Lets a publisher set a fixed price again, and never changes what earlier buyers already paid.
- **Rules and edge cases:**
  - 1. A publisher sets a fixed price again, on the rule in MKT-25600.
  - 2. The app never changes what earlier buyers already paid, on the rule in MKT-34104.
  - 3. A publisher who changes it sees the new price in plain words, on the rule in MKT-34103.
  - 4. The app never changes the earlier buyers' own licence, on the rule in MKT-26200.
  - 5. A reader who looks after sees the fixed price, on the rule in MKT-34100.
  - 6. The app never counts the change as a new listing, on the rule in MKT-34104.
  - 7. A publisher who changes back sees the floor as before, on the rule in MKT-34103.
- **Data:** the listing's own price.
- **API and events:** none.
- **UI:** the publisher's own page; states: fixed price again.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34100.
- **Acceptance:**
  - [ ] Fixed price set.
  - [ ] Earlier payments kept.
  - [ ] New price shown.
  - [ ] Licences kept.
  - [ ] Change back works.
- **Test plan:** unit (fixed path), manual script (change to a fixed price after two open price sales).
- **Sources:** our design.
- **Baseline:** no rule covers stopping open prices at commit 37105ab.
- **Arabic and RTL:** The price reads in the reader's own direction.

### MKT-34104 What an open price never changes

- **Parent / sub-features:** child of MKT-34100, children MKT-34104.1 (the limits), MKT-34104.2 (the reader), MKT-34104.3 (limits)
- **What it does:** Keeps an open price a way to pay, and never a change to the item, its licence or a buyer's own record.
- **Rules and edge cases:**
  - 1. An open price never changes the item's own files, on the rule in MKT-34104.
  - 2. An open price never changes the listing's own licence, on the rule in MKT-26200.
  - 3. An open price never changes the support period, on the rule in MKT-33300.
  - 4. An open price never changes a buyer's own record of what they paid, on the rule in MKT-34104.
  - 5. An open price never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. An open price never changes the refund window, on the rule in MKT-32500.
  - 7. An open price never changes another listing's own price, on the rule in MKT-34104.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any open price.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34100.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Support kept.
  - [ ] Paid amounts kept.
  - [ ] Other listings kept.
- **Test plan:** unit (no stored change), manual script (buy at two prices and compare the items).
- **Sources:** our design.
- **Baseline:** no rule covers what an open price never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
