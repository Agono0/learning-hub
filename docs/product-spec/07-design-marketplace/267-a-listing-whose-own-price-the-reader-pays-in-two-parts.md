# 07.267 Design marketplace: a listing whose own price the reader pays in two parts

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The price a reader sees before paying is MKT-6000, an item whose publisher sets a refund window is MKT-22600, and purchases live in `packages/db/src/repos/canvas.ts`.

### MKT-26700 A listing whose own price the reader pays in two parts

- **Parent / sub-features:** child of MKT-6000, children MKT-26700.1 (the two parts), MKT-26700.2 (the user), MKT-26700.3 (limits)
- **What it does:** Shows the whole price a reader pays in two parts and what each part buys, and never takes the second part without the first having gone through.
- **Rules and edge cases:**
  - 1. A price paid in two parts shows both figures before the first is taken, on the rule in MKT-6000.
  - 2. The app never takes the second part before the first goes through, on the rule in MKT-26704.
  - 3. A reader who pays the first part sees what the second part covers, on the rule in MKT-26700.
  - 4. The app never calls the first part the whole price, on the rule in MKT-26704.
  - 5. A reader who pays both parts sees one receipt with both figures, on the rule in MKT-26700.
  - 6. The app never adds a part the reader did not see, on the rule in MKT-26704.
  - 7. A reader who stops after the first part sees what they own so far, on the rule in MKT-26701.
- **Data:** the purchase's own parts.
- **API and events:** none.
- **UI:** the item page; states: two parts shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own parts.
- **Dependencies:** MKT-6000.
- **Acceptance:**
  - [ ] Both figures first.
  - [ ] Order respected.
  - [ ] Second part explained.
  - [ ] One receipt.
  - [ ] Nothing added unseen.
- **Test plan:** unit (two part path), manual script (pay an item priced in two parts and read the receipt).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a purchase's own parts at commit 37105ab and no rule covers paying a price in two parts.
- **Arabic and RTL:** Both figures read in the reader's own direction, and each keeps its own numbers in order.

### MKT-26701 A second part that fails

- **Parent / sub-features:** child of MKT-26700, children MKT-26701.1 (the failed part), MKT-26701.2 (the user), MKT-26701.3 (limits)
- **What it does:** Keeps what a reader got for the first part when the second fails, and never takes the item back from them.
- **Rules and edge cases:**
  - 1. A failed second part leaves the first part's own access in place, on the rule in MKT-26700.
  - 2. The app never removes what the first part bought, on the rule in MKT-26704.
  - 3. A reader whose second part fails sees the figure still owed and what it unlocks, on the rule in MKT-26701.
  - 4. The app never counts a failed second part as a refund request, on the rule in MKT-22600.
  - 5. A reader who pays the second part later sees the rest of the item unlock, on the rule in MKT-26701.
  - 6. The app never installs the second part's own files before it is paid, on the rule in MKT-26704.
  - 7. A reader who never pays the second part keeps the first part's own licence, on the rule in MKT-16200.
- **Data:** the purchase's own parts.
- **API and events:** none.
- **UI:** the item page; states: second part failed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own parts.
- **Dependencies:** MKT-26700.
- **Acceptance:**
  - [ ] First part kept.
  - [ ] Figure owed shown.
  - [ ] Nothing removed.
  - [ ] Later payment unlocks.
  - [ ] First licence kept.
- **Test plan:** unit (failed part path), manual script (pay the first part and fail the second).
- **Sources:** our design.
- **Baseline:** no rule covers a second part that fails at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26702 A first part paid and the item withdrawn

- **Parent / sub-features:** child of MKT-26700, children MKT-26702.1 (the withdrawal), MKT-26702.2 (the user), MKT-26702.3 (limits)
- **What it does:** Keeps a reader's own first part usable when the publisher withdraws the item before the second, and never asks for the rest.
- **Rules and edge cases:**
  - 1. A withdrawn item stops asking for its second part, on the rule in MKT-26700.
  - 2. The app never takes a second part for an item that was withdrawn, on the rule in MKT-26704.
  - 3. A reader who paid the first part keeps what it bought, on the rule in MKT-26702.
  - 4. The app never removes a paid part from a reader's own device, on the rule in MKT-26702.
  - 5. A reader who wants the rest of their money back goes through the publisher's own window, on the rule in MKT-22600.
  - 6. The app never tells the reader the item is gone when their own part still works, on the rule in MKT-26704.
  - 7. A reader whose item returns later sees the second part asked for again, on the rule in MKT-26700.
- **Data:** the purchase's own parts and the item's state.
- **API and events:** none.
- **UI:** the item page; states: withdrawn after the first part.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own parts.
- **Dependencies:** MKT-26700.
- **Acceptance:**
  - [ ] No second ask.
  - [ ] First part kept.
  - [ ] Refund window offered.
  - [ ] Nothing removed.
  - [ ] Second part back on return.
- **Test plan:** unit (withdrawal path), manual script (pay the first part, then withdraw the item).
- **Sources:** our design.
- **Baseline:** no rule covers a first part paid and the item withdrawn at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26703 Two parts in different currencies

- **Parent / sub-features:** child of MKT-26700, children MKT-26703.1 (the currencies), MKT-26703.2 (the user), MKT-26703.3 (limits)
- **What it does:** Shows each part of a price in the reader's own currency, and never converts one part into the other's figure.
- **Rules and edge cases:**
  - 1. Each part of a price is shown in the reader's own currency, on the rule in MKT-26700.
  - 2. The app never shows the two parts added into one converted figure, on the rule in MKT-26704.
  - 3. A reader who pays both parts sees each part's own figure on the receipt, on the rule in MKT-26703.
  - 4. The app never charges a part in a currency the reader did not see, on the rule in MKT-26704.
  - 5. A reader whose second part is priced in another currency sees the rate used for it, on the rule in MKT-26703.
  - 6. The app never changes the first part's own figure when the second is converted, on the rule in MKT-26703.
  - 7. A reader who pays the second part after a rate change sees the new rate before paying, on the rule in MKT-26700.
- **Data:** the purchase's own parts and their currencies.
- **API and events:** none.
- **UI:** the item page; states: two currencies.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own parts.
- **Dependencies:** MKT-26700.
- **Acceptance:**
  - [ ] Each part in the reader's currency.
  - [ ] No summed figure.
  - [ ] Both figures on the receipt.
  - [ ] Rate shown.
  - [ ] First figure kept.
- **Test plan:** unit (currency path), manual script (pay an item whose second part is priced in another currency).
- **Sources:** our design.
- **Baseline:** no rule covers two parts in different currencies at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26704 What paying in two parts never changes

- **Parent / sub-features:** child of MKT-26700, children MKT-26704.1 (the limits), MKT-26704.2 (the user), MKT-26704.3 (limits)
- **What it does:** Keeps a two part price a schedule of one purchase, and never a change to the item, the reader's own licence, or the publisher's own count.
- **Rules and edge cases:**
  - 1. Two parts never change the item's own price or its files, on the rule in MKT-6000.
  - 2. Two parts never change the licence a reader accepts for what they paid for, on the rule in MKT-16200.
  - 3. Two parts never change the item's own install count beyond one install, on the rule in MKT-13200.
  - 4. Two parts never change another reader's own purchase, on the rule in MKT-26700.
  - 5. Two parts never change the publisher's own sales figures beyond the figures paid, on the rule in MKT-26704.
  - 6. Two parts never change the reader's own saved items, on the rule in MKT-26702.
  - 7. Two parts never change what a search finds for the item, on the rule in MKT-26704.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any two part price.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the purchase's own parts.
- **Dependencies:** MKT-26700.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] One install counted.
  - [ ] Others' purchases kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the parts), manual script (pay in two parts and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what paying in two parts never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
