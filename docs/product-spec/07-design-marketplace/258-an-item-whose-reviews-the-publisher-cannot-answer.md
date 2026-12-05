# 07.258 Design marketplace: an item whose own reviews the publisher cannot answer

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A publisher who answers a review is MKT-23400, a review with no words is MKT-21000, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-25800 An item whose own reviews the publisher cannot answer

- **Parent / sub-features:** child of MKT-23400, children MKT-25800.1 (the block), MKT-25800.2 (the publisher), MKT-25800.3 (limits)
- **What it does:** Keeps a publisher from answering a review that names another person, and never hides the review itself.
- **Rules and edge cases:**
  - 1. A review that names another person shows on the listing without an answer control, on the rule in MKT-23400.
  - 2. The app never hides a review because the publisher cannot answer it, on the rule in MKT-25804.
  - 3. A publisher who opens such a review sees why they cannot answer it, on the rule in MKT-25800.
  - 4. The app never lets a publisher answer through another listing of the same item, on the rule in MKT-17200.
  - 5. A reader who reads such a review sees the publisher's own silence as no answer, on the rule in MKT-23400.
  - 6. The app never counts a review nobody can answer as a lower rating, on the rule in MKT-17600.
  - 7. A review that names a person and is later edited to remove the name can be answered, on the rule in MKT-25801.
- **Data:** the listing's own reviews.
- **API and events:** none.
- **UI:** the listing; states: answer blocked.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-23400.
- **Acceptance:**
  - [ ] Review shown.
  - [ ] No answer control.
  - [ ] Reason shown.
  - [ ] No side door.
  - [ ] Rating unchanged.
- **Test plan:** unit (blocked path), manual script (open a review that names a person).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's own reviews at commit 37105ab and no rule covers a review that cannot be answered.
- **Arabic and RTL:** The review follows the page's own direction.

### MKT-25801 A review a reader edits after an answer

- **Parent / sub-features:** child of MKT-25800, children MKT-25801.1 (the edit), MKT-25801.2 (the reader), MKT-25801.3 (limits)
- **What it does:** Keeps a publisher's own answer beside the words it answered when a reader edits a review, and never leaves the answer looking like it replies to the new words.
- **Rules and edge cases:**
  - 1. A reader edits a review and the publisher's own answer stays with the words it answered, on the rule in MKT-23400.
  - 2. The app never shows an answer as a reply to words the reader wrote after it, on the rule in MKT-25804.
  - 3. A reader who edits a review to name a person loses the answer control for the publisher, on the rule in MKT-25800.
  - 4. The app never removes the answer when the review is edited.
  - 5. A reader who edits a review twice has one answer beside the first words, on the rule in MKT-25801.
  - 6. The app never counts an edit as a new review, on the rule in MKT-17600.
  - 7. A reader who edits a review keeps the rating they gave unless they change it, on the rule in MKT-17600.
- **Data:** the listing's own reviews and answers.
- **API and events:** none.
- **UI:** the listing; states: review edited.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25800.
- **Acceptance:**
  - [ ] Answer kept with its words.
  - [ ] Not shown as a reply to new words.
  - [ ] Control lost on a name.
  - [ ] One answer.
  - [ ] Rating kept.
- **Test plan:** unit (edit path), manual script (edit a review after an answer).
- **Sources:** our design.
- **Baseline:** no rule covers a review a reader edits after an answer at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25802 A review on an item the publisher withdrew

- **Parent / sub-features:** child of MKT-25800, children MKT-25802.1 (the withdrawal), MKT-25802.2 (the publisher), MKT-25802.3 (limits)
- **What it does:** Keeps a withdrawn item's own reviews and answers readable to the people who bought it, and never lets a publisher answer a new one.
- **Rules and edge cases:**
  - 1. A withdrawn item's own reviews stay readable to a reader who bought, on the rule in MKT-24500.
  - 2. The app never lets a publisher answer a new review on a withdrawn item, on the rule in MKT-25800.
  - 3. A publisher who withdrew an item keeps the answers they already wrote, on the rule in MKT-23400.
  - 4. The app never shows a withdrawn item's own reviews in a search, on the rule in MKT-19900.
  - 5. A reader who bought sees the reviews as they were when the item went, on the rule in MKT-25802.
  - 6. The app never counts a review on a withdrawn item as a new one when it comes back, on the rule in MKT-24500.
  - 7. A publisher who brings an item back finds its own reviews and answers as they were, on the rule in MKT-25503.
- **Data:** the listing's own reviews and answers.
- **API and events:** none.
- **UI:** the listing; states: withdrawn.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25800.
- **Acceptance:**
  - [ ] Reviews readable to buyers.
  - [ ] No new answers.
  - [ ] Past answers kept.
  - [ ] Out of search.
  - [ ] Return keeps them.
- **Test plan:** unit (withdrawn path), manual script (withdraw an item with reviews).
- **Sources:** our design.
- **Baseline:** no rule covers a review on a withdrawn item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25803 A review the publisher reports

- **Parent / sub-features:** child of MKT-25800, children MKT-25803.1 (the report), MKT-25803.2 (the publisher), MKT-25803.3 (limits)
- **What it does:** Lets a publisher report a review and never lets their own report take it down.
- **Rules and edge cases:**
  - 1. A publisher reports a review and the review stays until a person looks, on the rule in MKT-11200.
  - 2. The app never takes a review down because the publisher reported it, on the rule in MKT-25804.
  - 3. A publisher who reports a review keeps their own answer control away from it while it is open, on the rule in MKT-25800.
  - 4. The app never tells the reader who reported their review, on the rule in MKT-20701.
  - 5. A publisher who reports the same review twice has one report, on the rule in MKT-20702.
  - 6. The app never counts a report as an answer, on the rule in MKT-23400.
  - 7. A person who finds the review fine leaves it and the publisher can answer it, on the rule in MKT-23400.
- **Data:** the listing's own reviews and the report.
- **API and events:** none.
- **UI:** the listing; states: review reported.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25800.
- **Acceptance:**
  - [ ] Review stays.
  - [ ] Nothing taken down.
  - [ ] Reporter not named.
  - [ ] One report.
  - [ ] Answer after the report.
- **Test plan:** unit (report path), manual script (report a review as a publisher).
- **Sources:** our design.
- **Baseline:** no rule covers a review the publisher reports at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-25804 What a blocked answer never changes

- **Parent / sub-features:** child of MKT-25800, children MKT-25804.1 (the limits), MKT-25804.2 (the publisher), MKT-25804.3 (limits)
- **What it does:** Keeps a blocked answer a limit on the publisher, and never a change to the review, the item, or another reader's own view.
- **Rules and edge cases:**
  - 1. A blocked answer never changes the review's own words or rating, on the rule in MKT-17600.
  - 2. A blocked answer never changes what another reader sees, on the rule in MKT-25800.
  - 3. A blocked answer never changes the item's own price or version, on the rule in MKT-11000.
  - 4. A blocked answer never changes the publisher's own mark, on the rule in MKT-24100.
  - 5. A blocked answer never changes an item's own count of installs, on the rule in MKT-13200.
  - 6. A blocked answer never changes another listing's own reviews, on the rule in MKT-17200.
  - 7. A blocked answer never changes what a search finds, on the rule in MKT-19900.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any blocked answer.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's own record.
- **Dependencies:** MKT-25800.
- **Acceptance:**
  - [ ] Review untouched.
  - [ ] Others unaffected.
  - [ ] Item untouched.
  - [ ] Mark untouched.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (open a blocked review and compare).
- **Sources:** our design.
- **Baseline:** no rule covers what a blocked answer never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
