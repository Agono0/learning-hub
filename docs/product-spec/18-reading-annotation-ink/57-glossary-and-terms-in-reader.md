# 18.57 Glossary and terms in the reader

**Status:** reachable - `packages/core/src/terms/cards.ts` exists and the import graph reaches it; `packages/core/tests/cards.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Built in `feat/L7j`: `packages/core/src/terms/` with the eight entries' pure functions and 35 tests. No screen, no route and no table yet; those wait on the migration and the reading UI head. Template: `../00-entry-template.md`. These entries cover user kept term lists and definitions linked to text. Core reading is 18.4.

### TXM-001 Term list per document

- **Parent / sub-features:** TXM-000 terms. Children TXM-002 to TXM-008.
- **What it does:** Users add terms with definitions and see them listed.
- **Rules and edge cases:**
  1. Add from selection.
  2. Edit and delete.
  3. Per document and per course.
  4. Search.
  5. Export.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/terms/list.ts` (new), tests `packages/core/tests/list.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Term saved with anchor.
- **Test plan:** Unit, `packages/core/tests/terms-list.test.ts`, `describe('TXM-001 term list')`: add with an anchor, add twice is one term and never overwrites a definition, same spelling in two documents is two terms, edit touches only that term, deleting a term drops the links that pointed at it, filter by document and course, Arabic variants sort beside their own spelling.
- **Sources:** our design
- **Baseline:** `[x]` the term list, its anchors, per document and per course filtering and the sort. `[ ]` the list screen itself, and the term rows in the database, wait on the migration and the reading UI head.
- **Arabic and RTL:** matching folds Arabic diacritics, alef and ya variants and ta marbuta through the shared `normalizeArabic`, so a term typed without diacritics underlines the word written with them, and the offsets point at the original text.

### TXM-002 Term highlighting in text

- **Parent / sub-features:** TXM-001.
- **What it does:** Known terms are underlined lightly on request.
- **Rules and edge cases:**
  1. Off default.
  2. Underline style.
  3. Tap to see.
  4. Performance cap.
  5. Arabic matching with diacritics ignored.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/terms/highlight.ts` (new), tests `packages/core/tests/highlight.test.ts` (new)
- **Dependencies:** TXM-001
- **Acceptance:**
  - [ ] Underline toggles.
- **Test plan:** Unit, `packages/core/tests/terms-find.test.ts`, `describe('TXM-002 term highlighting')`: hits point at the original offsets, Arabic with diacritics matches a term without them, the longer term wins where two overlap, the match cap holds, a one letter term is ignored, empty text or no terms returns nothing.
- **Sources:** our design
- **Baseline:** `[x]` the matching, the offsets, the Arabic folding and the cap. `[ ]` the underline style and the tap to see panel are UI, and land with the reading UI head.
- **Arabic and RTL:** matching folds Arabic diacritics, alef and ya variants and ta marbuta through the shared `normalizeArabic`, so a term typed without diacritics underlines the word written with them, and the offsets point at the original text.

### TXM-003 Look up in system dictionary

- **Parent / sub-features:** TXM-001.
- **What it does:** A look up action uses the platform dictionary.
- **Rules and edge cases:**
  1. No paid dictionary.
  2. Language pick.
  3. Fallback message.
  4. Add result to term list.
  5. Offline where OS allows.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/terms/lookup.ts` (new), tests `packages/core/tests/lookup.test.ts` (new)
- **Dependencies:** TXM-001
- **Acceptance:**
  - [ ] Look up opens.
- **Test plan:** Unit, `packages/core/tests/terms-find.test.ts`, `describe('TXM-003 dictionary lookup')`: a lookup is planned in the chosen language, and a platform with no dictionary gets the fallback status instead of a blank panel.
- **Sources:** our design
- **Baseline:** `[x]` the lookup plan and its fallback. `[ ]` the platform dictionary call itself is a client capability; the fallback message needs EN and AR strings with the reading UI head.
- **Arabic and RTL:** matching folds Arabic diacritics, alef and ya variants and ta marbuta through the shared `normalizeArabic`, so a term typed without diacritics underlines the word written with them, and the offsets point at the original text.

### TXM-004 Course glossary

- **Parent / sub-features:** TXM-001.
- **What it does:** A course level glossary merges terms from many documents.
- **Rules and edge cases:**
  1. Merge by name.
  2. Show sources.
  3. Conflicts listed.
  4. Sort.
  5. Export.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/terms/course.ts` (new), tests `packages/core/tests/course.test.ts` (new)
- **Dependencies:** TXM-001
- **Acceptance:**
  - [ ] Merged list shows sources.
- **Test plan:** Unit, `packages/core/tests/terms-glossary.test.ts`, `describe('TXM-004 course glossary')`: one term from two documents merges with both sources kept, two definitions are listed as a conflict, an empty definition is not a conflict, entries sort by the folded key.
- **Sources:** our design
- **Baseline:** `[x]` the merge, the sources, the conflict list and the sort. `[ ]` the glossary screen and its export control are UI.
- **Arabic and RTL:** matching folds Arabic diacritics, alef and ya variants and ta marbuta through the shared `normalizeArabic`, so a term typed without diacritics underlines the word written with them, and the offsets point at the original text.

### TXM-005 Term cards for review

- **Parent / sub-features:** TXM-001.
- **What it does:** Terms can become review cards.
- **Rules and edge cases:**
  1. Uses RCV.
  2. Front term back definition.
  3. Edit.
  4. Undo.
  5. Deck.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/terms/cards.ts` (new), tests `packages/core/tests/cards.test.ts` (new)
- **Dependencies:** RCV-001
- **Acceptance:**
  - [ ] Card created.
- **Test plan:** Unit, `packages/core/tests/terms-glossary.test.ts`, `describe('TXM-005 term cards')`: a term with a definition makes a front/back card, and a term with no definition is skipped and named.
- **Sources:** our design
- **Baseline:** `[x]` the card mapping and the refusal of an empty back. `[ ]` creating the card in the review deck is the RCV path, not built here.
- **Arabic and RTL:** matching folds Arabic diacritics, alef and ya variants and ta marbuta through the shared `normalizeArabic`, so a term typed without diacritics underlines the word written with them, and the offsets point at the original text.

### TXM-006 Term links between entries

- **Parent / sub-features:** TXM-001.
- **What it does:** Terms can link to other terms.
- **Rules and edge cases:**
  1. Two way.
  2. Broken link style.
  3. Graph view not required.
  4. List of links.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/terms/links.ts` (new), tests `packages/core/tests/links.test.ts` (new)
- **Dependencies:** TXM-001
- **Acceptance:**
  - [ ] Two way links.
- **Test plan:** Unit, `packages/core/tests/terms-list.test.ts`, `describe('TXM-006 term links')`: links go both ways, a self link and a link to a missing term are refused with a reason, unlinking clears both sides, a link whose target is gone is reported as broken.
- **Sources:** our design
- **Baseline:** `[x]` two way links, the refusals and broken link detection. `[ ]` the list view and the keyboard path are UI.
- **Arabic and RTL:** matching folds Arabic diacritics, alef and ya variants and ta marbuta through the shared `normalizeArabic`, so a term typed without diacritics underlines the word written with them, and the offsets point at the original text.

### TXM-007 Import and export terms

- **Parent / sub-features:** TXM-001.
- **What it does:** Terms import and export as csv.
- **Rules and edge cases:**
  1. Columns.
  2. Encoding.
  3. Errors.
  4. Merge.
  5. Round trip.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/terms/csv.ts` (new), tests `packages/core/tests/csv.test.ts` (new)
- **Dependencies:** SPT-003
- **Acceptance:**
  - [ ] Round trip.
- **Test plan:** Unit, `packages/core/tests/terms-glossary.test.ts`, `describe('TXM-007 term CSV')`: a round trip keeps every field including commas and quotes, a byte order mark is stripped, a file with no header row imports, a row with no term is an error with its row number, and Arabic survives the round trip.
- **Sources:** our design
- **Baseline:** `[x]` export, import, quoting, the byte order mark, the header row and the row errors. `[ ]` the import and export controls are UI.
- **Arabic and RTL:** matching folds Arabic diacritics, alef and ya variants and ta marbuta through the shared `normalizeArabic`, so a term typed without diacritics underlines the word written with them, and the offsets point at the original text.

### TXM-008 Term search and filters

- **Parent / sub-features:** TXM-001.
- **What it does:** Search and filter by course, tag and source.
- **Rules and edge cases:**
  1. Filters.
  2. Highlights.
  3. Counts.
  4. Arabic normalization.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/terms/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** TXM-001
- **Acceptance:**
  - [ ] Filters combine.
- **Test plan:** Unit, `packages/core/tests/terms-find.test.ts`, `describe('TXM-008 term search and filters')`: filters combine, the search covers the term and the definition, Arabic matches without its diacritics, and the counts follow the filtered set.
- **Sources:** our design
- **Baseline:** `[x]` the filters, the Arabic search and the counts. `[ ]` the search field and the keyboard path are UI.
- **Arabic and RTL:** matching folds Arabic diacritics, alef and ya variants and ta marbuta through the shared `normalizeArabic`, so a term typed without diacritics underlines the word written with them, and the offsets point at the original text.
