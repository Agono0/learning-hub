# 18.44 Quote and excerpt tools

**Baseline recheck, 2026-12-05, main 02520e002e:** 8 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/excerpts/create.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/excerpts/collections.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/excerpts/comment.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/excerpts/length.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/excerpts/citation.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/excerpts/stale.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/excerpts/search.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/excerpts/export.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
