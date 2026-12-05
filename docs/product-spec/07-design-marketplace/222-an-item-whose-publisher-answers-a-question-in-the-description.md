# 07.222 Design marketplace: an item whose publisher answers a question in the description

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A question a reader asks a publisher is MKT-19600, an answer a publisher writes is MKT-19601, and a listing's record is described in `packages/core/src/plugin.ts`.

### MKT-22200 An item whose publisher answers a question in the description

- **Parent / sub-features:** child of MKT-19601, children MKT-22200.1 (the answer), MKT-22200.2 (the reader), MKT-22200.3 (limits)
- **What it does:** Lets a publisher fold a question they answered often into the item's own description, and never leaves the reader to find the question again.
- **Rules and edge cases:**
  - 1. A question the publisher answered in the description shows with its answer and the app never shows the answer without the question, on the rule in MKT-19601.
  - 2. The app never marks the answer as a review or a rating, on the rule in MKT-17600.
  - 3. A reader who reads the answer sees who wrote it, on the rule in MKT-20502.
  - 4. The app never shows the reader's own name beside a question they asked, on the rule in MKT-19600.
  - 5. The app never counts the answer in the item's own count of reviews.
  - 6. A publisher who removes the answer leaves the description as it was before, on the rule in MKT-22204.
  - 7. The app never shows the answer in a search result beyond the description's first words, on the rule in MKT-22003.
- **Data:** the listing's own description and the answered question.
- **API and events:** none.
- **UI:** the listing; states: description with an answer.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-19601.
- **Acceptance:**
  - [ ] Question with answer.
  - [ ] Not a review.
  - [ ] Author shown.
  - [ ] Reader not named.
  - [ ] Not counted.
- **Test plan:** unit (answer text), manual script (answer a question in the description and read the listing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds a listing's description at commit 37105ab and no rule covers an answered question in it.
- **Arabic and RTL:** The answer follows the page's own direction.

### MKT-22201 An answer the publisher links to the question

- **Parent / sub-features:** child of MKT-22200, children MKT-22201.1 (the link), MKT-22201.2 (the reader), MKT-22201.3 (limits)
- **What it does:** Lets a reader jump from an answer in the description to the question thread it came from, and never shows them a thread they cannot open.
- **Rules and edge cases:**
  - 1. An answer in the description carries a link to its own question and the app never links to a question the reader cannot open, on the rule in MKT-19600.
  - 2. A reader who follows the link finds the question and the answer in the thread.
  - 3. The app never shows the answer's own link to a reader who cannot see the thread.
  - 4. The app never breaks the link when the question is answered again, on the rule in MKT-19601.
  - 5. The app never counts a follow as a reading of the listing.
  - 6. A question that was withdrawn leaves the answer in the description without a link, on the rule in MKT-19802.
  - 7. The app never shows the reader's own place in the thread to the publisher, on the rule in MKT-21904.
- **Data:** the answer's own link.
- **API and events:** none.
- **UI:** the listing; states: linked, unlinked.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-22200.
- **Acceptance:**
  - [ ] Link present.
  - [ ] Thread opens.
  - [ ] No dead link.
  - [ ] Link survives an answer.
  - [ ] Withdrawal handled.
- **Test plan:** unit (link text), manual script (follow an answer's link to its question).
- **Sources:** our design.
- **Baseline:** no rule covers an answer linked to its question at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22202 An answer the publisher writes in another language

- **Parent / sub-features:** child of MKT-22200, children MKT-22202.1 (the language), MKT-22202.2 (the reader), MKT-22202.3 (limits)
- **What it does:** Keeps an answer in the language the publisher wrote it in, and never translates it for a reader.
- **Rules and edge cases:**
  - 1. An answer shows in the language it was written in and the app never translates it, on the rule in MKT-21500.
  - 2. A question in one language and an answer in another show both as written.
  - 3. The app never marks the answer as the listing's own main language, on the rule in MKT-21504.
  - 4. A reader who reads a right to left answer sees it right to left inside a left to right page.
  - 5. The app never cuts an answer in a script the app's own fonts do not hold, on the rule in MKT-21501.
  - 6. The app never shows the reader a line about the answer's own language.
  - 7. A publisher who writes the same answer twice in two languages has two answers, on the rule in MKT-22200.
- **Data:** the listing's own description and the answered question.
- **API and events:** none.
- **UI:** the listing; states: any language.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-22200.
- **Acceptance:**
  - [ ] As written.
  - [ ] No translation.
  - [ ] Direction kept.
  - [ ] No line shown.
  - [ ] Two answers stay two.
- **Test plan:** unit (answer text), manual script (answer in another script and read the listing).
- **Sources:** our design.
- **Baseline:** no rule covers an answer in another language at commit 37105ab.
- **Arabic and RTL:** The answer keeps its own direction.

### MKT-22203 An answer a reader reports

- **Parent / sub-features:** child of MKT-22200, children MKT-22203.1 (the report), MKT-22203.2 (the reader), MKT-22203.3 (limits)
- **What it does:** Lets a reader report an answer in a description that breaks the marketplace's own rules, and never hides the answer on the report alone.
- **Rules and edge cases:**
  - 1. A reported answer stays on the listing until a person looks at it and the app never hides it on the report alone, on the rule in MKT-20700.
  - 2. The app never tells the publisher who reported the answer, on the rule in MKT-20701.
  - 3. A reader who reports sees the same listing afterwards, on the rule in MKT-22200.
  - 4. The app never counts a report as a review.
  - 5. An answer a person removes leaves the description as it was before, on the rule in MKT-22204.
  - 6. The app never shows the reader a line about the report's own outcome, on the rule in MKT-20704.
  - 7. A reader who reports the same answer twice has one report, on the rule in MKT-20702.
- **Data:** the report and the answer.
- **API and events:** none.
- **UI:** the listing; states: reported.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-22200.
- **Acceptance:**
  - [ ] Answer stays.
  - [ ] Reporter not named.
  - [ ] Listing unchanged.
  - [ ] One report.
  - [ ] Removal handled.
- **Test plan:** unit (report recorded), manual script (report an answer and read the listing again).
- **Sources:** our design.
- **Baseline:** no rule covers an answer a reader reports at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-22204 What an answer in a description never changes

- **Parent / sub-features:** child of MKT-22200, children MKT-22204.1 (the limits), MKT-22204.2 (the reader), MKT-22204.3 (limits)
- **What it does:** Keeps an answer a piece of the description, and never a change to the item, its price, or the question thread.
- **Rules and edge cases:**
  - 1. An answer never changes an item's own version, on the rule in MKT-11000.
  - 2. An answer never changes an item's own price or licence line, on the rule in MKT-6000.
  - 3. An answer never changes the question thread it came from, on the rule in MKT-19601.
  - 4. An answer never changes the item's own count of reviews or its rating, on the rule in MKT-17600.
  - 5. An answer never reaches a reader who has not opened the listing, on the rule in MKT-22200.
  - 6. An answer never survives a withdrawal as a separate page, on the rule in MKT-9900.
  - 7. An answer never changes what a search finds for the item beyond its description, on the rule in MKT-19900.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any answer.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing's description.
- **Dependencies:** MKT-22200.
- **Acceptance:**
  - [ ] Item untouched.
  - [ ] Thread untouched.
  - [ ] Rating untouched.
  - [ ] Nothing reaches other readers.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change beyond the description), manual script (answer a question and read the item's other parts).
- **Sources:** our design.
- **Baseline:** no rule covers what an answer in a description never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
