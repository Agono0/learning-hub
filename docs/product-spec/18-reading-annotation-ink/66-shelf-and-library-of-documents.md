# 18.66 Document shelf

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
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Baseline:** `[ ]` nothing exists for this yet.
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
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SHL-007 Shelf search
- **Parent / sub-features:** SHL-001.
- **What it does:** Search titles, authors and tags quickly.
- **Rules and edge cases:**
  1. Local.
  2. Arabic normalization.
  3. Highlight.
  4. Keyboard.
  5. Counts.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/shelf/search.ts` (new), tests `packages/core/tests/search.test.ts` (new)
- **Dependencies:** SHL-001
- **Acceptance:**
  - [ ] Arabic matches.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SHL-008 Shelf tests
- **Parent / sub-features:** SHL-001.
- **What it does:** Tests for sorting, metadata and storage.
- **Rules and edge cases:**
  1. Sort.
  2. Metadata.
  3. Storage.
  4. RTL.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/shelf/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** SHL-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
