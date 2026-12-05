# 07.329 Design marketplace: a licence the buyer upgrades later

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own licence is MKT-27800, a listing's own price is MKT-25600, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32900 A licence the buyer upgrades later

- **Parent / sub-features:** child of MKT-27800, children MKT-32900.1 (the upgrade), MKT-32900.2 (the buyer), MKT-32900.3 (limits)
- **What it does:** Lets a buyer move from one licence of the same item to a wider one, and never charges them the whole price again.
- **Rules and edge cases:**
  - 1. A buyer upgrades from one licence to a wider one of the same item, on the rule in MKT-27800.
  - 2. The app never charges the whole price again for an upgrade, on the rule in MKT-32904.
  - 3. A buyer who upgrades sees what they pay and what changes in plain words, on the rule in MKT-32900.
  - 4. The app never changes the licence a buyer already holds until they pay, on the rule in MKT-32900.
  - 5. A buyer who pays sees the wider licence on their own copy, on the rule in MKT-32902.
  - 6. The app never counts an upgrade as a new purchase of the item, on the rule in MKT-32904.
  - 7. A buyer who upgrades twice sees the wider of the two kept, on the rule in MKT-32901.
- **Data:** the buyer's own licence.
- **API and events:** none.
- **UI:** the buyer's own library; states: upgrade offered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-27800.
- **Acceptance:**
  - [ ] Upgrade offered.
  - [ ] No double charge.
  - [ ] What changes shown.
  - [ ] Old licence until paid.
  - [ ] Wider licence after.
- **Test plan:** unit (upgrade path), manual script (upgrade a licence and check the paid amount).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers upgrading a licence.
- **Arabic and RTL:** The licence terms read in the buyer's own direction.

### MKT-32901 An upgrade the publisher withdraws

- **Parent / sub-features:** child of MKT-32900, children MKT-32901.1 (the withdrawal), MKT-32901.2 (the buyer), MKT-32901.3 (limits)
- **What it does:** Stops offering an upgrade and keeps every licence already upgraded, and never takes a wider licence back.
- **Rules and edge cases:**
  - 1. A publisher stops offering an upgrade, on the rule in MKT-27800.
  - 2. The app never takes a wider licence back from a buyer, on the rule in MKT-32904.
  - 3. A buyer who looks sees no upgrade offered and their own licence named, on the rule in MKT-32901.
  - 4. The app never changes a buyer's own paid upgrade for a withdrawal, on the rule in MKT-32901.
  - 5. A publisher who withdraws sees how many buyers upgraded, on the rule in MKT-32900.
  - 6. The app never counts a withdrawal as a refund, on the rule in MKT-32904.
  - 7. A publisher who offers it again sees new upgrades only, on the rule in MKT-32901.
- **Data:** the buyer's own licence.
- **API and events:** none.
- **UI:** the buyer's own library; states: no upgrade offered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32900.
- **Acceptance:**
  - [ ] Offer gone.
  - [ ] Wider licences kept.
  - [ ] Own licence named.
  - [ ] Paid upgrades kept.
  - [ ] Re-offer is new only.
- **Test plan:** unit (withdrawal path), manual script (withdraw an upgrade after one buyer paid).
- **Sources:** our design.
- **Baseline:** no rule covers an upgrade the publisher withdraws at commit 37105ab.
- **Arabic and RTL:** Direction follows the buyer's own text.

### MKT-32902 A buyer who upgrades a licence they got as a gift

- **Parent / sub-features:** child of MKT-32900, children MKT-32902.1 (the gift), MKT-32902.2 (the buyer), MKT-32902.3 (limits)
- **What it does:** Lets a buyer upgrade a licence someone else paid for, and never charges the person who gave it.
- **Rules and edge cases:**
  - 1. A buyer upgrades a licence another person paid for, on the rule in MKT-27800.
  - 2. The app never charges the person who gave the licence, on the rule in MKT-32904.
  - 3. A buyer who upgrades sees who paid for the licence they hold, on the rule in MKT-32902.
  - 4. The app never shows the person who gave it what the buyer did next, on the rule in MKT-32902.
  - 5. A buyer who pays sees the wider licence on their own copy, on the rule in MKT-32900.
  - 6. The app never counts an upgrade as a second gift, on the rule in MKT-32904.
  - 7. A buyer who was given a wider licence sees no upgrade offered, on the rule in MKT-32902.
- **Data:** the buyer's own licence.
- **API and events:** none.
- **UI:** the buyer's own library; states: gifted licence.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32900.
- **Acceptance:**
  - [ ] Gifted licence upgradable.
  - [ ] Giver not charged.
  - [ ] Giver shown.
  - [ ] No report to the giver.
  - [ ] Wider gift needs no upgrade.
- **Test plan:** unit (gift path), manual script (upgrade a gifted licence).
- **Sources:** our design.
- **Baseline:** no rule covers upgrading a gifted licence at commit 37105ab.
- **Arabic and RTL:** Direction follows the buyer's own text.

### MKT-32903 An upgrade to a licence the item no longer offers

- **Parent / sub-features:** child of MKT-32900, children MKT-32903.1 (the gone licence), MKT-32903.2 (the buyer), MKT-32903.3 (limits)
- **What it does:** Says plainly when the wider licence is no longer offered, and never upgrades a buyer onto terms the publisher has dropped.
- **Rules and edge cases:**
  - 1. An upgrade to a dropped licence says so in one plain line, on the rule in MKT-27800.
  - 2. The app never upgrades a buyer onto dropped terms, on the rule in MKT-32904.
  - 3. A buyer who sees the line sees which licences the item offers now, on the rule in MKT-32903.
  - 4. The app never changes the buyer's own current licence for a refusal, on the rule in MKT-32903.
  - 5. A publisher who dropped it sees no buyer's own name, on the rule in MKT-32900.
  - 6. The app never counts a refused upgrade as a lost sale, on the rule in MKT-32904.
  - 7. A buyer who picks a licence the item offers sees the upgrade go, on the rule in MKT-32903.
- **Data:** the buyer's own licence.
- **API and events:** none.
- **UI:** the buyer's own library; states: licence dropped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing upgraded onto dropped terms.
  - [ ] Current licences listed.
  - [ ] Own licence kept.
  - [ ] Available upgrade works.
- **Test plan:** unit (dropped path), manual script (try to upgrade to a licence the publisher dropped).
- **Sources:** our design.
- **Baseline:** no rule covers an upgrade to a licence the item no longer offers at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-32904 What an upgrade never changes

- **Parent / sub-features:** child of MKT-32900, children MKT-32904.1 (the limits), MKT-32904.2 (the buyer), MKT-32904.3 (limits)
- **What it does:** Keeps an upgrade a wider licence for the same item, and never a change to the price paid, the item or another buyer's own record.
- **Rules and edge cases:**
  - 1. An upgrade never changes the price a buyer already paid, on the rule in MKT-25600.
  - 2. An upgrade never changes the item's own files a buyer holds, on the rule in MKT-32904.
  - 3. An upgrade never changes the licence another buyer holds, on the rule in MKT-32904.
  - 4. An upgrade never changes a buyer's own refund window, on the rule in MKT-22600.
  - 5. An upgrade never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. An upgrade never changes another publisher's own listing, on the rule in MKT-32904.
  - 7. An upgrade never changes what the marketplace stores about a buyer, on the rule in MKT-32904.
- **Data:** none.
- **API and events:** none.
- **UI:** the buyer's own library; states: any upgrade.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32900.
- **Acceptance:**
  - [ ] Paid price kept.
  - [ ] Files kept.
  - [ ] Other licences kept.
  - [ ] Refund window kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (upgrade a licence and compare the item's files).
- **Sources:** our design.
- **Baseline:** no rule covers what an upgrade never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
