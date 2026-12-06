# 18.16 Reading shelf and collections

**Baseline recheck, 2026-12-05, main 02520e002e:** 5 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/handlers/reading/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/studio/use-studio-sources.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no shelf exists.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/collections.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no collections exist.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/studio/use-studio-sources.ts`, `packages/core/src/reading/state.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no reading state exists.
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
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/studio/ShelfPanel.tsx`, `packages/core/src/reading/filters.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no filters exist.
- **Arabic and RTL:** tag chips follow interface direction and Arabic tags match through the shared fold.

### SHE-005 Sorting that stays put

- **Parent / sub-features:** SHE-001.
- **What it does:** Sorting of the shelf. Today the only order is priority, high first, and the list is cut at 200 before anything else; the sorts in this entry need columns and a page based read that do not exist yet.
- **Rules and edge cases:**
  1. Verified: `listSources` orders by `priority` descending only and cuts at the limit; the list route passes 200; there are no other orders and no tie break, so sources with the same priority (the default is 50, so most of them) come back in whatever order the database yields (by reading, not run).
  2. Verified: the only index on `sources` is on priority, so any other sort reads and orders every row (cost not measured).
  3. Verified: the stored columns that can drive a sort are `title`, `kind`, `priority`, `position` (integer percent), `status`, `added_at`, `last_read_at` (null until the first position save); there is no size or page count column (a word count would be computed from `content`, the full text), and `last_read_at` is also set by any position save, not by opening.
  4. Verified: because the cut happens at 200 before the app could re-sort, sorting in the browser on the returned 200 would sort the wrong set once the shelf passes 200 sources; sort and cut must happen in the query.
  5. Rule: sorts and their order columns: last read (`last_read_at` descending, nulls last, then `added_at` descending, then `id` descending), added (`added_at`, then `id`), title (case and Arabic fold, then `id`), progress (`position`, with `done` last when descending, then `id`), size (a stored word count, then `id`).
  6. Rule: a stable tie break is always the id, so two reads of the same shelf give the same order.
  7. Rule: title sorting uses the locale collation of the interface language through an ICU compare in the app (SQLite's default compares code points, so Arabic and accented titles would sort wrongly in the query); sorting 5000 titles by that compare is done on a stored sort key (`title_key`, folded text) so it can be indexed (proposal).
  8. Rule: the choice is stored per device and per view (a settings key such as `shelf.sort.<view>`), and the default for a new device is last read.
  9. Rule: null last read dates sort after all dates in both directions, so unread documents are neither first nor hidden.
  10. Rule: the sort and direction go in the address (`?sort=title&dir=asc`) and the cursor for the next page includes the sort key and the id.
- **Data:** Proposed columns on `sources` (migration 091 placeholder): `word_count` (integer, set on create and edit), `title_key` (text, folded title); indexes on `last_read_at` and `title_key`.
- **API and events:** Proposed `GET /api/reading?sort=&dir=&cursor=&limit=` (the route exists and takes no parameters); the repo function takes the same.
- **UI:** A sort menu with the current sort and direction shown, kept when the page is reloaded.
- **Repo placement:** `packages/core/src/reading/sort.ts` (new), tests `packages/core/tests/reading-sort.test.ts` (new).
- **Dependencies:** SHE-001, SHE-004.
- **Acceptance:**
  - [ ] Two reads of a shelf of 100 sources with equal priority return the same order.
  - [ ] Sorting by title puts Arabic titles in Arabic alphabet order.
  - [ ] Unread sources sort last by last read in both directions.
  - [ ] Sorting by progress descending puts finished sources last.
  - [ ] The sort survives a reload and differs between two views.
  - [ ] Sorting a 500 source shelf by title returns the first page in title order, not the first 200 by priority sorted again.
- **Test plan:** Tests (db and web, new): `list_priority_desc_only_today` (documents), `equal_priority_order_not_guaranteed_today` (documents), `sort_last_read_nulls_last_both_directions`, `sort_added_then_id`, `sort_title_arabic_order` (fails today), `sort_title_accented_latin`, `sort_progress_done_last_descending`, `sort_size_needs_word_count`, `tie_break_id_stable_across_reads`, `sort_applies_before_the_cut_at_200` (fails today with 500 rows), `sort_stored_per_device_and_view`, `sort_in_address_restores`, `cursor_includes_sort_key_and_id`, `title_key_folded_on_create_and_edit`.
- **Sources:** `packages/db/src/repos/reading.ts` (`listSources`, lines 74 to 88), `packages/db/src/limits.ts` (`rowLimit`, `MAX_ROW_LIMIT` 10000), `packages/db/src/schema.ts` (`sources`, lines 258 to 275, index `sources_priority_idx` on priority only) and `apps/web/src/server/handlers/reading/route.ts` (`GET` calls `listSources` with limit 200 and returns whole rows); all by reading, none run.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/sort.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no sort choice exists; the library read orders by priority only, with no tie break, and cuts at 200 in the query (read); sorts, the tie break, the title key, word count and per device storage are `[ ]`.
- **Arabic and RTL:** Arabic titles need a folded sort key and the interface language's collation; SQLite's default order is by code point and would put them in the wrong order.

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
- **What it does:** Empty and very large shelves. The read has a fixed cap of 200 sources with no total and no paging, so a shelf past 200 is silently cut, and the full text of every source is sent with each row.
- **Rules and edge cases:**
  1. Verified: `GET /api/reading` returns at most 200 sources, highest priority first, with every column including `content`, the full extracted text, for each row; there is no total count, no cursor and no marker that rows were left out, so the 201st source is invisible on the shelf (by reading, not run).
  2. Verified: `rowLimit` turns a bad number (not finite, negative) into the fallback 50 and limits any value to 10000; the list route does not take a limit from the caller, so the cap is fixed at 200.
  3. Verified: rows are read with `select()` (all columns); a shelf of 200 sources with a 1 MB text each would send about 200 MB per refresh (arithmetic on a stated size, not measured); article and PDF texts are large, so the shelf list should never carry `content`.
  4. Verified: a source add cap of 50 MB per uploaded file and a text cap of 5 MiB for fetched pages exist (earlier entries); the number of sources is not limited.
  5. Rule: the shelf read selects only the columns the shelf shows (`id`, `kind`, `title`, `url`, `priority`, `position`, `status`, `added_at`, `last_read_at`, `word_count`), never `content`; the detail read keeps `content`.
  6. Rule: pages of 50 by cursor (sort key plus id); the response includes `total` (a `count(*)` over the same filter) and `nextCursor` or null.
  7. Rule: the total shown is the real count; 'Showing 50 of 5000' is visible and updates as pages load.
  8. Rule: an empty shelf (total 0 with no filter) shows the three ways to add (upload, paste or link, extension) with links; a filter with no match shows the filter empty state with a clear filter button; a failed read shows an error and a Retry, never the empty state (see the same defect noted for the capture inbox in HMS-005).
  9. Rule: the list virtualizes at 100 rows, window 20 plus overscan 10, keeping scroll position and focus when a page loads.
  10. Rule: a page that takes over 1 second shows the rows already loaded and a loading row; a failed page offers retry for that page only.
- **Data:** No new column beyond SHE-005's `word_count`.
- **API and events:** Proposed `GET /api/reading?cursor=&limit=50&sort=&dir=&filter=` returning `{sources, total, nextCursor}`.
- **UI:** Empty state with three routes, filter empty state, count line, a virtualized list with a loading row and a per page retry.
- **Repo placement:** `apps/web/src/components/reading/Shelf.tsx` (extend), tests `apps/web/tests/shelf-paging.test.ts` (new).
- **Dependencies:** SHE-001, SHE-004.
- **Acceptance:**
  - [ ] A shelf of 500 sources shows 'Showing 50 of 500' and loads the next 50 on scroll.
  - [ ] The 201st source is reachable.
  - [ ] The list response carries no `content` text.
  - [ ] An empty account shows three ways to add.
  - [ ] A filter with no match shows the filter empty state.
  - [ ] A failed read shows an error with Retry.
- **Test plan:** Tests (db, route and web, new): `list_cut_at_200_with_no_total_today` (documents with 250 rows), `list_includes_content_today` (documents), `list_omits_content` (fails today), `paged_read_returns_total_and_cursor` (fails today), `page_2_starts_after_page_1_with_ties` (fails today), `row_limit_bad_values_use_fallback_50`, `empty_shelf_three_routes`, `filter_empty_state_differs_from_new_account`, `failed_read_shows_error_not_empty` (fails today), `virtualized_at_100_rows`, `scroll_and_focus_kept_on_page_load`, `slow_page_keeps_loaded_rows`, `page_retry_only_that_page`, `count_line_real_total`.
- **Sources:** `packages/db/src/repos/reading.ts` (`listSources`, lines 74 to 88), `packages/db/src/limits.ts` (`rowLimit`, `MAX_ROW_LIMIT` 10000), `packages/db/src/schema.ts` (`sources`, lines 258 to 275, index `sources_priority_idx` on priority only) and `apps/web/src/server/handlers/reading/route.ts` (`GET` calls `listSources` with limit 200 and returns whole rows); all by reading, none run.
- **Baseline:** `[ ]` no paging, total or empty states exist for the shelf; the read is capped at 200 rows with whole rows including full text (read); paging, a total, light rows, empty and error states and virtualization are `[ ]`.
- **Arabic and RTL:** The count line and empty messages need Arabic keys with plural forms; digits follow the interface setting.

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
