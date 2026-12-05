# 07.362 Design marketplace: a publisher who ends support early

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own support period is MKT-33300, a listing a publisher retires is MKT-34000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36200 A publisher who ends support early

- **Parent / sub-features:** child of MKT-33300, children MKT-36200.1 (the end), MKT-36200.2 (the publisher), MKT-36200.3 (limits)
- **What it does:** Ends a listing's support before the period a buyer was promised, and never takes the buyer's files with it.
- **Rules and edge cases:**
  - 1. A publisher ends support before the promised period, on the rule in MKT-33300.
  - 2. The app never takes a buyer's own files with the support, on the rule in MKT-36204.
  - 3. A publisher who ends it sees the shorter period in plain words, on the rule in MKT-36200.
  - 4. The app never changes the listing's own files for the end, on the rule in MKT-36200.
  - 5. A buyer who looks sees the new end named, on the rule in MKT-36202.
  - 6. The app never counts the end as a retirement, on the rule in MKT-34000.
  - 7. A publisher who ends it for one buyer only sees the others untouched, on the rule in MKT-36201.
- **Data:** the listing's own support period.
- **API and events:** none.
- **UI:** the publisher's own page; states: support ended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33300.
- **Acceptance:**
  - [ ] Support ends.
  - [ ] Files kept.
  - [ ] Period shown.
  - [ ] Listing kept.
  - [ ] Others untouched.
- **Test plan:** unit (end path), manual script (end support on a listing with two buyers).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers ending support early.
- **Arabic and RTL:** The period reads in the buyer's own number format.

### MKT-36201 A buyer who asks for help after support ends

- **Parent / sub-features:** child of MKT-36200, children MKT-36201.1 (the ask), MKT-36201.2 (the buyer), MKT-36201.3 (limits)
- **What it does:** Tells a buyer plainly that support has ended, and never leaves their message sitting unanswered in a queue.
- **Rules and edge cases:**
  - 1. A buyer hears plainly that support has ended, on the rule in MKT-33300.
  - 2. The app never leaves a message in a queue nobody reads, on the rule in MKT-36204.
  - 3. A buyer who asks sees the end date and what is still open to them, on the rule in MKT-36201.
  - 4. The app never changes the buyer's own files for the ask, on the rule in MKT-36201.
  - 5. A buyer who reads on sees the listing's own help text, on the rule in MKT-36200.
  - 6. The app never counts the ask as a complaint, on the rule in MKT-36204.
  - 7. A buyer who asks during the period still reaches the publisher, on the rule in MKT-36201.
- **Data:** the listing's own support period.
- **API and events:** none.
- **UI:** the buyer's own page; states: support over.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing queued.
  - [ ] End date shown.
  - [ ] Help text readable.
  - [ ] In period works.
- **Test plan:** unit (ask path), manual script (ask a question on a listing whose support ended).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer asking for help after support ends at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-36202 An end that comes before the buyer read the promise

- **Parent / sub-features:** child of MKT-36200, children MKT-36202.1 (the promise), MKT-36202.2 (the buyer), MKT-36202.3 (limits)
- **What it does:** Honours the support period a buyer saw when they paid, and never shortens it under them.
- **Rules and edge cases:**
  - 1. A buyer keeps the period they saw when they paid, on the rule in MKT-33300.
  - 2. The app never shortens a period under a buyer who already paid, on the rule in MKT-36204.
  - 3. A buyer who looks sees the period they were promised, on the rule in MKT-36202.
  - 4. The app never changes the listing's own new period for them, on the rule in MKT-36202.
  - 5. A buyer who asks during it still reaches the publisher, on the rule in MKT-36200.
  - 6. The app never counts the promise as a new purchase, on the rule in MKT-36204.
  - 7. A new buyer after the change sees the shorter period before paying, on the rule in MKT-36202.
- **Data:** the listing's own support period.
- **API and events:** none.
- **UI:** the buyer's own page; states: promised period kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36200.
- **Acceptance:**
  - [ ] Promise kept.
  - [ ] Nothing shortened.
  - [ ] Period shown.
  - [ ] Publisher reachable.
  - [ ] New buyers told.
- **Test plan:** unit (promise path), manual script (shorten support after a buyer paid).
- **Sources:** our design.
- **Baseline:** no rule covers an end that comes before the buyer read the promise at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36203 A publisher who ends support and offers a refund instead

- **Parent / sub-features:** child of MKT-36200, children MKT-36203.1 (the offer), MKT-36203.2 (the publisher), MKT-36203.3 (limits)
- **What it does:** Offers a buyer a refund when support ends early, and never charges them for the part they lost.
- **Rules and edge cases:**
  - 1. A publisher offers a refund when support ends early, on the rule in MKT-33300.
  - 2. The app never charges a buyer for support they lost, on the rule in MKT-36204.
  - 3. A publisher who offers sees the amount in plain words, on the rule in MKT-36203.
  - 4. The app never changes the listing's own price for the offer, on the rule in MKT-25600.
  - 5. A buyer who takes it sees the refund on its way, on the rule in MKT-34500.
  - 6. The app never counts the offer as a fault, on the rule in MKT-36204.
  - 7. A buyer who declines keeps their files as before, on the rule in MKT-36203.
- **Data:** the listing's own support period.
- **API and events:** none.
- **UI:** the publisher's own page; states: refund offered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36200.
- **Acceptance:**
  - [ ] Offer shown.
  - [ ] Nothing charged for lost support.
  - [ ] Amount named.
  - [ ] Price kept.
  - [ ] Declining keeps files.
- **Test plan:** unit (offer path), manual script (end support and offer a refund to one buyer).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher ending support and offering a refund at commit 37105ab.
- **Arabic and RTL:** The amount reads in the buyer's own number format.

### MKT-36204 What ending support never changes

- **Parent / sub-features:** child of MKT-36200, children MKT-36204.1 (the limits), MKT-36204.2 (the buyer), MKT-36204.3 (limits)
- **What it does:** Keeps an end of support a change to help, and never a change to a buyer's files, their licence or what they paid.
- **Rules and edge cases:**
  - 1. An end of support never changes a buyer's own files, on the rule in MKT-36204.
  - 2. An end of support never changes the listing's own licence, on the rule in MKT-26200.
  - 3. An end of support never changes what a buyer paid, on the rule in MKT-36204.
  - 4. An end of support never changes the listing's own reviews, on the rule in MKT-36204.
  - 5. An end of support never changes the listing's own availability, on the rule in MKT-36204.
  - 6. An end of support never changes another buyer's own period, on the rule in MKT-36204.
  - 7. An end of support never changes the publisher's own account, on the rule in MKT-34500.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any end of support.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36200.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Paid amounts kept.
  - [ ] Availability kept.
  - [ ] Other buyers kept.
- **Test plan:** unit (no stored change), manual script (end support and compare a buyer's library).
- **Sources:** our design.
- **Baseline:** no rule covers what ending support never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
