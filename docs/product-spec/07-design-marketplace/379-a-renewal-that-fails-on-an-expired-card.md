# 07.379 Design marketplace: a renewal that fails on an expired card

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing's own support period is MKT-33300, a buyer's own library is MKT-31000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-37900 A renewal that fails on an expired card

- **Parent / sub-features:** child of MKT-33300, children MKT-37900.1 (the failure), MKT-37900.2 (the buyer), MKT-37900.3 (limits)
- **What it does:** Says plainly when a renewal fails on an expired card, and never takes a buyer's own files away the same day.
- **Rules and edge cases:**
  - 1. A failed renewal says so plainly, on the rule in MKT-33300.
  - 2. The app never takes a buyer's files away the same day, on the rule in MKT-37904.
  - 3. A buyer who looks sees a plain way to put in another card, on the rule in MKT-37900.
  - 4. The app never changes the buyer's own files for the failure, on the rule in MKT-37900.
  - 5. A buyer who pays sees the renewal go through, on the rule in MKT-37902.
  - 6. The app never counts the failure as a cancellation, on the rule in MKT-37904.
  - 7. A buyer who fixes it a week later sees the same terms, on the rule in MKT-37901.
- **Data:** the buyer's own renewal.
- **API and events:** none.
- **UI:** the library; states: renewal failed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33300.
- **Acceptance:**
  - [ ] Failure named.
  - [ ] Files kept that day.
  - [ ] New card offered.
  - [ ] Payment works.
  - [ ] Same terms later.
- **Test plan:** unit (failure path), manual script (renew with an expired card).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a renewal failing on an expired card.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-37901 A buyer who never sees the failure notice

- **Parent / sub-features:** child of MKT-37900, children MKT-37901.1 (the miss), MKT-37901.2 (the buyer), MKT-37901.3 (limits)
- **What it does:** Keeps a buyer's files while a renewal notice goes unread, and never cuts them off without a second word.
- **Rules and edge cases:**
  - 1. A buyer keeps their files while a notice goes unread, on the rule in MKT-33300.
  - 2. The app never cuts a buyer off without a second word, on the rule in MKT-37904.
  - 3. A buyer who opens the app sees the failure at the top, on the rule in MKT-37901.
  - 4. The app never changes the buyer's own library for the wait, on the rule in MKT-37901.
  - 5. A buyer who pays sees the notice go, on the rule in MKT-37900.
  - 6. The app never counts the wait as a free renewal, on the rule in MKT-37904.
  - 7. A buyer who asks sees the last day named, on the rule in MKT-37901.
- **Data:** the buyer's own renewal.
- **API and events:** none.
- **UI:** the library; states: notice unread.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37900.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Second word given.
  - [ ] Shown at the top.
  - [ ] Last day named.
  - [ ] Paying clears it.
- **Test plan:** unit (miss path), manual script (ignore a renewal notice for a week).
- **Sources:** our design.
- **Baseline:** no rule covers a buyer who never sees the failure notice at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37902 A card a buyer changes before the renewal

- **Parent / sub-features:** child of MKT-37900, children MKT-37902.1 (the change), MKT-37902.2 (the buyer), MKT-37902.3 (limits)
- **What it does:** Uses a card a buyer changed before the renewal day, and never charges the old one after the change.
- **Rules and edge cases:**
  - 1. A renewal uses the card the buyer changed to, on the rule in MKT-33300.
  - 2. The app never charges an old card after a buyer changes it, on the rule in MKT-37904.
  - 3. A buyer who changes it sees the next charge named, on the rule in MKT-37902.
  - 4. The app never changes the buyer's own terms for the change, on the rule in MKT-37902.
  - 5. A buyer who looks sees the renewal go through, on the rule in MKT-37900.
  - 6. The app never counts the change as a new purchase, on the rule in MKT-37904.
  - 7. A buyer who changes it twice sees only the last card used, on the rule in MKT-37902.
- **Data:** the buyer's own renewal.
- **API and events:** none.
- **UI:** the library; states: card changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37900.
- **Acceptance:**
  - [ ] New card used.
  - [ ] Old card untouched.
  - [ ] Next charge named.
  - [ ] Terms kept.
  - [ ] Last card wins.
- **Test plan:** unit (change path), manual script (change a card before the renewal day).
- **Sources:** our design.
- **Baseline:** no rule covers a card changed before a renewal at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37903 A renewal on a listing the publisher retired

- **Parent / sub-features:** child of MKT-37900, children MKT-37903.1 (the retirement), MKT-37903.2 (the buyer), MKT-37903.3 (limits)
- **What it does:** Stops renewing a retired listing and keeps the buyer's last copy, and never charges for a year nobody will support.
- **Rules and edge cases:**
  - 1. A retired listing does not renew, on the rule in MKT-34000.
  - 2. The app never charges for support nobody will give, on the rule in MKT-37904.
  - 3. A buyer who looks sees the retirement named, on the rule in MKT-37903.
  - 4. The app never changes the buyer's own last copy, on the rule in MKT-37903.
  - 5. A buyer who reads on sees the files they paid for, on the rule in MKT-31000.
  - 6. The app never counts the stop as a refund, on the rule in MKT-37904.
  - 7. A buyer who asks sees a plain way to reach the publisher, on the rule in MKT-37903.
- **Data:** the buyer's own renewal.
- **API and events:** none.
- **UI:** the library; states: not renewed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37900.
- **Acceptance:**
  - [ ] No renewal.
  - [ ] Nothing charged.
  - [ ] Retirement named.
  - [ ] Last copy kept.
  - [ ] Publisher reachable.
- **Test plan:** unit (retirement path), manual script (retire a listing with a renewal due).
- **Sources:** our design.
- **Baseline:** no rule covers a renewal on a retired listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-37904 What a failed renewal never changes

- **Parent / sub-features:** child of MKT-37900, children MKT-37904.1 (the limits), MKT-37904.2 (the buyer), MKT-37904.3 (limits)
- **What it does:** Keeps a failed renewal a payment that did not go through, and never a change to the buyer's files, their licence or their record.
- **Rules and edge cases:**
  - 1. A failed renewal never changes the buyer's own files, on the rule in MKT-37904.
  - 2. A failed renewal never changes the buyer's own licence, on the rule in MKT-26200.
  - 3. A failed renewal never changes what the buyer paid before, on the rule in MKT-37904.
  - 4. A failed renewal never changes the listing's own price, on the rule in MKT-25600.
  - 5. A failed renewal never changes another buyer's own renewal, on the rule in MKT-37904.
  - 6. A failed renewal never changes the publisher's own earnings record, on the rule in MKT-37904.
  - 7. A failed renewal never changes the support period a buyer already has, on the rule in MKT-33300.
- **Data:** none.
- **API and events:** none.
- **UI:** the library; states: any failed renewal.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-37900.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Earlier payments kept.
  - [ ] Price kept.
  - [ ] Other buyers kept.
- **Test plan:** unit (no stored change), manual script (fail a renewal and compare the library).
- **Sources:** our design.
- **Baseline:** no rule covers what a failed renewal never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
