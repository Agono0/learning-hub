# 03.33 Filter builder UI details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/airtable-inventory-01-views-automations-interfaces.md` (filter builder concepts, ideas), `../research/notion-inventory-01-databases.md` (filter concepts, ideas).

These entries own the filter builder's interaction layer. Operator semantics live in DBS-100 to DBS-129, global empty/missing semantics in DBS-124, migration in DBS-273, error surfaces in DBS-274 (all pinned); this file owns the panel people touch.

### DBS-414 The filter bar and builder layout

- **Parent / sub-features:** DBS-031. Children: DBS-415 to DBS-423.
- **What it does:** where filters show and where they are built.
- **Rules and edge cases:**
  1. The view's filter button shows the active clause count ("Filter: 3"); with no filters it shows a plain icon (proposal).
  2. The builder opens as a panel under the button (desktop) or a sheet (phone, BLK-347's family), showing the clause tree (proposal).
  3. Active filters also render as chips on the view chrome (DBS-420), removable without opening the builder (proposal).
  4. The builder applies live to the open view as a DBS-400 draft (pinned; Save and Reset per that entry).
  5. The panel never covers the first rows of the view it filters (proposal; anchored placement, the DBS-393 rule 4 non-covering posture).
- **Data:** none beyond view config.
- **API and events:** none.
- **UI:** button, panel, chips.
- **Repo placement:** web `apps/web/src/components/database/FilterBuilder.tsx` (new), tests (new).
- **Dependencies:** BLK-347, DBS-031, DBS-400, DBS-420.
- **Acceptance:**
  - [ ] Count badge accuracy test.
  - [ ] Live-draft application test.
  - [ ] Placement test (no covered rows).
- **Test plan:** UI tests.
- **Sources:** builder concepts per `airtable-inventory-01-views-automations-interfaces.md` (ideas); rules proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseFilterBuilder.tsx` renders the bar and its clauses; covered by `apps/web/tests/database-filter-operator-draft.test.ts`.
- **Arabic and RTL:** the panel mirrors; chips mirror.

### DBS-415 Adding and editing clauses

- **Parent / sub-features:** DBS-414. Children: DBS-418, DBS-419.
- **What it does:** one clause row: property, operator, operand.
- **Rules and edge cases:**
  1. A clause row is three picks in order: property (DBS-418), operator (filtered to the property's type per the DBS-100 family), operand (DBS-419) (proposal; the operator list is empty until a property is chosen).
  2. "+ Add filter" appends a row inside the current group; the row starts focused on the property picker (proposal).
  3. Changing the property resets operator and operand with an inline note when the old values die (proposal; the DBS-273 migration semantics apply at edit time too).
  4. Changing the operator keeps the operand when it still parses, clears it otherwise (proposal; pinned per-operator compatibility rules as fixtures).
  5. Invalid or incomplete clauses mark inline (red outline plus message) and exclude from the applied filter until fixed (proposal; DBS-274's fail-open posture at build time).
- **Data:** none beyond the clause tree.
- **API and events:** none.
- **UI:** the clause row.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-031, DBS-100, DBS-273, DBS-274, DBS-414, DBS-418, DBS-419.
- **Acceptance:**
  - [ ] Property-change reset test.
  - [ ] Operator-change operand-keep matrix test.
  - [ ] Incomplete-clause exclusion test.
- **Test plan:** UI tests with fixtures.
- **Sources:** proposal.
- **Baseline:** [x] clauses are added and edited in `apps/web/src/components/databases/DatabaseFilterBuilder.tsx` and validated by `validateClause` in `packages/core/src/databases/operators.ts`; covered by `packages/core/tests/database-filters.test.ts`.
- **Arabic and RTL:** operator names localize; Arabic operands are fixtures.

### DBS-416 Clause groups and nesting

- **Parent / sub-features:** DBS-414. Children: DBS-423 (limits).
- **What it does:** and/or groups that combine clauses.
- **Rules and edge cases:**
  1. The root group has a conjunction toggle (all/any); nested groups add via "+ Add group" (proposal; DBS-031's model).
  2. A group with one clause renders without group chrome (proposal; no ceremony for triviality).
  3. Empty groups (all clauses deleted) collapse away automatically (proposal; never a dangling and/or).
  4. The conjunction toggle word ("all"/"any") localizes and sits at the group's top-left (top-right in RTL) (proposal).
  5. Nesting renders with indent guides, max depth per DBS-423 (pinned there).
- **Data:** the clause tree (view config).
- **API and events:** none.
- **UI:** group chrome, toggles, guides.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-031, DBS-414, DBS-423.
- **Acceptance:**
  - [ ] Single-clause and empty-group collapse tests.
  - [ ] Toggle evaluation test against the semantics entries.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] nested clause groups are in the filter model with `filterDepth` 8 and `filterConditions` 100 (`DATABASE_LIMITS` in `packages/core/src/databases/types.ts:7`), enforced by `validateFilter` in `packages/core/src/databases/filters.ts`; covered by `packages/core/tests/database-filters.test.ts`.
- **Arabic and RTL:** toggle position mirrors.

### DBS-417 Drag-reordering clauses

- **Parent / sub-features:** DBS-414. Children: BLK-107 (keyboard alternative).
- **What it does:** reordering and re-grouping clauses by drag.
- **Rules and edge cases:**
  1. Clauses drag vertically within a group and across groups with indent guides showing the drop target (proposal; drop onto a group header moves into that group).
  2. Reordering never changes evaluation (and/or are commutative within a group, DBS-031's semantics, pinned); only grouping changes results.
  3. Keyboard alternative: move-up, move-down, move-into-group, move-out-of-group actions on each clause row's menu (proposal; BLK-107 rule 6's posture).
  4. Dragging shows a compact chip with the clause summary, not the full row (proposal; BLK-342's chip pattern).
  5. Undo treats one drag as one step (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** drag affordances.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-342, DBS-031, DBS-414.
- **Acceptance:**
  - [ ] Cross-group drop test.
  - [ ] Keyboard alternative equivalence test.
  - [ ] Single-undo test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] clauses are reordered in the builder (`apps/web/src/components/databases/DatabaseFilterBuilder.tsx`); a drag handle was not found, so reordering is by control.
- **Arabic and RTL:** indicators mirror.

### DBS-418 The property picker in the builder

- **Parent / sub-features:** DBS-415. Children: DBS-260 (relation picker cousin).
- **What it does:** choosing which property a clause filters on.
- **Rules and edge cases:**
  1. The picker lists all properties grouped by type, searchable in English and Arabic (proposal; alias matching like BLK-343's rule).
  2. Hidden-in-this-view properties are listed with an eye-off marker (proposal; filtering on hidden properties is legitimate, DBS-293's independence rule).
  3. Computed properties (formula, rollup) list with their result-type badge (proposal; DBS-122 and DBS-121's semantics follow the badge).
  4. Recently used properties pin to the top, max 3 (proposal; per user per database, local).
  5. A property created while the builder is open appears without reopening (proposal; live list).
- **Data:** recents (local).
- **API and events:** none.
- **UI:** the picker.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-343, DBS-121, DBS-122, DBS-260, DBS-293, DBS-415.
- **Acceptance:**
  - [ ] Bilingual search test.
  - [ ] Hidden-property inclusion test.
  - [ ] Live-add test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] the property picker is part of `apps/web/src/components/databases/DatabaseFilterBuilder.tsx`, limited to properties that fit the operator (`operatorsFor` in `packages/core/src/databases/operators.ts:730`); covered by `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** Arabic property names are fixtures.

### DBS-419 Operand editors per type

- **Parent / sub-features:** DBS-415. Children: DBS-379 (the shared date picker, BLK-379 in the editor lane).
- **What it does:** the right input for each operand kind.
- **Rules and edge cases:**
  1. Text: a plain input; number: a numeric input honoring the property's format; date: the BLK-379 picker (pinned shared component); select and status: an option multi-pick; people: the people picker; checkbox: a tri-state (checked, unchecked, either) (proposal set; one editor per family, shared with DBS-220's cell editors where the shapes match).
  2. Relative-date operands ("today", "in 7 days") render as tokens resolving at query time (proposal; DBS-117 family semantics, a stored token not a frozen date).
  3. Multi-value operands (select any-of) show chosen options as removable chips (proposal).
  4. Empty operand on an operator needing one blocks the clause per DBS-415 rule 5 (pinned).
  5. Operand entry is keyboard-complete (proposal; every editor operable without a pointer, BLK-360 rows).
- **Data:** operand values in the clause tree.
- **API and events:** none.
- **UI:** the per-type editors.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-360, BLK-379, DBS-100, DBS-117, DBS-220, DBS-415.
- **Acceptance:**
  - [ ] Per-family editor matrix test.
  - [ ] Relative-token resolution test (query-time, not frozen).
- **Test plan:** UI tests; unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] the operand shape per type is `OperandKind` and `validateClause` in `packages/core/src/databases/operators.ts:54-889`; covered by `packages/core/tests/database-view-operators.test.ts`.
- **Arabic and RTL:** Arabic operand input is a fixture family.

### DBS-420 Filter chips on the view chrome

- **Parent / sub-features:** DBS-414. Children: DBS-392 (empty-by-filter state cousin).
- **What it does:** the removable summary of active filters without opening the builder.
- **Rules and edge cases:**
  1. Each top-level clause or group renders one chip: property name, operator glyph, operand summary (proposal; truncation at 24 characters with full text in the tooltip).
  2. Removing a chip removes the clause; the view updates immediately (proposal; DBS-400 draft rules apply).
  3. Chips overflow into a "+N filters" chip opening the builder (proposal; pinned overflow behavior).
  4. Chip order matches the clause tree order (proposal).
  5. A "clear all" appears with 2 or more chips (proposal; DBS-392 rule 3's affordance, same component).
- **Data:** none.
- **API and events:** none.
- **UI:** the chips.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-031, DBS-392, DBS-400, DBS-414.
- **Acceptance:**
  - [ ] Chip removal test.
  - [ ] Overflow test.
  - [ ] Truncation and tooltip test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] the builder shows the active clauses in its bar (`apps/web/src/components/databases/DatabaseFilterBuilder.tsx`); a separate chip row on the view chrome was not found.
- **Arabic and RTL:** chips mirror; Arabic summaries truncate on grapheme boundaries.

### DBS-421 Filters and the view draft lifecycle

- **Parent / sub-features:** DBS-400. Children: DBS-414.
- **What it does:** how builder edits interact with Save, Reset and the shared database.
- **Rules and edge cases:**
  1. Builder edits apply as the draft immediately (DBS-400 rule 1, pinned); the chips reflect the draft, not the saved config (proposal).
  2. Reset restores chips and builder to the saved config (proposal; one click, confirmed only when the draft is non-trivial, defined as more than one clause changed, proposal).
  3. The compare affordance (DBS-400 rule 4) diffs filter clauses by meaning, not JSON (proposal; reordered-only diffs say "order changed").
  4. Closing the database with a draft keeps the draft for next open (DBS-400 rule 2, pinned).
  5. Read-only users (DBS-253) build filters as session-local temporary state, never a draft banner (proposal; nothing to save, nothing to warn about).
- **Data:** the draft (device-local per DBS-400).
- **API and events:** none.
- **UI:** banner interplay.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-031, DBS-253, DBS-400, DBS-414, DBS-420.
- **Acceptance:**
  - [ ] Draft-versus-saved chip test.
  - [ ] Meaning-diff test.
  - [ ] Read-only temporary-state test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] the draft lifecycle is `apps/web/tests/database-filter-operator-draft.test.ts` over `packages/core/src/databases/view-config.ts`.
- **Arabic and RTL:** none beyond standard localization.

### DBS-422 Filter builder keyboard and accessibility

- **Parent / sub-features:** DBS-414. Children: BLK-107, BLK-360.
- **What it does:** the builder is fully keyboard and reader operable.
- **Rules and edge cases:**
  1. Every clause row is one tab stop with inner navigation by arrows (proposal; the grid pattern, keeping tab order short).
  2. The clause tree announces its structure: "filter group, all of, 3 clauses, clause 2: Status is Doing" (proposal; BLK-365's generator family).
  3. Drag operations have the BLK-417 rule 3 keyboard alternatives (pinned).
  4. Operand editors meet the BLK-419 rule 5 keyboard-complete rule (pinned).
  5. Focus returns per BLK-361's contract when the panel closes (pinned).
- **Data:** none.
- **API and events:** none.
- **UI:** none beyond behavior.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-360, BLK-361, BLK-365, DBS-414, DBS-417, DBS-419.
- **Acceptance:**
  - [ ] Full keyboard-only build of a nested filter (scripted test).
  - [ ] Announcement test.
- **Test plan:** UI tests; the BLK-366 smoke script includes a filter build.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [~] the builder is ordinary form controls (`apps/web/src/components/databases/DatabaseFilterBuilder.tsx`) with no dedicated keyboard or screen-reader test.
- **Arabic and RTL:** announcements localize.

### DBS-423 Filter builder limits

- **Parent / sub-features:** DBS-006. Children: DBS-416.
- **What it does:** how deep and wide a clause tree may grow.
- **Rules and edge cases:**
  1. Nesting depth: 3 levels of groups (proposal; deeper trees are research-proven confusion; the limit hint explains).
  2. Clause count: 100 clauses per view (proposal; pinned, tied to DBS-006's family).
  3. At a limit the relevant add action disables with a naming hint (proposal; never a silent no-op).
  4. Import and API paths enforce the same limits with typed errors (proposal; UI limits are not the boundary, consistent with DBS-254's posture).
  5. Evaluation cost stays flat: the query engine compiles the tree once per change (DBS-270's pipeline, pinned); builder limits exist for humans, not machines.
- **Data:** none.
- **API and events:** typed limit errors.
- **UI:** disabled actions with hints.
- **Repo placement:** core validation (new), web (new), tests (new).
- **Dependencies:** DBS-006, DBS-031, DBS-254, DBS-270, DBS-416.
- **Acceptance:**
  - [ ] Depth and count boundary tests.
  - [ ] API enforcement test.
- **Test plan:** unit; UI.
- **Sources:** proposal.
- **Baseline:** [x] `filterDepth` 8 and `filterConditions` 100 in `DATABASE_LIMITS` (`packages/core/src/databases/types.ts:7`), enforced by `validateFilter`; covered by `packages/core/tests/database-filters.test.ts`.
- **Arabic and RTL:** hints localize.
