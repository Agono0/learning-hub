# 03.03 Views, filters, sorts and groups

**Status:** reachable - `apps/web/app/boards/page.tsx` exists and the import graph reaches it; `packages/core/tests/ics-parse.test.ts` imports it; not driven in a browser.

Layouts: table (grid), board, list, gallery, calendar, timeline, chart, feed, and form (input only). All read the same database through the query engine (DBS-003). Research labels refer to `../research/appflowy-inventory-02-databases-views.md` and the board and calendar delta chunks (03 and 04). Those chunks flag that some board and calendar details come from older or work-in-progress pages, so they are not treated here as current facts about any product. Our own acceptance criteria are requirements.

## Common view features

### DBS-030 [x] View settings panel

Source: Notion (view options), AppFlowy (layout, properties, filters, sorts, groups per view; verified)
Priority: P0 Effort: M Depends on: DBS-002
Existing code: `components/tasks/SaveViewBar.tsx`
Summary: One panel with sections: Layout, Properties (show, hide, reorder), Filter, Sort, Group, and layout options. Changes are live. Unsaved filters in a shared database show as a temporary "modified" state with Save and Reset (so viewing is not editing).
Acceptance:

- Reset returns the view to its saved config.
- Hidden properties remain hidden after reload, and new properties appear hidden or shown per a view setting.
- The panel is reachable by keyboard and has an accessible name for each control.
  Sub-features:
- [ ] DBS-030.1 Panel shell and sections.
- [ ] DBS-030.2 Temporary (unsaved) state with Save and Reset.
- [ ] DBS-030.3 Property visibility, order and width.
- [ ] DBS-030.4 "Show new properties by default" switch.
- **Baseline:** [x] the panel is `apps/web/src/components/databases/DatabaseViewSettings.tsx` with `DatabasePresentationSettings.tsx` and `DatabasePropertyVisibility.tsx`, saving through `packages/core/src/databases/view-config.ts`. Tests `packages/core/tests/database-view-config.test.ts` and `database-presentation-config.test.ts`.

### DBS-031 [x] Filters

Source: Notion, AppFlowy (multiple properties, nested AND and OR, relative date filters that move with time, relation filter, per-type condition sets; verified)
Priority: P0 Effort: L Depends on: DBS-003
Existing code: rule chips in `packages/core/src/boards`
Summary: Filter builder with groups. Each type has its own conditions.
Conditions by type:

- text: contains, does not contain, is, is not, starts with, ends with, is empty, is not empty.
- number: =, !=, >, >=, <, <=, is empty, is not empty.
- select and multi-select: is, is not, contains any, contains all, does not contain, is empty, is not empty.
- date: is, before, after, on or before, on or after, between, is empty, plus relative values (today, yesterday, tomorrow, past 7 days, next 7 days, this week, this month, past N days, next N days).
- checkbox: is checked, is not checked.
- relation: contains, does not contain, is empty, is not empty.
- person: is, is not, is empty (including "me").
  Acceptance:
- Nested group `Status is In progress AND (Assignee is Sara OR Ahmed)` returns exactly matching rows.
- "Next 7 days" includes a row 3 days ahead and excludes one 30 days ahead, and its result changes after midnight without user action.
- Switching a filter's property resets incompatible conditions and values with a visible note.
  Sub-features:
- [ ] DBS-031.1 Condition sets per property type.
- [ ] DBS-031.2 Nested groups with AND and OR, drag to reorder, drag to nest.
- [ ] DBS-031.3 Relative dates evaluated at query time with a midnight refresh timer.
- [ ] DBS-031.4 "Me" and "current page" dynamic values (for dashboard widgets).
- [ ] DBS-031.5 Quick filter chips pinned above the view.
- **Baseline:** [x] `packages/core/src/databases/filters.ts` (`matchesFilter`, `validateFilter`, `filterCellValue`, `compareValues`) with the builder at `apps/web/src/components/databases/DatabaseFilterBuilder.tsx`. Tests `packages/core/tests/database-filters.test.ts` and `apps/web/tests/database-filter-operator-draft.test.ts`.

### DBS-032 [x] Sorts

Source: Notion, AppFlowy (multiple sorts, reorder by drag, remove; accented characters; editing does not drop a row to the bottom; verified)
Priority: P0 Effort: M Depends on: DBS-003
Existing code: none
Summary: Ordered list of `(property, direction)` pairs. If the view has no sorts, rows follow manual order, and dragging rows reorders them.
Acceptance: two sorts tie-break in order; reordering sorts changes output; adding a sort while manual order existed offers "keep manual order as the last tie-break".
Sub-features:

- [ ] DBS-032.1 Sort list UI and drag reorder.
- [ ] DBS-032.2 Locale-aware text compare with Arabic handling (ignore tashkeel for ordering, unify alef and ya forms as a view option).
- [ ] DBS-032.3 Manual row order and drag to reorder (fractional positions, BLK-004).
- **Baseline:** [x] `packages/core/src/databases/sort.ts` (`sortRows`, `compareCells`, `missingSortProperty`) with the editor at `apps/web/src/components/databases/DatabaseSortEditor.tsx` and the 8-sort cap. Tests `packages/core/tests/database-view-sort-cap.test.ts`.

### DBS-033 [x] Groups

Source: Notion (group by), AppFlowy (group by select or relation; collapsible; hide empty groups, default on in grid and off in board; verified)
Priority: P1 Effort: M Depends on: DBS-003
Existing code: none
Summary: Group by select, status, multi-select, person, date (day, week, month, year buckets), checkbox, relation, or text prefix. Sections collapse, and show counts and optional aggregates.
Acceptance:

- Moving the last row out of a group hides the group when "hide empty" is on, and a new row brings it back.
- Group order follows option order for selects and chronological order for dates.
  Sub-features:
- [ ] DBS-033.1 Group by property with sections.
- [ ] DBS-033.2 Date buckets.
- [ ] DBS-033.3 Hide empty and per-group aggregates.
- [ ] DBS-033.4 Sub-grouping (two levels) for table view.
- **Baseline:** [x] `packages/core/src/databases/grid-groups.ts` (`groupId`, `groupedGridRows`, `groupedRowIds`) and the grouping rules in `views.ts`. Tests `packages/core/tests/database-grid-groups.test.ts` and `apps/web/tests/database-grid-groups.test.ts`.

### DBS-034 [x] Row selection and bulk actions

Source: AppFlowy (checkbox and Shift+click selection with a bulk toolbar to edit, duplicate, delete; works in inline and full-page databases; verified)
Priority: P1 Effort: M Depends on: DBS-040
Existing code: none
Summary: Select many rows, then edit one property for all, duplicate, delete, move to another database (property mapping dialog), or export.
Acceptance: bulk delete removes exactly the selected rows and offers one-step undo; bulk edit is one transaction.
Sub-features:

- [ ] DBS-034.1 Selection model and toolbar.
- [ ] DBS-034.2 Bulk edit, duplicate, delete.
- [ ] DBS-034.3 Move with property mapping.

## Layouts
- **Baseline:** [x] `packages/core/src/databases/bulk-rows.ts` with repository `packages/db/src/repos/database-bulk.ts` and the bar at `apps/web/src/components/databases/DatabaseBulkActions.tsx`. Tests `packages/core/tests/database-bulk-rows.test.ts` and `apps/web/tests/database-bulk-api.test.ts`.

### DBS-040 [x] Table view

Source: Notion (table), AppFlowy (grid; keyboard navigation; compact mode; date copy; verified)
Priority: P0 Effort: L Depends on: DBS-003, DBS-030
Existing code: `components/tasks/TaskSummaryTable.tsx`, `lib/use-windowed-list.ts`
Summary: Spreadsheet-like table with virtualized rows and columns, inline cell editing, frozen title column, column resize, wrap toggle, per-column aggregates in a footer row.
UX: arrows move between cells, Enter edits, Tab moves right, Esc cancels, Ctrl+C and Ctrl+V copy cells and ranges as TSV, fill-down handle. RTL tables mirror column order.
Acceptance:

- 50,000 rows scroll at 60 fps (windowed).
- Cell editing never loses focus when the sort order changes underneath.
- Pasting a TSV block into a selection edits many cells in one transaction.
- Screen readers read the table as a grid with row and column headers.
  Sub-features:
- [ ] DBS-040.1 Windowed table with sticky header and title column.
- [ ] DBS-040.2 Cell editing and keyboard navigation.
- [ ] DBS-040.3 Range selection, copy, paste, fill-down.
- [ ] DBS-040.4 Column resize, reorder, freeze, wrap.
- [ ] DBS-040.5 Footer aggregates (DBS-050).
- [ ] DBS-040.6 Compact density mode.
- [ ] DBS-040.7 ARIA grid semantics and tests.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseTable.tsx` over repository `packages/db/src/repos/database-grid.ts` and route `apps/web/src/server/handlers/databases/[id]/cells/route.ts`. Tests `apps/web/tests/database-grid-ui.test.ts`, `database-grid-api.test.ts`, `database-grid-keyboard.test.ts`.

### DBS-041 [x] Board view

Source: Notion (board), AppFlowy (groups from the grouping property; "No Status" group; create, rename, hide, delete, reorder groups; creating a card in a group fills its value; column colors per the board delta chunk; verified, with older Kanban docs flagged for version confirmation)
Priority: P0 Effort: L Depends on: DBS-033
Existing code: `apps/web/app/boards/page.tsx` (task boards with rule chips), `@dnd-kit/core`
Summary: Cards in columns by a grouping property. Dragging a card sets its grouping value. Our existing board's "rule chip" idea is kept as an advanced option: a column can also apply an extra patch on drop.
Behavior by grouping property:

- select, status, multi-select: one column per option plus "No value".
- checkbox: two columns.
- date: bucket columns.
- person and relation: one column per value in use.
  Acceptance:
- Dropping a card from To do to Done sets the property and keeps card order within the column.
- A "No value" column cannot be deleted and does not appear when empty and hide-empty is on.
- Deleting a select option column asks: delete the cards, or move them to "No value" (default is move, never silent card deletion).
- Touch: long-press to drag plus a "Move to" menu on every card.
  Sub-features:
- [ ] DBS-041.1 Columns from grouping property and card rendering with chosen properties.
- [ ] DBS-041.2 Drag cards within and across columns, with fractional ordering.
- [ ] DBS-041.3 Column management (add, rename, color, collapse, hide, reorder).
- [ ] DBS-041.4 Quick add card in a column (fills the grouping value).
- [ ] DBS-041.5 Swimlanes: a second grouping axis.
- [ ] DBS-041.6 WIP limits per column with a visible warning.
- [ ] DBS-041.7 Migration of existing task boards to this view (DBS-095).
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseBoard.tsx` with drag logic in `packages/core/src/databases/board-drag.ts`. Tests `packages/core/tests/database-board-drag.test.ts` and `apps/web/tests/database-board-drag.test.ts`.

### DBS-042 [x] List view

Source: Notion (list), AppFlowy (compact list on a primary field; verified)
Priority: P2 Effort: S Depends on: DBS-003
Existing code: none
Summary: One line per row: title plus a few chosen properties inline. Good on phones.
Acceptance: renders 20,000 rows windowed; keyboard arrows and Enter open the row; chosen inline properties are configurable.
Sub-features:

- [ ] DBS-042.1 List layout.
- [ ] DBS-042.2 Inline property choices and swipe actions on touch.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseList.tsx` with `defaultListPresentation` in `packages/core/src/databases/presentation.ts`. Tests `packages/core/tests/database-presentation.test.ts`.

### DBS-043 [x] Gallery view

Source: Notion (gallery), AppFlowy (visual cards with a cover and key properties; verified)
Priority: P2 Effort: M Depends on: DBS-004
Existing code: none
Summary: Responsive card grid. Cover from a files property, the first image in the row page, or a generated tint.
Acceptance: cover source and card size (small, medium, large) per view; lazy image loading; missing image shows a tint with the title initial (Arabic-safe).
Sub-features:

- [ ] DBS-043.1 Gallery layout.
- [ ] DBS-043.2 Cover source choice, fit or crop.
- [ ] DBS-043.3 Card size and property visibility.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseGallery.tsx` with `defaultGalleryPresentation` in `packages/core/src/databases/presentation.ts`. Tests `packages/core/tests/database-presentation.test.ts`.

### DBS-044 [x] Calendar view

Source: Notion (calendar), AppFlowy (month layout corroborated; weekly documented on web; day view unknown; unscheduled list; drag-to-reschedule per delta chunk 4; first day of week setting; verified with age flags)
Priority: P1 Effort: L Depends on: DBS-014
Existing code: `app/schedule`, `packages/core/src/ics.ts`, `CalendarSubscriptions.tsx`
Summary: Month, week and day layouts over a date property. Date ranges span cells. Rows with no date appear in an "Unscheduled" tray. Drag moves or resizes an event, writing the date property.
Acceptance:

- Dragging an event to another day changes only the date part and keeps the time.
- Week start follows the user's setting (Saturday is common in Egypt, so Saturday, Sunday and Monday must all be selectable).
- Hijri month labels can be shown beside Gregorian ones.
- ICS subscriptions can be shown as read-only overlay layers.
  Sub-features:
- [ ] DBS-044.1 Month layout with multi-day ranges.
- [ ] DBS-044.2 Week and day layouts with time slots.
- [ ] DBS-044.3 Drag to move and resize.
- [ ] DBS-044.4 Unscheduled tray and drag onto a day.
- [ ] DBS-044.5 Week start, weekend visibility, week numbers settings.
- [ ] DBS-044.6 Overlay layers: ICS feeds, other databases' date properties.
- [ ] DBS-044.7 Create on click or drag across days.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseCalendar.tsx`, `packages/core/src/databases/calendar.ts`, repository `packages/db/src/repos/database-calendar.ts` and route `apps/web/src/server/handlers/databases/[id]/calendar/route.ts`. Tests `packages/core/tests/database-calendar.test.ts`, `database-calendar-input-refusals.test.ts`, `database-calendar-zone-limits.test.ts`.

### DBS-045 [x] Timeline view

Source: Notion (timeline). The research notes that AppFlowy announced a timeline but it is not verified as shipped.
Priority: P2 Effort: L Depends on: DBS-014
Existing code: `packages/core/src/study-plan.ts` and `app/planner` for study plan data, not a view
Summary: Horizontal time axis (day, week, month, quarter), one bar per row from start to end date, grouped by a property, with dependency arrows from a relation.
Acceptance:

- Drag bar ends to change dates.
- Dependencies draw arrows and warn if a bar starts before its prerequisite ends.
- Zoom levels keep labels readable and bars keyboard-movable (arrows move by one unit).
  Sub-features:
- [ ] DBS-045.1 Axis, bars and zoom.
- [ ] DBS-045.2 Drag and resize.
- [ ] DBS-045.3 Dependencies from a relation, with conflict warnings.
- [ ] DBS-045.4 Today marker and milestones.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseTimeline.tsx`, `packages/core/src/databases/timeline.ts`, repository `packages/db/src/repos/database-timeline.ts` and route `apps/web/src/server/handlers/databases/[id]/timeline/route.ts`. Tests `packages/core/tests/database-timeline.test.ts` and `apps/web/tests/database-timeline-api.test.ts`.

### DBS-046 [x] Chart view

Source: Notion (charts), AppFlowy (bar and line charts of numeric properties; aggregations beyond plotting unknown; verified for the basic charts)
Priority: P2 Effort: M Depends on: DBS-050
Existing code: `apps/web/app/metrics`
Summary: Bar, line, area, pie and donut over aggregated groups. X axis is a grouping, Y is an aggregation (count, sum, average, etc). Colors come from tokens.
Acceptance:

- Editing a number cell updates the chart without reload.
- Every chart has a text table alternative and labeled axes for screen readers.
- Reduced motion disables animated transitions.
  Sub-features:
- [ ] DBS-046.1 Bar and line.
- [ ] DBS-046.2 Area, pie, donut, stacked and grouped bars.
- [ ] DBS-046.3 Axis settings, goal line, number formats.
- [ ] DBS-046.4 Accessible data table toggle.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseChart.tsx`, `packages/core/src/databases/chart.ts`, repository `packages/db/src/repos/database-chart.ts` and route `apps/web/src/server/handlers/databases/[id]/chart/route.ts`. Tests `packages/core/tests/database-chart.test.ts` and `apps/web/tests/database-chart-api.test.ts`.

### DBS-047 [x] Feed view

Source: AppFlowy (rows rendered as expanded document cards; suits journals and updates; verified)
Priority: P3 Effort: M Depends on: DBS-004
Existing code: none
Summary: Row pages stacked vertically with content shown inline, newest first by default. Natural fit for journals and study logs.
Acceptance: rows lazy-render their body when they enter the viewport; editing inline edits the row page.
Sub-features:

- [ ] DBS-047.1 Feed layout.
- [ ] DBS-047.2 Inline body rendering with lazy loading.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseFeed.tsx` with `defaultFeedPresentation` in `packages/core/src/databases/presentation.ts`. Tests `packages/core/tests/database-presentation.test.ts`.

### DBS-048 [x] Form view

Source: Notion (forms), AppFlowy (forms shipped, per the plugins research chunk)
Priority: P2 Effort: M Depends on: DBS-001
Existing code: none
Summary: A view that is an input form: pick properties, order, labels, required flags, a thank-you message. Submitting creates a row. Useful for quick capture (mistake log, reading log).
Acceptance:

- Required fields block submission with accessible error text.
- A public form link is optional and off by default. If enabled it is rate limited and cannot read existing rows (COL area, publishing).
  Sub-features:
- [ ] DBS-048.1 Form builder.
- [ ] DBS-048.2 Local capture shortcut (global hotkey and command palette entry).
- [ ] DBS-048.3 Optional public link with limits.
- **Baseline:** [x] `apps/web/src/components/databases/DatabaseForm.tsx` with `defaultFormPresentation` in `packages/core/src/databases/presentation.ts` and the row write path tested in `packages/db/tests/database-via-form.test.ts`.

### DBS-049 [ ] Map and mind-map layouts

Source: Notion (maps), Learning HUB (mind map exists)
Priority: P3 Effort: L Depends on: DBS-003
Existing code: `app/mindmap`, `InteractiveMindmapStudio.tsx`
Summary: Map shows rows with a place property on an offline-friendly map; mind-map layout shows rows as nodes linked by a relation.
Acceptance: map tiles are optional and off by default (privacy); mind-map layout reuses the mind map engine.
Sub-features:

- [ ] DBS-049.1 Place property (text plus coordinates).
- [ ] DBS-049.2 Mind-map layout over a self relation.

## Research input

`../research/obsidian-inventory-07-bases.md` (Obsidian Bases, database-like views over notes) expands the views area and is an addition to, not a replacement of, the earlier whole-inventory research. Its empty List detail, truncated map tile sentence and missing API detail do not establish full behavior or support, so none of them are requirements.

`../research/logseq-inventory-02-queries.md` (Logseq queries, ideas only under AGPL) informs saved queries and query blocks (DBS-040 range). Its sources are commit-specific, the docs date from 2020 and current-app parity is untested. Its query primitives overlap with the Bases chunk and the Notion filters; each primitive counts once in the spec, so overlapping items there are not extra credit.
- **Baseline:** [ ] no map and no mind-map layout: `LAYOUTS` in `packages/core/src/databases/types.ts:328` stops at `form`, and `apps/web/src/components/databases` has no map or mind-map component.
