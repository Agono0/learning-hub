# 18.44 Quote and excerpt tools

**Placement note (2026-12-02):** the repo placements below name `packages/core/src/quotes/`, but `packages/core/src/quotes.ts` already exists (the motivational quote picker, a different feature) and a file shadows a directory of the same name, so these modules live in `packages/core/src/quote-tools/`. Every test case is in `packages/core/tests/quotes.test.ts`, because the per entry names (`create.test.ts`, `collections.test.ts` and the rest) are generic enough to collide.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover pulling quotes and excerpts from documents with sources attached. Core reading is 18.4.

### QTA-001 Create a quote from a selection

- **Parent / sub-features:** QTA-000 quotes. Children QTA-002 to QTA-008.
- **What it does:** Selecting text creates a quote card with source, page label and location.
- **Rules and edge cases:**
  1. One action from the selection toolbar.
  2. Stores exact text and an anchor.
  3. Anchor survives reflow.
  4. Source link opens the spot.
  5. Length cap 2000 characters (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/quotes/create.ts` (new), tests `packages/core/tests/create.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Quote stores anchor.
  - [ ] Link opens the right spot.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/quote-tools/create.ts`: a selection becomes a quote with the exact text, the source document, an optional page label and the anchor carried as it came, with an empty selection, a 2001 character selection and a source with no document refused. The card heading and the source link target are derived, not stored twice. `[ ]` the selection toolbar action and the card are UI.
- **Arabic and RTL:** quote search folds Arabic so a quote saved with أ is found by typing ا, and an Arabic source keeps its own direction in the export. The 10 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-quotes.ts` in both locales, with the collection count using all six Arabic plural categories.

### QTA-002 Quote collections

- **Parent / sub-features:** QTA-001.
- **What it does:** Quotes can be grouped into collections per course or topic.
- **Rules and edge cases:**
  1. Many to many.
  2. Reorder by hand.
  3. Collection export as text.
  4. Rename and delete.
  5. Counts shown.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/quotes/collections.ts` (new), tests `packages/core/tests/collections.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Quote in two collections.
  - [ ] Export works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/quote-tools/collections.ts`: many to many membership without duplicates, hand ordering where a move is a move and not a sort, rename, a delete that keeps the quotes and drops only the grouping, and counts per collection. `[ ]` the collection screen is UI.
- **Arabic and RTL:** quote search folds Arabic so a quote saved with أ is found by typing ا, and an Arabic source keeps its own direction in the export. The 10 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-quotes.ts` in both locales, with the collection count using all six Arabic plural categories.

### QTA-003 Quote with comment

- **Parent / sub-features:** QTA-001.
- **What it does:** Each quote can carry the user's comment kept apart from the quoted text.
- **Rules and edge cases:**
  1. Two fields.
  2. Comment editable.
  3. Export marks both.
  4. Quote text read only.
  5. Search covers both.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/quotes/comment.ts` (new), tests `packages/core/tests/comment.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Text read only.
  - [ ] Search finds comment.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/quote-tools/comment.ts`: the reader's comment in its own field with no setter for the quoted text, clearing a comment by saving an empty one, and an export block that marks which part is the comment. `[ ]` the editor is UI.
- **Arabic and RTL:** quote search folds Arabic so a quote saved with أ is found by typing ا, and an Arabic source keeps its own direction in the export. The 10 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-quotes.ts` in both locales, with the collection count using all six Arabic plural categories.

### QTA-004 Fair use length warning

- **Parent / sub-features:** QTA-001.
- **What it does:** Long quotes show a gentle reminder to quote briefly when exporting.
- **Rules and edge cases:**
  1. Threshold 300 words (proposal).
  2. Only a note.
  3. Setting to hide.
  4. No legal advice claimed.
  5. Applies on export only.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/quotes/length.ts` (new), tests `packages/core/tests/length.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Note appears above threshold.
  - [ ] Hide setting works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/quote-tools/length.ts`: the 300 word guide, the note only on export, and a setting that hides it. The note says a shorter excerpt is easier to read and share and claims nothing about the law. `[ ]` the note's placement in the export sheet is UI.
- **Arabic and RTL:** quote search folds Arabic so a quote saved with أ is found by typing ا, and an Arabic source keeps its own direction in the export. The 10 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-quotes.ts` in both locales, with the collection count using all six Arabic plural categories.

### QTA-005 Quote to citation line

- **Parent / sub-features:** QTA-001.
- **What it does:** A quote exports with a citation in the chosen style.
- **Rules and edge cases:**
  1. Uses CIT entries.
  2. Page label included.
  3. Missing metadata marked.
  4. Plain and rich forms.
  5. Arabic sources keep order.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/quotes/citation.ts` (new), tests `packages/core/tests/citation.test.ts` (new)
- **Dependencies:** CIT-001
- **Acceptance:**
  - [ ] Citation present.
  - [ ] Missing fields flagged.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/quote-tools/citation.ts`: a citation line built from the fields the source actually carries, with every absent field named in `missing` rather than guessed, the page label taken from the quote when the citation has none, and plain and rich forms. `[ ]` the CIT entry store itself is not in this branch; the fields come from the caller.
- **Arabic and RTL:** quote search folds Arabic so a quote saved with أ is found by typing ا, and an Arabic source keeps its own direction in the export. The 10 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-quotes.ts` in both locales, with the collection count using all six Arabic plural categories.

### QTA-006 Detect moved or changed source text

- **Parent / sub-features:** QTA-001.
- **What it does:** If the source text changes, the quote is flagged as stale.
- **Rules and edge cases:**
  1. Compare stored text to anchor result.
  2. Flag stale.
  3. Offer to re anchor.
  4. Keep the old text.
  5. Never auto edit.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/quotes/stale.ts` (new), tests `packages/core/tests/stale.test.ts` (new)
- **Dependencies:** ANN-003
- **Acceptance:**
  - [ ] Stale flag shown.
  - [ ] Old text kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/quote-tools/stale.ts`: a quote compared against what the anchor finds now, reported as current, moved, changed or missing, a flag that moves without the stored words ever being rewritten, and a re-anchor that stores a new anchor and keeps the text. `[ ]` resolving the anchor against a live source is the anchor module's work and the re-anchor prompt is UI.
- **Arabic and RTL:** quote search folds Arabic so a quote saved with أ is found by typing ا, and an Arabic source keeps its own direction in the export. The 10 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-quotes.ts` in both locales, with the collection count using all six Arabic plural categories.

### QTA-007 Quote search and filters

- **Parent / sub-features:** QTA-001.
- **What it does:** Search quotes by text, source, tag and date.
- **Rules and edge cases:**
  1. Local index.
  2. Filters combine.
  3. Highlight matches.
  4. Arabic normalization.
  5. Results keyboard navigable.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/quotes/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Filters combine.
  - [ ] Arabic matches.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/quote-tools/search.ts`: search over text, comment, source title and tags with the app's Arabic folding, hit ranges mapped onto the original text, a flag saying the match was in the comment rather than the quote, and filters by collection, tag, source document and staleness that combine rather than replace each other. `[ ]` the result rows and the keyboard walk are UI.
- **Arabic and RTL:** quote search folds Arabic so a quote saved with أ is found by typing ا, and an Arabic source keeps its own direction in the export. The 10 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-quotes.ts` in both locales, with the collection count using all six Arabic plural categories.

### QTA-008 Quote export and share

- **Parent / sub-features:** QTA-001.
- **What it does:** Export quotes as text or markdown with sources.
- **Rules and edge cases:**
  1. Markdown option.
  2. Include comments option.
  3. Order by collection.
  4. No private tags.
  5. File name from collection.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/quotes/export.ts` (new), tests `packages/core/tests/export.test.ts` (new)
- **Dependencies:** QTA-002
- **Acceptance:**
  - [ ] Markdown valid.
  - [ ] Private tags excluded.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[x]` `packages/core/src/quote-tools/export.ts`: text and Markdown forms, collection order when a collection is given, comments only when asked for, tags the reader marked private left out, a file name from the collection, and the length note carried on the export. `[ ]` writing the file and sharing it are UI.
- **Arabic and RTL:** quote search folds Arabic so a quote saved with أ is found by typing ا, and an Arabic source keeps its own direction in the export. The 10 message keys are in `packages/core/src/i18n/catalogs/lanes/a18-quotes.ts` in both locales, with the collection count using all six Arabic plural categories.
