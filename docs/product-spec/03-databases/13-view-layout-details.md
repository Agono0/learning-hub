# 03.13 View layout details (full template entries)

**Status:** reachable - `packages/core/src/databases/chart.ts` exists and the import graph reaches it; `packages/core/tests/database-chart.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (view layouts, verified), `../research/appflowy-inventory-02-databases-views.md` and `appflowy-inventory-03-boards.md`, `appflowy-inventory-04-calendars.md` (verified where cited), `../research/airtable-inventory-01-views-automations-interfaces.md` (view concepts).

These entries deepen the short entries DBS-040 to DBS-049 with per-layout settings, states, errors and limits. Shared pieces: windowed loading (DBS-001), view config versioning (DBS-002), empty placement (DBS-138), the no-value group (DBS-146). Conversion rules between layouts are DBS-209.

### DBS-200 Table view details

- **Parent / sub-features:** DBS-040. Children: DBS-136 temporary sorts.
- **What it does:** the spreadsheet-style grid: rows and columns with per-column sizing, freezing and row density.
- **Rules and edge cases:**
  1. Settings: `columnWidths: Record<propertyId, px>` (60 to 600 px, default 176, proposal), `frozenColumns: 0 to 3` (default 1, the title), `rowHeight: 'compact' | 'default' | 'tall'` (default default), `wrapCells: bool` (default off; on forces rowHeight tall, proposal).
  2. States: loading (skeleton rows), ready, empty (no rows: illustration plus "add row" and, when filters hide everything, a "clear filters" action), error (view config invalid: fallback to default config with a notice, never a blank grid).
  3. Column resize persists per view; a column narrower than 60 px shows values truncated with ellipsis and full text on hover/focus (proposal).
  4. The title column is always visible (frozen) and cannot be hidden or reordered left of position 0 (DBS-180 rule 1).
  5. Row numbers show in the gutter and follow the filtered, sorted order; they are display ordinals, never stored (proposal).
  6. Keyboard: arrows move the cell cursor, Enter edits, Tab moves right, Shift+Tab left; the grid is one tab stop, roving focus inside (BLK-107 pattern).
- **Data:** settings in the view config JSON (DBS-002).
- **API and events:** windowed rows API (DBS-001); no view-specific routes.
- **UI:** grid with gutter, resize handles, freeze shadow, empty and error states.
- **Repo placement:** web `apps/web/src/components/database/TableView.tsx` (new), core settings schema `packages/core/src/databases/views/table.ts` (new), tests `apps/web/tests/table-view.test.tsx` (new).
- **Dependencies:** DBS-001, DBS-002, DBS-003, DBS-030, DBS-040, BLK-107.
- **Acceptance:**
  - [ ] Settings validation (ranges and wrap-forces-tall) tested.
  - [ ] All four states rendered in tests.
  - [ ] Keyboard roving focus tested.
- **Test plan:** UI tests; visual tests for density and narrow columns; performance test at 10,000 rows windowed.
- **Sources:** grid views in `notion-inventory-01-databases.md` and `airtable-inventory-01-views-automations-interfaces.md` (verified as concepts); pixel rules proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseTable.tsx` over `packages/db/src/repos/database-grid.ts`; covered by `apps/web/tests/database-grid-ui.test.ts`, `database-grid-api.test.ts` and `packages/core/tests/database-grid-limits.test.ts`.
- **Arabic and RTL:** the grid mirrors: title column freezes on the right, gutter on the right, resize handles mirrored; row numbers follow LAN-006.

### DBS-201 Board view details

- **Parent / sub-features:** DBS-041. Children: DBS-141 (select grouping), DBS-146 (no-value group).
- **What it does:** cards in columns grouped by a select, status, people or relation property, with drag between columns writing the group value.
- **Rules and edge cases:**
  1. Settings: `groupBy` (required: select, status, people or relation property; a view without one shows a setup prompt, not a broken board), `cardSize: 'small' | 'medium' | 'large'` (default medium), `cardPreview: propertyId | none` (default none), `wipLimits: Record<groupKey, number>` (off by default, proposal).
  2. Dragging a card to a column writes the group value in one transaction; for people and relation groups the write follows the tie rule (first value replaced, proposal; DBS-143 rule 1 governs display).
  3. A drop on a WIP-limited column at its limit is refused with a shake and a hint naming the limit (proposal); the card returns.
  4. States: setup prompt, loading, ready, empty group columns shown by default (DBS-141 rule 5), error as DBS-200 rule 2.
  5. Cards show the title, the configured preview, and up to 3 chosen properties; property chips on cards are configured per view (proposal).
  6. Ungrouped rows appear in the "no value" column with its rules (DBS-146), including the hidden-with-count option.
  7. Card height caps at 8 lines of title; overflow truncates (visual rule, proposal).
- **Data:** settings in the view config JSON.
- **API and events:** group payloads from the query engine (DBS-140); drag writes through the cell write route.
- **UI:** columns with headers (count, aggregate chips per DBS-147), cards, drag states, WIP limit badges.
- **Repo placement:** web `apps/web/src/components/database/BoardView.tsx` (new), core settings schema `packages/core/src/databases/views/board.ts` (new), tests `apps/web/tests/board-view.test.tsx` (new).
- **Dependencies:** DBS-002, DBS-003, DBS-041, DBS-140, DBS-141, DBS-146, DBS-147.
- **Acceptance:**
  - [ ] Drag-write transaction and per-type tie rule tested.
  - [ ] WIP refusal tested.
  - [ ] Setup-prompt state tested (no groupable property).
- **Test plan:** UI tests with synthetic pointer drags; visual card sizes.
- **Sources:** AppFlowy boards in `appflowy-inventory-03-boards.md` (verified); WIP limits proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseBoard.tsx` with `packages/core/src/databases/board-drag.ts`; covered by `packages/core/tests/database-board-drag.test.ts` and `apps/web/tests/database-board-drag.test.ts`.
- **Arabic and RTL:** columns lay out right to left; drag affordances mirror; group headers per DBS-141.

### DBS-202 List view details

- **Parent / sub-features:** DBS-042. Children: none.
- **What it does:** a compact vertical list of rows, the minimal-chrome layout for reading and quick edits.
- **Rules and edge cases:**
  1. Settings: `showProperties: propertyId[]` (up to 3 shown inline, default the first two non-title, proposal), `density: 'compact' | 'default'`, `showThumbnails: bool` (default on when a files property exists).
  2. States: as DBS-200 rule 2.
  3. Inline edit of the shown properties happens in place (popover editors per type); the title edits inline.
  4. Grouped list views render group headers inline (DBS-140), sticky while scrolling their section (proposal).
  5. Row swipe actions on touch: complete (checkbox) and open (proposal; platform area confirms gesture availability `[unverified]`).
- **Data:** settings in the view config JSON.
- **API and events:** as DBS-200.
- **UI:** list rows, sticky group headers, inline editors.
- **Repo placement:** web `apps/web/src/components/database/ListView.tsx` (new), tests `apps/web/tests/list-view.test.tsx` (new).
- **Dependencies:** DBS-002, DBS-003, DBS-042, DBS-140.
- **Acceptance:**
  - [ ] Inline edit per shown type tested.
  - [ ] Sticky headers tested (visual).
- **Test plan:** UI tests.
- **Sources:** list layouts verified as a concept in `appflowy-inventory-02-databases-views.md`; details proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseList.tsx` with `defaultListPresentation` in `packages/core/src/databases/presentation.ts`; covered by `packages/core/tests/database-presentation.test.ts`.
- **Arabic and RTL:** rows mirror; sticky headers localize.

### DBS-203 Gallery view details

- **Parent / sub-features:** DBS-043. Children: none.
- **What it does:** cards with a large visual preview, for image-heavy databases.
- **Rules and edge cases:**
  1. Settings: `cardPreview: propertyId` (files or image-bearing property; default first files property), `fit: 'cover' | 'contain'` (default cover), `cardSize: 'small' | 'medium' | 'large'` (default medium), `showName: bool` (default on).
  2. A row without a preview shows a placeholder pattern derived from the row id (deterministic, proposal) so cards are distinguishable.
  3. Preview for a files property uses the first image file; a PDF first page renders as preview where the platform supports it, else the file icon (proposal, `[unverified]` per platform).
  4. States: as DBS-200 rule 2; images lazy-load and failures show the placeholder pattern with a retry in the card menu.
  5. Aspect ratio is fixed per cardSize; `fit: contain` letterboxes with the theme's surface color (visual rule).
- **Data:** settings in the view config JSON.
- **API and events:** as DBS-200.
- **UI:** card grid, placeholder patterns, card menu.
- **Repo placement:** web `apps/web/src/components/database/GalleryView.tsx` (new), tests `apps/web/tests/gallery-view.test.tsx` (new).
- **Dependencies:** DBS-002, DBS-003, DBS-043, BLK-056.
- **Acceptance:**
  - [ ] Deterministic placeholder test (same id, same pattern).
  - [ ] fit modes visual test.
  - [ ] Lazy load and failure retry tested.
- **Test plan:** UI and visual tests.
- **Sources:** gallery layouts verified as a concept in `notion-inventory-01-databases.md`; details proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseGallery.tsx` with `defaultGalleryPresentation` in `packages/core/src/databases/presentation.ts`; covered by `packages/core/tests/database-presentation.test.ts`.
- **Arabic and RTL:** grid mirrors (first card top-right); placeholders are direction-neutral.

### DBS-204 Calendar view details

- **Parent / sub-features:** DBS-044. Children: DBS-142 (date grouping rules reused for bucketing).
- **What it does:** rows placed on a month, week or day calendar by a date property.
- **Rules and edge cases:**
  1. Settings: `datePropertyId` (required; setup prompt when missing), `scale: 'month' | 'week' | 'day'` (default month), `showWeekNumbers: bool` (default off), `colorBy: propertyId | none` (select colors on cards, proposal).
  2. Range values span their days; open-ended ranges show on their start day only (DBS-115 rule 2 analogue for display, proposal).
  3. Dragging a row to another day moves the date keeping the time of day; dragging a range edge resizes it (proposal); both write in one transaction.
  4. A day cell shows up to 4 rows plus "+N more" opening a day popover (proposal).
  5. Week start, Hijri display overlay and numerals follow CAL-003; the calendar never invents its own locale logic.
  6. Rows without a date never appear; the view shows a count of them in a corner card linking to a filtered table (proposal).
- **Data:** settings in the view config JSON.
- **API and events:** as DBS-200; drag writes through the cell write route.
- **UI:** month grid, week and day columns, day popover, undated-rows card.
- **Repo placement:** web `apps/web/src/components/database/CalendarView.tsx` (new), tests `apps/web/tests/calendar-view.test.tsx` (new).
- **Dependencies:** DBS-002, DBS-003, DBS-014, DBS-044, CAL-003, CAL-004.
- **Acceptance:**
  - [ ] Drag-move keeps time of day (test).
  - [ ] "+N more" popover test.
  - [ ] Undated count card test.
- **Test plan:** UI tests with a fixed clock; visual tests for both week starts and Hijri overlay.
- **Sources:** AppFlowy calendar layouts in `appflowy-inventory-04-calendars.md` (verified); drag rules proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseCalendar.tsx`, `packages/core/src/databases/calendar.ts` and route `[id]/calendar`; covered by `packages/core/tests/database-calendar.test.ts` and `apps/web/tests/database-calendar-api.test.ts`.
- **Arabic and RTL:** the calendar grid mirrors (week flows right to left); day numbers follow LAN-006 and the Hijri overlay when enabled.

### DBS-205 Timeline view details

- **Parent / sub-features:** DBS-045. Children: DBS-074 (sub-items and dependencies).
- **What it does:** rows as bars on a horizontal time axis, for plans; dependencies draw as links between bars.
- **Rules and edge cases:**
  1. Settings: `startPropertyId` and `endPropertyId` (or one range property; setup prompt when missing), `zoom: 'day' | 'week' | 'month' | 'quarter'` (default week), `showDependencies: bool` (default on), `showToday: bool` (default on).
  2. Bars drag to move (both dates keep their span) and resize at edges; a move that violates a dependency (DBS-074) is allowed but flags both rows with a warning badge (proposal; no hard blocking in v1).
  3. Rows with only a start date show as milestone diamonds (proposal).
  4. The visible window loads rows by range intersection (windowed, DBS-001); panning loads ahead.
  5. Today marker follows the view's time zone (CAL-004); zoom keeps the cursor's date stable while zooming (proposal).
  6. Empty timeline (no dated rows) shows a setup hint naming which property to fill.
- **Data:** settings in the view config JSON.
- **API and events:** range-intersection query option on the rows API (proposal addition, DBS-001).
- **UI:** axis, bars, dependency lines, milestone diamonds, zoom control.
- **Repo placement:** web `apps/web/src/components/database/TimelineView.tsx` (new), tests `apps/web/tests/timeline-view.test.tsx` (new).
- **Dependencies:** DBS-001, DBS-002, DBS-014, DBS-045, DBS-074, CAL-004.
- **Acceptance:**
  - [ ] Move-keeps-span and resize tested.
  - [ ] Dependency warning badge tested.
  - [ ] Range-intersection loading tested.
- **Test plan:** UI tests; visual test for zoom levels.
- **Sources:** timeline layouts verified as a concept in `notion-inventory-01-databases.md`; behaviors proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseTimeline.tsx`, `packages/core/src/databases/timeline.ts` and route `[id]/timeline`; covered by `packages/core/tests/database-timeline.test.ts` and `apps/web/tests/database-timeline-api.test.ts`.
- **Arabic and RTL:** the time axis flows left to right in both directions (chronology is not mirrored); axis labels localize (proposal, pinned because mirroring time would mislead).

### DBS-206 Chart view details

- **Parent / sub-features:** DBS-046. Children: DBS-147 (aggregates), DBS-150 to DBS-162 (aggregation semantics).
- **What it does:** aggregates rows into a chart: bar, line, donut or single number, grouped by a property.
- **Rules and edge cases:**
  1. Settings: `chartType: 'bar' | 'line' | 'donut' | 'number'`, `groupBy` (property), `aggregate: { propertyId | 'count', aggregation }` (from the DBS-050/DBS-150 registry), `dateGranularity` for date groups (DBS-142 modes).
  2. Group limit: the top 12 groups by value render; the rest merge into "Other" with a tooltip listing them (proposal).
  3. Empty states: no rows (illustration), no groupable property (setup prompt), all values empty (chart shows zeros with a hint, distinct from no rows, proposal).
  4. Chart colors come from the design tokens chart palette (`packages/core/src/design-tokens.ts`, verify path) with a fixed group-to-color assignment by group order, so colors are stable across refreshes (proposal).
  5. The chart re-renders on data change incrementally; a full recompute happens only on group or aggregate config change (proposal).
  6. Every chart has a data-table alternative view toggle for accessibility (WCAG rule, BLK-107 pattern).
- **Data:** settings in the view config JSON.
- **API and events:** aggregation payload from the query engine (proposal extension of DBS-140's group payload).
- **UI:** chart canvas, legend, data-table toggle, tooltips.
- **Repo placement:** web `apps/web/src/components/database/ChartView.tsx` (new), core aggregation in `packages/core/src/databases/chart.ts` (new), tests `packages/core/tests/chart.test.ts`, `apps/web/tests/chart-view.test.tsx` (new). Rendering library must be open source (license check at implementation, proposal: uPlot or visx).
- **Dependencies:** DBS-002, DBS-003, DBS-046, DBS-050, DBS-140, DBS-142.
- **Acceptance:**
  - [ ] Top-12 plus Other rule tested.
  - [ ] Three distinct empty states tested.
  - [ ] Stable color assignment test.
  - [ ] Data-table toggle test.
- **Test plan:** unit aggregation tests; visual chart tests.
- **Sources:** chart views verified as a concept in `notion-inventory-01-databases.md`; details proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseChart.tsx`, `packages/core/src/databases/chart.ts` and route `[id]/chart`; covered by `packages/core/tests/database-chart.test.ts` and `apps/web/tests/database-chart-api.test.ts`.
- **Arabic and RTL:** charts keep LTR axes (same rule as DBS-205); labels and numerals localize.

### DBS-207 Feed view details

- **Parent / sub-features:** DBS-047. Children: none.
- **What it does:** rows as a reverse-chronological feed with large content previews, for journals and update logs.
- **Rules and edge cases:**
  1. Settings: `orderBy: 'created' | 'edited'` (default created), `previewLines: 1 to 10` (default 3), `showProperties: propertyId[]` (up to 4).
  2. The preview is the row page's first blocks as plain text (BLK-003 `toPlainText`), capped at previewLines with a "show more" expansion stored per user (local state).
  3. Grouping by day is implicit and always on (DBS-142 day buckets); no other grouping is offered in feed layout (proposal).
  4. States: as DBS-200 rule 2; images in previews lazy-load.
  5. New rows animate in at the top only when the user is already at the top; otherwise a "new rows" pill appears (proposal, no scroll hijacking).
- **Data:** settings in the view config JSON.
- **API and events:** as DBS-200.
- **UI:** feed cards, day headers, new-rows pill.
- **Repo placement:** web `apps/web/src/components/database/FeedView.tsx` (new), tests `apps/web/tests/feed-view.test.tsx` (new).
- **Dependencies:** DBS-001, DBS-002, DBS-047, DBS-142, BLK-003.
- **Acceptance:**
  - [ ] Preview extraction and cap tested.
  - [ ] New-rows pill behavior tested (at top versus scrolled).
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseFeed.tsx` with `defaultFeedPresentation` in `packages/core/src/databases/presentation.ts`; covered by `packages/core/tests/database-presentation.test.ts`.
- **Arabic and RTL:** feed cards mirror; previews follow per-block direction (BLK-108).

### DBS-208 Form view details

- **Parent / sub-features:** DBS-048. Children: 14-forms-sites-automations area (shared form renderer coordinate).
- **What it does:** a shareable form that creates rows; the view configures fields, texts and the after-submit behavior.
- **Rules and edge cases:**
  1. Settings: `fields: [{ propertyId, label?, help?, required }]` (order editable), `title`, `description`, `submitLabel`, `afterSubmit: 'message' | 'new_empty' | 'redirect'` with message text or URL (default message "Submitted", localized).
  2. Required validation happens on submit with per-field errors; a required empty field names itself in the error (proposal).
  3. Property types unsupported in forms (rollup, formula, created times, auto-number) are hidden from the field list with a reason (proposal).
  4. Anonymized sharing: the form link can be opened logged-out; submissions then create rows with `created_by` empty and a `via form` marker (proposal; PRM lane owns the share token model, coordinate).
  5. Spam control without a paid service: a honeypot field and a per-link rate limit (proposal: 30 submissions per minute per link, 429 after); no CAPTCHA dependency in v1 (lane rule 8).
  6. States: editing (builder), preview, live, closed (owner closes the form: the link shows a closed message with the owner's custom text).
  7. Submitted values pass the same per-type validation as cell writes (DBS-180 to DBS-191); rejections return per-field errors, never silent drops.
- **Data:** settings in the view config JSON; share token per PRM (`unknown`, coordinate); submissions are normal rows.
- **API and events:** public submit route under `apps/web/src/server/handlers/databases/form/route.ts` (new, `unknown` until layout verified); events db.form.submitted.
- **UI:** builder, preview, public page, closed page, per-field errors.
- **Repo placement:** core validation `packages/core/src/databases/form.ts` (new), web builder and public page (new), tests `packages/core/tests/form.test.ts`, `apps/web/tests/form-view.test.tsx` (new).
- **Dependencies:** DBS-001, DBS-002, DBS-048, PRM entries, per-type validation entries.
- **Acceptance:**
  - [ ] Per-type submit validation tested through the public route.
  - [ ] Closed-form state tested.
  - [ ] Honeypot and rate limit tested.
  - [ ] Unsupported-type hiding tested.
- **Test plan:** unit; handler tests for the public route including rate limiting; manual logged-out submission.
- **Sources:** forms as a database surface verified as a concept in `notion-inventory-01-databases.md` and `airtable-inventory-01-views-automations-interfaces.md`; anti-spam and closing behaviors proposal.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseForm.tsx` with `defaultFormPresentation` in `packages/core/src/databases/presentation.ts` and the write path in `packages/db/tests/database-via-form.test.ts`.
- **Arabic and RTL:** the public form renders RTL when the workspace language is Arabic; field labels and errors localize; direction per field follows BLK-108.

### DBS-209 View layout conversion matrix

- **Parent / sub-features:** DBS-002. Children: per-layout entries.
- **What it does:** defines which settings survive when a view changes layout, per source and target pair.
- **Rules and edge cases:**
  1. Always preserved: filters, sorts, grouping (when the target supports the group type), visible properties and their order.
  2. Layout-specific settings (column widths, card size, zoom) reset to target defaults; a one-time notice lists what reset (proposal).
  3. Board from ungrouped table: asks for a grouping property (DBS-002 rule: converting grid to board asks for grouping); canceling leaves the view unchanged.
  4. Calendar and timeline from a view without a date property: setup prompt after conversion, not a refusal (the view converts, then prompts, proposal).
  5. Form conversion: only from table; other sources refuse with a reason (proposal, because field mapping needs columns).
  6. Conversion records an undo entry restoring the previous layout and its settings (HIS area).
- **Data:** none new; conversion rewrites the view config in one transaction.
- **API and events:** view update route; events db.view.converted.
- **UI:** layout picker with preserved-settings note, grouping prompt, undo toast.
- **Repo placement:** core `packages/core/src/databases/view-convert.ts` (new), tests `packages/core/tests/view-convert.test.ts` (new) as a pair matrix like DBS-192.
- **Dependencies:** DBS-002, DBS-003, DBS-030, HIS entries.
- **Acceptance:**
  - [ ] Pair matrix tests for preserve and reset.
  - [ ] Board grouping prompt and cancel path tested.
  - [ ] Undo restores byte-equal config (test).
- **Test plan:** pair matrix conformance tests.
- **Sources:** layout conversion verified as a concept in `appflowy-inventory-02-databases-views.md`; matrix ours.
- **Baseline:** [x] `layoutDefaults` and `convertView` in `packages/core/src/databases/views.ts:267-315` define which settings survive a layout change; covered by `packages/core/tests/database-view-config.test.ts`.
- **Arabic and RTL:** notices and prompts localize.

### DBS-210 View density, reading and performance settings

- **Parent / sub-features:** DBS-030. Children: none.
- **What it does:** cross-layout display settings: density, font size, and the windowing behavior for large results.
- **Rules and edge cases:**
  1. Settings per view: `density: 'compact' | 'default' | 'comfortable'` (default default), `fontSize: 'small' | 'default' | 'large'` (default default). Per-user overrides exist in local view state and win over the shared config (proposal).
  2. Windowing: any layout renders at most 100 rows at once; scrolling loads in pages of 100 (proposal, tied to DBS-001 windowing).
  3. A count badge always shows the true total ("1,240 rows") independent of windowing.
  4. "Load all" is available up to 10,000 rows with a confirmation; beyond that it is refused with the performance reason (proposal).
  5. Reduced-motion users get no row-insert animations in any layout (BLK-107 pattern).
- **Data:** view config plus local view state (DBS-002 sub-feature 4).
- **API and events:** none new.
- **UI:** density and size controls in the view settings; count badge; load-all action.
- **Repo placement:** web `apps/web/src/components/database/viewPrefs.ts` (new), tests `apps/web/tests/view-prefs.test.ts` (new).
- **Dependencies:** DBS-001, DBS-002, DBS-030, BLK-107.
- **Acceptance:**
  - [ ] Per-user override precedence tested.
  - [ ] Window page size and true-total badge tested.
  - [ ] Load-all limit and refusal tested.
- **Test plan:** UI tests; performance benchmark at 10,000 rows.
- **Sources:** proposal.
- **Baseline:** [x] density and reading settings are part of the presentation config (`presentationRowHeight`, `presentationWindow`, `validatePresentation` in `packages/core/src/databases/presentation.ts`) with the panel at `apps/web/src/components/databases/DatabasePresentationSettings.tsx`; covered by `packages/core/tests/database-presentation-config.test.ts`.
- **Arabic and RTL:** density settings mirror; counts follow LAN-006.
