# 18.3 Highlights, notes and anchors

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/reading.ts` already holds highlight triage (`HighlightTriageState` 0 new, 1 kept, 2 discarded), `resurfaceHighlights`, `extractHighlightCandidates` and `sourceToClozePrompt` (verified). These entries build on those functions. Research: `../research/onenote-inventory-01-ink-audio-search-ocr.md` (docs only) and `../research/audit-learning-ink.md`.

### ANN-001 Highlight creation on text, PDF and web

- **Parent / sub-features:** ANN-000 annotations. Children ANN-002 anchor resolution, ANN-003 notes, ANN-004 colors.
- **What it does:** A user selects text in a page block, a PDF page or a saved web article and creates a highlight with one action, optionally with a note.
- **Rules and edge cases:**
  1. The selection toolbar offers four colors and a note action; the last color is preselected.
  2. A highlight stores the quote, the anchor, the color, the source item and the author.
  3. Creating a highlight on an overlapping range merges into one highlight with the union range and a note in the properties.
  4. A highlight cannot span two documents; a cross document selection creates two highlights and a link.
  5. A highlight on a selection shorter than 3 characters is refused with a reason.
  6. Keyboard creation is available from the selection menu with a shortcut.
- **Data:** `highlights(id, source_type, source_id, quote, anchor_json, color, note, author_id, created_at, state)` in migration `040` (placeholder).
- **API and events:** `POST /api/highlights`; event `highlight.created`.
- **UI:** selection toolbar with colors and note, a highlight list panel per source.
- **Repo placement:** `packages/core/src/reading.ts` (existing), `packages/core/src/annotations/index.ts` (new), `apps/web/src/ui/SelectionToolbar.tsx` (new), tests `packages/core/tests/highlight-create.test.ts` (new).
- **Dependencies:** ANN-002, CLP-008.
- **Acceptance:**
  - [ ] A highlight is created from a selection in all three sources.
  - [ ] Overlapping highlights merge with a note.
  - [ ] A selection under 3 characters is refused with a reason.
  - [ ] Keyboard creation works.
- **Test plan:** e2e in three surfaces, unit on the merge rule, manual with a screen reader.
- **Sources:** our design; triage states in `packages/core/src/reading.ts` are verified code.
- **Baseline:** `[~]` triage and candidate helpers exist; creation is `[ ]`.
- **Arabic and RTL:** the toolbar mirrors, the quote keeps its direction, and a highlight on Arabic text keeps logical order across a line break.

### ANN-002 Anchor resolution and detached highlights

- **Parent / sub-features:** ANN-001.
- **What it does:** Every highlight carries a text anchor that survives small edits: exact quote, 32 characters before and after, block path and a content hash of the block.
- **Rules and edge cases:**
  1. Resolution order is exact quote in the same block, then prefix and suffix in the same block, then the same quote anywhere in the document.
  2. A highlight that resolves elsewhere is marked moved with a note, not silently relocated.
  3. A highlight that cannot resolve is marked detached and keeps its quote and note.
  4. A detached highlight is included in the export with a marker.
  5. The anchor is updated when a highlight is re-attached by the user.
  6. Anchor resolution never changes the highlight id.
- **Data:** `anchor_json` with `quote`, `prefix`, `suffix`, `blockPath`, `blockHash`.
- **API and events:** `POST /api/highlights/:id/reattach`.
- **UI:** detached badge in the highlight list with a "find in document" action.
- **Repo placement:** `packages/core/src/anchored/` (existing, extend), tests `packages/core/tests/anchor-resolve.test.ts` (new).
- **Dependencies:** ANN-001, CLP-008.
- **Acceptance:**
  - [ ] A highlight survives an edit elsewhere in the block.
  - [ ] A moved highlight is marked moved.
  - [ ] A detached highlight keeps its text.
  - [ ] Export includes detached highlights with a marker.
- **Test plan:** unit with 6 edit fixtures, e2e reattach flow, manual.
- **Sources:** our design; `packages/core/src/anchored/` is verified code to extend.
- **Baseline:** `[~]` the anchored module exists; resolution rules are `[ ]`.
- **Arabic and RTL:** the quote is compared after Unicode normalization but before any shaping, so Arabic matches reliably.

### ANN-003 Notes attached to a highlight or a position

- **Parent / sub-features:** ANN-001.
- **What it does:** A note can attach to a highlight, to a page position, or to a whole document, and it can be plain text or contain blocks.
- **Rules and edge cases:**
  1. A note on a highlight shows beside the quote in the highlight list.
  2. A position note shows as a margin marker with a count when several notes share a position.
  3. A document note appears at the top of the highlight list, not on a page.
  4. A note supports bold, lists, links and math, reusing the editor.
  5. Deleting a highlight asks whether to keep its note as a document note.
- **Data:** `annotations(id, kind, source_id, anchor_json, body_json, author_id)` with `kind` in `highlight|position|document`.
- **API and events:** `POST /api/annotations`.
- **UI:** note editor sheet, margin markers, document note card.
- **Repo placement:** `packages/core/src/annotations/notes.ts` (new), tests `packages/core/tests/annotation-notes.test.ts` (new).
- **Dependencies:** ANN-001, area 02 editor.
- **Acceptance:**
  - [ ] A note attaches to a highlight and shows beside it.
  - [ ] Several notes at one position show a count.
  - [ ] Deleting a highlight offers to keep the note.
  - [ ] A note supports the editor blocks.
- **Test plan:** e2e for the three kinds, unit on the count, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no annotations exist.
- **Arabic and RTL:** the note body follows content direction and the margin marker sits on the reading start side.

### ANN-004 Color semantics and palette

- **Parent / sub-features:** ANN-001.
- **What it does:** Four highlight colors with optional user-defined meaning, shown as a legend per document, and a color-blind safe palette.
- **Rules and edge cases:**
  1. Default colors are yellow, green, blue and pink, each with a distinct lightness so they are distinguishable in greyscale.
  2. A user can rename a color meaning, and the legend shows the meaning next to the swatch.
  3. A color never carries meaning alone; the legend and the filter list name it.
  4. Colors render with 1.4:1 contrast against the text at most, so text stays readable.
  5. A custom color must pass a contrast check against the page background.
- **Data:** `highlight_palette(user_id, slot, hex, meaning)`.
- **API and events:** `PUT /api/highlights/palette`.
- **UI:** palette editor with a legend preview.
- **Repo placement:** `packages/core/src/annotations/palette.ts` (new), tests `packages/core/tests/highlight-palette.test.ts` (new).
- **Dependencies:** ANN-001, A11-004.
- **Acceptance:**
  - [ ] The four defaults differ in greyscale.
  - [ ] A meaning is shown in the legend.
  - [ ] A custom color that fails contrast is refused.
  - [ ] Text stays readable under every highlight.
- **Test plan:** contrast assertion test, greyscale visual check, manual.
- **Sources:** our design; `checkWcagContrast` in core is reused for the custom color check.
- **Baseline:** `[ ]` no palette exists.
- **Arabic and RTL:** the legend is translated and swatches are labeled by name.

### ANN-005 Highlight list, filter and bulk actions

- **Parent / sub-features:** ANN-001, ANN-006.
- **What it does:** All highlights of a source appear in one list with filters by color, state and date, and bulk actions to export, copy, delete or turn into cards.
- **Rules and edge cases:**
  1. Filters combine and show a count per filter.
  2. Bulk select supports select all filtered and invert.
  3. Bulk delete goes to the trash with one undo toast.
  4. Bulk to cards opens the draft list from CLP-012, capped at 50 drafts per action.
  5. The list is virtualized above 200 items.
- **Data:** none beyond highlights.
- **API and events:** `POST /api/highlights/bulk`.
- **UI:** list panel with a filter bar and a selection mode.
- **Repo placement:** `apps/web/src/components/HighlightList.tsx` (new), tests `apps/web/tests/highlight-list.test.ts` (new).
- **Dependencies:** ANN-001, CLP-012.
- **Acceptance:**
  - [ ] Filters combine and show counts.
  - [ ] Bulk delete is undoable.
  - [ ] Bulk to cards is capped at 50.
  - [ ] The list virtualizes above 200 items.
- **Test plan:** e2e with 300 highlights, unit on filter composition, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no highlight list exists.
- **Arabic and RTL:** the list mirrors and the filter chips keep their reading order.

### ANN-006 Triage of highlights: new, kept, discarded

- **Parent / sub-features:** ANN-000, area 10.
- **What it does:** Highlights pass through a triage flow where the user marks each as kept or discarded, and only kept highlights resurface later.
- **Rules and edge cases:**
  1. The states are the existing `HighlightTriageState` values: 0 new, 1 kept, 2 discarded.
  2. A triage session shows one highlight at a time with its source context and two actions plus a skip.
  3. Skipped highlights stay new and reappear in the next session.
  4. A discarded highlight is not deleted; it stays out of resurfacing and is findable by filter.
  5. The session ends after 20 highlights or when the queue is empty (proposal).
  6. Keyboard shortcuts cover keep, discard and skip.
- **Data:** existing `HighlightRow` shape in `packages/core/src/reading.ts` plus a `triage_state` column.
- **API and events:** `POST /api/highlights/:id/triage`; event `highlight.triaged`.
- **UI:** triage screen with the quote, the source, and three actions.
- **Repo placement:** `packages/core/src/reading.ts` (existing), page `apps/web/app/triage/page.tsx` (new), tests `packages/core/tests/highlight-triage.test.ts` (new).
- **Dependencies:** ANN-001, area 10.
- **Acceptance:**
  - [x] The triage state type exists in core.
  - [ ] A session ends at 20 or when empty.
  - [ ] A skipped highlight reappears next session.
  - [ ] A discarded highlight is findable by filter.
- **Test plan:** unit on the session builder, e2e triage run, manual with a screen reader.
- **Sources:** our design; `HighlightTriageState` and `triageUpdate` are verified code.
- **Baseline:** `[~]` the state machine exists in `packages/core/src/reading.ts`; the screen is `[ ]`.
- **Arabic and RTL:** the quote renders with its direction and the three actions mirror.

### ANN-007 Resurfacing kept highlights

- **Parent / sub-features:** ANN-006, area 08.
- **What it does:** Kept highlights resurface on a spaced schedule, and the user can mark one as seen, promote it to a card, or discard it.
- **Rules and edge cases:**
  1. Resurfacing uses `resurfaceHighlights` and `resurfaceSeen` from `packages/core/src/reading.ts`.
  2. A highlight that is promoted to a card stops resurfacing as a highlight.
  3. A highlight seen three times without action is offered for discard with a reason.
  4. At most 5 highlights resurface per day (proposal).
  5. Resurfacing respects quiet hours and the daily review load.
- **Data:** `resurfaced_at` and `seen_count` on the highlight row.
- **API and events:** `POST /api/highlights/:id/seen`.
- **UI:** a resurfacing card in the Today page and in the review flow.
- **Repo placement:** `packages/core/src/reading.ts` (existing), page `apps/web/app/page.tsx` (existing, verify), tests `packages/core/tests/resurface.test.ts` (new).
- **Dependencies:** ANN-006, area 08.
- **Acceptance:**
  - [x] `resurfaceHighlights` and `resurfaceSeen` exist.
  - [ ] A promoted highlight stops resurfacing.
  - [ ] The daily cap is enforced.
  - [ ] Quiet hours are respected.
- **Test plan:** unit with a fake clock over 30 days, e2e Today card, manual.
- **Sources:** our design; the two functions are verified code.
- **Baseline:** `[~]` functions exist; the surface is `[ ]`.
- **Arabic and RTL:** the card renders the quote with its direction and the actions mirror.

### ANN-008 Highlight to card, cloze and question

- **Parent / sub-features:** ANN-001, CLP-012.
- **What it does:** A highlight becomes a card in three shapes: term and definition, cloze deletion, or a generated question, and the source quote stays attached.
- **Rules and edge cases:**
  1. Candidate sentences come from `extractHighlightCandidates`.
  2. The cloze prompt comes from `sourceToClozePrompt`, and the user edits the result before saving.
  3. The generated question uses the local model path only when the user enabled it; otherwise the question shape is manual.
  4. The card stores the source quote and the anchor so a later re-read can jump back.
  5. A batch conversion previews all drafts before saving any.
- **Data:** cards with `source_highlight_id`.
- **API and events:** `POST /api/cards/from-highlight`.
- **UI:** draft list with per-draft edit and a save all action.
- **Repo placement:** `packages/core/src/reading.ts` (existing), `packages/core/src/annotations/to-card.ts` (new), tests `packages/core/tests/highlight-to-card.test.ts` (new).
- **Dependencies:** ANN-001, area 10.
- **Acceptance:**
  - [x] `extractHighlightCandidates` and `sourceToClozePrompt` exist.
  - [ ] Three card shapes are produced.
  - [ ] The source quote and anchor are stored.
  - [ ] A batch previews before saving.
- **Test plan:** unit on the three builders, e2e batch, manual.
- **Sources:** our design; the two helpers are verified code.
- **Baseline:** `[~]` helpers exist; the card path is `[ ]`.
- **Arabic and RTL:** a cloze on Arabic text places the deletion without breaking the word's joined letters, checked in a fixture.

### ANN-009 Annotation export and citation line

- **Parent / sub-features:** ANN-001, area 15.
- **What it does:** Highlights and notes export as markdown, as a CSV of quotes, or as a citation list with page numbers, and each export records the source metadata.
- **Rules and edge cases:**
  1. Markdown export groups by document and puts the quote, note and a backlink on separate lines.
  2. CSV columns are fixed: document, author, page, quote, note, color, created.
  3. The citation line includes title, author, year and page when the metadata exists, and says "metadata incomplete" when it does not.
  4. An export of a detached highlight includes the marker from ANN-002.
  5. Export never includes highlights from documents the user cannot read.
- **Data:** none.
- **API and events:** `GET /api/highlights/export?format=`.
- **UI:** export dialog with a format choice and a preview.
- **Repo placement:** `packages/core/src/annotations/export.ts` (new), tests `packages/core/tests/annotation-export.test.ts` (new).
- **Dependencies:** ANN-002, area 15.
- **Acceptance:**
  - [ ] Markdown groups by document.
  - [ ] CSV has the fixed columns.
  - [ ] An incomplete citation says so.
  - [ ] Denied documents are excluded.
- **Test plan:** file comparison tests, manual export of 50 highlights.
- **Sources:** our design; citation metadata is our own record, not a third party library. Citation research files for Zotero and Mendeley are quarantined and not used.
- **Baseline:** `[ ]` no annotation export exists.
- **Arabic and RTL:** markdown keeps Arabic text unescaped and the CSV is UTF-8 with a BOM for spreadsheet compatibility.

### ANN-010 Shared annotations and permissions

- **Parent / sub-features:** ANN-001, area 11.
- **What it does:** When a document is shared, annotations are private by default and can be shared separately, and a viewer's annotations are visible only to that viewer unless they share them.
- **Rules and edge cases:**
  1. The default for a new share is "my annotations stay private".
  2. Sharing annotations is a separate toggle with its own audience.
  3. A viewer can annotate a shared document; the owner sees viewer annotations only when the viewer shares them.
  4. A revoked share removes access to the document and to annotations made under that share.
  5. The annotation list shows the author for each item and filters by author.
- **Data:** `annotations.visibility` enum `private|shared`.
- **API and events:** `PATCH /api/annotations/:id/visibility`.
- **UI:** share dialog section for annotations, author filter in the list.
- **Repo placement:** `packages/core/src/annotations/permissions.ts` (new), tests `packages/core/tests/annotation-permissions.test.ts` (new).
- **Dependencies:** area 11 sharing, ANN-001.
- **Acceptance:**
  - [ ] New shares keep annotations private.
  - [ ] Sharing annotations is a separate action.
  - [ ] A revoked share removes annotation access.
  - [ ] The list filters by author.
- **Test plan:** two account test, handler permission test, manual.
- **Sources:** our design; area 11 owns the grant model.
- **Baseline:** `[ ]` no annotation permissions exist.
- **Arabic and RTL:** author names follow their own direction and the share dialog mirrors.

### ANN-011 Annotation search across sources

- **Parent / sub-features:** ANN-001, area 04.
- **What it does:** Quotes, notes and document titles are searchable together, and a result opens the source at the exact position.
- **Rules and edge cases:**
  1. Search covers quote, note body, document title and author.
  2. A result shows the quote with the matched term marked.
  3. Opening a result resolves the anchor and scrolls to it, or shows the detached notice.
  4. Arabic search uses the shared normalization rules from area 13.
  5. Results are ranked by source recency first, then match quality.
- **Data:** search index over annotations and document titles.
- **API and events:** `GET /api/search?kinds=annotation`.
- **UI:** search results grouped by kind with a highlight snippet.
- **Repo placement:** `packages/core/src/annotations/search.ts` (new), tests `packages/core/tests/annotation-search.test.ts` (new).
- **Dependencies:** ANN-002, area 04 search.
- **Acceptance:**
  - [ ] Quote and note matches appear.
  - [ ] Opening a result scrolls to the anchor.
  - [ ] A detached result shows the notice.
  - [ ] Arabic normalization applies.
- **Test plan:** unit on the index, e2e search and open, manual.
- **Sources:** our design.
- **Baseline:** `[ ]` no annotation search exists.
- **Arabic and RTL:** snippets keep the source direction and the matched term is marked without breaking shaping.

### ANN-012 Annotation history and restore

- **Parent / sub-features:** ANN-001, area 12.
- **What it does:** Edits and deletions of highlights and notes are recorded, and a user can see the history of one annotation and restore a deleted one from the trash.
- **Rules and edge cases:**
  1. History records create, edit, delete and reattach with timestamps.
  2. A deleted annotation stays in the trash for 30 days.
  3. Restoring a deleted highlight re-resolves its anchor and marks it detached if needed.
  4. History is visible per annotation and per document.
  5. Bulk delete creates one history entry per annotation, not one for the batch.
- **Data:** `annotation_history(id, annotation_id, action, before_json, after_json, at)`.
- **API and events:** `POST /api/annotations/:id/restore`.
- **UI:** history panel and trash view.
- **Repo placement:** `packages/core/src/annotations/history.ts` (new), tests `packages/core/tests/annotation-history.test.ts` (new).
- **Dependencies:** ANN-001, area 12.
- **Acceptance:**
  - [ ] History shows the four action types.
  - [ ] Restore re-resolves the anchor.
  - [ ] A bulk delete writes one entry per annotation.
  - [ ] Trash keeps annotations for 30 days.
- **Test plan:** unit on the history writer, e2e restore, manual.
- **Sources:** our design; the trash module in `packages/core/src/tasks/trash.ts` is the anchor.
- **Baseline:** `[ ]` no annotation history exists.
- **Arabic and RTL:** timestamps use locale format and numerals.
