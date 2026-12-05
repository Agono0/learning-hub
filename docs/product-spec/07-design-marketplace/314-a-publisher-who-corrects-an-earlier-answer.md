# 07.314 Design marketplace: a publisher who corrects an earlier answer

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who answers in private is MKT-26100, a publisher who stops answering is MKT-29200, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-31400 A publisher who corrects an earlier answer

- **Parent / sub-features:** child of MKT-26100, children MKT-31400.1 (the correction), MKT-31400.2 (the publisher), MKT-31400.3 (limits)
- **What it does:** Lets a publisher correct an earlier answer with a later reply, and never rewrites the old one in place.
- **Rules and edge cases:**
  - 1. A publisher corrects an earlier answer with a new reply, on the rule in MKT-26100.
  - 2. The app never rewrites an old answer in place, on the rule in MKT-31404.
  - 3. A publisher who corrects sees the old answer marked as corrected, on the rule in MKT-31400.
  - 4. The app never hides the old answer from a reader, on the rule in MKT-31400.
  - 5. A reader who reads the thread sees which answer came later, on the rule in MKT-31402.
  - 6. The app never counts a correction as a new question, on the rule in MKT-31404.
  - 7. A publisher who corrects twice sees one thread in order, on the rule in MKT-31401.
- **Data:** the answer's own replies.
- **API and events:** none.
- **UI:** the publisher's own page; states: corrected.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-26100.
- **Acceptance:**
  - [ ] Correction as a new reply.
  - [ ] Old answer kept.
  - [ ] Marked as corrected.
  - [ ] Order shown.
  - [ ] One thread.
- **Test plan:** unit (correction path), manual script (correct an answer and read the thread).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers correcting an earlier answer.
- **Arabic and RTL:** Each reply reads in its own direction.

### MKT-31401 A reader who read the answer before the correction

- **Parent / sub-features:** child of MKT-31400, children MKT-31401.1 (the earlier reader), MKT-31401.2 (the publisher), MKT-31401.3 (limits)
- **What it does:** Tells a reader who read the old answer that it was corrected, and never leaves them acting on the old one without a word.
- **Rules and edge cases:**
  - 1. A reader who read an old answer sees one plain line that it was corrected, on the rule in MKT-31400.
  - 2. The app never leaves a reader acting on an old answer without a word, on the rule in MKT-31404.
  - 3. A reader who returns to the item sees the correction on the thread, on the rule in MKT-31401.
  - 4. The app never sends a correction to readers who never read the answer, on the rule in MKT-31401.
  - 5. A publisher who corrects sees how many readers read the old answer, on the rule in MKT-31400.
  - 6. The app never counts a correction notice as a new answer, on the rule in MKT-31404.
  - 7. A reader who bought before the correction sees the notice on the item's own page, on the rule in MKT-31401.
- **Data:** the answer's own readers.
- **API and events:** none.
- **UI:** the item page; states: corrected.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31400.
- **Acceptance:**
  - [ ] Notice to earlier readers.
  - [ ] Nothing hidden.
  - [ ] Correction on the thread.
  - [ ] No notice to others.
  - [ ] Count shown to the publisher.
- **Test plan:** unit (notice path), manual script (read an answer, correct it, return as the reader).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who read the answer before the correction at commit 37105ab.
- **Arabic and RTL:** The notice reads in the reader's own direction.

### MKT-31402 A correction that contradicts the item's own words

- **Parent / sub-features:** child of MKT-31400, children MKT-31402.1 (the clash), MKT-31402.2 (the publisher), MKT-31402.3 (limits)
- **What it does:** Says plainly when a correction contradicts the listing's own words, and never edits the listing for the publisher.
- **Rules and edge cases:**
  - 1. A correction that contradicts the listing's own words shows the publisher one plain line, on the rule in MKT-31400.
  - 2. The app never edits the listing's own words for a correction, on the rule in MKT-31404.
  - 3. A publisher who sees the line can correct the listing too, on the rule in MKT-31402.
  - 4. The app never hides the contradiction from a reader, on the rule in MKT-31402.
  - 5. A reader who reads both sees which one came later, on the rule in MKT-31400.
  - 6. The app never counts a contradiction as a wrong listing, on the rule in MKT-31404.
  - 7. A publisher who corrects the listing sees the line go, on the rule in MKT-31402.
- **Data:** the listing's own words and the answer.
- **API and events:** none.
- **UI:** the publisher's own page; states: contradiction.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31400.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Listing not edited.
  - [ ] Correction to the listing possible.
  - [ ] Later reply shown.
  - [ ] Line gone after.
- **Test plan:** unit (clash path), manual script (correct an answer against the listing's own words).
- **Sources:** our design.
- **Baseline:** no rule covers a correction that contradicts the item's own words at commit 37105ab.
- **Arabic and RTL:** Both parts read in their own directions.

### MKT-31403 A correction the publisher makes after a withdrawal

- **Parent / sub-features:** child of MKT-31400, children MKT-31403.1 (the withdrawn item), MKT-31403.2 (the publisher), MKT-31403.3 (limits)
- **What it does:** Lets a publisher correct an answer on a withdrawn item for readers who already bought it, and never puts the item back in search.
- **Rules and edge cases:**
  - 1. A publisher corrects an answer on a withdrawn item, on the rule in MKT-31400.
  - 2. The app never puts a withdrawn item back in search for a correction, on the rule in MKT-31404.
  - 3. A reader who already bought sees the correction on the item's own page, on the rule in MKT-31403.
  - 4. The app never shows a correction to a reader who never bought a withdrawn item, on the rule in MKT-31403.
  - 5. A publisher who corrects sees the item still withdrawn, on the rule in MKT-31400.
  - 6. The app never counts a correction as a republishing, on the rule in MKT-31404.
  - 7. A publisher who republishes later sees the correction on the thread, on the rule in MKT-31403.
- **Data:** the answer's own replies.
- **API and events:** none.
- **UI:** the publisher's own page; states: corrected while withdrawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31400.
- **Acceptance:**
  - [ ] Correction possible.
  - [ ] Still withdrawn.
  - [ ] Buyers see it.
  - [ ] Others see nothing.
  - [ ] Thread kept on republishing.
- **Test plan:** unit (withdrawn path), manual script (withdraw an item, correct an answer, open it as a buyer).
- **Sources:** our design.
- **Baseline:** no rule covers a correction made after a withdrawal at commit 37105ab.
- **Arabic and RTL:** Direction follows each reply's own text.

### MKT-31404 What a correction never changes

- **Parent / sub-features:** child of MKT-31400, children MKT-31404.1 (the limits), MKT-31404.2 (the publisher), MKT-31404.3 (limits)
- **What it does:** Keeps a correction a later reply, and never a change to the old answer, the item or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A correction never changes the old answer's own words, on the rule in MKT-31404.
  - 2. A correction never changes an item's own price, on the rule in MKT-25600.
  - 3. A correction never changes an item's own licence, on the rule in MKT-27800.
  - 4. A correction never changes a reader's own purchase, on the rule in MKT-31404.
  - 5. A correction never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A correction never changes another reader's own question, on the rule in MKT-31404.
  - 7. A correction never changes what the marketplace stores about a reader, on the rule in MKT-31404.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any correction.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31400.
- **Acceptance:**
  - [ ] Old answer kept.
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Other questions kept.
- **Test plan:** unit (no stored change), manual script (correct an answer and compare the thread).
- **Sources:** our design.
- **Baseline:** no rule covers what a correction never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
