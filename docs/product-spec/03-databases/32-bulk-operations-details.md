# 03.32 Bulk operations details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/airtable-inventory-01-views-automations-interfaces.md` (bulk action concepts, ideas), `../research/notion-inventory-01-databases.md` (multi-select concepts, ideas).

These entries expand DBS-034 (row selection and bulk actions, short entry). Selection mechanics live in DBS-327 (pinned); this file owns what happens to the selected rows. Cross-database moves are DBS-379 and DBS-380 (pinned); this file owns within-database operations.

### DBS-404 The bulk action framework

- **Parent / sub-features:** DBS-034. Children: DBS-405 to DBS-413, DBS-327.
- **What it does:** one pipeline from selection to applied change.
- **Rules and edge cases:**
  1. Selecting rows (DBS-327) reveals the bulk action bar: edit property, move to group, duplicate, export, delete, plus overflow for less-used actions (proposal; pinned set).
  2. The bar shows the selection count and a clear-selection action; the count localizes with plural rules (proposal; Arabic six-category fixture).
  3. Every bulk action runs through one pipeline: validate per row, confirm if destructive or over threshold, execute in batches (DBS-410), report (DBS-383 family shape) (proposal).
  4. Actions apply to the selection snapshot taken at click time; rows entering the filter mid-operation are not swept in (proposal; pinned snapshot semantics).
  5. The bar announces per BLK-358's catalog ("6 rows selected", proposal).
- **Data:** none.
- **API and events:** `rows:bulk` endpoints per action (proposal).
- **UI:** the action bar.
- **Repo placement:** web (new), core pipeline (new), tests (new).
- **Dependencies:** BLK-358, DBS-034, DBS-327, DBS-383, DBS-410.
- **Acceptance:**
  - [ ] Snapshot semantics test.
  - [ ] Per-action pipeline conformance test.
  - [ ] Announcement test.
- **Test plan:** unit; UI.
- **Sources:** bulk bar concepts per `airtable-inventory-01-views-automations-interfaces.md` (ideas); rules proposal.
- **Baseline:** [x] `packages/core/src/databases/bulk-rows.ts` with `packages/db/src/repos/database-bulk.ts` and `apps/web/src/components/databases/DatabaseBulkActions.tsx`; covered by `packages/core/tests/database-bulk-rows.test.ts` and `packages/db/tests/database-bulk.test.ts`.
- **Arabic and RTL:** the bar mirrors; plural fixture.

### DBS-405 Bulk edit property values

- **Parent / sub-features:** DBS-404. Children: DBS-220 (cell editor cousin).
- **What it does:** set, append or clear a property across selected rows.
- **Rules and edge cases:**
  1. Modes per property family: set (replace), clear, and for multi-value types (multi-select, people, files, relations) also add and remove (proposal; the mode list comes from the property type registry).
  2. The editor used is the same cell editor component as DBS-220, in a dialog (proposal; one editing implementation, no parallel bulk editors).
  3. Formula, rollup, created/edited stamps and auto-number properties are not bulk-editable (proposal; computed is computed).
  4. Validation runs per row; failures list in the report and skip, the rest apply (DBS-410's partial failure rules, pinned).
  5. Required-property rules (DBS-223 family): clearing a value that a view's filter depends on warns with the affected view named (proposal).
- **Data:** none.
- **API and events:** one batched mutation (proposal).
- **UI:** the bulk edit dialog.
- **Repo placement:** web (new), core (new), tests (new).
- **Dependencies:** DBS-220, DBS-223, DBS-404, DBS-410.
- **Acceptance:**
  - [ ] Per-family mode matrix test.
  - [ ] Computed-property exclusion test.
  - [ ] Partial failure listing test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] bulk value edits are planned and applied by `bulk-rows.ts` (`plan`, `patches`, `fingerprint`); covered by `packages/core/tests/database-bulk-rows.test.ts`.
- **Arabic and RTL:** the dialog mirrors; Arabic option names are a fixture.

### DBS-406 Bulk delete and restore

- **Parent / sub-features:** DBS-404. Children: DBS-226 (trash), DBS-372 (parent deletion cousin).
- **What it does:** deleting many rows at once.
- **Rules and edge cases:**
  1. Confirmation names the count and lists side effects: sub-items losing parents (DBS-372 rules), blocked-by cleanups (DBS-364 rule 4), relation back-references (DBS-267) (proposal; one dialog, all counts).
  2. Deletion trashes per DBS-226 (30 days, pinned); bulk restore works from the trash view with the same selection mechanics (proposal).
  3. Restoring rows whose parents were separately deleted follows DBS-372 rule 3 (pinned).
  4. Over 500 rows the confirm requires typing the count (proposal; the friction ladder: click confirm under 100, type-count over 500, between them a checkbox).
  5. Bulk delete logs one activity entry with the count, not one per row (DBS-259 rule 1's bulk rule, proposal).
- **Data:** trash records.
- **API and events:** batched trash and restore endpoints (proposal).
- **UI:** confirm variants, trash selection.
- **Repo placement:** web (new), core (new), tests (new).
- **Dependencies:** DBS-226, DBS-259, DBS-267, DBS-364, DBS-372, DBS-404.
- **Acceptance:**
  - [ ] Friction ladder boundary tests.
  - [ ] Single activity entry test.
  - [ ] Side-effect count accuracy test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [~] bulk delete and restore run through the same planner (`bulk-rows.ts`) over the page trash; a dedicated restore path was not found in the component.
- **Arabic and RTL:** count text localizes with plural rules.

### DBS-407 Bulk move between groups and statuses

- **Parent / sub-features:** DBS-404. Children: DBS-140 (grouping), DBS-066 (status).
- **What it does:** the fast path: drag or assign selected rows into another group.
- **Rules and edge cases:**
  1. In a grouped view, dragging a selection onto a group header sets the grouping property to that group's value for every selected row (proposal; equivalent to DBS-405 set-mode on the grouping property, one code path).
  2. Moving into the "no value" group clears the property (proposal; DBS-146's family).
  3. Status properties move to another status group, setting the first option in that group when the mapping is ambiguous, with the choice shown in the report (proposal; DBS-066's group structure).
  4. Board drag (DBS-296 family) with a multi-selection moves the whole selection as a stack (proposal; the BLK-342 stacked-chip pattern).
  5. Rows where the move fails validation skip and list (DBS-410, pinned).
- **Data:** none.
- **API and events:** the same batched mutation as DBS-405.
- **UI:** drag affordances, the report.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-342, DBS-066, DBS-140, DBS-146, DBS-296, DBS-404, DBS-405, DBS-410.
- **Acceptance:**
  - [ ] Single-code-path test (drag equals bulk set).
  - [ ] Ambiguous-status mapping report test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [~] a group move is a bulk value write on the grouping property (`bulk-rows.ts`); there is no drag-based bulk move.
- **Arabic and RTL:** drag indicators mirror.

### DBS-408 Bulk duplicate

- **Parent / sub-features:** DBS-404. Children: DBS-230 (single-row duplication).
- **What it does:** copies of the selected rows appear below them.
- **Rules and edge cases:**
  1. Each row duplicates per DBS-230's rules (new ids, fresh stamps, title suffix per the DBS-078 family, pinned) with one report covering the batch (proposal).
  2. Duplicates insert after the last selected row in the current sort (proposal; with a manual order, directly after; with an automatic sort, wherever the sort places them, DBS-139 pinned).
  3. Sub-items duplicate per the DBS-369 family rules only when both parent and child are selected (proposal; DBS-380 rule 4's cousin).
  4. Over 200 rows the action warns about the doubling and confirms (proposal).
  5. Relations among selected rows rewire to the copies when both ends are selected (proposal; otherwise they point at the originals, listed in the report).
- **Data:** none.
- **API and events:** batched creation (proposal).
- **UI:** the report.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** DBS-078, DBS-139, DBS-230, DBS-369, DBS-380, DBS-404.
- **Acceptance:**
  - [ ] Internal-relation rewiring test.
  - [ ] Sort-placement test under both order modes.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [~] `packages/core/src/databases/duplicates.ts` duplicates rows one at a time; a bulk duplicate action was not found.
- **Arabic and RTL:** none beyond standard localization.

### DBS-409 Bulk export of selected rows

- **Parent / sub-features:** DBS-404. Children: DBS-176 (export machinery).
- **What it does:** the selection leaves as CSV or Markdown.
- **Rules and edge cases:**
  1. Export uses the current view's visible properties and order, not the database's full property set (proposal; what you selected is what you get).
  2. CSV follows the DBS-176 serialization rules (pinned); Markdown exports as a table per BLK-167's mapping (proposal).
  3. The file name includes the database name, view name, count and date (proposal; localized, filesystem-safe characters only, Arabic names supported).
  4. Relations and rollups flatten per the DBS-376 serializer (pinned; one serializer).
  5. Over 10,000 selected rows the export runs as a background job with the DBS-176 progress family (proposal).
- **Data:** none.
- **API and events:** export endpoints (proposal).
- **UI:** format choice, download.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** BLK-167, DBS-176, DBS-376, DBS-404.
- **Acceptance:**
  - [ ] Visible-properties-only test.
  - [ ] File name safety test including Arabic.
  - [ ] Background-job threshold test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [~] selected rows can be exported by exporting the database (`[id]/export`), but not as a selection.
- **Arabic and RTL:** rule 3 is the Arabic fixture.

### DBS-410 Bulk progress and partial failure

- **Parent / sub-features:** DBS-404. Children: DBS-176 (progress family).
- **What it does:** large operations report honestly as they run.
- **Rules and edge cases:**
  1. Batches of 100 rows commit independently (proposal; a mid-operation crash leaves a clean partial state, reported).
  2. The progress indicator shows done-of-total and cancels cleanly between batches (proposal; cancel never leaves a half-written row).
  3. Partial failure: failed rows list individually with reasons in the DBS-383 family report; succeeded rows stay applied (proposal; no all-or-nothing surprises on large sets).
  4. A failed operation offers "retry failed rows" running the same pipeline on just those (proposal).
  5. Progress survives navigation: leaving the page shows a persistent indicator; the operation continues server-side (proposal; DBS-176's family posture).
- **Data:** operation records (transient).
- **API and events:** progress events (proposal).
- **UI:** the indicator, cancel, retry.
- **Repo placement:** core (new), web (new), tests (new).
- **Dependencies:** DBS-176, DBS-383, DBS-404.
- **Acceptance:**
  - [ ] Batch-boundary cancel test.
  - [ ] Retry-failed test.
  - [ ] Crash-mid-operation state test.
- **Test plan:** unit; integration.
- **Sources:** proposal.
- **Baseline:** [x] partial failure is modelled: `undo_conflict` and per-row refusals in `packages/core/src/databases/bulk-rows.ts:198-233`; covered by `packages/core/tests/database-bulk-rows.test.ts`.
- **Arabic and RTL:** progress text localizes.

### DBS-411 Bulk operation permissions

- **Parent / sub-features:** DBS-404. Children: DBS-252, DBS-254.
- **What it does:** who may bulk-change what.
- **Rules and edge cases:**
  1. Each action checks its underlying permission per row family: edit for DBS-405 and DBS-407, delete for DBS-406, create for DBS-408 (proposal; DBS-252's roles).
  2. A selection mixing permitted and unpermitted rows (locked rows, DBS-191 family) acts on the permitted subset and reports the skipped (proposal; never all-or-nothing on permissions).
  3. Locked databases (DBS-251) refuse all bulk mutations with the lock hint (proposal; DBS-254's family).
  4. Export (DBS-409) follows the export permission (DBS-254, pinned).
  5. Automations triggered by bulk changes fire per row but batch their notifications (DBS-240 family, coordinate; DBS-387 rule 5's attribution posture).
- **Data:** none.
- **API and events:** 403 variants with reason codes.
- **UI:** the skipped listing.
- **Repo placement:** core checks (new), tests (new).
- **Dependencies:** DBS-191, DBS-240, DBS-251, DBS-252, DBS-254, DBS-387, DBS-404.
- **Acceptance:**
  - [ ] Mixed-permission subset test.
  - [ ] Lock refusal test.
  - [ ] Automation batching test.
- **Test plan:** unit; integration.
- **Sources:** proposal.
- **Baseline:** [~] bulk writes go through the same routes and principal check as single writes (`apps/web/src/server/handlers/databases` and `apps/web/tests/database-write-surface-api.test.ts`); there is no bulk-specific permission rule.
- **Arabic and RTL:** error text localizes.

### DBS-412 Bulk undo semantics

- **Parent / sub-features:** DBS-404. Children: DBS-382 (conversion undo cousin).
- **What it does:** one bulk action is one undo step.
- **Rules and edge cases:**
  1. Every bulk action records the inverse before applying (proposal; the inverse of set is the previous values, captured per row).
  2. Undo restores the whole batch atomically (proposal; no half-undone bulk edits).
  3. Bulk delete undoes by restoring from trash in one step (proposal; DBS-406's records).
  4. Undo after an intervening per-row edit keeps that edit: the inverse applies only to rows still matching the post-bulk state (proposal; the BLK-333 conflict posture, per-row granularity).
  5. The undo record lives for the session; trash covers cross-session recovery (proposal; the two-layer model per DBS-382 rule 4).
- **Data:** the session undo stack.
- **API and events:** none.
- **UI:** the undo toast with count.
- **Repo placement:** core (new), tests (new).
- **Dependencies:** BLK-333, DBS-382, DBS-404, DBS-406.
- **Acceptance:**
  - [ ] Atomic undo test.
  - [ ] Intervening-edit preservation test.
  - [ ] Toast count accuracy test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [~] bulk undo exists as a session token (`undoToken` in `packages/db/src/repos/database-bulk.ts`), and the file records that a restart drops it.
- **Arabic and RTL:** the toast localizes with plural rules.

### DBS-413 Bulk selection limits

- **Parent / sub-features:** DBS-006. Children: DBS-404.
- **What it does:** how big a selection can get and how the UI copes.
- **Rules and edge cases:**
  1. Selection is unbounded in count (proposal; select-all-in-filter is legitimate) but actions batch per DBS-410, so cost is linear, not explosive.
  2. Select-all in a filtered view selects the filter result, with the count shown before acting (proposal; the DBS-404 snapshot rule applies).
  3. Select-all on an unfiltered 100,000-row database confirms with the count typed (DBS-406 rule 4's ladder extended to selection, proposal).
  4. The action bar stays performant: rendering the bar is O(1) in selection size; only the count renders (proposal).
  5. Clipboard export of the selection (DBS-330 family) caps at 5,000 rows with a hint toward DBS-409 for more (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the count confirm.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-006, DBS-330, DBS-404, DBS-406, DBS-409, DBS-410.
- **Acceptance:**
  - [ ] Filtered select-all count accuracy test.
  - [ ] Typed-confirm threshold test.
  - [ ] Bar performance test at 100,000 selected.
- **Test plan:** unit; performance test.
- **Sources:** proposal.
- **Baseline:** [~] the selection is whatever the client sends; there is no documented selection cap, and `DATABASE_LIMITS` has no entry for one.
- **Arabic and RTL:** none beyond standard localization.
