# 07.367 Design marketplace: a publisher who replies to a review

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who asks for a review to come down is MKT-33900, a reader who leaves a private note is MKT-36500, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-36700 A publisher who replies to a review

- **Parent / sub-features:** child of MKT-33900, children MKT-36700.1 (the reply), MKT-36700.2 (the publisher), MKT-36700.3 (limits)
- **What it does:** Lets a publisher reply to a review where readers see it, and never edits the review itself.
- **Rules and edge cases:**
  - 1. A publisher replies to a review in public, on the rule in MKT-33900.
  - 2. The app never edits a review's own words for a reply, on the rule in MKT-36704.
  - 3. A publisher who replies sees it under the review, on the rule in MKT-36700.
  - 4. The app never changes the review's own score for the reply, on the rule in MKT-36700.
  - 5. A reader who looks sees the reply marked as the publisher's, on the rule in MKT-36702.
  - 6. The app never counts the reply as a second review, on the rule in MKT-36704.
  - 7. A publisher who replies twice sees both under the review, on the rule in MKT-36701.
- **Data:** the listing's own reviews.
- **API and events:** none.
- **UI:** the listing; states: replied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-33900.
- **Acceptance:**
  - [ ] Reply shown.
  - [ ] Review untouched.
  - [ ] Placed under it.
  - [ ] Score kept.
  - [ ] Marked as the publisher's.
- **Test plan:** unit (reply path), manual script (reply to a three star review).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a publisher replying to a review.
- **Arabic and RTL:** The reply reads in its own language and direction.

### MKT-36701 A reply a publisher wants to take back

- **Parent / sub-features:** child of MKT-36700, children MKT-36701.1 (the take back), MKT-36701.2 (the publisher), MKT-36701.3 (limits)
- **What it does:** Lets a publisher take back their own reply, and never leaves it readable after they do.
- **Rules and edge cases:**
  - 1. A publisher takes back their own reply, on the rule in MKT-33900.
  - 2. The app never leaves a taken back reply readable, on the rule in MKT-36704.
  - 3. A publisher who takes one back sees it gone in plain words, on the rule in MKT-36701.
  - 4. The app never changes the review's own words for the take back, on the rule in MKT-36701.
  - 5. A reader who looks sees the review without the reply, on the rule in MKT-36700.
  - 6. The app never counts the take back as a review takedown, on the rule in MKT-33900.
  - 7. A publisher who replies again sees a fresh reply, on the rule in MKT-36701.
- **Data:** the listing's own reviews.
- **API and events:** none.
- **UI:** the listing; states: reply taken back.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36700.
- **Acceptance:**
  - [ ] Gone.
  - [ ] Not readable after.
  - [ ] Stated plainly.
  - [ ] Review kept.
  - [ ] Fresh reply works.
- **Test plan:** unit (take back path), manual script (take back a reply and reload the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a reply a publisher takes back at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36702 A reply that turns into a private thread

- **Parent / sub-features:** child of MKT-36700, children MKT-36702.1 (the thread), MKT-36702.2 (the reader), MKT-36702.3 (limits)
- **What it does:** Moves a back and forth with one reader into a private note, and never leaves the details on the public listing.
- **Rules and edge cases:**
  - 1. A back and forth with one reader moves to a private note, on the rule in MKT-36500.
  - 2. The app never leaves a reader's own details on the public listing, on the rule in MKT-36704.
  - 3. A reader who moves sees the public reply point to a private answer, on the rule in MKT-36702.
  - 4. The app never changes the review's own words for the move, on the rule in MKT-36702.
  - 5. A reader who reads on sees the thread in their own notes, on the rule in MKT-36700.
  - 6. The app never counts the move as a deleted reply, on the rule in MKT-36704.
  - 7. A publisher who moves one sees the public reply kept short, on the rule in MKT-36702.
- **Data:** the listing's own reviews.
- **API and events:** none.
- **UI:** the listing; states: moved to a private thread.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36700.
- **Acceptance:**
  - [ ] Moves.
  - [ ] Details off the listing.
  - [ ] Short public line.
  - [ ] Review kept.
  - [ ] Thread in notes.
- **Test plan:** unit (move path), manual script (reply twice and move the thread).
- **Sources:** our design.
- **Baseline:** no rule covers a reply that turns into a private thread at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36703 A reply on a review the reader later takes down

- **Parent / sub-features:** child of MKT-36700, children MKT-36703.1 (the takedown), MKT-36703.2 (the publisher), MKT-36703.3 (limits)
- **What it does:** Keeps a reply readable when its review comes down, and never leaves the publisher's words looking like they answer nothing.
- **Rules and edge cases:**
  - 1. A review that comes down leaves its reply readable, on the rule in MKT-33900.
  - 2. The app never leaves a reply looking like it answers nothing, on the rule in MKT-36704.
  - 3. A publisher who looks sees the reply marked as answering a removed review, on the rule in MKT-36703.
  - 4. The app never changes the reply's own words for the mark, on the rule in MKT-36703.
  - 5. A reader who looks sees the mark and the reply, on the rule in MKT-36700.
  - 6. The app never counts the reply as a review, on the rule in MKT-36704.
  - 7. A publisher who takes the reply back sees it gone, on the rule in MKT-36703.
- **Data:** the listing's own reviews.
- **API and events:** none.
- **UI:** the listing; states: review removed, reply kept.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36700.
- **Acceptance:**
  - [ ] Reply readable.
  - [ ] Mark shown.
  - [ ] Nothing orphaned.
  - [ ] Words kept.
  - [ ] Take back works.
- **Test plan:** unit (takedown path), manual script (take a review down that has a reply).
- **Sources:** our design.
- **Baseline:** no rule covers a reply on a review later taken down at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-36704 What a reply never changes

- **Parent / sub-features:** child of MKT-36700, children MKT-36704.1 (the limits), MKT-36704.2 (the reader), MKT-36704.3 (limits)
- **What it does:** Keeps a reply a publisher's own words beside a review, and never a change to the review, its score or the listing.
- **Rules and edge cases:**
  - 1. A reply never changes a review's own words, on the rule in MKT-36704.
  - 2. A reply never changes a review's own score, on the rule in MKT-36704.
  - 3. A reply never changes the listing's own average, on the rule in MKT-36704.
  - 4. A reply never changes who wrote the review, on the rule in MKT-36704.
  - 5. A reply never changes the listing's own price, on the rule in MKT-25600.
  - 6. A reply never changes another review's own reply, on the rule in MKT-36704.
  - 7. A reply never changes what a search finds about the listing, on the rule in MKT-28900.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any reply.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-36700.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Score kept.
  - [ ] Average kept.
  - [ ] Writer kept.
  - [ ] Other replies kept.
- **Test plan:** unit (no stored change), manual script (reply and compare the review).
- **Sources:** our design.
- **Baseline:** no rule covers what a reply never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
