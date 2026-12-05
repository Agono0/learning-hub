# 07.310 Design marketplace: a listing the marketplace holds back for a check

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who reports a listing is MKT-28600, a listing a reader reaches from a search engine is MKT-28900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-31000 A listing the marketplace holds back for a check

- **Parent / sub-features:** child of MKT-28600, children MKT-31000.1 (the hold), MKT-31000.2 (the publisher), MKT-31000.3 (limits)
- **What it does:** Hides a reported listing from search while a person checks it, and never takes the item from readers who already bought it.
- **Rules and edge cases:**
  - 1. A reported listing leaves search results while a person checks it, on the rule in MKT-28600.
  - 2. The app never takes an item from readers who already bought it, on the rule in MKT-31004.
  - 3. A publisher who is checked sees one plain line about the check, on the rule in MKT-31000.
  - 4. The app never decides the check on its own, on the rule in MKT-31000.
  - 5. A reader who bought before the hold keeps the item and its updates, on the rule in MKT-31002.
  - 6. The app never counts a hold as a withdrawal, on the rule in MKT-31004.
  - 7. A publisher who is cleared sees the listing back in search, on the rule in MKT-31001.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the item page; states: held for a check.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-28600.
- **Acceptance:**
  - [ ] Out of search.
  - [ ] Buyers keep the item.
  - [ ] Publisher told.
  - [ ] No automatic decision.
  - [ ] Back in search when cleared.
- **Test plan:** unit (hold path), manual script (report a listing and search for it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing held back for a check.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-31001 A publisher who answers the check

- **Parent / sub-features:** child of MKT-31000, children MKT-31001.1 (the answer), MKT-31001.2 (the publisher), MKT-31001.3 (limits)
- **What it does:** Lets a publisher answer a check in one reply, and never lets the answer decide the check on its own.
- **Rules and edge cases:**
  - 1. A publisher answers a check in one reply from their own page, on the rule in MKT-31000.
  - 2. The app never lets a publisher's own answer decide a check, on the rule in MKT-31004.
  - 3. A publisher who answers sees what the check is about in plain words, on the rule in MKT-31001.
  - 4. The app never shows a publisher the reporter's own name, on the rule in MKT-31001.
  - 5. A reader who reported the listing sees no publisher's own answer, on the rule in MKT-31000.
  - 6. The app never counts an answer as a clearance, on the rule in MKT-31004.
  - 7. A publisher who answers twice sees one thread of replies, on the rule in MKT-31001.
- **Data:** the check's own replies.
- **API and events:** none.
- **UI:** the publisher's own page; states: answered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] One reply.
  - [ ] No self-clearance.
  - [ ] Subject in words.
  - [ ] No reporter name.
  - [ ] One thread.
- **Test plan:** unit (answer path), manual script (answer a check and read the reply as the marketplace).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who answers the check at commit 37105ab.
- **Arabic and RTL:** The reply reads in the publisher's own direction.

### MKT-31002 An item a reader bought before the hold

- **Parent / sub-features:** child of MKT-31000, children MKT-31002.1 (the buyer), MKT-31002.2 (the publisher), MKT-31002.3 (limits)
- **What it does:** Keeps a buyer's own item working through a hold, and never shows them a page that says the item is gone.
- **Rules and edge cases:**
  - 1. A buyer's own item keeps working through a hold, on the rule in MKT-31000.
  - 2. The app never shows a buyer a page that says the item is gone, on the rule in MKT-31004.
  - 3. A buyer who opens the listing sees one plain line about the check, on the rule in MKT-31002.
  - 4. The app never stops an update to a buyer's own item for a hold, on the rule in MKT-31002.
  - 5. A publisher who is checked sees their own buyers unaffected, on the rule in MKT-31000.
  - 6. The app never counts a buyer's own use as a breach of the hold, on the rule in MKT-31004.
  - 7. A buyer who asks for help reaches the marketplace, on the rule in MKT-31002.
- **Data:** the buyer's own purchase.
- **API and events:** none.
- **UI:** the item page for a buyer; states: held.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] Item keeps working.
  - [ ] No gone page.
  - [ ] Line shown.
  - [ ] Updates still arrive.
  - [ ] Help reachable.
- **Test plan:** unit (buyer path), manual script (hold an item a reader already bought).
- **Sources:** our design.
- **Baseline:** no rule covers an item a reader bought before the hold at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-31003 A check that ends with a withdrawal

- **Parent / sub-features:** child of MKT-31000, children MKT-31003.1 (the outcome), MKT-31003.2 (the publisher), MKT-31003.3 (limits)
- **What it does:** Tells a publisher plainly when a check ends with the listing taken down, and never takes it down without a reason they can read.
- **Rules and edge cases:**
  - 1. A check that ends in a takedown says so to the publisher in plain words, on the rule in MKT-31000.
  - 2. The app never takes a listing down without a reason the publisher can read, on the rule in MKT-31004.
  - 3. A publisher who is taken down sees which rule was broken, on the rule in MKT-31003.
  - 4. The app never deletes a publisher's own item files on a takedown, on the rule in MKT-31003.
  - 5. A buyer who already owns the item keeps it, on the rule in MKT-31000.
  - 6. The app never counts a takedown as a refund, on the rule in MKT-31004.
  - 7. A publisher who fixes the listing can publish it again, on the rule in MKT-31003.
- **Data:** the listing's own state.
- **API and events:** none.
- **UI:** the publisher's own page; states: taken down.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] Takedown stated.
  - [ ] Reason readable.
  - [ ] Rule named.
  - [ ] Files kept.
  - [ ] Publish again works.
- **Test plan:** unit (takedown path), manual script (take a listing down and read the publisher's own page).
- **Sources:** our design.
- **Baseline:** no rule covers a check that ends with a withdrawal at commit 37105ab.
- **Arabic and RTL:** The reason reads in the publisher's own direction.

### MKT-31004 What a hold never changes

- **Parent / sub-features:** child of MKT-31000, children MKT-31004.1 (the limits), MKT-31004.2 (the publisher), MKT-31004.3 (limits)
- **What it does:** Keeps a hold a pause in search while a person looks, and never a change to the item, its price or a buyer's own purchase.
- **Rules and edge cases:**
  - 1. A hold never changes an item's own price, on the rule in MKT-25600.
  - 2. A hold never changes an item's own licence, on the rule in MKT-27800.
  - 3. A hold never changes a buyer's own purchase, on the rule in MKT-31004.
  - 4. A hold never changes the listing's own screenshots or words, on the rule in MKT-31004.
  - 5. A hold never changes what a search finds about other listings, on the rule in MKT-28900.
  - 6. A hold never changes a publisher's own other listings, on the rule in MKT-31004.
  - 7. A hold never changes what the marketplace stores about a reader beyond the report, on the rule in MKT-31004.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any hold.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Listing words kept.
  - [ ] Other listings kept.
- **Test plan:** unit (no stored change), manual script (hold a listing and compare its own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a hold never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
