# 07.311 Design marketplace: an item a reader asks the publisher to translate

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing in another language is MKT-9200, an answer a reader cannot read is MKT-29100, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-31100 An item a reader asks the publisher to translate

- **Parent / sub-features:** child of MKT-29100, children MKT-31100.1 (the ask), MKT-31100.2 (the publisher), MKT-31100.3 (limits)
- **What it does:** Lets a reader ask a publisher for words in their own language, and never translates the listing on its own.
- **Rules and edge cases:**
  - 1. A reader asks a publisher for a listing in their own language in one step, on the rule in MKT-29100.
  - 2. The app never translates a listing on its own, on the rule in MKT-31104.
  - 3. A reader who asks sees their own language named in the ask, on the rule in MKT-31100.
  - 4. The app never shows a reader another reader's own ask, on the rule in MKT-31100.
  - 5. A publisher who answers sees the reader's own language and nothing else, on the rule in MKT-31101.
  - 6. The app never counts an ask as a sale, on the rule in MKT-31104.
  - 7. A reader who withdraws the ask keeps the listing, on the rule in MKT-31100.
- **Data:** the reader's own ask.
- **API and events:** none.
- **UI:** the item page; states: translation asked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-29100.
- **Acceptance:**
  - [ ] One step to ask.
  - [ ] Nothing translated alone.
  - [ ] Language named.
  - [ ] Other asks hidden.
  - [ ] Withdraw keeps the listing.
- **Test plan:** unit (ask path), manual script (ask for a translation and withdraw it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers asking a publisher to translate.
- **Arabic and RTL:** The ask reads in the reader's own direction.

### MKT-31101 A publisher who answers with words in another language

- **Parent / sub-features:** child of MKT-31100, children MKT-31101.1 (the answer), MKT-31101.2 (the publisher), MKT-31101.3 (limits)
- **What it does:** Lets a publisher answer in the reader's language, and never replaces the listing's own words with it.
- **Rules and edge cases:**
  - 1. A publisher answers an ask in the reader's own language, on the rule in MKT-31100.
  - 2. The app never replaces the listing's own words with an answer, on the rule in MKT-31104.
  - 3. A publisher who answers sees the answer beside the question, on the rule in MKT-31101.
  - 4. The app never checks a publisher's own translation for mistakes, on the rule in MKT-31101.
  - 5. A reader who reads the answer sees it in their own language, on the rule in MKT-31100.
  - 6. The app never counts an answer as a second listing, on the rule in MKT-31104.
  - 7. A publisher who answers twice sees one thread, on the rule in MKT-31101.
- **Data:** the answer's own words.
- **API and events:** none.
- **UI:** the publisher's own page; states: answered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31100.
- **Acceptance:**
  - [ ] Answer in the reader's language.
  - [ ] Listing words kept.
  - [ ] Answer beside the question.
  - [ ] No checking.
  - [ ] One thread.
- **Test plan:** unit (answer path), manual script (answer an ask in Arabic and read it as the reader).
- **Sources:** our design.
- **Baseline:** no rule covers a publisher who answers in another language at commit 37105ab.
- **Arabic and RTL:** The answer reads in its own direction.

### MKT-31102 A listing whose own words are in two languages

- **Parent / sub-features:** child of MKT-31100, children MKT-31102.1 (the two languages), MKT-31102.2 (the publisher), MKT-31102.3 (limits)
- **What it does:** Shows a reader the listing's own language that matches theirs, and never mixes two languages in one field.
- **Rules and edge cases:**
  - 1. A listing with two languages shows the reader the one that matches theirs, on the rule in MKT-9200.
  - 2. The app never mixes two languages in one field, on the rule in MKT-31104.
  - 3. A publisher who writes two languages sees them in separate fields, on the rule in MKT-31102.
  - 4. The app never shows a reader a language they did not pick, on the rule in MKT-31102.
  - 5. A reader whose language is missing sees the listing's own first language, on the rule in MKT-31100.
  - 6. The app never counts two languages as two listings, on the rule in MKT-31104.
  - 7. A publisher who removes one language sees the listing in the other, on the rule in MKT-31102.
- **Data:** the listing's own languages.
- **API and events:** none.
- **UI:** the item page; states: two languages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31100.
- **Acceptance:**
  - [ ] Matching language shown.
  - [ ] Fields kept apart.
  - [ ] First language as fallback.
  - [ ] One listing.
  - [ ] Other language kept.
- **Test plan:** unit (two-language path), manual script (publish a listing in two languages and read it in each).
- **Sources:** our design.
- **Baseline:** no rule covers a listing whose own words are in two languages at commit 37105ab.
- **Arabic and RTL:** Each field reads in its own direction.

### MKT-31103 An ask the publisher cannot answer in the reader's language

- **Parent / sub-features:** child of MKT-31100, children MKT-31103.1 (the gap), MKT-31103.2 (the publisher), MKT-31103.3 (limits)
- **What it does:** Says plainly when a publisher has no words in a reader's language, and never leaves the ask unanswered with no sign.
- **Rules and edge cases:**
  - 1. A publisher who cannot answer in a reader's language says so in one plain line, on the rule in MKT-31100.
  - 2. The app never marks the ask as answered without words, on the rule in MKT-31104.
  - 3. A reader who sees the line can read the answer in the publisher's own language, on the rule in MKT-31103.
  - 4. The app never translates the publisher's own answer for them, on the rule in MKT-31103.
  - 5. A publisher who answers in their own language sees the reader's ask kept beside it, on the rule in MKT-31100.
  - 6. The app never counts the line as a refusal, on the rule in MKT-31104.
  - 7. A reader who asks again in the publisher's language sees a plain answer, on the rule in MKT-31103.
- **Data:** the ask's own state.
- **API and events:** none.
- **UI:** the item page; states: no words in that language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Not marked answered.
  - [ ] Publisher's language offered.
  - [ ] Nothing translated for them.
  - [ ] Not a refusal.
- **Test plan:** unit (gap path), manual script (answer an ask in the publisher's own language only).
- **Sources:** our design.
- **Baseline:** no rule covers an ask the publisher cannot answer in the reader's language at commit 37105ab.
- **Arabic and RTL:** Both parts read in their own directions.

### MKT-31104 What a translation ask never changes

- **Parent / sub-features:** child of MKT-31100, children MKT-31104.1 (the limits), MKT-31104.2 (the publisher), MKT-31104.3 (limits)
- **What it does:** Keeps a translation ask a conversation about words, and never a change to the listing, its price or a reader's own purchase.
- **Rules and edge cases:**
  - 1. A translation ask never changes an item's own price, on the rule in MKT-25600.
  - 2. A translation ask never changes an item's own licence, on the rule in MKT-27800.
  - 3. A translation ask never changes a reader's own purchase, on the rule in MKT-31104.
  - 4. A translation ask never changes the listing's own screenshots, on the rule in MKT-31104.
  - 5. A translation ask never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A translation ask never changes another reader's own ask, on the rule in MKT-31104.
  - 7. A translation ask never changes what the marketplace stores about a reader beyond their language, on the rule in MKT-31104.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any ask.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-31100.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Screenshots kept.
  - [ ] Other asks kept.
- **Test plan:** unit (no stored change), manual script (ask for a translation and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what a translation ask never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
