# 07.261 Design marketplace: an item whose own publisher answers a question in private

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who answers a review is MKT-23400, a publisher who stops answering readers is MKT-24500, and publisher data lives in `packages/db/src/repos/canvas.ts`.

### MKT-26100 An item whose own publisher answers a question in private

- **Parent / sub-features:** child of MKT-23400, children MKT-26100.1 (the private answer), MKT-26100.2 (the user), MKT-26100.3 (limits)
- **What it does:** Lets a publisher answer a reader's question where only that reader sees it, and never publishes the answer on the listing.
- **Rules and edge cases:**
  - 1. A private answer reaches only the reader who asked, on the rule in MKT-23400.
  - 2. The app never shows a private answer on the item's own page, on the rule in MKT-26104.
  - 3. A reader who gets a private answer sees it in their own list of questions, on the rule in MKT-26100.
  - 4. The app never tells other readers that a question was answered, on the rule in MKT-26104.
  - 5. A publisher who answers privately still leaves the question open for a public answer, on the rule in MKT-26100.
  - 6. The app never counts a private answer as a review, on the rule in MKT-26104.
  - 7. A reader who asks twice gets two separate answers, on the rule in MKT-26100.
- **Data:** the question and the private answer.
- **API and events:** none.
- **UI:** the item page; states: private answer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-23400.
- **Acceptance:**
  - [ ] Only the asker sees it.
  - [ ] Nothing on the listing.
  - [ ] Answer in the reader's list.
  - [ ] Not counted as a review.
  - [ ] Two answers for two questions.
- **Test plan:** unit (private path), manual script (answer a question privately and open the item page as another reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds an item's own questions at commit 37105ab and no rule covers a private answer.
- **Arabic and RTL:** A private answer keeps the direction the publisher wrote it in, whatever the reader's own language.

### MKT-26101 A private answer the reader shares on the listing

- **Parent / sub-features:** child of MKT-26100, children MKT-26101.1 (the share), MKT-26101.2 (the user), MKT-26101.3 (limits)
- **What it does:** Lets a reader put a private answer on the listing as their own words, and never quotes the publisher without their name.
- **Rules and edge cases:**
  - 1. A reader who shares a private answer posts it as their own words, on the rule in MKT-26100.
  - 2. The app never posts the publisher's own words without naming them, on the rule in MKT-26104.
  - 3. A reader who shares sees the words before they go on the listing, on the rule in MKT-26101.
  - 4. The app never shares a private answer on the publisher's behalf, on the rule in MKT-26104.
  - 5. A publisher who asked the reader to keep an answer private sees the share as the reader's choice, on the rule in MKT-26101.
  - 6. The app never changes the private answer itself through a share, on the rule in MKT-26100.
  - 7. A reader who shares and then deletes the post leaves the private answer in their own list, on the rule in MKT-26101.
- **Data:** the shared words and the private answer.
- **API and events:** none.
- **UI:** the item page; states: shared answer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-26100.
- **Acceptance:**
  - [ ] Reader's own words.
  - [ ] Publisher named when quoted.
  - [ ] Preview before posting.
  - [ ] Nothing posted for the publisher.
  - [ ] Private answer kept after a delete.
- **Test plan:** unit (share path), manual script (share a private answer and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a private answer the reader shares on the listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26102 A question the publisher cannot answer

- **Parent / sub-features:** child of MKT-26100, children MKT-26102.1 (the silence), MKT-26102.2 (the user), MKT-26102.3 (limits)
- **What it does:** Tells a reader plainly that a publisher has not answered, and never fills the gap with the app's own words.
- **Rules and edge cases:**
  - 1. A question with no answer shows the days it has waited, on the rule in MKT-26100.
  - 2. The app never writes an answer in the publisher's own voice, on the rule in MKT-26104.
  - 3. A reader who waits past the publisher's own usual time sees the same plain line, on the rule in MKT-26102.
  - 4. The app never hides an unanswered question from the reader's own list, on the rule in MKT-26100.
  - 5. A publisher who stops answering entirely leaves the question open with no notice, on the rule in MKT-24500.
  - 6. The app never counts an unanswered question against the item's own page, on the rule in MKT-26104.
  - 7. A reader who withdraws a question sees it gone from the publisher's own list, on the rule in MKT-26102.
- **Data:** the question and its state.
- **API and events:** none.
- **UI:** the item page; states: no answer yet.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-26100.
- **Acceptance:**
  - [ ] Days waited shown.
  - [ ] Nothing written for the publisher.
  - [ ] Question kept in the list.
  - [ ] Withdraw works.
  - [ ] No count against the item.
- **Test plan:** unit (silence path), manual script (ask a question and read the item page a week later).
- **Sources:** our design.
- **Baseline:** no rule covers a question the publisher cannot answer at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26103 An answer that arrives after the reader bought the item

- **Parent / sub-features:** child of MKT-26100, children MKT-26103.1 (the late answer), MKT-26103.2 (the user), MKT-26103.3 (limits)
- **What it does:** Shows a reader an answer that arrives after they paid, and never reopens their purchase because of it.
- **Rules and edge cases:**
  - 1. An answer that arrives after a purchase reaches the reader where they bought, on the rule in MKT-26100.
  - 2. The app never reopens a purchase because an answer changed the reader's mind, on the rule in MKT-26104.
  - 3. A reader who asks for a refund after a late answer goes through the publisher's own window, on the rule in MKT-22600.
  - 4. The app never counts a late answer as a change to the item's own files, on the rule in MKT-26103.
  - 5. A reader who reads the answer before installing sees it on the item page, on the rule in MKT-26100.
  - 6. The app never removes an installed item because an answer contradicts the description, on the rule in MKT-26104.
  - 7. A reader who reports the listing after a late answer goes through the report path, on the rule in MKT-26103.
- **Data:** the answer and the reader's own purchase.
- **API and events:** none.
- **UI:** the item page; states: late answer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-26100.
- **Acceptance:**
  - [ ] Answer reaches the reader.
  - [ ] Purchase untouched.
  - [ ] Refund window used.
  - [ ] Files untouched.
  - [ ] Report path offered.
- **Test plan:** unit (late path), manual script (buy an item, then answer a question the buyer asked).
- **Sources:** our design.
- **Baseline:** no rule covers an answer that arrives after the reader bought the item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26104 What a private answer never changes

- **Parent / sub-features:** child of MKT-26100, children MKT-26104.1 (the limits), MKT-26104.2 (the user), MKT-26104.3 (limits)
- **What it does:** Keeps a private answer a message to one reader, and never a change to the listing, the item's own files, or another reader's view.
- **Rules and edge cases:**
  - 1. A private answer never changes the item's own description or screenshots, on the rule in MKT-26100.
  - 2. A private answer never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 3. A private answer never changes another reader's own questions or list, on the rule in MKT-26101.
  - 4. A private answer never changes the item's own install count or reviews, on the rule in MKT-26104.
  - 5. A private answer never changes the publisher's own public reply to a review, on the rule in MKT-23400.
  - 6. A private answer never changes the reader's own purchase or licence, on the rule in MKT-26103.
  - 7. A private answer never changes what a search finds for the item, on the rule in MKT-26104.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any private answer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-26100.
- **Acceptance:**
  - [ ] Listing kept.
  - [ ] Files kept.
  - [ ] Other readers kept.
  - [ ] Counts kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the answer), manual script (answer privately and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a private answer never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
