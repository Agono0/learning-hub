# 07.234 Design marketplace: a publisher who answers a review

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A review is MKT-17600, a publisher who answers a reader is MKT-100, and a listing's own record is described in `packages/core/src/plugin.ts`.

### MKT-23400 A publisher who answers a review

- **Parent / sub-features:** child of MKT-17600, children MKT-23400.1 (the answer), MKT-23400.2 (the reader), MKT-23400.3 (limits)
- **What it does:** Lets a publisher write one answer under a review, and never changes the review itself.
- **Rules and edge cases:**
  - 1. An answer sits under the review it belongs to and the app never changes the review's own words or rating, on the rule in MKT-17600.
  - 2. The app never lets a publisher answer the same review twice, on the rule in MKT-23403.
  - 3. A reader sees the answer marked as the publisher's own, on the rule in MKT-20502.
  - 4. The app never lets a publisher answer a review they wrote, on the rule in MKT-22302.
  - 5. The app never puts an answer above the review it answers.
  - 6. A reviewer sees the answer on their own review, on the rule in MKT-100.
  - 7. The app never counts an answer as a review in the item's own count, on the rule in MKT-17601.
- **Data:** the review's own answer.
- **API and events:** none.
- **UI:** the listing; states: answered, unanswered.
- **Repo placement:** `packages/core/src/plugin.ts` for the review's answer.
- **Dependencies:** MKT-17600.
- **Acceptance:**
  - [ ] Under the review.
  - [ ] Review untouched.
  - [ ] One answer.
  - [ ] Marked as the publisher's.
  - [ ] Not counted as a review.
- **Test plan:** unit (answer stored), manual script (answer a review and read the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's reviews at commit 37105ab and no rule covers an answer to one.
- **Arabic and RTL:** The answer follows the page's own direction.

### MKT-23401 An answer the reviewer disputes

- **Parent / sub-features:** child of MKT-23400, children MKT-23401.1 (the dispute), MKT-23401.2 (the reader), MKT-23401.3 (limits)
- **What it does:** Lets a reviewer say an answer is wrong, and never lets either side rewrite the other's words.
- **Rules and edge cases:**
  - 1. A reviewer who disputes an answer writes their own line under it and the app never changes the answer, on the rule in MKT-23400.
  - 2. The app never removes an answer because a reviewer disputed it, on the rule in MKT-20700.
  - 3. A publisher sees the dispute and the app never lets them answer it a second time, on the rule in MKT-23403.
  - 4. The app never counts a dispute as a new review, on the rule in MKT-17601.
  - 5. A reader sees the dispute after the answer, in the order they were written.
  - 6. The app never tells a reviewer what to write.
  - 7. A dispute a person removes leaves the answer as it was, on the rule in MKT-20700.
- **Data:** the review's own answer and its own dispute.
- **API and events:** none.
- **UI:** the listing; states: disputed.
- **Repo placement:** `packages/core/src/plugin.ts` for the review's answer.
- **Dependencies:** MKT-23400.
- **Acceptance:**
  - [ ] Dispute kept.
  - [ ] Answer untouched.
  - [ ] No second answer.
  - [ ] Not a new review.
  - [ ] Order kept.
- **Test plan:** unit (dispute stored), manual script (dispute an answer and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers an answer a reviewer disputes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23402 An answer on a review a person removed

- **Parent / sub-features:** child of MKT-23400, children MKT-23402.1 (the removal), MKT-23402.2 (the reader), MKT-23402.3 (limits)
- **What it does:** Keeps an answer from standing on its own when the review under it is gone, and never shows a reader an answer to nothing.
- **Rules and edge cases:**
  - 1. An answer whose review a person removed goes with it and the app never shows it alone, on the rule in MKT-20700.
  - 2. The app never moves the answer under another review.
  - 3. A publisher sees their own answer gone with the review.
  - 4. The app never counts a removed review's answer in the item's own count, on the rule in MKT-17601.
  - 5. A reviewer whose review was removed does not see the answer.
  - 6. The app never keeps the answer's own words in the listing's own history as a review, on the rule in MKT-4300.
  - 7. A person who restores a review restores its answer, on the rule in MKT-20704.
- **Data:** the review's own answer and the review's own state.
- **API and events:** none.
- **UI:** the listing; states: review removed.
- **Repo placement:** `packages/core/src/plugin.ts` for the review's answer.
- **Dependencies:** MKT-23400.
- **Acceptance:**
  - [ ] Answer goes too.
  - [ ] Never shown alone.
  - [ ] Not counted.
  - [ ] Restored with the review.
  - [ ] Nothing moved.
- **Test plan:** unit (answer follows the review), manual script (remove a review and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers an answer on a removed review at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23403 An answer the publisher edits

- **Parent / sub-features:** child of MKT-23400, children MKT-23403.1 (the edit), MKT-23403.2 (the reader), MKT-23403.3 (limits)
- **What it does:** Lets a publisher fix their own answer, and never hides that it changed.
- **Rules and edge cases:**
  - 1. A publisher edits their own answer and the app never changes the review above it, on the rule in MKT-23400.
  - 2. The app never shows an edited answer as if it were the first one, on the rule in MKT-17602.
  - 3. A reader who saw the first answer is not told it changed.
  - 4. The app never keeps more than one answer under a review, on the rule in MKT-23400.
  - 5. A reviewer who disputed an answer sees the edit and the app never drops the dispute.
  - 6. The app never lets an edit remove the answer altogether, on the rule in MKT-23402.
  - 7. The app never counts an edit as a new answer, on the rule in MKT-17601.
- **Data:** the review's own answer.
- **API and events:** none.
- **UI:** the listing; states: edited.
- **Repo placement:** `packages/core/src/plugin.ts` for the review's answer.
- **Dependencies:** MKT-23400.
- **Acceptance:**
  - [ ] Edit works.
  - [ ] Review untouched.
  - [ ] Not shown as first.
  - [ ] Dispute kept.
  - [ ] One answer only.
- **Test plan:** unit (edit stored), manual script (edit an answer and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers an answer the publisher edits at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-23404 What an answer to a review never changes

- **Parent / sub-features:** child of MKT-23400, children MKT-23404.1 (the limits), MKT-23404.2 (the reader), MKT-23404.3 (limits)
- **What it does:** Keeps an answer the publisher's own words under a review, and never a change to the review, the rating, or the item.
- **Rules and edge cases:**
  - 1. An answer never changes a review's own words, rating, or date, on the rule in MKT-17600.
  - 2. An answer never changes the item's own rating or count of reviews, on the rule in MKT-17601.
  - 3. An answer never changes the item's own version or price, on the rule in MKT-11000.
  - 4. An answer never appears in the item's own figure, on the rule in MKT-17600.
  - 5. An answer never reaches a reader who has not opened the listing, on the rule in MKT-23400.
  - 6. An answer never changes the order of the reviews beyond its own place under one, on the rule in MKT-17602.
  - 7. An answer never survives the item's own withdrawal as a separate page, on the rule in MKT-9900.
- **Data:** the review's own answer.
- **API and events:** none.
- **UI:** the listing; states: any answer.
- **Repo placement:** `packages/core/src/plugin.ts` for the review's answer.
- **Dependencies:** MKT-23400.
- **Acceptance:**
  - [ ] Review untouched.
  - [ ] Rating untouched.
  - [ ] Item untouched.
  - [ ] Nothing elsewhere.
  - [ ] Withdrawal handled.
- **Test plan:** unit (no stored change to the review), manual script (answer a review and read the item's rating).
- **Sources:** our design.
- **Baseline:** no rule covers what an answer to a review never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
