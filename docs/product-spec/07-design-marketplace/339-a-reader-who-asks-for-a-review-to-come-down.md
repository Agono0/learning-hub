# 07.339 Design marketplace: a reader who asks for a review to come down

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A review a reader edits is MKT-17600, a review with no words is MKT-21000, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-33900 A reader who asks for a review to come down

- **Parent / sub-features:** child of MKT-17600, children MKT-33900.1 (the ask), MKT-33900.2 (the reader), MKT-33900.3 (limits)
- **What it does:** Lets a reader ask the marketplace to take their own review down, and never takes down someone else's for them.
- **Rules and edge cases:**
  - 1. A reader asks for their own review to come down, on the rule in MKT-17600.
  - 2. The app never takes down another reader's review for them, on the rule in MKT-33904.
  - 3. A reader who asks sees one plain line about what happens to the rating, on the rule in MKT-33900.
  - 4. The app never changes the review's own words for an ask, on the rule in MKT-33900.
  - 5. A publisher who looks sees the review gone and the count changed, on the rule in MKT-33902.
  - 6. The app never counts a taken down review as a purchase refund, on the rule in MKT-33904.
  - 7. A reader who changes their mind sees the review back if the ask has not landed, on the rule in MKT-33901.
- **Data:** the reader's own review.
- **API and events:** none.
- **UI:** the listing; states: asked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-17600.
- **Acceptance:**
  - [ ] Own review only.
  - [ ] Nothing of others.
  - [ ] Rating effect stated.
  - [ ] Words kept.
  - [ ] Count updated.
- **Test plan:** unit (ask path), manual script (ask for a review to come down).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers asking for a review to come down.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-33901 A review that comes down while a publisher answers

- **Parent / sub-features:** child of MKT-33900, children MKT-33901.1 (the clash), MKT-33901.2 (the publisher), MKT-33901.3 (limits)
- **What it does:** Says plainly to a publisher when a review they were answering came down, and never keeps their answer on a review that is gone.
- **Rules and edge cases:**
  - 1. A publisher answering a review sees one plain line when it comes down, on the rule in MKT-17600.
  - 2. The app never keeps an answer on a review that is gone, on the rule in MKT-33904.
  - 3. A publisher who was answering sees their own words kept for them, on the rule in MKT-33901.
  - 4. The app never changes the review's own words for an answer, on the rule in MKT-33901.
  - 5. A reader who looks sees the review gone and no answer, on the rule in MKT-33900.
  - 6. The app never counts a removed answer as a removed listing, on the rule in MKT-33904.
  - 7. A publisher who answers another review sees it work as any other, on the rule in MKT-33901.
- **Data:** the listing's own reviews.
- **API and events:** none.
- **UI:** the publisher's own page; states: review gone mid answer.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No orphan answer.
  - [ ] Words kept for them.
  - [ ] Review words kept.
  - [ ] Another answer works.
- **Test plan:** unit (clash path), manual script (take a review down while a publisher answers it).
- **Sources:** our design.
- **Baseline:** no rule covers a review that comes down while a publisher answers at commit 37105ab.
- **Arabic and RTL:** The line reads in the publisher's own direction.

### MKT-33902 A review with no words that comes down

- **Parent / sub-features:** child of MKT-33900, children MKT-33902.1 (the rating), MKT-33902.2 (the reader), MKT-33902.3 (limits)
- **What it does:** Takes a rating with no words down with the review, and never leaves a score with nothing behind it.
- **Rules and edge cases:**
  - 1. A rating with no words comes down with the review, on the rule in MKT-21000.
  - 2. The app never leaves a score with nothing behind it, on the rule in MKT-33904.
  - 3. A reader who asks sees one plain line that the score goes too, on the rule in MKT-33902.
  - 4. The app never keeps the score after the words are gone, on the rule in MKT-33902.
  - 5. A publisher who looks sees the score out of their own average, on the rule in MKT-33900.
  - 6. The app never counts a removed score as a new rating, on the rule in MKT-33904.
  - 7. A reader who leaves a new review sees a new score counted, on the rule in MKT-33902.
- **Data:** the reader's own review.
- **API and events:** none.
- **UI:** the listing; states: score gone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33900.
- **Acceptance:**
  - [ ] Score goes too.
  - [ ] No bare score.
  - [ ] Line shown.
  - [ ] Average updated.
  - [ ] New review counted.
- **Test plan:** unit (rating path), manual script (take down a rating with no words).
- **Sources:** our design.
- **Baseline:** no rule covers a rating with no words coming down at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-33903 A review a reader asks to come down twice

- **Parent / sub-features:** child of MKT-33900, children MKT-33903.1 (the repeat), MKT-33903.2 (the reader), MKT-33903.3 (limits)
- **What it does:** Keeps one ask per review, and never sends a second ask to the marketplace.
- **Rules and edge cases:**
  - 1. A reader's own second ask changes nothing, on the rule in MKT-17600.
  - 2. The app never sends a second ask for one review, on the rule in MKT-33904.
  - 3. A reader who asks again sees one plain line that the first ask stands, on the rule in MKT-33903.
  - 4. The app never changes the review's own words for a repeat ask, on the rule in MKT-33903.
  - 5. A publisher who looks sees one ask, not two, on the rule in MKT-33900.
  - 6. The app never counts two asks as two reviews, on the rule in MKT-33904.
  - 7. A reader who writes a new review after sees a fresh ask possible, on the rule in MKT-33903.
- **Data:** the reader's own review.
- **API and events:** none.
- **UI:** the listing; states: one ask.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33900.
- **Acceptance:**
  - [ ] One ask only.
  - [ ] Nothing sent twice.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Fresh ask after a new review.
- **Test plan:** unit (repeat path), manual script (ask twice for one review).
- **Sources:** our design.
- **Baseline:** no rule covers a second ask for one review at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-33904 What a review ask never changes

- **Parent / sub-features:** child of MKT-33900, children MKT-33904.1 (the limits), MKT-33904.2 (the reader), MKT-33904.3 (limits)
- **What it does:** Keeps an ask a reader's own request, and never a change to a listing, a purchase or another reader's own review.
- **Rules and edge cases:**
  - 1. An ask never changes a listing's own price, on the rule in MKT-25600.
  - 2. An ask never changes the listing's own licence, on the rule in MKT-27800.
  - 3. An ask never changes a reader's own purchase, on the rule in MKT-33904.
  - 4. An ask never changes another reader's own review, on the rule in MKT-33904.
  - 5. An ask never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. An ask never changes the marketplace's own count of reviews for other items, on the rule in MKT-33904.
  - 7. An ask never changes what the marketplace stores about a reader, on the rule in MKT-33904.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any ask.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33900.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Others' reviews kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (ask for a review to come down and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a review ask never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
