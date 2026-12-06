# 18.53 Anchor stability

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/db/src/schema.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how highlights and notes stay attached when documents change. Core reading is 18.4.

### STB-001 Anchor model

- **Parent / sub-features:** STB-000 anchors. Children STB-002 to STB-008.
- **What it does:** An anchor stores quote text, prefix, suffix, position and format specific location.
- **Rules and edge cases:**
  1. Multiple strategies.
  2. Prefix and suffix 32 characters (proposal).
  3. Version of anchor format.
  4. Stored with annotation.
  5. Docs in spec.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/model.ts` (new), tests `packages/core/tests/model.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Anchor has all parts.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-002 Re anchoring after reflow

- **Parent / sub-features:** STB-001.
- **What it does:** After font or layout change anchors resolve by text, not page.
- **Rules and edge cases:**
  1. Text match first.
  2. Fuzzy fallback.
  3. Confidence label.
  4. Never silent drop.
  5. Fixtures at three sizes.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/reflow.ts` (new), tests `packages/core/tests/reflow.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Resolve at three sizes.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/anchors/index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-003 Document edits and replaced files

- **Parent / sub-features:** STB-001.
- **What it does:** When a file is replaced, anchors are re matched and unmatched ones are listed.
- **Rules and edge cases:**
  1. Report after replace.
  2. Keep unmatched as orphans.
  3. Manual re attach.
  4. Count.
  5. Undo replace.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/replace.ts` (new), tests `packages/core/tests/replace.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Orphans listed.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/anchors/index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-004 Orphaned annotations

- **Parent / sub-features:** STB-001.
- **What it does:** Orphans show their quote and let the user re attach or keep.
- **Rules and edge cases:**
  1. List view.
  2. Search in doc for text.
  3. Keep as note.
  4. Delete.
  5. Badge count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/orphans.ts` (new), tests `packages/core/tests/orphans.test.ts` (new)
- **Dependencies:** STB-003
- **Acceptance:**
  - [ ] Re attach works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/anchors/index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-005 PDF anchors

- **Parent / sub-features:** STB-001.
- **What it does:** PDF anchors use page and text positions with a text fallback.
- **Rules and edge cases:**
  1. Page index plus rects.
  2. Text fallback.
  3. Scanned PDFs use region.
  4. Rotation safe.
  5. Fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/pdf.ts` (new), tests `packages/core/tests/pdf.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Rotation safe.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-006 EPUB and HTML anchors

- **Parent / sub-features:** STB-001.
- **What it does:** Reflowable anchors use structural path plus text.
- **Rules and edge cases:**
  1. Path plus offsets.
  2. Text fallback.
  3. Versions of same book.
  4. Fixtures.
  5. Edge cases noted.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/epub.ts` (new), tests `packages/core/tests/epub.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Fallback works.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-007 Anchor performance

- **Parent / sub-features:** STB-001.
- **What it does:** Resolving many anchors stays fast.
- **Rules and edge cases:**
  1. Budget 200 ms for 500 anchors (proposal).
  2. Batch lookups.
  3. Cache results.
  4. Measure on low devices.
  5. Report.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/anchors/perf.ts` (new), tests `packages/core/tests/perf.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] Budget met on test device.
- **Test plan:** Perf test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/anchors/index.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### STB-008 Anchor tests

- **Parent / sub-features:** STB-001.
- **What it does:** Tests for anchors, written against what exists: a highlight row has no anchor at all today, so the first tests pin that fact and the rest use generated edits for the proposed anchor of STB-001.
- **Rules and edge cases:**
  1. Verified in `packages/db/src/schema.ts`: the `highlights` table holds `id`, `source_id`, `text`, `note`, `triaged`, `card_id`, `strength` (default 0.5), `last_reviewed_at`, `created_at`; it has no prefix, suffix, offset, page or path column, so a highlight cannot be shown in place in the source today.
  2. Verified in `packages/db/src/sync.ts`: the merge natural key is `src:<source_id>:txt:<text>`, so two highlights with the same text in one source merge into one, and editing the text creates a new key; the anchor design must not rely on text alone as identity.
  3. Generated edit tests: for a fixed 2000 character fixture and a quote of 40 characters, apply insert before, insert after, delete before, replace inside the quote, and reflow (whitespace change); the resolver returns the new offset or `orphan`.
  4. Resolution order (proposal): exact quote with matching prefix and suffix; exact quote alone when it is unique; fuzzy match with at least 0.85 similarity using 32 character prefix and suffix; else `orphan`.
  5. A quote that occurs 3 times resolves by prefix and suffix to the right one; if prefix and suffix tie, it returns `ambiguous` and does not guess.
  6. Performance gate (STB-007): 1000 anchors on a 500000 character document resolve in under 200 ms on the reference laptop (proposal, measured in CI as a relative budget).
  7. Property test: a random sequence of 50 edits never moves an anchor onto text that differs from the quote by more than the fuzzy limit.
- **Data:** Fixture `anchor-cases.json`: `{doc, quote, prefix, suffix, edit, expected: {offset|orphan|ambiguous}}`; seed 20 hand written cases plus a seeded generator (seed 42).
- **API and events:** `resolveAnchor(doc, anchor)` returns `{status, start?, end?, score}` (new).
- **UI:** Test only; orphans feed the STB-004 list.
- **Repo placement:** `packages/core/src/anchors/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** STB-001
- **Acceptance:**
  - [ ] The highlights schema test fails the day an anchor column is added without a test update.
  - [ ] Insert before shifts the offset by the inserted length.
  - [ ] Replace inside the quote under 15 percent changed still resolves with score at least 0.85; at 30 percent it orphans.
  - [ ] Three equal quotes resolve by prefix and suffix; a tie returns ambiguous.
  - [ ] 1000 anchors resolve within the budget.
  - [ ] 50 random edits keep the property.
- **Test plan:** Named cases: `highlight_row_has_no_anchor_columns` (existing fact), `natural_key_same_text_same_source_merges`, `insert_before_shifts_offset`, `delete_before_shifts_offset`, `reflow_whitespace_resolves`, `replace_15pct_resolves`, `replace_30pct_orphans`, `three_equal_quotes_by_context`, `tie_returns_ambiguous`, `1000_anchors_under_budget`, `random_50_edits_property`.
- **Sources:** `packages/db/src/schema.ts` (highlights table, sync_tombstones), `packages/db/src/sync.ts` (natural key) and `packages/db/tests/sync-delete-tombstones.test.ts` (read) and our design.
- **Baseline:** `[ ]` no anchor resolver exists; the highlight table has no anchor columns and its sync key is source id plus text (verified).
- **Arabic and RTL:** no direction-specific behavior.
