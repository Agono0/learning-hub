# 07.210 Design marketplace: a review with no words

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A review a reader edits is MKT-17600, a publisher who answers a review is MKT-18501, and an item's own record is described in `packages/core/src/plugin.ts`.

### MKT-21000 A review with no words

- **Parent / sub-features:** child of MKT-17600, children MKT-21000.1 (the review), MKT-21000.2 (the reader), MKT-21000.3 (limits)
- **What it does:** Lets a reader leave a rating without words, and never shows an empty space where a review's text would be.
- **Rules and edge cases:**
  - 1. A rating with no words shows its own figure and the app never shows an empty paragraph beside it.
  - 2. The app never asks the reader to write something before the rating counts.
  - 3. The app never fills the space with words of its own.
  - 4. A reader can add words to a rating later and the app never keeps two reviews for one item, on the rule in MKT-17600.
  - 5. The app never counts a rating with no words as a review in the count a reader sees, on the rule in MKT-21003.
  - 6. A publisher sees a rating with no words as any other rating and the app never tells them there is nothing to answer, on the rule in MKT-18501.
  - 7. The app never sends a rating with no words anywhere and never uses it as a report, on the rule in MKT-20102.
- **Data:** the reader's own rating for the item.
- **API and events:** none.
- **UI:** the item page; states: rating only, rating with words.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's reviews.
- **Dependencies:** MKT-17600.
- **Acceptance:**
  - [ ] No empty space.
  - [ ] Nothing required.
  - [ ] Nothing filled in.
  - [ ] One review kept.
  - [ ] Nothing sent.
- **Test plan:** unit (rating with no words), manual script (rate an item and leave the text empty).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's reviews at commit 37105ab and no rule covers a rating with no words.
- **Arabic and RTL:** The figure stays in Latin digits inside a right to left page.

### MKT-21001 A rating with no review

- **Parent / sub-features:** child of MKT-21000, children MKT-21001.1 (the figure), MKT-21001.2 (the reader), MKT-21001.3 (limits)
- **What it does:** Keeps an item's own average honest when most of its ratings carry no words, and never shows a figure worked out from one rating.
- **Rules and edge cases:**
  - 1. The item's own figure counts every rating and the app never leaves out the ones with no words, on the rule in MKT-13200.
  - 2. The app never shows a figure worked out from fewer ratings than it says.
  - 3. The app never shows an item with no ratings as an item with a low figure.
  - 4. The app never rounds a figure up to make an item look better and keeps the same rounding for every item.
  - 5. A rating the reader withdraws leaves the figure and the app never keeps it, on the rule in MKT-17601.
  - 6. The app never shows the figure differently on the listing and on the item's own page, on the rule in MKT-19300.
  - 7. A publisher's own view shows the same figure a reader sees.
- **Data:** the item's own ratings.
- **API and events:** none.
- **UI:** the item page; states: ratings with no words.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's reviews.
- **Dependencies:** MKT-21000.
- **Acceptance:**
  - [ ] Every rating counted.
  - [ ] Figure matches the count.
  - [ ] No figure without ratings.
  - [ ] Same rounding.
  - [ ] Same in both places.
- **Test plan:** unit (average from ratings only), manual script (rate an item from two accounts with no words).
- **Sources:** our design.
- **Baseline:** no rule covers an item's figure when ratings carry no words at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21002 A review the reader leaves empty on purpose

- **Parent / sub-features:** child of MKT-21000, children MKT-21002.1 (the reader), MKT-21002.2 (the item), MKT-21002.3 (limits)
- **What it does:** Keeps a reader from posting an empty review by mistake, and never blocks one they meant to leave as a rating only.
- **Rules and edge cases:**
  - 1. A reader who presses to post with no words and no rating sees one line and the app never posts an empty review.
  - 2. A reader who leaves a rating and no words posts it without a line.
  - 3. The app never adds a placeholder word to make a review post.
  - 4. The app never keeps an empty review as a draft, on the rule in MKT-20900.
  - 5. A reader who deletes their words after posting leaves the rating and the app never removes it with the words, on the rule in MKT-17600.
  - 6. The line follows the reader's own language.
  - 7. The app never shows the line again after the reader writes something.
- **Data:** the reader's own rating and words.
- **API and events:** none.
- **UI:** the review form; states: empty, rating only, with words.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's reviews.
- **Dependencies:** MKT-21000.
- **Acceptance:**
  - [ ] Empty post refused.
  - [ ] Rating only allowed.
  - [ ] No placeholder.
  - [ ] No empty draft.
  - [ ] Words removed, rating kept.
- **Test plan:** unit (empty post refused), manual script (press post with the form empty).
- **Sources:** our design.
- **Baseline:** no rule covers an empty review at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's own direction.

### MKT-21003 How a review with no words is counted

- **Parent / sub-features:** child of MKT-21000, children MKT-21003.1 (the count), MKT-21003.2 (the reader), MKT-21003.3 (limits)
- **What it does:** Says plainly how many ratings an item has, and never shows a count of words as a count of readers.
- **Rules and edge cases:**
  - 1. The count a reader sees is the number of ratings and the app never counts only the ones with words, on the rule in MKT-19302.
  - 2. The app never shows two counts for one item.
  - 3. A count of one shows as one and the app never writes it as a plural.
  - 4. The app never counts a rating twice when a reader adds words to it.
  - 5. A rating the reader withdraws leaves the count one lower, on the rule in MKT-17601.
  - 6. The app never shows the count in a place a reader could take for a count of installs, on the rule in MKT-13204.
  - 7. The app never shows a count on an item with none.
- **Data:** the item's own ratings.
- **API and events:** none.
- **UI:** the item page; states: any count.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's reviews.
- **Dependencies:** MKT-21000.
- **Acceptance:**
  - [ ] One count.
  - [ ] Ratings counted.
  - [ ] Never twice.
  - [ ] Withdrawal lowers it.
  - [ ] Not taken for installs.
- **Test plan:** unit (count of ratings), manual script (add words to a rating and read the count).
- **Sources:** our design.
- **Baseline:** no rule covers how a rating with no words is counted at commit 37105ab.
- **Arabic and RTL:** The count follows the page's own direction.

### MKT-21004 What a review with no words never does

- **Parent / sub-features:** child of MKT-21000, children MKT-21004.1 (the limits), MKT-21004.2 (the reader), MKT-21004.3 (limits)
- **What it does:** Keeps a rating a reader's own note about an item, and never a lever the publisher can work.
- **Rules and edge cases:**
  - 1. A rating with no words never changes the item's own page in any way the publisher can see beyond the figure, on the rule in MKT-21001.
  - 2. A rating with no words never reaches another item, on the rule in MKT-17602.
  - 3. A rating with no words never appears on a listing's own preview, on the rule in MKT-5000.
  - 4. A rating with no words never changes an item's own place in a list of results, on the rule in MKT-19900.
  - 5. A rating with no words never shows the reader's own account to anyone, on the rule in MKT-20102.
  - 6. A rating with no words never survives the item being withdrawn as a separate page, on the rule in MKT-9900.
  - 7. A rating with no words never reaches a reader who has not opened the item.
- **Data:** the reader's own rating.
- **API and events:** none.
- **UI:** the item page; states: any rating.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's reviews.
- **Dependencies:** MKT-21000.
- **Acceptance:**
  - [ ] Nothing beyond the figure.
  - [ ] Not on another item.
  - [ ] Not on a preview.
  - [ ] Account not shown.
  - [ ] Nothing reaches other readers.
- **Test plan:** unit (rating has no other effect), manual script (rate an item with no words and open its listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a rating with no words never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
