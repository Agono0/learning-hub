# 18.57 Glossary and terms in the reader

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover user kept term lists and definitions linked to text. Core reading is 18.4.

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
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
