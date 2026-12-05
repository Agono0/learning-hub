# 07.176 Design marketplace: a review a reader edits

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The decision and what it means is MKT-6100 and a page that states how review works is MKT-3400. Reviews are read through `packages/core/src/plugin.ts`.

### MKT-17600 A review a reader edits

- **Parent / sub-features:** child of MKT-6100, children MKT-17600.1 (the review), MKT-17600.2 (the page), MKT-17600.3 (limits)
- **What it does:** Keeps an edited review readable and counted once.
- **Rules and edge cases:**
  - 1. A review a reader edits keeps one place on the item's page and the app never shows two reviews from them.
  - 2. The app keeps the reader's own words as they saved them last and the app never keeps the earlier text beside it.
  - 3. The app keeps the reader's own mark for the item as they set it last.
  - 4. The app never shows a line saying a review was edited.
  - 5. The app keeps the review's own place in the list by its first written time, on the rule in MKT-6100.
  - 6. The app never counts an edit as a second review.
  - 7. A reader who edits a review on an item they no longer use keeps the review where it was.
- **Data:** the review and its own text.
- **API and events:** none.
- **UI:** the item page; states: review written, edited.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-6100, MKT-3400.
- **Acceptance:**
  - [ ] One review per reader.
  - [ ] Last text kept.
  - [ ] Mark kept.
  - [ ] No edited label.
  - [ ] Counted once.
- **Test plan:** unit (review update), manual script (write a review and edit it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's reviews at commit 37105ab and no rule covers an edited review.
- **Arabic and RTL:** The review follows its writer's own direction.

### MKT-17601 A review a reader deletes

- **Parent / sub-features:** child of MKT-17600, children MKT-17601.1 (the deletion), MKT-17601.2 (the mark), MKT-17601.3 (limits)
- **What it does:** Keeps a deleted review from leaving its mark on an item's average.
- **Rules and edge cases:**
  - 1. A deleted review leaves the item's page and the app never shows it as removed.
  - 2. The app keeps the item's own count of reviews without it, on the rule in MKT-6100.
  - 3. The app never keeps the reader's mark in the item's own figure after a deletion.
  - 4. The app never asks the reader why they deleted it.
  - 5. The app never shows a line after a deletion.
  - 6. The app keeps the reader able to review the item again and the app never blocks them.
  - 7. A reader who deletes a review on an item they installed keeps the item installed.
- **Data:** the item's own review count.
- **API and events:** none.
- **UI:** the item page; states: review deleted.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17600, MKT-6100.
- **Acceptance:**
  - [ ] Review gone from the page.
  - [ ] Count updated.
  - [ ] Mark removed from the figure.
  - [ ] No question asked.
  - [ ] Reader may review again.
- **Test plan:** unit (review deletion), manual script (delete a review and reopen the item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a deleted review at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17602 A review on an item that was updated

- **Parent / sub-features:** child of MKT-17600, children MKT-17602.1 (the update), MKT-17602.2 (the review), MKT-17602.3 (limits)
- **What it does:** Keeps a review written before an update readable without claiming it covers the new version.
- **Rules and edge cases:**
  - 1. A review written before an update stays on the page and the app never hides it, on the rule in MKT-7400.
  - 2. The app never marks a review as out of date on its own.
  - 3. The app keeps the item's own version beside the review's own time and the app never changes either.
  - 4. The app never reorders reviews for an update, on the rule in MKT-9400.
  - 5. The app never asks the reader to review the item again after an update.
  - 6. The app never shows a line about a review and a version.
  - 7. A reader who edits a review after an update keeps one review, on the rule in MKT-17600.
- **Data:** the review's own time.
- **API and events:** none.
- **UI:** the item page; states: review before an update.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17600, MKT-7400, MKT-9400.
- **Acceptance:**
  - [ ] Review stays.
  - [ ] No out of date mark.
  - [ ] Version and time kept.
  - [ ] Order kept.
  - [ ] One review after an edit.
- **Test plan:** unit (review and version), manual script (update an item that has a review).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a review on an item that was updated at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17603 A review with a picture

- **Parent / sub-features:** child of MKT-17600, children MKT-17603.1 (the picture), MKT-17603.2 (the review), MKT-17603.3 (limits)
- **What it does:** Keeps a picture in a review from outliving the review it belongs to.
- **Rules and edge cases:**
  - 1. A picture a reader adds to a review shows with that review and the app never shows it as a listing screenshot, on the rule in MKT-8400.
  - 2. The app keeps the picture whole and the app never crops it to a square.
  - 3. A deleted review takes its picture with it and the app never leaves the picture on the page.
  - 4. The app never shows a review's picture to a reader who cannot see reviews.
  - 5. The app never writes a description of a review's picture on its own, on the rule in MKT-17302.
  - 6. The app never shows a line about a review's picture.
  - 7. A picture over the size limit is refused in one line and the review saves without it.
- **Data:** the review and its picture.
- **API and events:** none.
- **UI:** the item page; states: review with a picture.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-17600, MKT-8400, MKT-17302.
- **Acceptance:**
  - [ ] Picture shown with its review.
  - [ ] Not cropped.
  - [ ] Removed with the review.
  - [ ] Size limit in one line.
  - [ ] Review saves without it.
- **Test plan:** unit (picture on a review), manual script (add a picture to a review and delete the review).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a picture inside a review at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-17604 What an edited review never does

- **Parent / sub-features:** child of MKT-17600, children MKT-17604.1 (no history), MKT-17604.2 (no report), MKT-17604.3 (limits)
- **What it does:** Keeps an edit from keeping an old text, notifying the publisher or counting twice.
- **Rules and edge cases:**
  - 1. An edit never keeps the earlier text anywhere a reader can find it.
  - 2. The app never tells the publisher that a review was edited.
  - 3. The app never counts an edit as an install or a new review, on the rule in MKT-13201.
  - 4. The app never reports what a reader changed in a review.
  - 5. The app never changes a reader's mark for them.
  - 6. The app never removes a review for being edited many times.
  - 7. The help states in one sentence that a review can be edited or deleted by the reader who wrote it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-17600, MKT-13201.
- **Acceptance:**
  - [ ] No earlier text kept.
  - [ ] Publisher not told.
  - [ ] Counted once.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (edit a review twice and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what an edited review may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
