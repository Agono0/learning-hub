# 18.22 Annotation review, filters and comment threads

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
- **What it does:** The list filters by kind, color, triage state and date range, and filters show as removable chips.
- **Rules and edge cases:**
  1. Filters combine with and.
  2. Color filter lists only colors in use in this document.
  3. Triage state uses the three highlight states (LSR-004).
  4. A date filter accepts a preset or a range.
  5. An empty result says which filters caused it and offers clear.
  6. Filters persist per document for the session.
  7. The count shows matched of total.
- **Data:** none.
- **API and events:** query parameters on the list endpoint.
- **UI:** chips and a filter menu.
- **Repo placement:** `packages/core/src/reading/annotation-filters.ts` (new), tests `packages/core/tests/annotation-filters.test.ts` (new).
- **Dependencies:** ARV-001, LSR-004.
- **Acceptance:**
  - [ ] Filters combine and show as chips.
  - [ ] Color list shows used colors only.
  - [ ] Empty result names the causes.
  - [ ] Count shows matched of total.
- **Test plan:** unit on combination, manual filter run.
- **Sources:** our design.
- **Baseline:** `[ ]` no filters exist.
- **Arabic and RTL:** chips follow interface direction.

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
- **Baseline:** `[ ]` no comments exist.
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
- **Baseline:** `[ ]` no threads exist.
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
- **Baseline:** `[ ]` no cleanup exists.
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
- **Baseline:** `[ ]` no notes export exists.
- **Arabic and RTL:** Arabic text is written as stored with direction marks kept.
