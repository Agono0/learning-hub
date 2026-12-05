# 07.338 Design marketplace: a listing sold in a limited run

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who changes a listing is MKT-26000, a listing's own price is MKT-25600, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33800 A listing sold in a limited run

- **Parent / sub-features:** child of MKT-26000, children MKT-33800.1 (the run), MKT-33800.2 (the publisher), MKT-33800.3 (limits)
- **What it does:** Sells a listing to a set number of buyers and then stops, and never sells one more than the run.
- **Rules and edge cases:**
  - 1. A publisher sells a listing to a set number of buyers, on the rule in MKT-26000.
  - 2. The app never sells one more than the run, on the rule in MKT-33804.
  - 3. A publisher who sets it sees how many are left in plain words, on the rule in MKT-33800.
  - 4. The app never changes the run's own number after a sale, on the rule in MKT-33800.
  - 5. A reader sees how many are left before they pay, on the rule in MKT-33802.
  - 6. The app never counts a held cart as a sold copy, on the rule in MKT-33804.
  - 7. A publisher who ends the run early sees buyers keep their copies, on the rule in MKT-33801.
- **Data:** the listing's own run.
- **API and events:** none.
- **UI:** the publisher's own page; states: run set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26000.
- **Acceptance:**
  - [ ] Run set.
  - [ ] Never over.
  - [ ] Left shown.
  - [ ] Number kept.
  - [ ] Buyers keep copies.
- **Test plan:** unit (run path), manual script (set a run of three and buy four times).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a limited run.
- **Arabic and RTL:** The count reads in the reader's own direction.

### MKT-33801 A reader who pays as the run ends

- **Parent / sub-features:** child of MKT-33800, children MKT-33801.1 (the last copy), MKT-33801.2 (the reader), MKT-33801.3 (limits)
- **What it does:** Gives the last copy to the reader whose payment went through first, and never charges a reader who missed it.
- **Rules and edge cases:**
  - 1. The last copy goes to the payment that went through first, on the rule in MKT-26000.
  - 2. The app never charges a reader who missed the run, on the rule in MKT-33804.
  - 3. A reader who missed it sees one plain line and no charge, on the rule in MKT-33801.
  - 4. The app never keeps a reader's own money for a copy they did not get, on the rule in MKT-33801.
  - 5. A publisher who looks sees the sale that took the last copy, on the rule in MKT-33800.
  - 6. The app never counts a missed payment as a sale, on the rule in MKT-33804.
  - 7. A reader who missed it sees the listing as sold out, on the rule in MKT-33801.
- **Data:** the listing's own run.
- **API and events:** none.
- **UI:** the checkout; states: run ended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33800.
- **Acceptance:**
  - [ ] First payment wins.
  - [ ] Nothing charged.
  - [ ] Line shown.
  - [ ] No money kept.
  - [ ] Sold out shown.
- **Test plan:** unit (last copy path), manual script (two payments for the last copy at once).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who pays as the run ends at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-33802 A run a publisher extends

- **Parent / sub-features:** child of MKT-33800, children MKT-33802.1 (the extension), MKT-33802.2 (the publisher), MKT-33802.3 (limits)
- **What it does:** Lets a publisher add copies to a run, and says plainly to buyers that their own copy is not one of a smaller number after all.
- **Rules and edge cases:**
  - 1. A publisher adds copies to a run, on the rule in MKT-26000.
  - 2. The app never takes a buyer's own copy away for an extension, on the rule in MKT-33804.
  - 3. A publisher who extends it sees the new number in plain words, on the rule in MKT-33802.
  - 4. The app never hides an extension from buyers, on the rule in MKT-33802.
  - 5. A buyer who bought early sees one plain line that the run grew, on the rule in MKT-33800.
  - 6. The app never counts an extension as a new listing, on the rule in MKT-33804.
  - 7. A reader who buys after sees the new number, on the rule in MKT-33802.
- **Data:** the listing's own run.
- **API and events:** none.
- **UI:** the publisher's own page; states: run extended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33800.
- **Acceptance:**
  - [ ] Extension works.
  - [ ] Copies kept.
  - [ ] New number shown.
  - [ ] Buyers told.
  - [ ] New buyers see it.
- **Test plan:** unit (extension path), manual script (extend a run after a sale).
- **Sources:** our design.
- **Baseline:** no rule covers a run a publisher extends at commit 37105ab.
- **Arabic and RTL:** The number reads in the buyer's own direction.

### MKT-33803 A run with no copies left and a reader who asks

- **Parent / sub-features:** child of MKT-33800, children MKT-33803.1 (the ask), MKT-33803.2 (the reader), MKT-33803.3 (limits)
- **What it does:** Lets a reader ask the publisher for another copy, and never promises them one.
- **Rules and edge cases:**
  - 1. A reader asks a publisher for another copy, on the rule in MKT-26000.
  - 2. The app never promises a reader another copy, on the rule in MKT-33804.
  - 3. A reader who asks sees one plain line that the publisher decides, on the rule in MKT-33803.
  - 4. The app never changes the run's own number for an ask, on the rule in MKT-33803.
  - 5. A publisher who sees the ask sees how many asked, not who, on the rule in MKT-33800.
  - 6. The app never counts an ask as a sale, on the rule in MKT-33804.
  - 7. A reader who asks twice sees one ask kept, on the rule in MKT-33803.
- **Data:** the listing's own run.
- **API and events:** none.
- **UI:** the listing; states: asked for a copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33800.
- **Acceptance:**
  - [ ] Ask works.
  - [ ] Nothing promised.
  - [ ] Who decides stated.
  - [ ] Number kept.
  - [ ] Count only to the publisher.
- **Test plan:** unit (ask path), manual script (ask for a copy on a sold out listing).
- **Sources:** our design.
- **Baseline:** no rule covers an ask for another copy at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-33804 What a limited run never changes

- **Parent / sub-features:** child of MKT-33800, children MKT-33804.1 (the limits), MKT-33804.2 (the reader), MKT-33804.3 (limits)
- **What it does:** Keeps a run a number of copies, and never a change to a price, a licence or a buyer's own record.
- **Rules and edge cases:**
  - 1. A run never changes a listing's own price, on the rule in MKT-25600.
  - 2. A run never changes the listing's own licence, on the rule in MKT-27800.
  - 3. A run never changes a buyer's own copy, on the rule in MKT-33804.
  - 4. A run never changes a buyer's own record of the purchase, on the rule in MKT-33804.
  - 5. A run never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A run never changes another publisher's own listing, on the rule in MKT-33804.
  - 7. A run never changes what the marketplace stores about a reader, on the rule in MKT-33804.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any run.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33800.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Copies kept.
  - [ ] Purchase records kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (sell out a run and compare a buyer's copy).
- **Sources:** our design.
- **Baseline:** no rule covers what a limited run never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
