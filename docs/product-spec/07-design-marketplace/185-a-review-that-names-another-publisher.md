# 07.185 Design marketplace: a review that names another publisher

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The decision and what it means is MKT-6100 and a page that states how review works is MKT-3400. Reviews are read through `packages/core/src/plugin.ts`.

### MKT-18500 A review that names another publisher

- **Parent / sub-features:** child of MKT-6100, children MKT-18500.1 (the review), MKT-18500.2 (the publisher), MKT-18500.3 (limits)
- **What it does:** Keeps a review's own words on its own page and out of the other publisher's sight.
- **Rules and edge cases:**
  - 1. A review that names another publisher stays on the item's own page and the app never shows it on the other publisher's page.
  - 2. The app never tells the named publisher that a review mentions them.
  - 3. The app keeps the review's own words as the reader wrote them.
  - 4. The app never edits a name out of a review.
  - 5. The app never shows a line about a name in a review.
  - 6. The app keeps the review in its own place in the list, on the rule in MKT-6100.
  - 7. A publisher who answers the review answers on their own page only.
- **Data:** the review's own text.
- **API and events:** none.
- **UI:** the item page; states: review naming a publisher.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-6100, MKT-3400.
- **Acceptance:**
  - [ ] Review on its own page.
  - [ ] Named publisher not told.
  - [ ] Words kept.
  - [ ] No name edited out.
  - [ ] Answer stays on the page.
- **Test plan:** unit (review text), manual script (write a review naming another publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds reviews at commit 37105ab and no rule covers a review that names another publisher.
- **Arabic and RTL:** The review follows its writer's own direction.

### MKT-18501 A publisher who answers a review

- **Parent / sub-features:** child of MKT-18500, children MKT-18501.1 (the answer), MKT-18501.2 (the review), MKT-18501.3 (limits)
- **What it does:** Keeps a publisher's answer under the review it answers and editable only by them.
- **Rules and edge cases:**
  - 1. A publisher's answer sits under the review it answers and the app never shows it as a separate review.
  - 2. The app keeps one answer per review and the app never shows two from one publisher.
  - 3. The app never counts an answer as a review in the item's own count, on the rule in MKT-6100.
  - 4. The app keeps the reader's own words unchanged by an answer.
  - 5. The app never shows a line about an answer.
  - 6. The app keeps the answer's own time apart from the review's.
  - 7. A publisher who answers a review on an item they withdrew keeps the answer readable, on the rule in MKT-5800.
- **Data:** the answer and the review it names.
- **API and events:** none.
- **UI:** the item page; states: answered.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18500, MKT-6100, MKT-5800.
- **Acceptance:**
  - [ ] Answer under its review.
  - [ ] One answer per review.
  - [ ] Not counted as a review.
  - [ ] Reader's words kept.
  - [ ] Readable after a withdrawal.
- **Test plan:** unit (answer storage), manual script (answer a review as the publisher).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a publisher's answer to a review at commit 37105ab.
- **Arabic and RTL:** The answer follows its writer's own direction.

### MKT-18502 A review that names a reader

- **Parent / sub-features:** child of MKT-18500, children MKT-18502.1 (the reader), MKT-18502.2 (the review), MKT-18502.3 (limits)
- **What it does:** Keeps another reader's name from turning a review into a message to them.
- **Rules and edge cases:**
  - 1. A review that names another reader stays on the item's own page and the app never sends it to that reader.
  - 2. The app never shows the named reader a notice about the review.
  - 3. The app keeps the review's own words as written.
  - 4. The app never links a name in a review to that reader's own page.
  - 5. The app never shows a line about a name.
  - 6. The app keeps the review in the list's own order.
  - 7. A reader who is named can write their own review on the same item.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: review naming a reader.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18500.
- **Acceptance:**
  - [ ] No notice sent.
  - [ ] Words kept.
  - [ ] No link to a reader.
  - [ ] Order kept.
  - [ ] Named reader may review.
- **Test plan:** unit (review naming a reader), manual script (write a review naming another reader).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a review that names another reader at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18503 A review that names a link

- **Parent / sub-features:** child of MKT-18500, children MKT-18503.1 (the address), MKT-18503.2 (the review), MKT-18503.3 (limits)
- **What it does:** Keeps an address in a review from becoming a way out of the app.
- **Rules and edge cases:**
  - 1. An address written in a review shows as text and the app never makes it open on a press, on the rule in MKT-18300.
  - 2. The app never shortens or hides the address.
  - 3. The app keeps the review's own words as written.
  - 4. The app never shows a line about a link in a review.
  - 5. The app keeps the review's own place in the list.
  - 6. The app never adds a link the reader did not write.
  - 7. A review with no address shows no link mark.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: address in a review.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18500, MKT-18300.
- **Acceptance:**
  - [ ] Address shown as text.
  - [ ] No automatic open.
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] No link added.
- **Test plan:** unit (address in a review), manual script (write a review holding an address).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an address inside a review at commit 37105ab.
- **Arabic and RTL:** The address keeps its own direction inside the review.

### MKT-18504 What a named publisher never gets

- **Parent / sub-features:** child of MKT-18500, children MKT-18504.1 (no notice), MKT-18504.2 (no report), MKT-18504.3 (limits)
- **What it does:** Keeps a mention from notifying, counting against or reaching the publisher named.
- **Rules and edge cases:**
  - 1. A publisher named in a review never gets a notice about it.
  - 2. The app never shows that review in the named publisher's own record, on the rule in MKT-4700.
  - 3. The app never counts a mention as a review of the named publisher's item.
  - 4. The app never reports what readers say about a publisher.
  - 5. The app never lets a publisher answer a review on another publisher's item.
  - 6. The app never removes a review for naming a publisher.
  - 7. The help states in one sentence that a review belongs to the item it is written on.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18500, MKT-4700.
- **Acceptance:**
  - [ ] No notice.
  - [ ] Not in the named publisher's record.
  - [ ] Not counted as a review.
  - [ ] No answer allowed elsewhere.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (write a review naming a publisher and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a named publisher may not get at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
