# 07.333 Design marketplace: a listing with a support period

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item its publisher stops updating is MKT-17500, a listing's own licence is MKT-27800, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33300 A listing with a support period

- **Parent / sub-features:** child of MKT-17500, children MKT-33300.1 (the period), MKT-33300.2 (the publisher), MKT-33300.3 (limits)
- **What it does:** States how long a publisher will answer questions about a listing, and never extends it without the publisher.
- **Rules and edge cases:**
  - 1. A publisher states how long they will answer questions, on the rule in MKT-17500.
  - 2. The app never extends a support period without the publisher, on the rule in MKT-33304.
  - 3. A publisher who sets it sees the end date in plain words, on the rule in MKT-33300.
  - 4. The app never changes the period a buyer already bought under, on the rule in MKT-33300.
  - 5. A buyer sees the period before they pay, on the rule in MKT-33302.
  - 6. The app never counts a period as a warranty, on the rule in MKT-33304.
  - 7. A publisher who extends it sees the new end date, on the rule in MKT-33301.
- **Data:** the listing's own support period.
- **API and events:** none.
- **UI:** the publisher's own page; states: period set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-17500.
- **Acceptance:**
  - [ ] Period stated.
  - [ ] Nothing extended for them.
  - [ ] End date shown.
  - [ ] Buyer's period kept.
  - [ ] Extension works.
- **Test plan:** unit (period path), manual script (set a period and buy the item).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a support period.
- **Arabic and RTL:** The end date reads in the buyer's own direction.

### MKT-33301 A question asked after the support period ends

- **Parent / sub-features:** child of MKT-33300, children MKT-33301.1 (the late question), MKT-33301.2 (the buyer), MKT-33301.3 (limits)
- **What it does:** Says plainly that the support period ended when a buyer asks, and never deletes the question.
- **Rules and edge cases:**
  - 1. A question after the period says so in one plain line, on the rule in MKT-17500.
  - 2. The app never deletes a buyer's own question, on the rule in MKT-33304.
  - 3. A buyer who asks sees when their own period ended, on the rule in MKT-33301.
  - 4. The app never stops a publisher answering anyway, on the rule in MKT-33301.
  - 5. A publisher who answers after the period sees their answer shown, on the rule in MKT-33300.
  - 6. The app never counts a late question as a complaint, on the rule in MKT-33304.
  - 7. A buyer who asks inside their own period sees no such line, on the rule in MKT-33301.
- **Data:** the listing's own support period.
- **API and events:** none.
- **UI:** the listing; states: after the period.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Question kept.
  - [ ] End date shown.
  - [ ] Answer still possible.
  - [ ] No line inside the period.
- **Test plan:** unit (late question path), manual script (ask after the period ends).
- **Sources:** our design.
- **Baseline:** no rule covers a question asked after the support period at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-33302 A buyer who reads the period as a warranty

- **Parent / sub-features:** child of MKT-33300, children MKT-33302.1 (the reading), MKT-33302.2 (the buyer), MKT-33302.3 (limits)
- **What it does:** Says in plain words what the period does and does not cover before a buyer pays, and never lets it stand as a promise it is not.
- **Rules and edge cases:**
  - 1. A buyer sees what the period covers before paying, on the rule in MKT-17500.
  - 2. The app never presents a period as a promise to fix anything, on the rule in MKT-33304.
  - 3. A buyer who reads it sees the words the publisher wrote, on the rule in MKT-33302.
  - 4. The app never rewrites a publisher's own words about a period, on the rule in MKT-33302.
  - 5. A publisher who sets it sees the same words a buyer sees, on the rule in MKT-33300.
  - 6. The app never counts a period as a refund window, on the rule in MKT-33304.
  - 7. A buyer who asks for a refund sees their own refund window named apart, on the rule in MKT-33302.
- **Data:** the listing's own support period.
- **API and events:** none.
- **UI:** the listing; states: what it covers.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33300.
- **Acceptance:**
  - [ ] Coverage shown first.
  - [ ] Nothing promised.
  - [ ] Publisher words used.
  - [ ] Same for both.
  - [ ] Refund window apart.
- **Test plan:** unit (coverage path), manual script (read the period and then ask for a refund).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer who reads the period as a warranty at commit 37105ab.
- **Arabic and RTL:** The words read in the buyer's own direction.

### MKT-33303 A period the publisher cannot keep

- **Parent / sub-features:** child of MKT-33300, children MKT-33303.1 (the absence), MKT-33303.2 (the buyer), MKT-33303.3 (limits)
- **What it does:** Says plainly when a publisher has not answered inside their own period, and never takes the period away from the buyer.
- **Rules and edge cases:**
  - 1. A publisher who has not answered inside the period shows one plain line, on the rule in MKT-17500.
  - 2. The app never takes the period away from a buyer, on the rule in MKT-33304.
  - 3. A buyer who waits sees how long is left in their own period, on the rule in MKT-33303.
  - 4. The app never answers a question for a publisher, on the rule in MKT-33303.
  - 5. A publisher who answers late sees the line go, on the rule in MKT-33300.
  - 6. The app never counts a missed answer as a withdrawn listing, on the rule in MKT-33304.
  - 7. A buyer who asks again sees the same period, on the rule in MKT-33303.
- **Data:** the listing's own support period.
- **API and events:** none.
- **UI:** the listing; states: unanswered inside the period.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Period kept.
  - [ ] Time left shown.
  - [ ] Nothing answered for them.
  - [ ] Line goes on an answer.
- **Test plan:** unit (absence path), manual script (leave a question unanswered past the period).
- **Sources:** our design.
- **Baseline:** no rule covers a period the publisher cannot keep at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-33304 What a support period never changes

- **Parent / sub-features:** child of MKT-33300, children MKT-33304.1 (the limits), MKT-33304.2 (the buyer), MKT-33304.3 (limits)
- **What it does:** Keeps a period a promise about answers, and never a change to a price, a licence or a buyer's own record.
- **Rules and edge cases:**
  - 1. A period never changes a price a buyer already paid, on the rule in MKT-25600.
  - 2. A period never changes the listing's own licence, on the rule in MKT-27800.
  - 3. A period never changes a buyer's own refund window, on the rule in MKT-22600.
  - 4. A period never changes a buyer's own copy of the item, on the rule in MKT-33304.
  - 5. A period never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A period never changes another publisher's own listing, on the rule in MKT-33304.
  - 7. A period never changes what the marketplace stores about a buyer, on the rule in MKT-33304.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any period.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33300.
- **Acceptance:**
  - [ ] Paid prices kept.
  - [ ] Licence kept.
  - [ ] Refund window kept.
  - [ ] Copies kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (set and extend a period and compare a purchase).
- **Sources:** our design.
- **Baseline:** no rule covers what a support period never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
