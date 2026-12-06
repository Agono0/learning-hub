# 18.22 Annotation review, filters and comment threads

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/server/handlers/reading/highlights/route.ts` exists and the import graph reaches it; `apps/web/tests/reading-route-shims.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover reviewing everything marked in one document: a list of annotations, filters, notes with replies for a shared reading, and cleanup. Creating annotations is 18.3. Verified anchors: `packages/core/src/anchored/` (annotation rows) and `packages/core/src/reading.ts` (triage states). Research: `research/audit-learning-ink.md` (verified).

### ARV-001 The annotation list for a document

- **Parent / sub-features:** ARV-000 review. Children ARV-002 filters, ARV-003 jump, ARV-004 edit in list, ARV-005 comment thread, ARV-006 resolve, ARV-007 cleanup, ARV-008 export notes.
- **What it does:** A side list shows every highlight, note and ink mark in reading order, each with its page and a short excerpt.
- **Rules and edge cases:**
  1. Order is by position in the document, not by creation time.
  2. Each row shows kind, page label (PGM-008), excerpt of at most 120 characters and the time.
  3. An ink only mark shows a small thumbnail, not text.
  4. The list virtualizes beyond 200 rows.
  5. A row whose anchor failed to re-anchor shows a needs anchor mark (ANN-006).
  6. The list is available offline.
  7. The count in the header is the real total, not the loaded count.
- **Data:** reads annotation rows.
- **API and events:** `GET /api/reading/docs/:id/annotations?cursor=`; no event.
- **UI:** a panel with rows, a header count and empty state.
- **Repo placement:** `apps/web/src/components/reading/AnnotationList.tsx` (new), tests `apps/web/tests/annotation-list.test.ts` (new).
- **Dependencies:** ANN-001, PGM-008.
- **Acceptance:**
  - [ ] Rows are in document order.
  - [ ] Ink marks show a thumbnail.
  - [ ] Unanchored marks are flagged.
  - [ ] The count is the true total.
- **Test plan:** UI test with 500 rows, manual offline open.
- **Sources:** `packages/core/src/anchored/` (verified), our design.
- **Baseline:** `[ ]` no list exists.
- **Arabic and RTL:** the panel sits on the leading edge; excerpts keep their own direction.

### ARV-002 Filters by kind, color, state and date

- **Parent / sub-features:** ARV-001.
- **What it does:** Filters by kind, color, state and date. Read from the real table: a stored highlight has an id, a source id, text, an optional note, a triage state (0, 1, 2), an optional card id, a strength, a last reviewed time and a created time. It has no color, no kind and no page or position, so two of the four filters in the old text (color and kind) have nothing to filter on yet, and the state and date filters can be built from existing columns.
- **Rules and edge cases:**
  1. Verified: the columns that exist are `text`, `note`, `triaged` (0 new, 1 kept, 2 discarded), `card_id` (set when a card was made from it), `strength`, `last_reviewed_at` and `created_at` (an ISO time filled by the database default); an index exists on the source id only, so filters on state or date scan the source's rows (fine for hundreds of rows, to measure for thousands).
  2. Verified: a full text index `fts_highlights` covers the text joined with the note, kept in step by insert, update and delete triggers, so a text filter can use it and a note is searchable; the index was rebuilt once in the migration.
  3. Verified: the list read takes only an optional source id; there are no filter parameters, no order and no paging (see 18/03 ANN-005).
  4. Rule (works with the existing columns): state filter values `new`, `kept`, `discarded` from `triaged`; `has_card` yes or no from `card_id`; `has_note` yes or no from `note`; date filter on `created_at` with presets (today, 7 days, 30 days) and a range, compared on the learner's local day, not the UTC day of the stored ISO text.
  5. Rule (needs new columns): kind (highlight, note, ink, bookmark) and color are added together with the annotation model of 18/03; until then the filter menu shows only the filters that have data, and the color list shows 'colors in use' as an empty list hidden from the menu.
  6. Rule: filters combine with AND; each active filter is a removable chip; the count says 'matched of total' where total is the source's row count; an empty result names the filters that caused it by testing each one removed in turn ('No results: Discarded + Last 7 days. Without 'Last 7 days': 4') and offers 'Clear filters'.
  7. Rule: the filter state is kept per source for the session (in memory), not stored; the text filter uses the full text index and ranks by relevance only when no sort is chosen.
  8. Rule: filters run in the query (a `WHERE` built from a fixed list of allowed columns and bound values, never from raw strings) and the route rejects an unknown filter name with 400 and the allowed names.
- **Data:** Existing columns only for the first release (`triaged`, `card_id`, `note`, `created_at`). Proposed (migration 091 placeholder): `kind` (text, default `highlight`), `color` (text, nullable) and an index on `(source_id, triaged, created_at)`.
- **API and events:** Proposed query parameters on `GET /api/reading/highlights`: `state`, `hasCard`, `hasNote`, `from`, `to`, `q`, with `limit` and `cursor`; response adds `total` and `matched`.
- **UI:** A filter menu showing only filters with data, removable chips, a 'matched of total' count, and an empty result line that names the cause.
- **Repo placement:** `packages/core/src/reading/annotation-filters.ts` (new), tests `packages/core/tests/annotation-filters.test.ts` (new).
- **Dependencies:** ARV-001, LSR-004.
- **Acceptance:**
  - [ ] Selecting Kept and Has card shows only rows with state 1 and a card id.
  - [ ] The count reads 'matched of total' for the source.
  - [ ] An empty result lists the filters and the count with one filter removed.
  - [ ] A date range uses the local day: a highlight made at 01:00 Cairo time on the 5th appears under the 5th.
  - [ ] An unknown filter name returns 400 with the allowed names.
  - [ ] The color filter is not shown while no highlight has a color.
- **Test plan:** Tests (db and route): `list_has_no_filters_today` (documents, by reading), `state_filter_new_kept_discarded`, `has_card_filter_uses_card_id`, `has_note_filter`, `date_filter_local_day_cairo_0100` (fails today: stored UTC), `filters_combine_with_and`, `empty_result_names_each_cause`, `unknown_filter_400_lists_allowed`, `text_filter_uses_fts_and_matches_note`, `fts_updates_on_note_change`, `color_filter_hidden_without_data`, `matched_of_total_counts`, `filter_state_kept_per_source_in_session`.
- **Sources:** `packages/db/src/schema.ts` (lines 278 to 296: the `highlights` table), `packages/db/src/migrations/003-fts-search.ts` (lines 98 to 120: the highlight search index and its three triggers), `packages/db/src/repos/reading.ts` (lines 215 to 226 `listHighlights`) and `apps/web/src/server/handlers/reading/highlights/route.ts`; all by reading, not run.
- **Baseline:** `[~]` a highlights table with a state, a note, a card link and times, a full text index with triggers, and a source index exist (read); the filters, counts, chips, kind and color columns and a state and date index are `[ ]`; the earlier note that no filters exist is true; kind and color have no storage today.
- **Arabic and RTL:** Chips follow the interface direction; the text filter and its index handle Arabic text as the tokenizer allows (the default tokenizer of the index was not checked for Arabic marks); dates use the learner's calendar and digit setting.

### ARV-003 Jump and return

- **Parent / sub-features:** ARV-001.
- **What it does:** Choosing a row jumps to the mark and a return action goes back to where the user was.
- **Rules and edge cases:**
  1. Jump scrolls the mark to one third from the top and flashes it once, respecting reduced motion.
  2. A return chip appears for 10 seconds with the previous position.
  3. Two jumps in a row keep the first position as the return target.
  4. Jump to a mark on a hidden layer reveals it temporarily (LYR-005).
  5. A mark on a deleted page opens the not found state with its excerpt.
  6. Jump works from the keyboard with Enter on a row.
  7. The reading position is not overwritten by a jump until the user reads on.
- **Data:** session state.
- **API and events:** none.
- **UI:** a return chip.
- **Repo placement:** `apps/web/src/components/reading/JumpReturn.tsx` (new), tests `apps/web/tests/jump-return.test.ts` (new).
- **Dependencies:** ARV-001, LYR-005.
- **Acceptance:**
  - [ ] Jump flashes once and respects reduced motion.
  - [ ] Return goes back to the first position.
  - [ ] A deleted page shows the excerpt.
  - [ ] The reading position stays until the user reads.
- **Test plan:** UI test, reduced motion check.
- **Sources:** our design.
- **Baseline:** `[ ]` no jump exists.
- **Arabic and RTL:** no direction-specific behavior.

### ARV-004 Edit a note from the list

- **Parent / sub-features:** ARV-001.
- **What it does:** A note's text, color and tags can be edited in the list without opening the page.
- **Rules and edge cases:**
  1. Edit opens inline and saves on blur or Ctrl Enter.
  2. Escape cancels and keeps the old text.
  3. A save that fails keeps the draft and shows retry.
  4. Editing never changes the anchor.
  5. Edits appear on the page within one second.
  6. Two devices editing one note follow HND-004.
  7. Empty text on a note asks whether to delete it.
- **Data:** annotation text column.
- **API and events:** `PATCH /api/reading/annotations/:id`; event `reading.annotation_edited`.
- **UI:** inline editor with save state.
- **Repo placement:** `apps/web/src/components/reading/AnnotationEditor.tsx` (new), tests `apps/web/tests/annotation-edit.test.ts` (new).
- **Dependencies:** ARV-001, HND-004.
- **Acceptance:**
  - [ ] Blur saves, Escape cancels.
  - [ ] A failed save keeps the draft.
  - [ ] The anchor never changes.
  - [ ] An empty note asks before deleting.
- **Test plan:** UI test, failure injection.
- **Sources:** our design.
- **Baseline:** `[ ]` no list editing exists.
- **Arabic and RTL:** the editor takes the text's own direction per paragraph.

### ARV-005 Comment threads on a shared reading

- **Parent / sub-features:** ARV-001.
- **What it does:** On a document shared with named people, an annotation can hold a short thread of replies.
- **Rules and edge cases:**
  1. Threads exist only on shared documents; a private document shows none.
  2. Each reply shows author name and time, and edits are marked edited.
  3. Replies are plain text up to 2000 characters (proposal).
  4. Deleting a reply leaves a deleted placeholder when others replied after it.
  5. Only the author and the document owner can delete a reply.
  6. Notifications for replies follow the notification categories and quiet hours.
  7. Removing a person's access hides their future replies but keeps past ones.
- **Data:** `annotation_comments` (annotation id, author id, text, created at, edited at, deleted at), migration `062` (placeholder).
- **API and events:** `POST /api/reading/annotations/:id/comments`; event `reading.comment_added`.
- **UI:** a thread under the row with a reply box.
- **Repo placement:** `packages/core/src/reading/comments.ts` (new), tests `packages/core/tests/annotation-comments.test.ts` (new).
- **Dependencies:** ARV-001, SOC-101, PRM-001.
- **Acceptance:**
  - [ ] Private documents show no threads.
  - [ ] Delete rules hold per role.
  - [ ] Placeholder appears when needed.
  - [ ] Revoked access hides future replies.
- **Test plan:** handler test per role, manual two account thread.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/comments.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no comments exist.
- **Arabic and RTL:** each reply takes its own direction.

### ARV-006 Resolve and reopen

- **Parent / sub-features:** ARV-005.
- **What it does:** A thread can be marked resolved, which collapses it without deleting it.
- **Rules and edge cases:**
  1. Any participant can resolve; the resolver is shown.
  2. A new reply reopens the thread.
  3. Resolved threads are hidden by default and have a filter.
  4. The count of open threads shows in the header.
  5. Resolve is undoable for the session.
  6. Resolving never changes the annotation itself.
  7. Resolved state syncs.
- **Data:** `annotation_comments.resolved_at`, `resolved_by`.
- **API and events:** `POST /api/reading/annotations/:id/resolve`; event `reading.thread_resolved`.
- **UI:** a resolve toggle and a resolved filter.
- **Repo placement:** `packages/core/src/reading/threads.ts` (new), tests `packages/core/tests/threads.test.ts` (new).
- **Dependencies:** ARV-005, ARV-002.
- **Acceptance:**
  - [ ] Resolve collapses and shows the resolver.
  - [ ] A reply reopens.
  - [ ] Open count is in the header.
  - [ ] Undo works in session.
- **Test plan:** unit on state, manual resolve and reply.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/reading/threads.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no threads exist.
- **Arabic and RTL:** no direction-specific behavior.

### ARV-007 Cleanup of stale annotations

- **Parent / sub-features:** ARV-001.
- **What it does:** A cleanup view lists unanchored, duplicate and empty annotations with a one tap fix for each kind.
- **Rules and edge cases:**
  1. Duplicates are same kind, same range and same text.
  2. Empty means a note with no text and no tags.
  3. Each fix states its count before running.
  4. Nothing is deleted without confirm, and deletions are recoverable 30 days.
  5. Unanchored marks can be re-anchored by search of their excerpt.
  6. Highlights feeding review prompts are never auto removed.
  7. The view shows nothing when the document is clean.
- **Data:** none.
- **API and events:** `POST /api/reading/docs/:id/cleanup`; event `reading.cleanup_run`.
- **UI:** a cleanup panel with three groups.
- **Repo placement:** `packages/core/src/reading/cleanup.ts` (new), tests `packages/core/tests/annotation-cleanup.test.ts` (new).
- **Dependencies:** ARV-001, ANN-006, RPI-005.
- **Acceptance:**
  - [ ] Three groups are detected.
  - [ ] Counts show before running.
  - [ ] Prompt feeding highlights are kept.
  - [ ] Deletion is recoverable.
- **Test plan:** unit with a messy fixture, manual cleanup.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/reading/ReadingSourceTools.tsx`, `packages/core/src/reading/cleanup.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no cleanup exists.
- **Arabic and RTL:** duplicate detection compares Arabic text after the shared fold.

### ARV-008 Export notes as text

- **Parent / sub-features:** ARV-001.
- **What it does:** All notes and highlights export as a Markdown file grouped by page, with citations.
- **Rules and edge cases:**
  1. Each item is a quote line, the note below it, and a page label citation.
  2. Original page numbers are used (PGM-008).
  3. Filters apply to export when active, and the file header says so.
  4. Ink marks are listed as image references with their page.
  5. Recognized text is marked as recognized (TLR-006).
  6. The file is UTF-8 with no BOM.
  7. Export of over 1000 items runs in the background.
- **Data:** none.
- **API and events:** `GET /api/reading/docs/:id/notes.md`; event `reading.notes_exported`.
- **UI:** an export action in the list header.
- **Repo placement:** `packages/core/src/reading/notes-export.ts` (new), tests `packages/core/tests/notes-export.test.ts` (new).
- **Dependencies:** ARV-001, PGM-008, TLR-006.
- **Acceptance:**
  - [ ] Items group by page with citations.
  - [ ] Filters are stated in the header.
  - [ ] Recognized text is marked.
  - [ ] Large exports run in the background.
- **Test plan:** unit on the format, manual export and open.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/app/reading/highlights/page.tsx`, `apps/web/src/components/reading/NotesExportPanel.tsx`, `packages/core/src/reading/notes-export.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no notes export exists.
- **Arabic and RTL:** Arabic text is written as stored with direction marks kept.
