# AppFlowy Feature Inventory - Chunk 2: Databases / Views

Scope: user-facing database capabilities and view types. Conventions: **verified** = observed on the cited official source; **proposal** = inference not stated in sources; **unknown** = not found in official sources. All "Proposed test" items are proposed tests derived from documented behavior, not verified runtime behavior (no AppFlowy build was run).

Source URLs used in this chunk:

- G-VFS: https://appflowy.com/guide/views-filters-and-sorts
- G-DB11: https://appflowy.com/guide/v0-11-0-new-database-features
- G4: https://appflowy.com/guide/v0-11-1-v0-12-0-new-features
- G5: https://appflowy.com/guide/v0-13-0-New-Features-and-Bug-Fixes
- B-FORM: https://appflowy.com/blog/appflowy-database-formulas
- B-TASK: https://appflowy.com/blog/project-task-expense-tracker
- CL: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/CHANGELOG.md (v0.7.8-0.11.4 observed)
- D-VIEW: https://docs.appflowy.io/docs/documentation/software-contributions/architecture/frontend/database-view
- D-KANBAN: https://docs.appflowy.io/docs/documentation/software-contributions/architecture/frontend/database-view/kanban-board
- D-CAL: https://docs.appflowy.io/docs/documentation/software-contributions/architecture/frontend/database-view/calendar (self-marked WIP page)
- D-PROP: https://docs.appflowy.io/docs/appflowy/community/write-for-appflowy/drafts/draft-how-to-add-a-new-property-to-appflowy-database (community draft)

## 1. Database core model

### 1.1 Databases, rows, properties

- Behavior/UX: A database holds rows (each row is a page) and properties (columns). Users add unlimited properties; property appearance depends on the view. Status: verified. Sources: G-VFS, D-PROP.
- Data-model hint: Backend model is verified from official docs: `Database` contains `Field`s and `Row`s; a `Field` has a `FieldType` enum plus a `TypeOption` configuration; a `Row` is a group of `Cell`s, one per field; raw cell data is formatted for display through the field's `TypeOption` (example: date cells store a timestamp, formatted by the date TypeOption's DateFormat/TimeFormat). Sources: D-VIEW, D-PROP. Status: verified (documented architecture).
- Proposed test: Adding a property appends a column to every view of the database; deleting a row removes it from all views.

### 1.2 Property types

- Behavior/UX: Documented field types include text, numbers, date, select (single), multi-select, checkbox, URL, checklist (D-VIEW, older list); Person (assign a row to one or more collaborators) (CL v0.10.0); Relation and Rollup (G-DB11); Formula (B-FORM); Created time and Last modified (CL v0.10.8 conversion fix; D-PROP describes their addition). Status: verified per type as cited. The complete current picker list is not enumerated on one official page. Status of full list: unknown.
- Data-model hint: Each `FieldType` maps to a `TypeOption` holding user configuration (colors, date format, number format, select option list); multiple field types can share one TypeOption (Created time/Last modified reuse the date TypeOption). Status: verified (documented). Sources: D-VIEW, D-PROP.
- Proposed test: Creating a property of each type presents the type-specific cell editor (checkbox toggle, date picker, select options, person picker, relation picker, formula editor).
- Proposed test: Created time fills on row creation; Last modified updates when any other cell in the row changes (D-PROP describes this fill logic).

### 1.3 Number formats

- Behavior/UX: Number properties support display formats including comma-separated thousands and percent (percent multiplies the stored value by 100 and appends %, e.g. 0.85 shows 85%); formulas can set a Number format such as currency while the underlying value stays numeric for sorting and further calculation. Status: verified. Sources: G4 (item 17), B-FORM.
- Data-model hint: Format lives in the TypeOption, not in cell data; the stored value is the raw number (verified as documented model: TypeOption holds number format styles, D-VIEW; display-vs-value behavior verified, B-FORM).
- Proposed test: A stored 0.85 with percent format displays 85% and still sorts numerically.

### 1.4 Select options

- Behavior/UX: Select and multi-select options have colors; 10 additional premium option colors are offered to Pro plan users. Status: verified. Sources: CL (v0.9.8).
- Data-model hint (proposal): options are a list in the select TypeOption with id/label/color.
- Proposed test: Adding an option in one row makes it available to all rows; renaming an option updates every cell using it.

## 2. Relations, rollups, formulas

### 2.1 Relation property

- Behavior/UX: Links rows to pages in another database. The picker sorts by most recently used and offers "create new page" when no match exists, creating and linking in one step. Two-way relations auto-sync: linking Task to Project makes the project appear on the task and the task on the project. Rows can be filtered by a relation property (choose specific related pages as criteria). Status: verified. Sources: G4 (items 5-6), CL (v0.10.7), G-DB11.
- Data-model hint (proposal): cell stores references to related row ids; a two-way relation maintains a paired field on the target database updated by the same write.
- Proposed test: Adding a relation on one side populates the paired property on the other; creating a page from the picker links it immediately.

### 2.2 Rollup property

- Behavior/UX: Aggregates values from related rows: choose a relation property, a property of the related pages, and a calculation (e.g. Count checked on a Done checkbox, Sum on an Amount). Result auto-populates per row. Status: verified. Sources: G-DB11, B-TASK.
- Data-model hint (proposal): rollup field config stores relation id, target property id, calculation id; the value is computed, not stored per row (storage detail proposal).
- Proposed test: Checking a Done checkbox on a linked task increments the project's Completed rollup; summing linked expense amounts updates the project Spent rollup.

### 2.3 Per-column calculations

- Behavior/UX: Calculation options per column, varying by property type: count all, count values, count unique values, count empty, count not empty, percent empty, percent not empty, earliest date, latest date, date range, sum, average, median, min, max, range. Status: verified. Sources: G-DB11.
- Data-model hint (proposal): calculations are view-level aggregations computed over currently visible rows.
- Proposed test: Sum over a number column matches manual addition; count unique ignores duplicate values.

### 2.4 Formula property

- Behavior/UX: A Formula property calculates a per-row value from other properties. Expression syntax: `prop("Name")` reads a property of the current row; arithmetic `+ - * /`; comparisons `> >= ==`; `if(condition, yes, no)`; `ifs(...)`; `today()`; `empty(value)` and `empty()`; `format()`; `toNumber()`; list functions such as `.length()`, `filter()`, `map()` over relation title lists. No leading `=`, no cell references. Editor provides a property catalogue and function catalogue, a Type label showing the return type, and a "Preview with" row picker. Result types: number, text, boolean, date, list, or empty. Editing the expression changes it for every row. Straight quotes required. Status: verified. Sources: B-FORM, B-TASK.
- Known limitation (verified): a Formula cannot read properties of related rows directly; `current.prop(...)` on a relation is not supported. Use a Rollup for related-record values and reference the rollup in the formula. `filter()`/`map()` over the related rows' title strings are supported. Source: B-TASK.
- Data-model hint (proposal): formula field stores the expression string; values are computed per row at read time; the declared return type drives formatting options.
- Proposed test: `prop("Budget") - prop("Spent")` recalculates when Spent changes; `if(prop("Done"), "Complete", "Open")` switches label on checkbox toggle; a guarded formula returns blank for empty input rather than an error.

## 3. View types

### 3.1 Views in general

- Behavior/UX: A database's default view layout is chosen at creation; additional views are added via the + beside existing views; views are renamed or deleted by right-click; per-view settings cover Layout, Properties, Filters, Sorts, Groups; view tabs can be reordered by drag; views support custom icons. Multiple views share one database and layouts are convertible. Status: verified. Sources: G-VFS, G5 (item 5), CL (v0.8.2), D-VIEW.
- Data-model hint: Views reference one shared database; per-view configuration (layout, visible properties, filters, sorts, groups) is stored per view (proposal for storage split; the shared-data claim is verified, D-VIEW).
- Proposed test: Two views of one database show the same rows; a filter set in one view does not affect the other.

### 3.2 Grid (table) view

- Behavior/UX: Rows as records, properties as columns. Supports grouping by a select or relation property into collapsible labeled sections; a "Hide empty groups" toggle (defaults on for grid, off for Kanban); keyboard navigation (arrows between cells, Tab advances, Enter opens/confirms edit); copy date cell values via hover button or Ctrl/Cmd+C; compact mode for higher density; multi-row selection (checkbox or Shift+click) with a bulk toolbar to edit a shared property, duplicate, or delete; bulk edit works in inline and full-page databases. Status: verified. Sources: G-VFS, G4 (items 4, 7, 9, 10, 14, 16), CL (v0.8.5).
- Data-model hint (proposal): grouping state (field, collapsed sections, hide-empty flag) is per-view configuration; row order is explicit when unsorted.
- Proposed test: Grouping by Status produces collapsible sections; Shift+click selects a range and the toolbar reports the count; bulk delete removes exactly the selected rows.

### 3.3 Kanban (board) view

- Behavior/UX: Cards grouped by a grouping field. Grouping-field-dependent group generation: single-select and multi-select produce one group per option; URL produces one group per distinct URL value; checkbox produces exactly two groups; date splits into recency buckets (e.g. last month, next seven days, next year). A special non-removable "No Status" group holds cards without the grouping value (all types except checkbox). Groups can be created (select types), renamed (select types), hidden (collapsed into a hidden-groups section), deleted (deleting a group deletes its cards), and reordered by drag. Creating a card in a group fills its grouping cell with that group's value; dragging a card between groups rewrites the grouping cell, and editing the cell moves the card. Keyboard shortcuts: arrows navigate, Shift+arrows extend selection, Esc clears, Backspace/Del deletes, Enter opens the row page, E edits, N adds a card, Shift+Enter inserts below, Cmd/Ctrl+Shift+arrows insert above, comma/period move a card to previous/next stack. Board colors exist (CL blog reference observed in search results only; treat as unknown pending a primary page). Status: verified except where noted. Sources: D-KANBAN, G4 (item 4 default-off note), CL (v0.8.5 compact mode).
- Data-model hint: Groups are generated from the grouping field's TypeOption, not stored as independent entities; each group carries grouping data that serves as the group id (verified, D-KANBAN). Card position within a group is per-view ordering data (proposal).
- Proposed test: Dragging a card from "To Do" to "Done" sets its status cell to Done; deleting a group removes its cards; the No Status group cannot be deleted.

### 3.4 Calendar view

- Behavior/UX: Items are placed by a chosen Date property. Layout settings: day, week, or month layout; show/hide weekends; show/hide week numbers; first day of the week; which date field arranges events. Rows with an empty value in the active date field are not shown on the calendar but appear in a separate list. A workspace setting can set the week start to Monday, controlling default calendar layouts and the date picker, and this syncs across devices with language and date/time formats. The calendar developer page is self-marked WIP. Status: verified. Sources: G-VFS, D-CAL, CL (v0.9.8).
- Data-model hint: Layout settings are stored in the database's layout settings and exchanged with the backend via get/set events with update notifications (verified as documented, D-CAL); events are rows with at least one date field (verified, D-CAL).
- Proposed test: Switching month/week/day rearranges the same events; clearing a row's date removes it from the grid and lists it among undated items.

### 3.5 Gallery view

- Behavior/UX: Records shown as visual cards with cover image and key properties at a glance. Status: verified. Sources: G4 (item 12), CL (v0.11.1).
- Data-model hint (proposal): view config picks the cover source and the visible property set.
- Proposed test: A record with a cover image shows it on its card; toggling a property's visibility removes it from all cards.

### 3.6 List view

- Behavior/UX: Compact scrollable list focused on a single primary field, for reading large sets quickly. Status: verified. Sources: G4 (item 12), CL (v0.11.1).
- Data-model hint (proposal): view config designates the primary field.
- Proposed test: Rows render one primary value each; opening a row shows full properties.

### 3.7 Chart view

- Behavior/UX: Plots numeric property values as bar or line charts inside the database. Status: verified. Sources: G4 (item 12), CL (v0.11.1).
- Data-model hint (proposal): view config stores chart type and the numeric field(s) to plot.
- Proposed test: Editing a numeric cell updates the chart; switching bar/line re-renders the same data.

### 3.8 Feed view

- Behavior/UX: Records render as expanded document cards stacked vertically, showing full entry content inline, suited to journals, changelogs, team updates. Status: verified. Sources: G4 (item 13), CL (v0.11.2).
- Data-model hint (proposal): feed reads each row's page content, not only its properties (consistent with rows-as-pages, G5 item 1).
- Proposed test: A row whose page contains text and images shows that content expanded in the feed.

## 4. Filters, sorts, groups

### 4.1 Filters

- Behavior/UX: Filter by one or more properties. Advanced filters combine conditions with mixed AND/OR logic, nested and reorderable (example given: Status is In progress AND (Assignee is Alice OR Bob)). Relative date filters for date fields: Next 7 days, Past 7 days, Today, Yesterday, Tomorrow; these update automatically as time passes. Filter by relation property: pick related pages as criteria. Condition sets are type-specific (e.g. number greater-than, checkbox checked). Status: verified. Sources: G-VFS, G4 (items 1, 15), G-DB11, D-PROP.
- Data-model hint: A filter has a general part (target field) and a per-field-type condition part (verified as documented, D-PROP); relative-date filters are evaluated against the current date at query time (proposal).
- Proposed test: An AND/OR nested filter returns exactly the matching rows; a "Next 7 days" filter includes a row dated 3 days out and excludes one dated 30 days out, with no manual date entry.

### 4.2 Sorts

- Behavior/UX: Sort by any property ascending or descending; multiple sorts allowed; application order changed by dragging sorts up/down; individual sorts removable. Sorting handles accented characters and symbols correctly; editing a row no longer moves it to the bottom of a sorted grid. Status: verified. Sources: G-VFS, CL (v0.10.8).
- Data-model hint (proposal): sort list is ordered per-view configuration of (field, direction) pairs; incremental sorting applied on changes (G4 item 11 mentions incremental sorting as a performance change, verified).
- Proposed test: Two stacked sorts tie-break correctly; reordering the sorts changes the result order.

### 4.3 Groups

- Behavior/UX: Grid view groups rows into collapsible sections by select or relation property; "Hide empty groups" toggle in Settings > Group, default on for grid and off for Kanban; emptied groups hide immediately and reappear when a record arrives. Revamped group-by menu for switching grouping fields. Status: verified. Sources: G4 (items 4, 8, 14).
- Data-model hint (proposal): group headers are derived from property values; collapsed state and hide-empty flag are per-view settings.
- Proposed test: Moving the last row out of a group hides the group when the toggle is on; adding a row back restores it without re-toggling.

## 5. Rows and records

### 5.1 Row as a page

- Behavior/UX: Each row is a page; hovering the title shows an open-as-page icon. Every database row operates as an independent page: add to Favorites, mention it elsewhere, share it directly; properties sit at the top with an open content area below for notes, tasks, images, embedded databases. Deleting a row page moves it to Trash, restorable. Row comments are viewable on mobile. Status: verified. Sources: G-VFS, G5 (items 1, 2, 7).
- Data-model hint (proposal): a row references a page/document id; properties and page content are linked but stored separately.
- Proposed test: Deleting a row, then restoring from Trash, returns both its property values and page content.

### 5.2 Record covers and property visibility

- Behavior/UX: Records support cover images (upload, URL paste, or built-in image library), visible in Gallery and Feed and at the top of the record detail panel, configurable per view. Properties panel offers "Hide all" and a per-property "Hide when empty" toggle that re-shows the property when a value is added. Status: verified. Sources: G4 (items 2, 3, 18).
- Data-model hint (proposal): cover is row metadata; visibility flags are per-view property settings.
- Proposed test: Hide-when-empty hides a blank property and re-displays it after a value is entered; Hide all collapses every property in one action.

### 5.3 Database search

- Behavior/UX: Search covers database page names, property values (e.g. a status of "In progress"), and content inside database pages. Status: verified. Sources: G-DB11, CL (v0.10.9).
- Data-model hint (proposal): an index spans row titles, formatted cell values, and row page content.
- Proposed test: Searching a status value returns rows carrying that status; searching a word inside a row's page returns that row.

### 5.4 Linked views and inline databases

- Behavior/UX: A view of an existing database can be embedded in a document; linked views show up only under the pages where they are added (changed from earlier behavior where a new view was added to the original database). Delete banner for databases: Grid, Board, and Calendar show a restore/delete banner when deleted. Status: verified. Sources: G-DB11, CL (v0.10.8).
- Data-model hint (proposal): linked views are view records parented to the host page but bound to the source database id.
- Proposed test: Adding a linked view inside a document does not add a tab to the source database; deleting the source shows the banner in all its views.

### 5.5 Performance behavior

- Behavior/UX: Large databases load faster via lazy hydration (load only what is visible), inline fields (fewer separate fetches), and incremental sorting. Status: verified (described as shipped behavior). Sources: G4 (item 11).
- Data-model hint (proposal): row/cell data fetched in windows keyed to viewport; sort state updated incrementally.
- Proposed test: Opening a database with thousands of rows renders the first screen before all rows load; scrolling fetches more without reordering loaded rows.

## 6. Gaps and unknowns

- Complete current list of property types in the picker (files/media property, AI property types if any): not enumerated on one official page observed. Status: unknown.
- Board "colors" feature referenced in an official blog title seen in search results; the primary page was not fetched in this pass. Status: unknown.
- Whether calendar supports drag-to-move events between days: not stated in observed sources. Status: unknown.
- Chart view: which numeric aggregations (if any) beyond plotting property values: unknown.
