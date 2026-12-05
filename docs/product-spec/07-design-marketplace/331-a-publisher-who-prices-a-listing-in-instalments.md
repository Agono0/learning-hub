# 07.331 Design marketplace: a publisher who prices a listing in instalments

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own price is MKT-25600, a reader who gets two receipts for one purchase is MKT-29300, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33100 A publisher who prices a listing in instalments

- **Parent / sub-features:** child of MKT-25600, children MKT-33100.1 (the instalments), MKT-33100.2 (the publisher), MKT-33100.3 (limits)
- **What it does:** Splits a listing's own price into instalments a reader pays over time, and never takes the whole price at once.
- **Rules and edge cases:**
  - 1. A publisher splits a price into instalments, on the rule in MKT-25600.
  - 2. The app never takes the whole price at once when instalments are on, on the rule in MKT-33104.
  - 3. A publisher who sets them sees each instalment's own amount and date, on the rule in MKT-33100.
  - 4. The app never changes the total a publisher set for instalments, on the rule in MKT-33100.
  - 5. A reader sees the instalments before they pay the first, on the rule in MKT-33102.
  - 6. The app never counts instalments as several purchases, on the rule in MKT-33104.
  - 7. A publisher who turns them off sees the whole price offered again, on the rule in MKT-33101.
- **Data:** the listing's own instalments.
- **API and events:** none.
- **UI:** the publisher's own page; states: instalments set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-25600.
- **Acceptance:**
  - [ ] Instalments set.
  - [ ] Nothing taken whole.
  - [ ] Amounts and dates shown.
  - [ ] Total kept.
  - [ ] Turning off works.
- **Test plan:** unit (instalment path), manual script (set three instalments and buy the item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers instalments.
- **Arabic and RTL:** The amounts read in the reader's own direction.

### MKT-33101 An instalment that fails

- **Parent / sub-features:** child of MKT-33100, children MKT-33101.1 (the failure), MKT-33101.2 (the buyer), MKT-33101.3 (limits)
- **What it does:** Says plainly when an instalment does not go through and keeps the buyer's own access while they sort it out.
- **Rules and edge cases:**
  - 1. An instalment that fails says so in one plain line, on the rule in MKT-25600.
  - 2. The app never takes a buyer's own copy away on the first failure, on the rule in MKT-33104.
  - 3. A buyer who sees the line sees what they still owe and when, on the rule in MKT-33101.
  - 4. The app never adds a fee a publisher did not set, on the rule in MKT-33101.
  - 5. A publisher who looks sees which instalments came through, on the rule in MKT-33100.
  - 6. The app never counts a failed instalment as a refund, on the rule in MKT-33104.
  - 7. A buyer who pays it later sees their own copy kept, on the rule in MKT-33101.
- **Data:** the listing's own instalments.
- **API and events:** none.
- **UI:** the buyer's own page; states: instalment failed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Access kept.
  - [ ] Amount and date shown.
  - [ ] No fee added.
  - [ ] Late payment works.
- **Test plan:** unit (failure path), manual script (fail one instalment and pay it a day later).
- **Sources:** our design.
- **Baseline:** no rule covers an instalment that fails at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-33102 A buyer who pays the rest early

- **Parent / sub-features:** child of MKT-33100, children MKT-33102.1 (the early payment), MKT-33102.2 (the buyer), MKT-33102.3 (limits)
- **What it does:** Lets a buyer pay the rest of the instalments early, and never charges more than what is left.
- **Rules and edge cases:**
  - 1. A buyer pays the rest of what they owe early, on the rule in MKT-25600.
  - 2. The app never charges more than what is left, on the rule in MKT-33104.
  - 3. A buyer who pays early sees one plain line with the amount and the end, on the rule in MKT-33102.
  - 4. The app never charges an instalment already paid, on the rule in MKT-33102.
  - 5. A publisher who looks sees the sale settled, on the rule in MKT-33100.
  - 6. The app never counts an early payment as a new purchase, on the rule in MKT-33104.
  - 7. A buyer who pays early sees no more dates, on the rule in MKT-33102.
- **Data:** the listing's own instalments.
- **API and events:** none.
- **UI:** the buyer's own page; states: paid early.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33100.
- **Acceptance:**
  - [ ] Early payment works.
  - [ ] Never more than left.
  - [ ] Amount shown.
  - [ ] Nothing charged twice.
  - [ ] No dates left.
- **Test plan:** unit (early path), manual script (pay the rest after one instalment).
- **Sources:** our design.
- **Baseline:** no rule covers paying the rest of the instalments early at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-33103 Instalments on a listing a buyer already owns

- **Parent / sub-features:** child of MKT-33100, children MKT-33103.1 (the owned item), MKT-33103.2 (the buyer), MKT-33103.3 (limits)
- **What it does:** Says plainly when a publisher turns on instalments for an item a buyer already paid for, and never puts them into a plan.
- **Rules and edge cases:**
  - 1. A buyer who already paid sees one plain line when instalments start, on the rule in MKT-25600.
  - 2. The app never puts a buyer who already paid into a plan, on the rule in MKT-33104.
  - 3. A buyer who sees the line sees the price they paid kept, on the rule in MKT-33103.
  - 4. The app never changes a past purchase for a new plan, on the rule in MKT-33103.
  - 5. A publisher who turns them on sees no past buyer's own details, on the rule in MKT-33100.
  - 6. The app never counts a past buyer as in a plan, on the rule in MKT-33104.
  - 7. A new buyer sees the instalments offered, on the rule in MKT-33103.
- **Data:** the listing's own instalments.
- **API and events:** none.
- **UI:** the listing; states: instalments started.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing enrolled.
  - [ ] Past price kept.
  - [ ] Past purchase kept.
  - [ ] New buyers see them.
- **Test plan:** unit (owned item path), manual script (turn on instalments after a sale).
- **Sources:** our design.
- **Baseline:** no rule covers instalments on an item a buyer already owns at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-33104 What instalments never change

- **Parent / sub-features:** child of MKT-33100, children MKT-33104.1 (the limits), MKT-33104.2 (the buyer), MKT-33104.3 (limits)
- **What it does:** Keeps instalments a way to pay one price over time, and never a change to the total, the licence or a buyer's own record.
- **Rules and edge cases:**
  - 1. Instalments never change the total a publisher set, on the rule in MKT-33104.
  - 2. Instalments never change the listing's own licence, on the rule in MKT-27800.
  - 3. Instalments never change a receipt a buyer already has, on the rule in MKT-29300.
  - 4. Instalments never change a buyer's own refund window, on the rule in MKT-22600.
  - 5. Instalments never change what a search finds about the item, on the rule in MKT-28900.
  - 6. Instalments never change another publisher's own listing, on the rule in MKT-33104.
  - 7. Instalments never change what the marketplace stores about a buyer, on the rule in MKT-33104.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any instalments.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33100.
- **Acceptance:**
  - [ ] Total kept.
  - [ ] Licence kept.
  - [ ] Receipts kept.
  - [ ] Refund window kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (buy in instalments and compare the total).
- **Sources:** our design.
- **Baseline:** no rule covers what instalments never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
