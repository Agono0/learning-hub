# 07.373 Design marketplace: a listing a team buys only when enough join

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a publisher offers to a team is MKT-34200, two listings a publisher bundles are MKT-34400, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37300 A listing a team buys only when enough join

- **Parent / sub-features:** child of MKT-34200, children MKT-37300.1 (the number), MKT-37300.2 (the publisher), MKT-37300.3 (limits)
- **What it does:** Holds a team's own buy until enough people join, and never charges anyone before the number is met.
- **Rules and edge cases:**
  - 1. A team's buy waits for enough people, on the rule in MKT-34200.
  - 2. The app never charges anyone before the number is met, on the rule in MKT-37304.
  - 3. A publisher who sets it sees the number in plain words, on the rule in MKT-37300.
  - 4. The app never changes the listing's own price for the number, on the rule in MKT-25600.
  - 5. A buyer who joins sees how many are still needed, on the rule in MKT-37302.
  - 6. The app never counts a held buy as a sale, on the rule in MKT-37304.
  - 7. A publisher who lowers the number sees the buy go through at once, on the rule in MKT-37301.
- **Data:** the team's own buy.
- **API and events:** none.
- **UI:** the listing; states: waiting for more.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34200.
- **Acceptance:**
  - [ ] Waits.
  - [ ] Nobody charged early.
  - [ ] Number named.
  - [ ] Price kept.
  - [ ] Lowering works.
- **Test plan:** unit (number path), manual script (set a team buy of five and join with two).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a team buy that waits for enough people.
- **Arabic and RTL:** The number reads in the reader's own number format.

### MKT-37301 A number that is never met

- **Parent / sub-features:** child of MKT-37300, children MKT-37301.1 (the miss), MKT-37301.2 (the buyer), MKT-37301.3 (limits)
- **What it does:** Ends a held buy that never reached its number, and never charges a buyer who waited for nothing.
- **Rules and edge cases:**
  - 1. A held buy that never reaches its number ends, on the rule in MKT-34200.
  - 2. The app never charges a buyer who waited for a buy that failed, on the rule in MKT-37304.
  - 3. A buyer who waited sees the end named with its day, on the rule in MKT-37301.
  - 4. The app never changes the listing's own price for the miss, on the rule in MKT-37301.
  - 5. A buyer who looks sees nothing owed, on the rule in MKT-37300.
  - 6. The app never counts the miss as a fault in the buyer, on the rule in MKT-37304.
  - 7. A buyer who wants it anyway sees a plain way to buy alone, on the rule in MKT-37301.
- **Data:** the team's own buy.
- **API and events:** none.
- **UI:** the listing; states: buy ended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37300.
- **Acceptance:**
  - [ ] Ends.
  - [ ] Nothing charged.
  - [ ] Day shown.
  - [ ] Nothing owed.
  - [ ] Buying alone offered.
- **Test plan:** unit (miss path), manual script (let a team buy run out with two of five).
- **Sources:** our design.
- **Baseline:** no rule covers a number that is never met at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37302 A buyer who leaves a held buy

- **Parent / sub-features:** child of MKT-37300, children MKT-37302.1 (the leave), MKT-37302.2 (the buyer), MKT-37302.3 (limits)
- **What it does:** Lets a buyer leave a held buy before the number is met, and never takes a part of their money for leaving.
- **Rules and edge cases:**
  - 1. A buyer leaves a held buy before the number is met, on the rule in MKT-34200.
  - 2. The app never takes part of a buyer's money for leaving, on the rule in MKT-37304.
  - 3. A buyer who leaves sees the count go down by one, on the rule in MKT-37302.
  - 4. The app never changes the other buyers' own holds, on the rule in MKT-37302.
  - 5. A buyer who looks sees the new count, on the rule in MKT-37300.
  - 6. The app never counts the leave as a refund, on the rule in MKT-37304.
  - 7. A buyer who joins again sees a fresh hold, on the rule in MKT-37302.
- **Data:** the team's own buy.
- **API and events:** none.
- **UI:** the listing; states: left.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37300.
- **Acceptance:**
  - [ ] Leave works.
  - [ ] Nothing charged.
  - [ ] Count drops.
  - [ ] Others kept.
  - [ ] Rejoining works.
- **Test plan:** unit (leave path), manual script (join a held buy and leave it).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer leaving a held buy at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37303 A number met while a buyer is asleep

- **Parent / sub-features:** child of MKT-37300, children MKT-37303.1 (the charge), MKT-37303.2 (the buyer), MKT-37303.3 (limits)
- **What it does:** Charges every held buyer when the number is met, and never charges one whose own hold ran out earlier.
- **Rules and edge cases:**
  - 1. The number being met charges every held buyer, on the rule in MKT-34200.
  - 2. The app never charges a buyer whose own hold ran out, on the rule in MKT-37304.
  - 3. A buyer who wakes sees the charge and its amount, on the rule in MKT-37303.
  - 4. The app never changes the amount named when they joined, on the rule in MKT-37303.
  - 5. A buyer who looks sees the files in their library, on the rule in MKT-31000.
  - 6. The app never counts the charge as a new buy for the team, on the rule in MKT-37304.
  - 7. A buyer who joined late sees the same amount as the first, on the rule in MKT-37303.
- **Data:** the team's own buy.
- **API and events:** none.
- **UI:** the library; states: charged.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37300.
- **Acceptance:**
  - [ ] Everyone held is charged.
  - [ ] Nothing for lapsed holds.
  - [ ] Amount shown.
  - [ ] Files appear.
  - [ ] Late joiners same.
- **Test plan:** unit (charge path), manual script (meet the number and check each buyer's record).
- **Sources:** our design.
- **Baseline:** no rule covers the number being met at commit 37105ab.
- **Arabic and RTL:** The amount reads in the buyer's own number format.

### MKT-37304 What a held buy never changes

- **Parent / sub-features:** child of MKT-37300, children MKT-37304.1 (the limits), MKT-37304.2 (the buyer), MKT-37304.3 (limits)
- **What it does:** Keeps a held buy a wait for a number, and never a change to the listing, its price or a buyer's own money before the number.
- **Rules and edge cases:**
  - 1. A held buy never changes the listing's own price, on the rule in MKT-25600.
  - 2. A held buy never changes the listing's own licence, on the rule in MKT-26200.
  - 3. A held buy never takes a buyer's own money before the number, on the rule in MKT-37304.
  - 4. A held buy never changes another buyer's own hold, on the rule in MKT-37304.
  - 5. A held buy never changes the publisher's own buyer count, on the rule in MKT-37304.
  - 6. A held buy never changes the support period, on the rule in MKT-33300.
  - 7. A held buy never changes a bundle's own price, on the rule in MKT-34400.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any held buy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37300.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] No early charge.
  - [ ] Other holds kept.
  - [ ] Buyer count kept.
- **Test plan:** unit (no stored change), manual script (join a held buy and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a held buy never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
