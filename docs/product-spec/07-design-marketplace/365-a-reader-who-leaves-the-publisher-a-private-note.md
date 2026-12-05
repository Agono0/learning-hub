# 07.365 Design marketplace: a reader who leaves the publisher a private note

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who asks before buying is MKT-34300, a review a reader asks to come down is MKT-33900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36500 A reader who leaves the publisher a private note

- **Parent / sub-features:** child of MKT-34300, children MKT-36500.1 (the note), MKT-36500.2 (the reader), MKT-36500.3 (limits)
- **What it does:** Lets a reader send a publisher a note only they two can read, and never puts it on the listing where everyone sees it.
- **Rules and edge cases:**
  - 1. A reader sends the publisher a note only they two can read, on the rule in MKT-34300.
  - 2. The app never puts a private note on the listing, on the rule in MKT-36504.
  - 3. A reader who writes one sees who will read it, on the rule in MKT-36500.
  - 4. The app never changes the listing's own words for the note, on the rule in MKT-36500.
  - 5. A reader who sends sees it delivered in plain words, on the rule in MKT-36502.
  - 6. The app never counts the note as a review, on the rule in MKT-36504.
  - 7. A reader who writes again sees the earlier note in the same thread, on the rule in MKT-36501.
- **Data:** the reader's own note.
- **API and events:** none.
- **UI:** the listing; states: note sent.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34300.
- **Acceptance:**
  - [ ] Private.
  - [ ] Not on the listing.
  - [ ] Reader named as reader.
  - [ ] Listing kept.
  - [ ] Thread continues.
- **Test plan:** unit (note path), manual script (send a note and open the listing signed out).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a private note to a publisher.
- **Arabic and RTL:** The note reads in its own language and direction.

### MKT-36501 A note the publisher answers a week later

- **Parent / sub-features:** child of MKT-36500, children MKT-36501.1 (the answer), MKT-36501.2 (the reader), MKT-36501.3 (limits)
- **What it does:** Shows the publisher's answer beside the reader's own note, and never sends the answer to anyone else.
- **Rules and edge cases:**
  - 1. A publisher's answer sits beside the note, on the rule in MKT-34300.
  - 2. The app never sends the answer to another reader, on the rule in MKT-36504.
  - 3. A reader who comes back sees the answer and its day, on the rule in MKT-36501.
  - 4. The app never changes the note's own words for the answer, on the rule in MKT-36501.
  - 5. A reader who reads on sees the whole thread in order, on the rule in MKT-36500.
  - 6. The app never counts the answer as a public reply, on the rule in MKT-36504.
  - 7. A reader who turns notices off still finds the answer when they look, on the rule in MKT-36501.
- **Data:** the reader's own note.
- **API and events:** none.
- **UI:** the reader's own page; states: answered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36500.
- **Acceptance:**
  - [ ] Answer shown.
  - [ ] Nobody else gets it.
  - [ ] Day shown.
  - [ ] Words kept.
  - [ ] Thread in order.
- **Test plan:** unit (answer path), manual script (answer a note and check another reader's view).
- **Sources:** our design.
- **Baseline:** no rule covers a note answered a week later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36502 A note a reader wants deleted

- **Parent / sub-features:** child of MKT-36500, children MKT-36502.1 (the delete), MKT-36502.2 (the reader), MKT-36502.3 (limits)
- **What it does:** Deletes a reader's own note for both sides, and never leaves it readable to the publisher after the delete.
- **Rules and edge cases:**
  - 1. A reader deletes their own note for both sides, on the rule in MKT-34300.
  - 2. The app never leaves a deleted note readable to the publisher, on the rule in MKT-36504.
  - 3. A reader who deletes sees it gone in plain words, on the rule in MKT-36502.
  - 4. The app never changes the publisher's own earlier answer, on the rule in MKT-36502.
  - 5. A reader who looks sees the thread without the note, on the rule in MKT-36500.
  - 6. The app never counts the delete as a review takedown, on the rule in MKT-33900.
  - 7. A reader who writes a new note sees a fresh thread, on the rule in MKT-36502.
- **Data:** the reader's own note.
- **API and events:** none.
- **UI:** the reader's own page; states: deleted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36500.
- **Acceptance:**
  - [ ] Gone for both.
  - [ ] Not readable after.
  - [ ] Stated plainly.
  - [ ] Answer kept.
  - [ ] Fresh note works.
- **Test plan:** unit (delete path), manual script (delete a note and open the publisher's view).
- **Sources:** our design.
- **Baseline:** no rule covers a note a reader wants deleted at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36503 A note that reads like an order

- **Parent / sub-features:** child of MKT-36500, children MKT-36503.1 (the confusion), MKT-36503.2 (the reader), MKT-36503.3 (limits)
- **What it does:** Says plainly that a note is not an order, and never leaves a reader thinking they bought something by writing.
- **Rules and edge cases:**
  - 1. A note is not an order, and the app says so plainly, on the rule in MKT-34300.
  - 2. The app never leaves a reader thinking a note bought the item, on the rule in MKT-36504.
  - 3. A reader who writes sees the difference named once, on the rule in MKT-36503.
  - 4. The app never changes the listing's own price for the note, on the rule in MKT-25600.
  - 5. A reader who wants the item sees a plain way to buy it, on the rule in MKT-36500.
  - 6. The app never counts the note as a basket, on the rule in MKT-36504.
  - 7. A publisher who reads it sees the same plain line, on the rule in MKT-36503.
- **Data:** the reader's own note.
- **API and events:** none.
- **UI:** the listing; states: note, not an order.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36500.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing looks bought.
  - [ ] Buying offered.
  - [ ] Price kept.
  - [ ] Publisher sees it too.
- **Test plan:** unit (order path), manual script (write a note and check the library).
- **Sources:** our design.
- **Baseline:** no rule covers a note that reads like an order at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-36504 What a private note never changes

- **Parent / sub-features:** child of MKT-36500, children MKT-36504.1 (the limits), MKT-36504.2 (the reader), MKT-36504.3 (limits)
- **What it does:** Keeps a note a reader's own words to a publisher, and never a change to the listing, a review or the reader's own record.
- **Rules and edge cases:**
  - 1. A note never changes the listing's own words, on the rule in MKT-36504.
  - 2. A note never changes the listing's own price, on the rule in MKT-25600.
  - 3. A note never changes the listing's own reviews, on the rule in MKT-36504.
  - 4. A note never changes what the reader paid, on the rule in MKT-36504.
  - 5. A note never shows the reader's own name to other readers, on the rule in MKT-36504.
  - 6. A note never changes the publisher's own buyer count, on the rule in MKT-36504.
  - 7. A note never changes another reader's own note, on the rule in MKT-36504.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any note.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36500.
- **Acceptance:**
  - [ ] Listing kept.
  - [ ] Price kept.
  - [ ] Reviews kept.
  - [ ] Paid amount kept.
  - [ ] Name hidden.
- **Test plan:** unit (no stored change), manual script (send a note and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a private note never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
