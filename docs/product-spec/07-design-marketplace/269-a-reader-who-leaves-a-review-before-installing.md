# 07.269 Design marketplace: a reader who leaves a review before installing

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A review with no words is MKT-21000, a review a reader edits is MKT-17600, and reviews live in `packages/db/src/repos/canvas.ts`.

### MKT-26900 A reader who leaves a review before installing

- **Parent / sub-features:** child of MKT-17600, children MKT-26900.1 (the early review), MKT-26900.2 (the user), MKT-26900.3 (limits)
- **What it does:** Lets a reader who has not installed an item leave a review marked as one from someone who has not used it, and never hides that mark.
- **Rules and edge cases:**
  - 1. A review left before installing carries a plain mark that its writer had not installed the item, on the rule in MKT-17600.
  - 2. The app never shows such a review as one from a user of the item, on the rule in MKT-26904.
  - 3. A reader who writes before installing sees the mark on their own review at once, on the rule in MKT-26900.
  - 4. The app never removes the mark when the reader installs later without their word, on the rule in MKT-26903.
  - 5. A reader who writes a review with no words is asked for words once, on the rule in MKT-21000.
  - 6. The app never counts an early review in the item's own rating figure as a user's review, on the rule in MKT-26904.
  - 7. A reader who edits an early review after installing keeps their own words, on the rule in MKT-17600.
- **Data:** the review and whether its writer installed the item.
- **API and events:** none.
- **UI:** the item page; states: review before installing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own reviews.
- **Dependencies:** MKT-17600.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] Never shown as a user's review.
  - [ ] Mark on the writer's own view.
  - [ ] Rating figure honest.
  - [ ] Words asked once.
- **Test plan:** unit (early path), manual script (write a review before installing and read the item page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds an item's own reviews at commit 37105ab and no rule covers a review left before installing.
- **Arabic and RTL:** The mark reads in the app's own language and direction, and the review's own words keep their direction.

### MKT-26901 A review from a reader who only tried the preview

- **Parent / sub-features:** child of MKT-26900, children MKT-26901.1 (the preview), MKT-26901.2 (the user), MKT-26901.3 (limits)
- **What it does:** Marks a review from a reader who only used an item's preview, and never calls them a user of the item.
- **Rules and edge cases:**
  - 1. A review from a reader who used the preview carries its own mark, on the rule in MKT-26900.
  - 2. The app never calls a preview reader a user of the item, on the rule in MKT-26904.
  - 3. A reader who reviews after a preview sees the mark on their own review, on the rule in MKT-26901.
  - 4. The app never hides a preview review from the listing, on the rule in MKT-26901.
  - 5. A reader who installs after reviewing from the preview sees their own review keep its mark until they edit it, on the rule in MKT-26903.
  - 6. The app never counts a preview review as an install, on the rule in MKT-26904.
  - 7. A publisher who answers a preview review answers it as any other, on the rule in MKT-23400.
- **Data:** the review and what its writer used.
- **API and events:** none.
- **UI:** the item page; states: review from the preview.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own reviews.
- **Dependencies:** MKT-26900.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] Not called a user.
  - [ ] Review visible.
  - [ ] Mark kept until an edit.
  - [ ] No install counted.
- **Test plan:** unit (preview path), manual script (review an item from its preview only).
- **Sources:** our design.
- **Baseline:** no rule covers a review from a reader who only tried the preview at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26902 A review the marketplace marks as unverified

- **Parent / sub-features:** child of MKT-26900, children MKT-26902.1 (the mark), MKT-26902.2 (the user), MKT-26902.3 (limits)
- **What it does:** Puts the marketplace's own unverified mark on a review it cannot tie to an install, and never takes the review down for that alone.
- **Rules and edge cases:**
  - 1. A review the marketplace cannot tie to an install carries an unverified mark, on the rule in MKT-26900.
  - 2. The app never removes such a review for the mark alone, on the rule in MKT-26904.
  - 3. A reader who sees an unverified mark sees what it means in one line, on the rule in MKT-26902.
  - 4. The app never marks a review from an installed reader as unverified, on the rule in MKT-26902.
  - 5. A publisher who reports an unverified review goes through the report path, on the rule in MKT-18100.
  - 6. The app never changes the review's own words through a mark, on the rule in MKT-26904.
  - 7. A reader who edits an unverified review keeps the mark until the marketplace can tie it to an install, on the rule in MKT-26902.
- **Data:** the review and its mark.
- **API and events:** none.
- **UI:** the item page; states: unverified mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own reviews.
- **Dependencies:** MKT-26900.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] Review kept.
  - [ ] Meaning in one line.
  - [ ] Installed reviews not marked.
  - [ ] Words kept.
- **Test plan:** unit (unverified path), manual script (read a listing with an unverified review).
- **Sources:** our design.
- **Baseline:** no rule covers a review the marketplace marks as unverified at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26903 A review whose writer installed later

- **Parent / sub-features:** child of MKT-26900, children MKT-26903.1 (the later install), MKT-26903.2 (the user), MKT-26903.3 (limits)
- **What it does:** Leaves an early review's own mark in place when its writer installs later, and never rewrites the review as a user's.
- **Rules and edge cases:**
  - 1. A review written before installing keeps its mark when its writer installs, on the rule in MKT-26900.
  - 2. The app never rewrites an early review into a user's review, on the rule in MKT-26904.
  - 3. A reader who installs after reviewing sees their own review and the option to write a new one, on the rule in MKT-26903.
  - 4. The app never edits the early review's own words, on the rule in MKT-17600.
  - 5. A reader who writes a second review after installing has two reviews, on the rule in MKT-26903.
  - 6. The app never counts two reviews from one reader twice in the rating figure, on the rule in MKT-26904.
  - 7. A reader who deletes the early review leaves the second one in place, on the rule in MKT-26903.
- **Data:** the reviews and what their writer used.
- **API and events:** none.
- **UI:** the item page; states: early review plus a later one.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own reviews.
- **Dependencies:** MKT-26900.
- **Acceptance:**
  - [ ] Mark kept.
  - [ ] Nothing rewritten.
  - [ ] Second review allowed.
  - [ ] Rating counted once.
  - [ ] Early delete leaves the other.
- **Test plan:** unit (later install path), manual script (review an item, install it, review again).
- **Sources:** our design.
- **Baseline:** no rule covers a review whose writer installed later at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26904 What an early review never changes

- **Parent / sub-features:** child of MKT-26900, children MKT-26904.1 (the limits), MKT-26904.2 (the user), MKT-26904.3 (limits)
- **What it does:** Keeps an early review a reader's own words, and never a change to the item's own files, its install count, or another reader's review.
- **Rules and edge cases:**
  - 1. An early review never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. An early review never changes the item's own install count, on the rule in MKT-13200.
  - 3. An early review never changes another reader's own review, on the rule in MKT-26900.
  - 4. An early review never changes the item's own description or screenshots, on the rule in MKT-26904.
  - 5. An early review never changes what a search finds for the item, on the rule in MKT-26904.
  - 6. An early review never changes the publisher's own public reply, on the rule in MKT-23400.
  - 7. An early review never changes the reader's own installed list, on the rule in MKT-26903.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any early review.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own reviews.
- **Dependencies:** MKT-26900.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Counts kept.
  - [ ] Other reviews kept.
  - [ ] Listing kept.
  - [ ] Installed list kept.
- **Test plan:** unit (no stored change beyond the review), manual script (write an early review and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what an early review never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
