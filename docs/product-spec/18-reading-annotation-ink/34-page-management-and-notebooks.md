# 18.34 Page management and notebooks

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover page add, delete, reorder, insert, size, navigation, covers, search and export. Notebooks are 18.18.

### PGE-001 Add, delete and reorder pages

- **Parent / sub-features:** PGE-000 page management. Children PGE-002 to PGE-008.
- **What it does:** Notebook pages can be added, deleted, duplicated and reordered with undo.
- **Rules and edge cases:**
  1. Add after current or at end.
  2. Delete asks and goes to trash for 30 days.
  3. Duplicate copies all layers.
  4. Reorder by thumbnail drag and by keyboard move commands.
  5. Page numbers update.
  6. Undo for each action.
- **Data:** page rows.
- **API and events:** event `ink.page_changed`.
- **UI:** a page strip.
- **Repo placement:** `packages/core/src/ink/pages.ts` (new), tests `packages/core/tests/pages.test.ts` (new)
- **Dependencies:** INB-001, SWC-005
- **Acceptance:**
  - [ ] Add, delete, duplicate.
  - [ ] Trash 30 days.
  - [ ] Keyboard reorder.
  - [ ] Undo.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PGE-002 Insert pages from other sources

- **Parent / sub-features:** PGE-001.
- **What it does:** Pages from a PDF or images can be inserted into a notebook as backgrounds.
- **Rules and edge cases:**
  1. Choose pages from a preview.
  2. Pages become locked backgrounds.
  3. Original file is not changed.
  4. Large imports in the background.
  5. Source recorded.
  6. Ink stays on top.
- **Data:** page backgrounds.
- **API and events:** event `ink.pages_imported`.
- **UI:** an insert dialog.
- **Repo placement:** `packages/core/src/ink/insert-pages.ts` (new), tests `packages/core/tests/insert-pages.test.ts` (new)
- **Dependencies:** LYR-004, DCT-001
- **Acceptance:**
  - [ ] Preview pick.
  - [ ] Locked backgrounds.
  - [ ] Original unchanged.
  - [ ] Background for large.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PGE-003 Page size and orientation

- **Parent / sub-features:** PGE-001.
- **What it does:** A notebook has a page size from presets and custom, with orientation per page.
- **Rules and edge cases:**
  1. Presets: A4, Letter, A5 (proposal).
  2. Custom size in cm or inches.
  3. Per page orientation.
  4. Changing size never moves ink beyond a stated rule (scale or crop prompt).
  5. Export uses the size.
  6. Infinite canvas is out of scope unless added (open).
- **Data:** page row.
- **API and events:** none.
- **UI:** a page settings dialog.
- **Repo placement:** `packages/core/src/ink/page-size.ts` (new), tests `packages/core/tests/page-size.test.ts` (new)
- **Dependencies:** INB-001
- **Acceptance:**
  - [ ] Presets.
  - [ ] Prompt on change.
  - [ ] Per page orientation.
  - [ ] Export size.
- **Test plan:** unit.
- **Sources:** infinite canvas not decided (unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PGE-004 Page navigation and thumbnails

- **Parent / sub-features:** PGE-001.
- **What it does:** A thumbnail strip and a go to page field move between pages quickly.
- **Rules and edge cases:**
  1. Go to by number.
  2. Strip virtualizes.
  3. Current page marked by text.
  4. Keyboard Page Up and Down.
  5. Thumbnails render lazily.
  6. Strip follows direction.
- **Data:** none.
- **API and events:** none.
- **UI:** a strip.
- **Repo placement:** `packages/core/src/ink/page-nav.ts` (new), tests `packages/core/tests/page-nav.test.ts` (new)
- **Dependencies:** DCT-002
- **Acceptance:**
  - [ ] Go to page.
  - [ ] Virtualized.
  - [ ] Keyboard.
  - [ ] Lazy.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** RTL notebooks order pages right to left.

### PGE-005 Notebook covers and titles

- **Parent / sub-features:** PGE-001.
- **What it does:** Notebooks have a title, a cover color from the named set and an optional description.
- **Rules and edge cases:**
  1. Title required, up to 80 characters.
  2. Cover from accents (CLR-002).
  3. Description up to 200.
  4. Rename inline.
  5. Covers carry a text title for readers.
  6. Sync.
- **Data:** notebook row.
- **API and events:** none.
- **UI:** a notebook card.
- **Repo placement:** `packages/core/src/ink/covers.ts` (new), tests `packages/core/tests/covers.test.ts` (new)
- **Dependencies:** CLR-002
- **Acceptance:**
  - [ ] Title required.
  - [ ] Named cover.
  - [ ] Rename inline.
  - [ ] Sync.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PGE-006 Notebook search and tags

- **Parent / sub-features:** PGE-001.
- **What it does:** Notebooks and pages can be tagged and found by recognized text and tags.
- **Rules and edge cases:**
  1. Tags are shared with captures.
  2. Recognized text is searchable (HWR-001).
  3. Filters by tag.
  4. Page results show thumbnails.
  5. Arabic fold.
  6. Works offline.
- **Data:** tags.
- **API and events:** none.
- **UI:** a search view.
- **Repo placement:** `packages/core/src/ink/notebook-search.ts` (new), tests `packages/core/tests/notebook-search.test.ts` (new)
- **Dependencies:** HWR-001, MSC-004
- **Acceptance:**
  - [ ] Tags shared.
  - [ ] Recognized text search.
  - [ ] Thumbnails.
  - [ ] Offline.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic fold search.

### PGE-007 Notebook export and backup

- **Parent / sub-features:** PGE-001.
- **What it does:** A notebook exports as PDF, SVG pages or a native backup file with all layers.
- **Rules and edge cases:**
  1. PDF flattened or layered by choice.
  2. SVG one per page.
  3. Native file keeps everything.
  4. Large exports in the background.
  5. Import of the native file restores.
  6. Hidden layers follow the choice.
- **Data:** none.
- **API and events:** `POST /api/ink/notebooks/:id/export`.
- **UI:** an export dialog.
- **Repo placement:** `packages/core/src/ink/notebook-export.ts` (new), tests `packages/core/tests/notebook-export.test.ts` (new)
- **Dependencies:** INX-001, LYR-008
- **Acceptance:**
  - [ ] Three formats.
  - [ ] Native restores.
  - [ ] Background.
  - [ ] Layers choice.
- **Test plan:** round trip.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### PGE-008 Page management evidence

- **Parent / sub-features:** PGE-001.
- **What it does:** A table lists page features with state and tests.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Tests named.
  3. Updated per batch.
  4. Steps for open.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/ink/page-evidence.ts` (new), tests `packages/core/tests/page-evidence.test.ts` (new)
- **Dependencies:** PGE-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Tests.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
