# 18.16 Reading shelf and collections

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the library side of reading: what the shelf shows, how documents are grouped, how reading state is expressed and filtered, and how a shelf survives a lot of documents. Reading inside a document is folder 18.4, and the plan side is 18.13. Verified anchors: `packages/core/src/reading.ts` (reading positions and highlight rows), `packages/core/src/anchored/` (annotation counts). Research: `research/obsidian-inventory-17-mobile.md` (verified).

### SHE-001 The shelf and its row states

- **Parent / sub-features:** SHE-000 shelf. Children SHE-002 collections, SHE-003 reading state, SHE-004 filters, SHE-005 sorting, SHE-006 bulk actions, SHE-007 empty and large shelves, SHE-008 cover and metadata.
- **What it does:** The shelf lists every document with a cover, a title, the author when known, reading progress and the last position, in one scannable list or grid.
- **Rules and edge cases:**
  1. Each row shows progress as a fraction of pages or words read, not as a bare percentage without a unit.
  2. A document never opened shows no progress rather than zero percent.
  3. A finished document is marked finished and its progress stays at the end even if the user scrolls back.
  4. The last read time is shown in relative words for the last week and as a date after that.
  5. A row shows annotation and highlight counts when they are above zero.
  6. List and grid are both available, and the choice is remembered per device.
  7. A row is keyboard reachable and announces title, progress and state.
- **Data:** reads `documents`, `reading_positions`, annotation counts.
- **API and events:** `GET /api/reading/docs?view=shelf` returns rows with progress and counts.
- **UI:** shelf route with list and grid modes, and a per row state for loading and missing file.
- **Repo placement:** `apps/web/app/reading/` (extend), `apps/web/src/components/reading/Shelf.tsx` (new), tests `apps/web/tests/shelf.test.ts` (new).
- **Dependencies:** PDF-001, RDG-001, PGM-001.
- **Acceptance:**
  - [ ] Progress shows a unit and an unopened document shows none.
  - [ ] A finished document stays finished after scrolling back.
  - [ ] Counts appear only above zero.
  - [ ] A row announces its state to a screen reader.
- **Test plan:** UI test with five row states, manual keyboard walk, visual check at 320 px and 1280 px.
- **Sources:** `packages/core/src/reading.ts` (verified), our design.
- **Baseline:** `[ ]` no shelf exists.
- **Arabic and RTL:** the shelf mirrors in RTL, titles show as given, and relative times use the locale wording.

### SHE-002 Collections, and one document in several

- **Parent / sub-features:** SHE-001.
- **What it does:** Documents can be grouped into collections the user names, and one document can sit in several collections without being copied.
- **Rules and edge cases:**
  1. A collection is a named group with an optional color and no nesting beyond one level.
  2. A document can belong to any number of collections and appears once in the all documents view.
  3. Removing a document from a collection never deletes it, and the row says so in the confirm.
  4. Deleting a collection asks whether to delete its documents, and the default is keep them.
  5. A collection shows a count and the combined progress of its documents.
  6. An empty collection shows the add documents action, not a blank page.
  7. Collection names are unique per user, compared after trimming and case folding.
- **Data:** `collections` (id, name, color), `collection_documents` (collection id, document id, added at), migration `048` (placeholder).
- **API and events:** `POST /api/reading/collections`, `PUT /api/reading/collections/:id/documents`; events `reading.collection_created`, `reading.collection_updated`.
- **UI:** a collections strip on the shelf, a collection page, and an add to collection action on every row.
- **Repo placement:** `packages/core/src/reading/collections.ts` (new), `apps/web/src/server/handlers/reading/collections/route.ts` (new), tests `packages/core/tests/collections.test.ts` (new).
- **Dependencies:** SHE-001, INX-004.
- **Acceptance:**
  - [ ] A document can be in three collections and appears once in all documents.
  - [ ] Removing from a collection keeps the document.
  - [ ] Deleting a collection keeps documents by default.
  - [ ] Duplicate names are refused with the existing collection named.
- **Test plan:** unit on membership and name uniqueness, manual create, add, remove and delete.
- **Sources:** our design.
- **Baseline:** `[ ]` no collections exist.
- **Arabic and RTL:** Arabic collection names are compared after the shared Arabic fold so two spellings of the same name collide.

### SHE-003 Reading state: unread, reading, finished, paused

- **Parent / sub-features:** SHE-001.
- **What it does:** Every document has one reading state, set by the user or by progress, and the state is the main filter on the shelf.
- **Rules and edge cases:**
  1. The four states are unread, reading, finished and paused, plus an automatic set by progress.
  2. Opening a document moves it from unread to reading once the user has read past the first page.
  3. Reaching the end sets finished; the user can set finished early and it is recorded as manual.
  4. Paused is only ever set by the user and is excluded from the pace and catch-up views (RPI-003, RPI-007).
  5. Reopening a finished document does not change its state.
  6. A state change is undoable from the toast and never deletes a position.
  7. The state is shown as a word plus a shape, never a color alone.
- **Data:** `documents.reading_state` text, `documents.reading_state_source` text (`auto`, `manual`), migration `048` (placeholder).
- **API and events:** `PATCH /api/reading/docs/:id` with state; event `reading.state_changed`.
- **UI:** a state chip on the row and a state control in the document header.
- **Repo placement:** `packages/core/src/reading/state.ts` (new), tests `packages/core/tests/reading-state.test.ts` (new).
- **Dependencies:** SHE-001, RPI-003.
- **Acceptance:**
  - [ ] Progress sets reading and finished as stated.
  - [ ] A manual finished is recorded as manual.
  - [ ] Paused documents drop out of pace views.
  - [ ] The state is not color only.
- **Test plan:** unit on the transitions, manual state changes, check of the pace view after pausing.
- **Sources:** our design.
- **Baseline:** `[ ]` no reading state exists.
- **Arabic and RTL:** state words are localized; the chip follows interface direction.

### SHE-004 Filters and saved views

- **Parent / sub-features:** SHE-001.
- **What it does:** The shelf can be filtered by state, collection, format, tag and date, and a useful combination can be saved as a named view.
- **Rules and edge cases:**
  1. Filters combine with and, and each active filter shows as a removable chip.
  2. A filter with no results shows the empty state with a clear all filters action.
  3. A saved view stores the filters and the sort, not the results, so it stays current.
  4. A saved view appears in the shelf sidebar with its result count.
  5. Filters are reflected in the url so a view can be shared inside the account.
  6. Clearing filters returns to the last view, not to an unfiltered shelf.
  7. A filter on a tag that no longer exists is dropped with one line.
- **Data:** `saved_views` (id, name, filters JSON, sort), migration `048` (placeholder).
- **API and events:** `GET /api/reading/docs?state=&collection=&format=&tag=&from=`, `POST /api/reading/views`.
- **UI:** a filter bar with chips, a sidebar of saved views, and an empty state with clear all.
- **Repo placement:** `packages/core/src/reading/filters.ts` (new), `apps/web/src/components/reading/FilterBar.tsx` (new), tests `packages/core/tests/reading-filters.test.ts` (new).
- **Dependencies:** SHE-001, SHE-002, SHE-003.
- **Acceptance:**
  - [ ] Filters combine and show as chips.
  - [ ] A saved view stays current as documents change.
  - [ ] The url carries the filters.
  - [ ] A vanished tag is dropped with a line.
- **Test plan:** unit on filter combination and url encoding, manual save and reload of a view.
- **Sources:** our design.
- **Baseline:** `[ ]` no filters exist.
- **Arabic and RTL:** tag chips follow interface direction and Arabic tags match through the shared fold.

### SHE-005 Sorting that stays put

- **Parent / sub-features:** SHE-001.
- **What it does:** The shelf sorts by last read, added, title, progress or size, the choice persists, and ties break in a stated order.
- **Rules and edge cases:**
  1. The default sort is last read, most recent first.
  2. Title sorting uses the locale collation, so Arabic titles sort by Arabic order and not by code point.
  3. Ties break by added time, then by id, so the order is stable across reloads.
  4. Progress sorting puts finished last when sorting descending, because finished is not more progress to do.
  5. A sort change does not reset the scroll position to the top unless the user is at the top.
  6. The sort is stored per device and per view.
  7. Grouping by collection applies the sort inside each group.
- **Data:** none beyond the saved view sort.
- **API and events:** `sort` and `dir` query parameters.
- **UI:** a sort control with five options and a direction toggle.
- **Repo placement:** `packages/core/src/reading/sort.ts` (new), tests `packages/core/tests/reading-sort.test.ts` (new).
- **Dependencies:** SHE-001, SHE-004.
- **Acceptance:**
  - [ ] Arabic titles sort by collation.
  - [ ] Ties are stable across reloads.
  - [ ] Finished sorts last on descending progress.
  - [ ] The choice persists.
- **Test plan:** unit on the comparators with Arabic and Latin fixtures, manual reload check.
- **Sources:** our design.
- **Baseline:** `[ ]` no sorting exists.
- **Arabic and RTL:** collation is locale aware and Arabic titles keep their order in both interface directions.

### SHE-006 Bulk actions with an honest preview

- **Parent / sub-features:** SHE-001.
- **What it does:** Several documents can be selected and moved, tagged, marked or deleted at once, and the confirmation states exactly what will change.
- **Rules and edge cases:**
  1. Selection works with a checkbox, shift click for a range and a select all that applies to the current filter.
  2. The action bar states the count and the action, for example add 12 documents to a collection.
  3. Deleting asks for confirmation and names the count; moving and tagging do not ask but are undoable.
  4. Bulk delete keeps the 30 day recovery rule and says so.
  5. An action that fails on some documents reports the failures with the document titles and leaves the successes done.
  6. Selection clears after an action and the scroll position is kept.
  7. Bulk actions never touch annotations or positions.
- **Data:** none new.
- **API and events:** the existing document endpoints accept an id list; event `reading.bulk_action` with the action and count.
- **UI:** a selection bar with count, actions and a clear selection control.
- **Repo placement:** `apps/web/src/components/reading/SelectionBar.tsx` (new), tests `apps/web/tests/shelf-bulk.test.ts` (new).
- **Dependencies:** SHE-001, SHE-002, PGM-004.
- **Acceptance:**
  - [ ] Select all applies to the current filter only.
  - [ ] Delete names the count and mentions recovery.
  - [ ] Partial failures are listed by title.
  - [ ] Positions and annotations survive bulk actions.
- **Test plan:** UI test with a partial failure, manual select all under a filter, undo check.
- **Sources:** our design.
- **Baseline:** `[ ]` no bulk actions exist.
- **Arabic and RTL:** the bar follows interface direction and counts format per locale.

### SHE-007 An empty shelf and a shelf with thousands

- **Parent / sub-features:** SHE-001.
- **What it does:** A new account sees what the shelf is for and one action to start, and a large shelf stays fast and honest about how much it is showing.
- **Rules and edge cases:**
  1. The empty shelf states the three ways to add a document and links each.
  2. Rows load in pages of 50 with a virtualized list, so a 5000 document shelf scrolls smoothly.
  3. The total count is shown and it is the real total, not the loaded count.
  4. A filter that matches nothing uses the filter empty state, not the new account state.
  5. Loading more keeps the scroll position and shows a single spinner row.
  6. A slow query shows the rows already loaded with a loading line, never a blank page.
  7. A failed page load offers retry for that page only.
- **Data:** none.
- **API and events:** cursor pagination on the shelf endpoint.
- **UI:** empty states for the three cases and a paged virtualized list.
- **Repo placement:** `apps/web/src/components/reading/Shelf.tsx` (extend), tests `apps/web/tests/shelf-paging.test.ts` (new).
- **Dependencies:** SHE-001, SHE-004.
- **Acceptance:**
  - [ ] The empty shelf names three add paths.
  - [ ] A 5000 document shelf scrolls without jank.
  - [ ] The total count is real.
  - [ ] A failed page retries alone.
- **Test plan:** UI test with a large fixture, manual scroll check, timing on first paint.
- **Sources:** our design.
- **Baseline:** `[ ]` no shelf exists.
- **Arabic and RTL:** empty state copy follows interface language.

### SHE-008 Covers and metadata

- **Parent / sub-features:** SHE-001.
- **What it does:** Each document gets a cover from its own first page or embedded image, and its metadata can be corrected without touching the file.
- **Rules and edge cases:**
  1. The cover is the embedded cover image when present, otherwise the first page rendered small, otherwise a generated tile with the title initials.
  2. A user chosen cover is stored separately and survives a re-render.
  3. Title and author are read from the file and can be edited; an edited value is marked as edited and is never overwritten by a re-import.
  4. The metadata panel shows the format, page or word count, file size and added date as read only.
  5. A cover is regenerated when the first page changes and no manual cover is set.
  6. Covers are cached and the cache is cleared per document when the cover changes.
  7. A document with no title falls back to its filename and is marked as needing a title.
- **Data:** `documents.cover_attachment_id`, `documents.title_source`, `documents.author_source`, migration `048` (placeholder).
- **API and events:** `PATCH /api/reading/docs/:id` with title, author or cover; event `reading.metadata_edited`.
- **UI:** a metadata panel with editable title and author, and a cover picker.
- **Repo placement:** `packages/core/src/reading/metadata.ts` (new), tests `packages/core/tests/reading-metadata.test.ts` (new).
- **Dependencies:** SHE-001, INX-007, PGM-001.
- **Acceptance:**
  - [ ] The cover falls back through the three sources in order.
  - [ ] An edited title survives a re-import.
  - [ ] A missing title is marked.
  - [ ] The cover cache clears when the cover changes.
- **Test plan:** unit on the fallback order and the edit protection, manual cover change, check after re-import.
- **Sources:** our design.
- **Baseline:** `[ ]` no cover or metadata editing exists.
- **Arabic and RTL:** Arabic titles and authors display as given and initials for a generated tile take the first letter of the first two words.
