# 07.272 Design marketplace: a listing whose own support address stops working

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing whose publisher names a support address is MKT-23100, a publisher who stops answering readers is MKT-24500, and listings live in `packages/db/src/repos/canvas.ts`.

### MKT-27200 A listing whose own support address stops working

- **Parent / sub-features:** child of MKT-23100, children MKT-27200.1 (the dead address), MKT-27200.2 (the user), MKT-27200.3 (limits)
- **What it does:** Tells a reader when a publisher's own support address no longer takes mail, and never leaves them writing into nothing.
- **Rules and edge cases:**
  - 1. A support address that bounces is shown as one that no longer works, on the rule in MKT-23100.
  - 2. The app never hides a bounce from the reader who wrote, on the rule in MKT-27204.
  - 3. A reader whose message bounced sees the item's own page with the address marked, on the rule in MKT-27200.
  - 4. The app never resends a bounced message on its own, on the rule in MKT-27204.
  - 5. A reader who wrote to a dead address sees the marketplace's own help path instead, on the rule in MKT-3600.
  - 6. The app never counts a bounced message as delivered, on the rule in MKT-27200.
  - 7. A publisher who fixes the address sees it take mail again from the next message, on the rule in MKT-27201.
- **Data:** the listing's own support address and the messages sent.
- **API and events:** none.
- **UI:** the item page; states: address bounces.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own support address.
- **Dependencies:** MKT-23100.
- **Acceptance:**
  - [ ] Dead address marked.
  - [ ] Bounce shown to the writer.
  - [ ] Nothing resent alone.
  - [ ] Help path offered.
  - [ ] Fixed address works.
- **Test plan:** unit (bounce path), manual script (write to an address that bounces).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a listing's own support address at commit 37105ab and no rule covers one that stops working.
- **Arabic and RTL:** Direction independent.

### MKT-27201 An address the publisher fixes

- **Parent / sub-features:** child of MKT-27200, children MKT-27201.1 (the fix), MKT-27201.2 (the user), MKT-27201.3 (limits)
- **What it does:** Takes mail at a fixed address again and clears the dead mark, and never reopens messages that bounced.
- **Rules and edge cases:**
  - 1. A fixed address takes new messages at once, on the rule in MKT-27200.
  - 2. The app never resends a bounced message after a fix, on the rule in MKT-27204.
  - 3. A reader who sees the address fixed writes a new message, on the rule in MKT-27201.
  - 4. The app never keeps the dead mark after the address takes mail, on the rule in MKT-27201.
  - 5. A reader whose earlier message bounced sees it marked as not delivered in their own list, on the rule in MKT-27200.
  - 6. The app never counts the fix as a change to the listing's own description, on the rule in MKT-27204.
  - 7. A publisher who fixes the address and then breaks it again sees the mark return, on the rule in MKT-27201.
- **Data:** the listing's own support address.
- **API and events:** none.
- **UI:** the item page; states: address fixed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own support address.
- **Dependencies:** MKT-27200.
- **Acceptance:**
  - [ ] New mail taken.
  - [ ] Nothing resent.
  - [ ] New message works.
  - [ ] Dead mark cleared.
  - [ ] Mark returns if it breaks.
- **Test plan:** unit (fix path), manual script (fix a bounced address and write again).
- **Sources:** our design.
- **Baseline:** no rule covers an address the publisher fixes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27202 A reader who writes to a publisher with no address

- **Parent / sub-features:** child of MKT-27200, children MKT-27202.1 (the absence), MKT-27202.2 (the user), MKT-27202.3 (limits)
- **What it does:** Tells a reader plainly that a publisher named no support address, and never guesses one.
- **Rules and edge cases:**
  - 1. A listing with no support address says so in one plain line, on the rule in MKT-27200.
  - 2. The app never guesses an address from the publisher's own name, on the rule in MKT-27204.
  - 3. A reader who wants help sees the marketplace's own help path, on the rule in MKT-3600.
  - 4. The app never sends a message into a form the publisher does not read, on the rule in MKT-27202.
  - 5. A reader who reports the listing over a missing address goes through the report path, on the rule in MKT-18100.
  - 6. The app never counts a missing address as a broken listing, on the rule in MKT-27202.
  - 7. A publisher who adds an address later sees the contact control appear, on the rule in MKT-23100.
- **Data:** the listing's own support address.
- **API and events:** none.
- **UI:** the item page; states: no address.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own support address.
- **Dependencies:** MKT-27200.
- **Acceptance:**
  - [ ] Plain line.
  - [ ] Nothing guessed.
  - [ ] Help path offered.
  - [ ] Nothing sent into a dead form.
  - [ ] Control appears with an address.
- **Test plan:** unit (absence path), manual script (open an item whose publisher names no address).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who writes to a publisher with no address at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27203 A support address that points at another site

- **Parent / sub-features:** child of MKT-27200, children MKT-27203.1 (the outside address), MKT-27203.2 (the user), MKT-27203.3 (limits)
- **What it does:** Shows a reader when a publisher's own support address leads to another site, and never sends their words there without a warning.
- **Rules and edge cases:**
  - 1. A support address on another site is marked as one, on the rule in MKT-27200.
  - 2. The app never sends a reader's own words to another site without showing them first, on the rule in MKT-27204.
  - 3. A reader who follows an outside address sees which site it is before writing, on the rule in MKT-27203.
  - 4. The app never passes the reader's own address to an outside site on its own, on the rule in MKT-27203.
  - 5. A reader who writes inside the marketplace instead keeps the thread here, on the rule in MKT-27100.
  - 6. The app never counts an outside address as a marketplace thread, on the rule in MKT-27204.
  - 7. A publisher who moves their support back inside the marketplace sees the mark go, on the rule in MKT-27201.
- **Data:** the listing's own support address.
- **API and events:** none.
- **UI:** the item page; states: outside address.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own support address.
- **Dependencies:** MKT-27200.
- **Acceptance:**
  - [ ] Outside address marked.
  - [ ] Site named first.
  - [ ] Nothing passed on alone.
  - [ ] Inside thread still offered.
  - [ ] Mark goes on a move back.
- **Test plan:** unit (outside path), manual script (open an item whose publisher points support at their own site).
- **Sources:** our design.
- **Baseline:** no rule covers a support address that points at another site at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27204 What a dead support address never changes

- **Parent / sub-features:** child of MKT-27200, children MKT-27204.1 (the limits), MKT-27204.2 (the user), MKT-27204.3 (limits)
- **What it does:** Keeps a dead address a fact about contact, and never a change to the listing, the reader's own purchase, or the publisher's own counts.
- **Rules and edge cases:**
  - 1. A dead address never changes the item's own description or price, on the rule in MKT-27200.
  - 2. A dead address never changes the reader's own installed item, on the rule in MKT-27204.
  - 3. A dead address never changes the item's own install count, on the rule in MKT-13200.
  - 4. A dead address never changes another reader's own threads, on the rule in MKT-27201.
  - 5. A dead address never changes the publisher's own public answers, on the rule in MKT-23400.
  - 6. A dead address never changes the reader's own list of messages, beyond its mark, on the rule in MKT-27204.
  - 7. A dead address never changes what a search finds for the item, on the rule in MKT-27202.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any dead address.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own support address.
- **Dependencies:** MKT-27200.
- **Acceptance:**
  - [ ] Listing kept.
  - [ ] Purchase kept.
  - [ ] Counts kept.
  - [ ] Other threads kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (write to a dead address and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a dead support address never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
