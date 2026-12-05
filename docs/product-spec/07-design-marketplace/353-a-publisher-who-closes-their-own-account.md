# 07.353 Design marketplace: a publisher who closes their own account

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a publisher retires is MKT-34000, an update a publisher pushes is MKT-31900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35300 A publisher who closes their own account

- **Parent / sub-features:** child of MKT-34000, children MKT-35300.1 (the closing), MKT-35300.2 (the publisher), MKT-35300.3 (limits)
- **What it does:** Closes a publisher's account and leaves buyers' own copies working, and never leaves a listing on sale with nobody behind it.
- **Rules and edge cases:**
  - 1. A publisher closes their account and buyers keep their copies, on the rule in MKT-34000.
  - 2. The app never leaves a listing on sale with nobody behind it, on the rule in MKT-35304.
  - 3. A publisher who closes sees each listing's own state in plain words, on the rule in MKT-35300.
  - 4. The app never changes a buyer's own licence for the closing, on the rule in MKT-26200.
  - 5. A buyer who looks sees their items as before, on the rule in MKT-35302.
  - 6. The app never counts the closing as a refund for every buyer, on the rule in MKT-35304.
  - 7. A publisher who hands a listing to another publisher sees it stay on sale, on the rule in MKT-35301.
- **Data:** the publisher's own listings.
- **API and events:** none.
- **UI:** the publisher's own page; states: account closing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34000.
- **Acceptance:**
  - [ ] Copies keep working.
  - [ ] Nothing left on sale.
  - [ ] States shown.
  - [ ] Licences kept.
  - [ ] Handover keeps a sale.
- **Test plan:** unit (closing path), manual script (close a publisher account with two listings).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a publisher closing their own account.
- **Arabic and RTL:** Direction independent.

### MKT-35301 A listing handed to another publisher

- **Parent / sub-features:** child of MKT-35300, children MKT-35301.1 (the handover), MKT-35301.2 (the publisher), MKT-35301.3 (limits)
- **What it does:** Moves a listing to another publisher with its own buyers kept, and never changes what those buyers were promised.
- **Rules and edge cases:**
  - 1. A listing moves to another publisher with its buyers kept, on the rule in MKT-34000.
  - 2. The app never changes what those buyers were promised, on the rule in MKT-35304.
  - 3. A publisher who hands one over sees who takes it, on the rule in MKT-35301.
  - 4. The app never changes the listing's own price on the way, on the rule in MKT-25600.
  - 5. A buyer who looks sees the new publisher's own name, on the rule in MKT-35300.
  - 6. The app never counts a handover as a new listing, on the rule in MKT-35304.
  - 7. A publisher who takes one on sees the support period as it was, on the rule in MKT-33300.
- **Data:** the publisher's own listings.
- **API and events:** none.
- **UI:** the publisher's own page; states: handed over.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35300.
- **Acceptance:**
  - [ ] Buyers kept.
  - [ ] Promises kept.
  - [ ] New publisher shown.
  - [ ] Price kept.
  - [ ] Support kept.
- **Test plan:** unit (handover path), manual script (hand a listing to a second publisher).
- **Sources:** our design.
- **Baseline:** no rule covers a listing handed to another publisher at commit 37105ab.
- **Arabic and RTL:** Direction follows the buyer's own reading direction.

### MKT-35302 A buyer who needs help after a publisher closes

- **Parent / sub-features:** child of MKT-35300, children MKT-35302.1 (the help), MKT-35302.2 (the buyer), MKT-35302.3 (limits)
- **What it does:** Says plainly who a buyer can ask when a publisher's account is closed, and never leaves them with no way to get help.
- **Rules and edge cases:**
  - 1. A buyer of a closed publisher's listing sees who to ask, on the rule in MKT-34000.
  - 2. The app never leaves a buyer with no way to get help, on the rule in MKT-35304.
  - 3. A buyer who asks sees one plain line about the support period, on the rule in MKT-35302.
  - 4. The app never changes the buyer's own licence for the closing, on the rule in MKT-26200.
  - 5. A buyer who looks sees the listing marked as no longer sold, on the rule in MKT-35300.
  - 6. The app never counts the help as a new purchase, on the rule in MKT-35304.
  - 7. A buyer who gets help sees the answer kept with their own record, on the rule in MKT-35302.
- **Data:** the publisher's own listings.
- **API and events:** none.
- **UI:** the listing; states: publisher closed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35300.
- **Acceptance:**
  - [ ] Who to ask shown.
  - [ ] Help route kept.
  - [ ] Period stated.
  - [ ] Licence kept.
  - [ ] Answer kept.
- **Test plan:** unit (help path), manual script (ask for help after a publisher closes).
- **Sources:** our design.
- **Baseline:** no rule covers help after a publisher closes at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-35303 An update a closed publisher left half made

- **Parent / sub-features:** child of MKT-35300, children MKT-35303.1 (the update), MKT-35303.2 (the buyer), MKT-35303.3 (limits)
- **What it does:** Leaves an unfinished update out of buyers' hands, and never installs half of one on their pages.
- **Rules and edge cases:**
  - 1. An unfinished update is not offered after a closing, on the rule in MKT-31900.
  - 2. The app never installs half an update on a buyer's page, on the rule in MKT-35304.
  - 3. A buyer who looks sees the version they have, on the rule in MKT-35303.
  - 4. The app never changes the buyer's own installed version, on the rule in MKT-35303.
  - 5. A buyer who asks sees one plain line that no further updates come, on the rule in MKT-35300.
  - 6. The app never counts the unfinished update as a refund, on the rule in MKT-35304.
  - 7. A new publisher who takes the listing on sees the update as they left it, on the rule in MKT-35301.
- **Data:** the publisher's own listings.
- **API and events:** none.
- **UI:** the listing; states: update unfinished.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35300.
- **Acceptance:**
  - [ ] Nothing half installed.
  - [ ] Version shown.
  - [ ] Version kept.
  - [ ] No more updates stated.
  - [ ] New publisher sees it.
- **Test plan:** unit (update path), manual script (close a publisher mid update).
- **Sources:** our design.
- **Baseline:** no rule covers an update left half made at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35304 What a closing never changes

- **Parent / sub-features:** child of MKT-35300, children MKT-35304.1 (the limits), MKT-35304.2 (the buyer), MKT-35304.3 (limits)
- **What it does:** Keeps a closing a change to who sells, and never a change to a buyer's own item, licence or record.
- **Rules and edge cases:**
  - 1. A closing never changes a buyer's own item, on the rule in MKT-35304.
  - 2. A closing never changes a buyer's own licence, on the rule in MKT-26200.
  - 3. A closing never changes the support period a buyer was promised, on the rule in MKT-33300.
  - 4. A closing never changes what a buyer paid, on the rule in MKT-35304.
  - 5. A closing never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A closing never changes another publisher's own listings, on the rule in MKT-35304.
  - 7. A closing never changes the refund window a buyer was promised, on the rule in MKT-32500.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any closing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35300.
- **Acceptance:**
  - [ ] Items kept.
  - [ ] Licences kept.
  - [ ] Support kept.
  - [ ] Paid amounts kept.
  - [ ] Refund windows kept.
- **Test plan:** unit (no stored change), manual script (close a publisher and compare buyers' items).
- **Sources:** our design.
- **Baseline:** no rule covers what a closing never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
