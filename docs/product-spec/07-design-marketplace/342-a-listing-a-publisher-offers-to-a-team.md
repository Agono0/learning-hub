# 07.342 Design marketplace: a listing a publisher offers to a team

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A licence a buyer upgrades is MKT-32900, a listing sent to a colleague is MKT-32300, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34200 A listing a publisher offers to a team

- **Parent / sub-features:** child of MKT-32900, children MKT-34200.1 (the seats), MKT-34200.2 (the publisher), MKT-34200.3 (limits)
- **What it does:** Sells one listing with a set number of seats, and never lets more people use it than the seats bought.
- **Rules and edge cases:**
  - 1. A publisher sells a listing with a set number of seats, on the rule in MKT-26200.
  - 2. The app never lets more people use it than the seats bought, on the rule in MKT-34204.
  - 3. A publisher who sets seats sees how many are used, on the rule in MKT-34200.
  - 4. The app never changes the seat count after a purchase, on the rule in MKT-34200.
  - 5. A buyer who adds a person sees the seats left, on the rule in MKT-34202.
  - 6. The app never counts a removed person as a refund, on the rule in MKT-34204.
  - 7. A buyer who needs more seats sees the way to buy them, on the rule in MKT-34201.
- **Data:** the listing's own seats.
- **API and events:** none.
- **UI:** the publisher's own page; states: seats set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32900.
- **Acceptance:**
  - [ ] Seats set.
  - [ ] Never over.
  - [ ] Use shown.
  - [ ] Count kept.
  - [ ] More seats offered.
- **Test plan:** unit (seat path), manual script (buy three seats and add four people).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing sold with seats.
- **Arabic and RTL:** Direction independent.

### MKT-34201 A buyer who needs more seats later

- **Parent / sub-features:** child of MKT-34200, children MKT-34201.1 (the extra seats), MKT-34201.2 (the buyer), MKT-34201.3 (limits)
- **What it does:** Lets a buyer add seats at the listing's own current price, and never charges them twice for the seats they already have.
- **Rules and edge cases:**
  - 1. A buyer adds seats at the listing's own current price, on the rule in MKT-25600.
  - 2. The app never charges twice for seats already bought, on the rule in MKT-34204.
  - 3. A buyer who adds sees the amount for the new seats alone, on the rule in MKT-34201.
  - 4. The app never changes the earlier seats' own price, on the rule in MKT-34201.
  - 5. A buyer who pays sees the new seat count, on the rule in MKT-34200.
  - 6. The app never counts an added seat as a new licence, on the rule in MKT-34204.
  - 7. A buyer who adds after a price rise sees the rise stated, on the rule in MKT-34201.
- **Data:** the listing's own seats.
- **API and events:** none.
- **UI:** the buyer's own page; states: seats added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34200.
- **Acceptance:**
  - [ ] Current price used.
  - [ ] Nothing charged twice.
  - [ ] Amount for new seats only.
  - [ ] Old seats kept.
  - [ ] New count shown.
- **Test plan:** unit (add path), manual script (add two seats to a three seat purchase).
- **Sources:** our design.
- **Baseline:** no rule covers buying more seats later at commit 37105ab.
- **Arabic and RTL:** The amount reads in the buyer's own direction.

### MKT-34202 A person who leaves a team

- **Parent / sub-features:** child of MKT-34200, children MKT-34202.1 (the leaver), MKT-34202.2 (the buyer), MKT-34202.3 (limits)
- **What it does:** Frees a seat when a person leaves, and never leaves them with access to the item after.
- **Rules and edge cases:**
  - 1. A person removed from a team loses the item, on the rule in MKT-26200.
  - 2. The app never leaves a removed person with access, on the rule in MKT-34204.
  - 3. A buyer who removes someone sees the seat free again, on the rule in MKT-34202.
  - 4. The app never changes what the removed person already made with it, on the rule in MKT-34202.
  - 5. A buyer who adds someone new sees the free seat used, on the rule in MKT-34200.
  - 6. The app never counts a freed seat as a refund, on the rule in MKT-34204.
  - 7. A person who leaves sees one plain line about what they keep, on the rule in MKT-34202.
- **Data:** the listing's own seats.
- **API and events:** none.
- **UI:** the buyer's own page; states: seat freed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34200.
- **Acceptance:**
  - [ ] Access ends.
  - [ ] Seat free.
  - [ ] Their work kept.
  - [ ] New person takes it.
  - [ ] Line shown.
- **Test plan:** unit (leaver path), manual script (remove a person and check their access).
- **Sources:** our design.
- **Baseline:** no rule covers a person leaving a team at commit 37105ab.
- **Arabic and RTL:** The line reads in the person's own direction.

### MKT-34203 A team where the buyer's own account goes away

- **Parent / sub-features:** child of MKT-34200, children MKT-34203.1 (the account), MKT-34203.2 (the buyer), MKT-34203.3 (limits)
- **What it does:** Says plainly what happens to a team's seats when the buyer's own account closes, and never takes the item from the people still using it without notice.
- **Rules and edge cases:**
  - 1. A buyer who closes their account sees one plain line about the seats, on the rule in MKT-26200.
  - 2. The app never takes the item from the people using it without notice, on the rule in MKT-34204.
  - 3. A buyer who hands the team over sees another person hold the seats, on the rule in MKT-34203.
  - 4. The app never changes the listing's own licence for a handover, on the rule in MKT-34203.
  - 5. A person still using it sees their access kept, on the rule in MKT-34200.
  - 6. The app never counts a handover as a new purchase, on the rule in MKT-34204.
  - 7. A buyer who closes without a handover sees the seats end with notice, on the rule in MKT-34203.
- **Data:** the listing's own seats.
- **API and events:** none.
- **UI:** the buyer's own page; states: handover.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Notice before loss.
  - [ ] Handover works.
  - [ ] Licence kept.
  - [ ] Access kept for users.
- **Test plan:** unit (handover path), manual script (hand a team over to a second account).
- **Sources:** our design.
- **Baseline:** no rule covers a team whose buyer account closes at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-34204 What a seat never changes

- **Parent / sub-features:** child of MKT-34200, children MKT-34204.1 (the limits), MKT-34204.2 (the buyer), MKT-34204.3 (limits)
- **What it does:** Keeps a seat a right to use one item, and never a change to the item, the licence or another buyer's own team.
- **Rules and edge cases:**
  - 1. A seat never changes the item's own files, on the rule in MKT-34204.
  - 2. A seat never changes the listing's own licence kind, on the rule in MKT-26200.
  - 3. A seat never changes the support period, on the rule in MKT-33300.
  - 4. A seat never changes another buyer's own team, on the rule in MKT-34204.
  - 5. A seat never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A seat never changes a person's own work made with the item, on the rule in MKT-34204.
  - 7. A seat never changes the publisher's own price for other buyers, on the rule in MKT-34204.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any seat.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34200.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Support kept.
  - [ ] Other teams kept.
  - [ ] Price kept.
- **Test plan:** unit (no stored change), manual script (add and remove seats and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a seat never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
