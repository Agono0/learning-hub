# 07.291 Design marketplace: an answer a reader cannot read in their own language

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing written in another language is MKT-9200, an item whose publisher answers with a file is MKT-28500, and questions live in `packages/db/src/repos/canvas.ts`.

### MKT-29100 An answer a reader cannot read in their own language

- **Parent / sub-features:** child of MKT-9200, children MKT-29100.1 (the answer), MKT-29100.2 (the reader), MKT-29100.3 (limits)
- **What it does:** Shows a reader an answer written in a language they did not ask in, and never makes it look like the reader's own language.
- **Rules and edge cases:**
  - 1. An answer in another language shows its own language beside it, on the rule in MKT-9200.
  - 2. The app never presents an answer as if it were in the reader's own language, on the rule in MKT-29104.
  - 3. A reader who asks in one language and is answered in another sees both named, on the rule in MKT-29100.
  - 4. The app never translates an answer without saying it is a translation, on the rule in MKT-29104.
  - 5. A reader who reads the answer sees it in the direction its own language runs, on the rule in MKT-29100.
  - 6. The app never counts an answer in another language as unanswered, on the rule in MKT-29102.
  - 7. A publisher who answers in the reader's own language sees no language mark, on the rule in MKT-29100.
- **Data:** the question and the answer.
- **API and events:** none.
- **UI:** the question page; states: answer in another language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-9200.
- **Acceptance:**
  - [ ] Language named.
  - [ ] Nothing passed off as the reader's language.
  - [ ] Both languages named.
  - [ ] Translations labelled.
  - [ ] Answer counted.
- **Test plan:** unit (language path), manual script (ask in one language and answer in another).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the item's own questions at commit 37105ab and no rule covers an answer in another language.
- **Arabic and RTL:** The answer runs in its own language's direction, whatever the page's own direction is.

### MKT-29101 A translation of an answer

- **Parent / sub-features:** child of MKT-29100, children MKT-29101.1 (the translation), MKT-29101.2 (the reader), MKT-29101.3 (limits)
- **What it does:** Offers a reader a translation of an answer and keeps the publisher's own words beside it, and never replaces them.
- **Rules and edge cases:**
  - 1. A translated answer keeps the publisher's own words beside the translation, on the rule in MKT-29100.
  - 2. The app never replaces a publisher's own words with a translation, on the rule in MKT-29104.
  - 3. A reader who reads the translation sees it marked as one, on the rule in MKT-29101.
  - 4. The app never translates a question back to the publisher, on the rule in MKT-29101.
  - 5. A publisher who sees their answer translated sees the translation marked, on the rule in MKT-29100.
  - 6. The app never counts a translated answer as a new answer, on the rule in MKT-29104.
  - 7. A reader who turns the translation off sees the publisher's own words, on the rule in MKT-29101.
- **Data:** the question and the answer.
- **API and events:** none.
- **UI:** the question page; states: translation shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-29100.
- **Acceptance:**
  - [ ] Original kept beside it.
  - [ ] Nothing replaced.
  - [ ] Marked as a translation.
  - [ ] Not a new answer.
  - [ ] Original on turning it off.
- **Test plan:** unit (translation path), manual script (translate an answer and read both versions).
- **Sources:** our design.
- **Baseline:** no rule covers a translation of an answer at commit 37105ab.
- **Arabic and RTL:** Each version runs in its own direction.

### MKT-29102 A question a reader asks in a language the publisher did not list

- **Parent / sub-features:** child of MKT-29100, children MKT-29102.1 (the unlisted language), MKT-29102.2 (the reader), MKT-29102.3 (limits)
- **What it does:** Takes a question in a language the publisher did not list, and never tells the reader it will not be answered.
- **Rules and edge cases:**
  - 1. A question in a language the publisher did not list is taken as any other, on the rule in MKT-29100.
  - 2. The app never tells the reader their language will not be answered, on the rule in MKT-29104.
  - 3. A reader who asks sees the languages the publisher listed, on the rule in MKT-29102.
  - 4. The app never refuses a question for its language, on the rule in MKT-29102.
  - 5. A publisher who answers in a language they did not list sees the answer posted, on the rule in MKT-29100.
  - 6. The app never counts an unanswered question in an unlisted language as a strike, on the rule in MKT-29104.
  - 7. A reader who asks again in a listed language sees it answered there, on the rule in MKT-29102.
- **Data:** the question and the publisher's own languages.
- **API and events:** none.
- **UI:** the question page; states: unlisted language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-29100.
- **Acceptance:**
  - [ ] Question taken.
  - [ ] Nothing refused for language.
  - [ ] Listed languages shown.
  - [ ] Answer posts.
  - [ ] No strike counted.
- **Test plan:** unit (unlisted path), manual script (ask a question in a language the publisher did not list).
- **Sources:** our design.
- **Baseline:** no rule covers a question in a language the publisher did not list at commit 37105ab.
- **Arabic and RTL:** Direction follows the question's own text.

### MKT-29103 An answer whose own words a reader copies

- **Parent / sub-features:** child of MKT-29100, children MKT-29103.1 (the copy), MKT-29103.2 (the reader), MKT-29103.3 (limits)
- **What it does:** Lets a reader copy an answer in its own language, and never copies the translation in its place.
- **Rules and edge cases:**
  - 1. A copied answer comes out in the publisher's own words, on the rule in MKT-29100.
  - 2. The app never copies a translation when the reader asked for the answer, on the rule in MKT-29104.
  - 3. A reader who copies a translation sees it come out marked as one, on the rule in MKT-29103.
  - 4. The app never adds a language mark to the publisher's own words, on the rule in MKT-29103.
  - 5. A reader who copies a long answer gets all of it, on the rule in MKT-29100.
  - 6. The app never counts a copy as a share of the answer, on the rule in MKT-29104.
  - 7. A publisher who sees their answer copied sees no notice of it, on the rule in MKT-29103.
- **Data:** the answer.
- **API and events:** none.
- **UI:** the question page; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-29100.
- **Acceptance:**
  - [ ] Original words copied.
  - [ ] Nothing swapped for a translation.
  - [ ] Translation marked when copied.
  - [ ] Whole answer copied.
  - [ ] Not counted as a share.
- **Test plan:** unit (copy path), manual script (copy an answer and a translation of it).
- **Sources:** our design.
- **Baseline:** no rule covers an answer whose own words a reader copies at commit 37105ab.
- **Arabic and RTL:** Copied text keeps its own direction.

### MKT-29104 What a language mark never changes

- **Parent / sub-features:** child of MKT-29100, children MKT-29104.1 (the limits), MKT-29104.2 (the reader), MKT-29104.3 (limits)
- **What it does:** Keeps a language mark a note about which language an answer is in, and never a change to the answer or to who can read it.
- **Rules and edge cases:**
  - 1. A language mark never changes the answer's own words, on the rule in MKT-28500.
  - 2. A language mark never changes who the question was visible to, on the rule in MKT-26100.
  - 3. A language mark never changes the item's own listing language, on the rule in MKT-9200.
  - 4. A language mark never changes what a search finds for the item, on the rule in MKT-29104.
  - 5. A language mark never changes the publisher's own account, on the rule in MKT-29104.
  - 6. A language mark never changes a reader's own licence, on the rule in MKT-16200.
  - 7. A language mark never changes the answer's own place in the thread, on the rule in MKT-29104.
- **Data:** none.
- **API and events:** none.
- **UI:** the question page; states: any language mark.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the item's own questions.
- **Dependencies:** MKT-29100.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Visibility kept.
  - [ ] Listing language kept.
  - [ ] Search unchanged.
  - [ ] Thread order kept.
- **Test plan:** unit (no stored change beyond the mark), manual script (answer in another language and compare the item).
- **Sources:** our design.
- **Baseline:** no rule covers what a language mark never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
