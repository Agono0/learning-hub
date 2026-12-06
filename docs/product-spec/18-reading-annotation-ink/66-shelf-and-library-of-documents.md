# 18.66 Document shelf

**Baseline recheck, 2026-12-05, main 02520e002e:** 7 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `packages/core/src/shelf/covers.ts` exists and the import graph reaches it; `packages/core/tests/shelf-covers.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the shelf of documents: sorting, covers, metadata and storage. Core reading is 18.4.

### SHL-001 Shelf views

- **Parent / sub-features:** SHL-000 shelf. Children SHL-002 to SHL-008.
- **What it does:** Grid and list views with covers, titles, progress and last opened.
- **Rules and edge cases:**
  1. Grid and list.
  2. Text progress.
  3. Density setting.
  4. Keyboard grid.
  5. RTL.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/shelf/views.ts` (new), tests `packages/core/tests/views.test.ts` (new)
- **Dependencies:** RSM-002
- **Acceptance:**
  - [ ] Both views work.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/shelf/views.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SHL-002 Sorting and filtering documents

- **Parent / sub-features:** SHL-001.
- **What it does:** Sort by title, last opened, added, progress; filter by course, type, tag.
- **Rules and edge cases:**
  1. Sort options.
  2. Filters combine.
  3. Saved.
  4. Arabic collation.
  5. Counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/shelf/sort.ts` (new), tests `packages/core/tests/sort.test.ts` (new)
- **Dependencies:** RGN-006
- **Acceptance:**
  - [ ] Arabic order right.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/shelf/sort.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SHL-003 Document metadata editing

- **Parent / sub-features:** SHL-001.
- **What it does:** Edit title, author, year and language.
- **Rules and edge cases:**
  1. Auto fill from file.
  2. Edit.
  3. Language affects direction.
  4. Bulk edit.
  5. Undo.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/shelf/metadata.ts` (new), tests `packages/core/tests/metadata.test.ts` (new)
- **Dependencies:** CIT-002
- **Acceptance:**
  - [ ] Language sets direction.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/shelf/metadata.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SHL-004 Covers and thumbnails

- **Parent / sub-features:** SHL-001.
- **What it does:** Covers from the file or generated placeholders with text.
- **Rules and edge cases:**
  1. Local generation.
  2. Size cap.
  3. Alt text title.
  4. Cache.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/shelf/covers.ts` (new), tests `packages/core/tests/covers.test.ts` (new)
- **Dependencies:** LUP-004
- **Acceptance:**
  - [ ] Alt text title.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/shelf/covers.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SHL-005 Storage management

- **Parent / sub-features:** SHL-001.
- **What it does:** See size per document and free space with removal choices.
- **Rules and edge cases:**
  1. Sizes.
  2. Remove download keep notes.
  3. Delete all.
  4. Warnings.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/shelf/storage.ts` (new), tests `packages/core/tests/storage.test.ts` (new)
- **Dependencies:** OFS-004
- **Acceptance:**
  - [ ] Notes kept on remove.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/shelf/storage.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SHL-006 Duplicates on the shelf

- **Parent / sub-features:** SHL-001.
- **What it does:** Detect same files and offer merge.
- **Rules and edge cases:**
  1. Hash.
  2. Merge keeps annotations.
  3. Review.
  4. No auto.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/shelf/dupes.ts` (new), tests `packages/core/tests/dupes.test.ts` (new)
- **Dependencies:** RNW-005
- **Acceptance:**
  - [ ] Annotations kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/shelf/dupes.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SHL-007 Shelf search

- **Parent / sub-features:** SHL-001.
- **What it does:** Search on the shelf matches titles, authors and tags locally, folding case and diacritics the way task search already does, with a plan for Arabic letter variants.
- **Rules and edge cases:**
  1. Verified approach to reuse: `packages/core/src/tasks/search.ts` folds with Unicode NFD and a combining mark strip, ranks title prefix above title substring above notes, breaks ties by `updatedAt` descending then id, and returns nothing for an empty or whitespace query.
  2. The shelf search reuses that fold function and ranking shape: title prefix, then title substring, then author, then tag.
  3. The tasks fold is NFD plus a strip of the Latin combining block (U+0300 to U+036F), so it does **not** strip Arabic tashkeel, which lives in U+064B to U+065F; NFD also turns a hamza-carrying alef into ا plus a combining hamza in that range. The shelf fold therefore runs that shared fold, then drops Arabic combining marks through the platform mark predicate, then maps alef variants (أ إ آ) to ا, ta marbuta ة to ه and alef maqsura ى to ي. Matching only; display text is never changed.
  4. Results update after 150 ms of no typing (proposal) and are capped at 50.
  5. The matched part is highlighted with a background and an underline, never color alone, and the result count is announced politely ('7 results').
  6. Up and Down move through results and Enter opens; Escape clears the field first, then leaves the field.
  7. Everything is local; no query leaves the device.
- **Data:** No table. Index built in memory from shelf rows: `{id, titleFold, authorFold, tagsFold[]}`.
- **API and events:** `searchShelf(docs, query, {limit:50})` returns `{id, rank, matchField}[]`; event `shelf.search {resultCount}` with no query text.
- **UI:** A search field above the shelf; states: empty (all shown), results with count, no results with 'No matches for' plus the typed text, and clear button.
- **Repo placement:** `packages/core/src/shelf/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** SHL-001
- **Acceptance:**
  - [ ] 'عَرَبي' with diacritics finds a title written 'عربي'.
  - [ ] 'أحمد' finds 'احمد'.
  - [ ] A title prefix match ranks above a substring match.
  - [ ] An empty query shows the normal shelf, not an empty list.
  - [ ] The count is announced once per settled query.
- **Test plan:** Vitest `packages/core/tests/shelf-search.test.ts`: `folds_case_and_diacritics`, `alef_variants_match`, `ta_marbuta_matches_ha`, `title_prefix_beats_substring`, `author_after_title`, `tie_breaks_updatedAt_then_id`, `empty_query_returns_nothing_from_search_but_ui_shows_shelf`, `limit_50`. Manual with a screen reader for the count.
- **Sources:** our design
- **Baseline:** `[~]` the NFD fold, ranking and tie breaks exist for tasks in `packages/core/src/tasks/search.ts` with tests in `packages/core/tests/tasks-search.test.ts` (read, verified). Shelf search, the Arabic variant map and the UI are `[ ]`.
- **Arabic and RTL:** Search matches Arabic letter variants as stated; the field text direction follows the typed script.

### SHL-008 Shelf tests

- **Parent / sub-features:** SHL-001.
- **What it does:** Named test cases for shelf sorting, metadata and storage, with real inputs and expected orders.
- **Rules and edge cases:**
  1. Sort cases with 5 documents: by title ascending 'ب','أ','a','B','ا' gives a defined order using locale compare for ar then en; by last opened descending puts never opened documents last in title order; by added date ascending is stable for equal timestamps using id.
  2. Metadata cases: a missing author shows 'Unknown author' and sorts after known authors; a title of 300 characters is stored whole and shown truncated at 80 with the full text in the accessible name.
  3. Storage cases: removing a document from the shelf keeps its annotations for 30 days (proposal) and re adding restores them; a document with 0 bytes is rejected with a named error.
  4. RTL case: a shelf with mixed Arabic and English titles renders each row with `dir=auto` and the order of rows is the same in both page directions.
  5. Sync case: the same document added on two devices merges to one row by content hash.
  6. Each case lists input rows and the expected id order in the test file.
- **Data:** Fixtures `shelf_fixtures.json`: 5 sort documents, 3 metadata edge documents, 2 duplicates by hash.
- **API and events:** Functions under test: `sortShelf(rows, key, dir)`, `normalizeShelfMeta(row)`, `removeFromShelf(id)`, `restoreToShelf(id)`, `mergeByHash(rows)`.
- **UI:** One render test: mixed script titles keep row order when the page direction flips.
- **Repo placement:** `packages/core/src/shelf/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** SHL-001
- **Acceptance:**
  - [ ] The three sort orders match the expected id lists exactly.
  - [ ] A 300 character title is stored whole and shown at 80.
  - [ ] Removal then re add within 30 days restores annotations.
  - [ ] Two same hash documents merge to one row.
  - [ ] Row order is identical in ltr and rtl pages.
- **Test plan:** Vitest `packages/core/tests/shelf-sort.test.ts`: `sort_title_mixed_scripts`, `sort_last_opened_never_last`, `sort_added_stable_by_id`, `missing_author_unknown_sorts_last`, `long_title_stored_whole_shown_80`, `remove_keeps_annotations_30d`, `zero_byte_rejected`, `merge_by_hash_one_row`, `rtl_order_same`.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/shelf/dupes.ts`, `packages/core/src/shelf/metadata.ts`, `packages/core/src/shelf/sort.ts`. 4 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: none of these functions exist; sorting and tie break style follows `packages/core/src/tasks/search.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.
