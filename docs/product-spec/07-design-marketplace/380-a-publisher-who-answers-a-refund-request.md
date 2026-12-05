# 07.380 Design marketplace: a publisher who answers a refund request

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who needs a receipt is MKT-34500, a buyer's own library is MKT-31000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-38000 A publisher who answers a refund request

- **Parent / sub-features:** child of MKT-34500, children MKT-38000.1 (the answer), MKT-38000.2 (the publisher), MKT-38000.3 (limits)
- **What it does:** Lets a publisher answer a refund request in plain words, and never leaves the buyer without an answer.
- **Rules and edge cases:**
  - 1. A publisher answers a refund request in plain words, on the rule in MKT-34500.
  - 2. The app never leaves a request without an answer, on the rule in MKT-38004.
  - 3. A publisher who answers sees the buyer's own words beside it, on the rule in MKT-38000.
  - 4. The app never changes what the buyer paid for the answer, on the rule in MKT-38000.
  - 5. A buyer who hears sees the answer and its day, on the rule in MKT-38002.
  - 6. The app never counts the answer as a refusal, on the rule in MKT-38004.
  - 7. A publisher who grants it sees the amount in plain words, on the rule in MKT-38001.
- **Data:** the buyer's own request.
- **API and events:** none.
- **UI:** the publisher's own page; states: answered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34500.
- **Acceptance:**
  - [ ] Answer given.
  - [ ] Nothing unanswered.
  - [ ] Buyer words shown.
  - [ ] Paid amount kept.
  - [ ] Granting works.
- **Test plan:** unit (answer path), manual script (answer a refund request on a listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers answering a refund request.
- **Arabic and RTL:** The answer reads in the buyer's own direction.

### MKT-38001 A refund the publisher grants in part

- **Parent / sub-features:** child of MKT-38000, children MKT-38001.1 (the part), MKT-38001.2 (the publisher), MKT-38001.3 (limits)
- **What it does:** Grants part of a refund and says what the part covers, and never leaves the buyer guessing why it is not all.
- **Rules and edge cases:**
  - 1. A publisher grants part of a refund, on the rule in MKT-34500.
  - 2. The app never leaves a buyer guessing why it is not all, on the rule in MKT-38004.
  - 3. A publisher who grants it sees the amount named, on the rule in MKT-38001.
  - 4. The app never changes the listing's own price for the part, on the rule in MKT-25600.
  - 5. A buyer who hears sees the amount and its reason, on the rule in MKT-38000.
  - 6. The app never counts the part as a full refund, on the rule in MKT-38004.
  - 7. A buyer who asks for the rest sees a plain way to say so, on the rule in MKT-38001.
- **Data:** the buyer's own request.
- **API and events:** none.
- **UI:** the publisher's own page; states: part refunded.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38000.
- **Acceptance:**
  - [ ] Amount named.
  - [ ] Reason given.
  - [ ] Price kept.
  - [ ] Nothing looks full.
  - [ ] Asking for more works.
- **Test plan:** unit (part path), manual script (grant half a refund and read the buyer's view).
- **Sources:** our design.
- **Baseline:** no rule covers a refund granted in part at commit 37105ab.
- **Arabic and RTL:** The amount reads in the buyer's own number format.

### MKT-38002 A request a publisher wants more detail on

- **Parent / sub-features:** child of MKT-38000, children MKT-38002.1 (the ask), MKT-38002.2 (the publisher), MKT-38002.3 (limits)
- **What it does:** Asks a buyer one plain question about a request, and never leaves the request open while it waits.
- **Rules and edge cases:**
  - 1. A publisher asks one plain question about a request, on the rule in MKT-34500.
  - 2. The app never leaves the request open while it waits, on the rule in MKT-38004.
  - 3. A publisher who asks sees the request marked as waiting, on the rule in MKT-38002.
  - 4. The app never changes the buyer's own words for the question, on the rule in MKT-38002.
  - 5. A buyer who answers sees the request move on, on the rule in MKT-38000.
  - 6. The app never counts the question as a refusal, on the rule in MKT-38004.
  - 7. A buyer who does not answer sees the request close after a while, on the rule in MKT-38002.
- **Data:** the buyer's own request.
- **API and events:** none.
- **UI:** the publisher's own page; states: waiting for detail.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38000.
- **Acceptance:**
  - [ ] One question only.
  - [ ] Marked as waiting.
  - [ ] Buyer words kept.
  - [ ] Answering moves it on.
  - [ ] Closing after a while.
- **Test plan:** unit (ask path), manual script (ask a buyer one question about a request).
- **Sources:** our design.
- **Baseline:** no rule covers a request a publisher wants more detail on at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38003 A refund that takes a long time to land

- **Parent / sub-features:** child of MKT-38000, children MKT-38003.1 (the wait), MKT-38003.2 (the buyer), MKT-38003.3 (limits)
- **What it does:** Says plainly where a refund has got to, and never shows it as done before it lands.
- **Rules and edge cases:**
  - 1. A refund shows where it has got to, on the rule in MKT-34500.
  - 2. The app never shows a refund as done before it lands, on the rule in MKT-38004.
  - 3. A buyer who looks sees the day it was granted, on the rule in MKT-38003.
  - 4. The app never changes the amount granted, on the rule in MKT-38003.
  - 5. A buyer who waits sees it land in their own record, on the rule in MKT-31000.
  - 6. The app never counts the wait as a refusal, on the rule in MKT-38004.
  - 7. A buyer who asks sees a plain way to reach the publisher, on the rule in MKT-38003.
- **Data:** the buyer's own request.
- **API and events:** none.
- **UI:** the library; states: refund on its way.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38000.
- **Acceptance:**
  - [ ] State shown.
  - [ ] Nothing looks done early.
  - [ ] Day shown.
  - [ ] Amount kept.
  - [ ] Landing shown.
- **Test plan:** unit (wait path), manual script (grant a refund and watch it land).
- **Sources:** our design.
- **Baseline:** no rule covers a refund that takes a long time to land at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38004 What a refund answer never changes

- **Parent / sub-features:** child of MKT-38000, children MKT-38004.1 (the limits), MKT-38004.2 (the buyer), MKT-38004.3 (limits)
- **What it does:** Keeps an answer a publisher's own words about a request, and never a change to the buyer's files, their licence or the listing.
- **Rules and edge cases:**
  - 1. An answer never changes the buyer's own files, on the rule in MKT-38004.
  - 2. An answer never changes the buyer's own licence, on the rule in MKT-26200.
  - 3. An answer never changes what the buyer paid, on the rule in MKT-38004.
  - 4. An answer never changes the listing's own price, on the rule in MKT-25600.
  - 5. An answer never changes the listing's own reviews, on the rule in MKT-38004.
  - 6. An answer never changes another buyer's own request, on the rule in MKT-38004.
  - 7. An answer never changes the publisher's own buyer count, on the rule in MKT-38004.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any answer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-38000.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Paid amounts kept.
  - [ ] Price kept.
  - [ ] Other requests kept.
- **Test plan:** unit (no stored change), manual script (answer a request and compare the library).
- **Sources:** our design.
- **Baseline:** no rule covers what a refund answer never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
