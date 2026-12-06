# 03.14 Cell and row editing details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-02-databases-views.md` (cell editing per type, verified where cited), `../research/notion-inventory-01-databases.md` (row model, verified).

These entries define how cells and rows are edited: editor open, commit and cancel semantics per type, multi-cell operations, and row-level states. Per-type validation lives in `12-property-type-details.md`; these entries reference it instead of repeating.

### DBS-220 Cell editor framework

- **Parent / sub-features:** DBS-034 (selection and bulk actions). Children: DBS-221 to DBS-227.
- **What it does:** one framework opens, commits and cancels cell editors consistently across types and layouts.
- **Rules and edge cases:**
  1. Open: Enter, double-click, or typing a printable character (which seeds the editor, replacing the value for text and number types only, proposal).
  2. Commit: Enter, Tab (commit and move right), click outside, or the type's commit action. Cancel: Escape, restoring the pre-edit value exactly.
  3. A commit validates per the type's rules (DBS-180 to DBS-191); a validation failure keeps the editor open with the error inline, never discards the typed text.
  4. Only one cell editor is open per view; opening another commits the first (test).
  5. An editor open during a remote merge shows a "changed elsewhere" hint and offers keep-mine or load-theirs for that cell (proposal; merges never overwrite the open editor silently).
  6. Editors close without commit when the row leaves the window (scroll), keeping a draft for 60 seconds to survive accidental scrolls (proposal).
- **Data:** editor drafts in memory only.
- **API and events:** cell write route; emits db.cell.edited.
- **UI:** per-type editors in a shared popover shell, inline errors, merge hint.
- **Repo placement:** web `apps/web/src/components/database/cells/` (new: shell plus per-type editors), core commit logic `packages/core/src/databases/cell-edit.ts` (new), tests `apps/web/tests/cell-editing.test.tsx` (new).
- **Dependencies:** DBS-001, DBS-003, DBS-034, DBS-105, per-type detail entries.
- **Acceptance:**
  - [ ] Open, commit and cancel matrices per type tested.
  - [ ] Validation-keeps-editor rule tested.
  - [ ] Merge-during-edit path tested.
- **Test plan:** UI tests; merge simulation.
- **Sources:** AppFlowy per-type cell editors verified in `appflowy-inventory-02-databases-views.md`; framework rules proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseCellEditor.tsx` with `apps/web/src/components/databases/useGridEdit.tsx` and `apps/web/src/components/databases/grid-navigation.ts`; covered by `apps/web/tests/database-grid-ui.test.ts`.
- **Arabic and RTL:** popovers anchor and mirror in RTL; error text localizes.

### DBS-221 Text cell editing

- **Parent / sub-features:** DBS-220, DBS-180. Children: none.
- **What it does:** the text cell editor: a single-line input in the grid, a multiline editor in the expanded popover.
- **Rules and edge cases:**
  1. Grid input is single-line; Enter commits. The popover (opened by the expand handle or Shift+Enter, proposal) is multiline; there Enter inserts a newline and Ctrl/Cmd+Enter commits.
  2. Typing-to-open replaces the whole value (DBS-220 rule 1); F2-style open (Enter) edits the existing value with the caret at the end (proposal).
  3. Rich text editing happens only in the popover (DBS-180 rule 5); the grid input is plain text and strips marks on commit if the value had none before (proposal, pinned so grid quick-edits never silently strip formatting: stripping requires the popover's plain-text mode toggle).
  4. Length cap shows a live counter past 9,000 characters and refuses at 10,000 (DBS-180 rule 2).
- **Data:** as DBS-180.
- **API and events:** as DBS-220.
- **UI:** grid input, popover with toolbar (BLK-036), counter.
- **Repo placement:** as DBS-220; tests in the same suite.
- **Dependencies:** DBS-180, DBS-220, BLK-036.
- **Acceptance:**
  - [ ] Single versus multiline commit keys tested.
  - [ ] No-silent-stripping rule tested.
  - [ ] Counter and cap tested.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] text and title cells edit through `apps/web/src/components/databases/DatabaseCellEditor.tsx` and are validated by `validateCell` in `packages/core/src/databases/properties.ts`; covered by `packages/core/tests/database-cell-semantics.test.ts`.
- **Arabic and RTL:** the popover follows text direction (BLK-108); the counter localizes numerals.

### DBS-222 Number cell editing

- **Parent / sub-features:** DBS-220, DBS-181. Children: none.
- **What it does:** numeric entry with locale parsing, stepper arrows and arithmetic shorthand.
- **Rules and edge cases:**
  1. Typing-to-open replaces; Enter opens the existing value for edit (DBS-221 rule 2).
  2. Input parses per DBS-181 rule 6 (three notations); an unparseable commit keeps the editor open with "not a number" (DBS-220 rule 3).
  3. Arithmetic shorthand: committing "=10+5" stores 15 (proposal; one operator level, no full formula engine in cells).
  4. Up and down arrows step by 1 (or 0.1 with Alt, proposal); percent properties step by 1 percent point; stepping respects decimals config for display but stores exact values.
  5. Clearing the cell (Delete, or commit of an empty input) stores empty, not 0 (DBS-124).
- **Data:** as DBS-181.
- **API and events:** as DBS-220.
- **UI:** numeric input, steppers, inline error.
- **Repo placement:** as DBS-220; tests in the same suite.
- **Dependencies:** DBS-181, DBS-220.
- **Acceptance:**
  - [ ] Parsing fixtures and shorthand tested.
  - [ ] Stepping rules tested per format.
  - [ ] Clear-means-empty tested.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] number cells edit through `apps/web/src/components/databases/DatabaseCellEditor.tsx` and `validateCell` in `packages/core/src/databases/properties.ts`; covered by `packages/core/tests/database-cell-semantics.test.ts`.
- **Arabic and RTL:** input accepts Arabic-Indic digits; steppers mirror.

### DBS-223 Select cell editing

- **Parent / sub-features:** DBS-220, DBS-182. Children: none.
- **What it does:** option picking with search, keyboard-first, and inline option creation.
- **Rules and edge cases:**
  1. The picker opens on Enter or click; typing filters options by label with locale collation (DBS-131).
  2. Multi-select: Enter toggles the highlighted option and keeps the picker open; Escape or click-outside commits the set (proposal).
  3. Single select: Enter or click commits and closes.
  4. Creating a new option from the search field follows DBS-182 rule 3 (allowCreate); the new option applies to the cell immediately.
  5. Option order in the picker is the property's option order; the search narrows without reordering matches to alphabetical (proposal).
  6. Removing all options from a multi-select cell stores an empty set, which is empty (DBS-124), not a row with zero-length array special-cased elsewhere.
- **Data:** as DBS-182.
- **API and events:** as DBS-220; option creation events per DBS-182.
- **UI:** picker popover with search, color chips, create row.
- **Repo placement:** as DBS-220; tests in the same suite.
- **Dependencies:** DBS-013, DBS-131, DBS-182, DBS-220.
- **Acceptance:**
  - [ ] Toggle-versus-commit flows per select kind tested.
  - [ ] Create-and-apply tested.
  - [ ] Order-not-reordered rule tested.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] select cells edit through `apps/web/src/components/databases/DatabaseCellEditor.tsx` with the option list from the property config; covered by `packages/core/tests/database-cell-semantics.test.ts`.
- **Arabic and RTL:** search matches Arabic labels with strict folding (DBS-100), not loose (DBS-175 rule); chips mirror.

### DBS-224 Date cell editing

- **Parent / sub-features:** DBS-220, DBS-183. Children: none.
- **What it does:** a date picker popover with calendar, time field, range toggle and clear action.
- **Rules and edge cases:**
  1. The calendar follows CAL-003 (week start, Hijri overlay, numerals); typing in the text field parses per DBS-183 rule 5.
  2. The range toggle adds the end field; toggling off clears `end` (DBS-183 rule 2) after confirm when it held a value (proposal).
  3. Time fields appear only for `datetime` format properties (DBS-183 rule 1 config).
  4. Clear stores empty (DBS-124); there is no "today means empty" path.
  5. Keyboard: arrows move days, PageUp/PageDown move months, Enter commits, Escape cancels (BLK-103 table entries).
  6. The reminder chip appears when the property's reminderDefault is not none (DBS-183 rule 4) and can be changed per cell (RMD-010).
- **Data:** as DBS-183.
- **API and events:** as DBS-220; reminder events per RMD-010.
- **UI:** calendar popover, time fields, range toggle, clear, reminder chip.
- **Repo placement:** as DBS-220; tests in the same suite.
- **Dependencies:** DBS-183, DBS-220, CAL-003, CAL-004, RMD-010.
- **Acceptance:**
  - [ ] Range toggle both directions tested.
  - [ ] Keyboard matrix tested.
  - [ ] Parse fixtures per locale tested.
- **Test plan:** UI tests with fixed clock.
- **Sources:** proposal.
- **Baseline:** [x] date cells edit through `apps/web/src/components/databases/DatabaseCellEditor.tsx` and `DateValue` validation in `packages/core/src/databases/properties.ts`; covered by `packages/core/tests/database-range-and-minutes-messages.test.ts`.
- **Arabic and RTL:** the calendar is the CAL-003 component; no separate date logic here.

### DBS-225 People cell editing

- **Parent / sub-features:** DBS-220, DBS-186. Children: none.
- **What it does:** person picking with search, "me" shortcut and guest creation.
- **Rules and edge cases:**
  1. Picker behavior mirrors DBS-223 with people: search by name or email (DBS-186 rule 5), "me" pinned (DBS-118 rule 6 analogue in the picker).
  2. Single-person properties replace on pick; multiple add (DBS-186 rule 2); the limit refusal shows inline (DBS-186 rule 2).
  3. Guest creation from an unknown email asks for confirmation with the email spelled out (proposal; identity is PRM's domain).
  4. Removing a person from the cell is a chip action; former members show with the muted style and a tooltip (DBS-118 rule 3).
- **Data:** as DBS-186.
- **API and events:** as DBS-220; assignment events per DBS-186 rule 6 when enabled.
- **UI:** avatar picker, chips, guest confirm.
- **Repo placement:** as DBS-220; tests in the same suite.
- **Dependencies:** DBS-186, DBS-220, PRM entries.
- **Acceptance:**
  - [ ] Replace versus add tested.
  - [ ] Guest confirm and upgrade handoff tested with mocks.
  - [ ] Limit refusal tested.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] no people cell editor: there is no people property type (`packages/core/src/databases/types.ts:28`).
- **Arabic and RTL:** picker mirrors; names collate per DBS-131.

### DBS-226 Files cell editing

- **Parent / sub-features:** DBS-220, DBS-187. Children: none.
- **What it does:** upload, link, reorder and remove files in a cell.
- **Rules and edge cases:**
  1. Upload starts immediately on file pick or drop; the row saves when all pending uploads finish or fail (per-file outcomes listed, proposal).
  2. A failed upload stays in the list as an error entry with retry and remove actions; it is not part of the stored value until it succeeds (proposal).
  3. Link entry validates the URL (DBS-185 rule 1) and adds a URL entry (DBS-187 rule 2).
  4. Reorder by drag or keyboard move actions; order persists (DBS-187 rule 3).
  5. Remove detaches only (DBS-187 rule 4).
  6. The maxFiles limit refuses additions with the limit named (DBS-187 rule 1).
- **Data:** as DBS-187.
- **API and events:** asset API (BLK-056); per-file upload events.
- **UI:** file list popover, progress rows, error rows, add menu.
- **Repo placement:** as DBS-220; tests in the same suite.
- **Dependencies:** DBS-187, DBS-220, BLK-056.
- **Acceptance:**
  - [ ] Pending-upload commit rule tested (mixed success and failure).
  - [ ] Error entry retry and remove tested.
  - [ ] Limit refusal tested.
- **Test plan:** UI tests with mocked asset API.
- **Sources:** proposal.
- **Baseline:** [ ] no files cell editor: there is no files property type (`packages/core/src/databases/types.ts:28`).
- **Arabic and RTL:** file names `dir="auto"`; list mirrors.

### DBS-227 Relation cell editing

- **Parent / sub-features:** DBS-220, DBS-188. Children: none.
- **What it does:** picking related rows with search, and creating a new target row from the picker.
- **Rules and edge cases:**
  1. The picker searches the target database's titles with windowed loading (DBS-001), 50 per page (proposal).
  2. "Create row" from the picker creates a titled row in the target and links it in one transaction (proposal); the new row opens for editing afterward if the user chose "create and open".
  3. Two-way relations write both sides atomically (DBS-188 rule 2); a failure rolls back and the cell keeps its old value with an error toast.
  4. `limit: 1` properties replace on pick (DBS-188 rule 4); unlink is a chip action.
  5. The picker shows each row's title and its database's icon; dangling references show the missing style (DBS-145 rule 4).
- **Data:** as DBS-188.
- **API and events:** relation write route (DBS-188).
- **UI:** search picker, create row, chips.
- **Repo placement:** as DBS-220; tests in the same suite.
- **Dependencies:** DBS-001, DBS-188, DBS-220.
- **Acceptance:**
  - [ ] Create-and-link transaction tested.
  - [ ] Rollback-on-failure tested.
  - [ ] Windowed search tested.
- **Test plan:** UI tests; db integration test.
- **Sources:** proposal.
- **Baseline:** [x] relation cells edit through `apps/web/src/components/databases/useRelationChoices.ts` and `apps/web/src/components/databases/DatabaseCellEditor.tsx`; covered by `packages/core/tests/database-relation-write.test.ts` and `apps/web/tests/database-relations-wiring.test.ts`.
- **Arabic and RTL:** titles `dir="auto"`; picker mirrors.

### DBS-228 Multi-cell paste and fill

- **Parent / sub-features:** DBS-034, DBS-220. Children: none.
- **What it does:** paste a rectangular range from a spreadsheet into the grid, and drag-fill values down or across.
- **Rules and edge cases:**
  1. Paste maps clipboard columns to visible columns from the anchor cell rightward and rows downward; type coercion follows the import parsers (DBS-170, DBS-174) per cell.
  2. Cells that fail coercion collect into a report identical to DBS-174's; valid cells commit, invalid stay unchanged (never partially written cells).
  3. Pasting more rows than exist appends rows (proposal); pasting past the last visible column refuses with "add the property first" (no implicit property creation from paste, proposal).
  4. Fill handle drag copies the anchor value down or across; for numbers, dragging with Alt fills an incremented series (proposal).
  5. A paste or fill over 1,000 cells asks for confirmation with the cell count (proposal).
  6. Every write is one undo step (HIS area), however many cells it touched.
- **Data:** none new.
- **API and events:** batched cell write route (proposal addition).
- **UI:** fill handle, paste report dialog, confirm dialog.
- **Repo placement:** web `apps/web/src/components/database/fill-paste.ts` (new), core coercion reuse of the import parsers, tests `apps/web/tests/fill-paste.test.tsx` (new).
- **Dependencies:** DBS-034, DBS-170, DBS-174, DBS-220, HIS entries.
- **Acceptance:**
  - [ ] Coercion report parity with DBS-174 tested.
  - [ ] Row-append versus column-refusal tested.
  - [ ] Single-undo rule tested.
- **Test plan:** UI tests with clipboard stubs.
- **Sources:** proposal.
- **Baseline:** [x] `packages/core/src/databases/grid-copy.ts`, `grid-paste.ts`, `paste.ts` and `bulk-rows.ts`; covered by `packages/core/tests/database-grid-copy.test.ts` and `apps/web/tests/database-grid-copy.test.ts`.
- **Arabic and RTL:** pasted Arabic-Indic numerals coerce per DBS-181 rule 6; fill direction mirrors.

### DBS-229 Row-level states during editing

- **Parent / sub-features:** DBS-220, DBS-105. Children: none.
- **What it does:** a row always shows its write state: clean, saving, saved, conflict, or invalid.
- **Rules and edge cases:**
  1. Saving shows a row-level indicator; a failed save retries with backoff and then marks the row "not saved, retrying" with the last error available (proposal; writes are local-first per BLK-105 so this is rare and mostly about sync).
  2. Conflict (merge changed the row while edited) follows DBS-220 rule 5 per cell; the row header shows a conflict badge until resolved.
  3. Invalid (a required-by-form or template field empty, DBS-208 rule 2 for form-created rows) shows on the row until fixed (proposal).
  4. Deleting a row with unsaved editor drafts asks to discard or apply first (proposal).
  5. States are per row and visible in every layout (table gutter, card corner, feed edge).
- **Data:** state derived from the write pipeline; no stored state field.
- **API and events:** write pipeline events (BLK-105).
- **UI:** per-layout indicators, conflict badge, discard dialog.
- **Repo placement:** web indicators per layout, core state derivation `packages/core/src/databases/row-state.ts` (new), tests `packages/core/tests/row-state.test.ts` (new).
- **Dependencies:** DBS-001, DBS-105, DBS-208, DBS-220.
- **Acceptance:**
  - [ ] Each state reachable and rendered in tests.
  - [ ] Delete-with-draft flow tested.
- **Test plan:** unit and UI tests.
- **Sources:** proposal.
- **Baseline:** [~] `apps/web/src/components/databases/useGridEdit.tsx` holds the pending and error state of an edit; there is no separate row-level editing state machine, and nothing marks a row as being edited by someone else.
- **Arabic and RTL:** indicators mirror per layout; messages localize.

### DBS-230 Row duplication and template application

- **Parent / sub-features:** DBS-005, DBS-034. Children: none.
- **What it does:** duplicate a row with its values and optionally its page body; apply a template to an existing empty row.
- **Rules and edge cases:**
  1. Duplication copies property values and, by default, the row's page body (blocks deep-copied with new ids, BLK-183 rule 3); a "duplicate without content" choice exists (proposal).
  2. System fields (created time, auto-number) get fresh values; the source's are never copied (DBS-191 rule 2).
  3. Relations copy as-is (they point to the same target rows); a "duplicate with relations cleared" choice exists (proposal).
  4. Applying a template to a row that already has content asks: append body and fill only empty properties, or cancel. It never overwrites filled properties (proposal).
  5. Duplicated rows insert directly below the source in manual order (DBS-139).
- **Data:** none new.
- **API and events:** row duplicate route; events db.row.duplicated.
- **UI:** duplicate menu items, template apply dialog.
- **Repo placement:** core `packages/core/src/databases/row-copy.ts` (new), tests `packages/core/tests/row-copy.test.ts` (new).
- **Dependencies:** DBS-001, DBS-005, DBS-139, DBS-191, BLK-183.
- **Acceptance:**
  - [ ] Fresh system fields tested.
  - [ ] Template no-overwrite rule tested.
  - [ ] Body deep-copy id uniqueness tested.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [~] `packages/core/src/databases/duplicates.ts` duplicates rows and their values; templates do not exist, so there is no template application half.
- **Arabic and RTL:** no direction-specific behavior.

### DBS-231 Row detail page editing

- **Parent / sub-features:** DBS-004. Children: none.
- **What it does:** the row opened as a page: properties panel on top, block body below, with the same editing rules as any page plus property-specific ones.
- **Rules and edge cases:**
  1. The properties panel edits through the same per-type editors as the grid (DBS-220 framework), so validation and errors are identical; a conformance test asserts parity per type (proposal).
  2. Property order in the panel is the view's property order of the view the row was opened from, falling back to the database's default view (proposal); reordering in the panel edits the view config, not just local state.
  3. The title edits inline; empty shows "Untitled" (DBS-180 rule 3).
  4. The panel hides properties hidden in the origin view, with a "show N hidden" expander (proposal).
  5. Opening a row from a board card keeps the board behind a back action; closing returns to the same scroll position (local view state, DBS-002 sub-feature 4).
  6. The page body follows all editor rules (02 lane); a locked database (DBS-071) makes both panel and body read-only.
- **Data:** none new.
- **API and events:** as DBS-004.
- **UI:** properties panel, expander, body editor, back navigation.
- **Repo placement:** web `apps/web/src/components/database/RowPage.tsx` (new), tests `apps/web/tests/row-page.test.tsx` (new) including the parity conformance test.
- **Dependencies:** DBS-002, DBS-004, DBS-071, DBS-180, DBS-220, 02 lane editor entries.
- **Acceptance:**
  - [ ] Editor parity conformance test per type.
  - [ ] Hidden-property expander tested.
  - [ ] Lock read-only parity tested.
- **Test plan:** UI and conformance tests.
- **Sources:** row-as-page verified in `appflowy-inventory-02-databases-views.md`; panel rules proposal.
- **Baseline:** [ ] no row detail page to edit in: nothing under `apps/web/app/databases` opens a single row.
- **Arabic and RTL:** panel mirrors; property labels localize where they are system labels, user labels stay as typed.
