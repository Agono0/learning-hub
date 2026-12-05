# 07.371 Design marketplace: a listing offered before it is finished

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An update a publisher pushes is MKT-31900, a listing a publisher retires is MKT-34000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37100 A listing offered before it is finished

- **Parent / sub-features:** child of MKT-31900, children MKT-37100.1 (the early offer), MKT-37100.2 (the publisher), MKT-37100.3 (limits)
- **What it does:** Offers a listing before its files are finished, and never lets a buyer think they are getting the finished work.
- **Rules and edge cases:**
  - 1. A publisher offers a listing before it is finished, on the rule in MKT-31900.
  - 2. The app never lets a buyer think the work is finished, on the rule in MKT-37104.
  - 3. A publisher who offers it sees what is not ready yet, on the rule in MKT-37100.
  - 4. The app never changes the item's own files for the offer, on the rule in MKT-37100.
  - 5. A buyer who looks sees the state before paying, on the rule in MKT-37102.
  - 6. The app never counts the early offer as a finished listing, on the rule in MKT-37104.
  - 7. A publisher who finishes it sees the state change, on the rule in MKT-37101.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the listing; states: not finished.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31900.
- **Acceptance:**
  - [ ] State shown.
  - [ ] Nothing looks finished.
  - [ ] What is missing named.
  - [ ] Files kept.
  - [ ] Finishing works.
- **Test plan:** unit (early path), manual script (offer a listing with one file missing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing offered before it is finished.
- **Arabic and RTL:** The state line reads in the buyer's own direction.

### MKT-37101 A publisher who finishes a listing late

- **Parent / sub-features:** child of MKT-37100, children MKT-37101.1 (the late finish), MKT-37101.2 (the publisher), MKT-37101.3 (limits)
- **What it does:** Tells every buyer when a late listing is finished, and never leaves them checking for themselves.
- **Rules and edge cases:**
  - 1. Every buyer hears when a late listing is finished, on the rule in MKT-31900.
  - 2. The app never leaves a buyer checking for the files, on the rule in MKT-37104.
  - 3. A publisher who finishes sees which buyers hear, on the rule in MKT-37101.
  - 4. The app never changes the listing's own price for the finish, on the rule in MKT-25600.
  - 5. A buyer who hears sees the files in their library, on the rule in MKT-31000.
  - 6. The app never counts the finish as a new listing, on the rule in MKT-37104.
  - 7. A publisher who finishes twice sees each finish named once, on the rule in MKT-37101.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: finished.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37100.
- **Acceptance:**
  - [ ] Buyers told.
  - [ ] Nothing to check.
  - [ ] Buyers named.
  - [ ] Price kept.
  - [ ] Files appear.
- **Test plan:** unit (finish path), manual script (finish a late listing with two buyers).
- **Sources:** our design.
- **Baseline:** no rule covers finishing a listing late at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37102 A buyer who wants their money back before the finish

- **Parent / sub-features:** child of MKT-37100, children MKT-37102.1 (the way out), MKT-37102.2 (the buyer), MKT-37102.3 (limits)
- **What it does:** Gives a buyer a plain way out before the work is finished, and never keeps them waiting on a date that moved.
- **Rules and edge cases:**
  - 1. A buyer has a plain way out before the finish, on the rule in MKT-37100.
  - 2. The app never keeps a buyer waiting on a date that moved, on the rule in MKT-37104.
  - 3. A buyer who looks sees the date the publisher last named, on the rule in MKT-37102.
  - 4. The app never changes the listing's own price for the way out, on the rule in MKT-25600.
  - 5. A buyer who takes it sees the refund on its way, on the rule in MKT-34500.
  - 6. The app never counts the way out as a complaint, on the rule in MKT-37104.
  - 7. A buyer who stays sees the new date named again, on the rule in MKT-37102.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the library; states: waiting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37100.
- **Acceptance:**
  - [ ] Way out shown.
  - [ ] Date shown.
  - [ ] Refund starts.
  - [ ] Price kept.
  - [ ] New date named.
- **Test plan:** unit (way out path), manual script (ask for a refund before the finish).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer wanting their money back before the finish at commit 37105ab.
- **Arabic and RTL:** The date reads in the buyer's own direction.

### MKT-37103 An early offer a publisher retires before finishing

- **Parent / sub-features:** child of MKT-37100, children MKT-37103.1 (the retirement), MKT-37103.2 (the publisher), MKT-37103.3 (limits)
- **What it does:** Retires an unfinished listing and settles with every buyer, and never leaves a buyer with nothing and no word.
- **Rules and edge cases:**
  - 1. A publisher retires an unfinished listing, on the rule in MKT-34000.
  - 2. The app never leaves a buyer with nothing and no word, on the rule in MKT-37104.
  - 3. A publisher who retires sees the buyers named, on the rule in MKT-37103.
  - 4. The app never changes what a buyer paid for the retirement, on the rule in MKT-37103.
  - 5. A buyer who hears sees what happens next, on the rule in MKT-37100.
  - 6. The app never counts the retirement as a finished listing, on the rule in MKT-37104.
  - 7. A buyer who asks for a refund sees the same plain way out, on the rule in MKT-37103.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: retired unfinished.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37100.
- **Acceptance:**
  - [ ] Buyers named.
  - [ ] Nobody left without a word.
  - [ ] Paid amounts kept.
  - [ ] Next step shown.
  - [ ] Refund path works.
- **Test plan:** unit (retire path), manual script (retire a listing with buyers waiting).
- **Sources:** our design.
- **Baseline:** no rule covers retiring an early offer before finishing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37104 What an early offer never changes

- **Parent / sub-features:** child of MKT-37100, children MKT-37104.1 (the limits), MKT-37104.2 (the buyer), MKT-37104.3 (limits)
- **What it does:** Keeps an early offer a listing sold before its files are done, and never a change to the files a buyer already holds.
- **Rules and edge cases:**
  - 1. An early offer never changes a file a buyer already holds, on the rule in MKT-37104.
  - 2. An early offer never changes what a buyer paid, on the rule in MKT-37104.
  - 3. An early offer never changes the listing's own licence, on the rule in MKT-26200.
  - 4. An early offer never changes the support period, on the rule in MKT-33300.
  - 5. An early offer never changes another listing's own state, on the rule in MKT-37104.
  - 6. An early offer never changes the listing's own reviews, on the rule in MKT-37104.
  - 7. An early offer never changes the publisher's own name, on the rule in MKT-37104.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any early offer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37100.
- **Acceptance:**
  - [ ] Buyer files kept.
  - [ ] Paid amounts kept.
  - [ ] Licence kept.
  - [ ] Support kept.
  - [ ] Other listings kept.
- **Test plan:** unit (no stored change), manual script (offer early and compare a buyer's files).
- **Sources:** our design.
- **Baseline:** no rule covers what an early offer never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
