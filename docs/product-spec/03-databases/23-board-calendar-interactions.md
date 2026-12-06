# 03.23 Board, calendar, timeline, gallery and feed interaction details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/appflowy-inventory-03-boards.md` (board behaviors, verified where cited), `../research/appflowy-inventory-04-calendars.md` (calendar behaviors, verified where cited), `../research/notion-inventory-01-databases.md` (view concepts).

These entries own interactions on top of the layout rules in 13-view-layout-details.md (DBS-200 to DBS-210). Every edit these interactions make goes through the same row write path (DBS-220) with the same validations.

### DBS-315 Board drag between columns

- **Parent / sub-features:** DBS-201. Children: DBS-220 (write path).
- **What it does:** dragging a card to another column changes the row's group property value.
- **Rules and edge cases:**
  1. The drag sets the group property to the target column's value through the normal write path (proposal; a board drag is a cell edit, with its validation and history).
  2. Dragging within a column reorders: the manual order applies only when the view's sort is manual; otherwise the card snaps to its sort position after drop (proposal; honest over misleading).
  3. Dragging to a collapsed or hidden group is impossible (hidden groups are not drop targets, DBS-275 rule 5 interplay); the "no value" column accepts drops and clears the property (proposal).
  4. Multi-select drag: selected cards move together (BLK-034 selection pattern in the grid; proposal for boards).
  5. A drop that fails validation (locked database, permission, automation-refused) shows the error per DBS-256 and the card returns (proposal).
- **Data:** none new.
- **API and events:** row write events.
- **UI:** drag states, drop indicators per column.
- **Repo placement:** web board (new), tests (new).
- **Dependencies:** DBS-201, DBS-220, DBS-250, DBS-256, DBS-275.
- **Acceptance:**
  - [ ] Drag-is-a-write tested (history entry, validation).
  - [ ] Sort-snap and no-value-clear tested.
  - [ ] Failed-drop return tested.
- **Test plan:** UI tests.
- **Sources:** board drag per `appflowy-inventory-03-boards.md` (verified as a concept); semantics proposal.
- **Baseline:** [x] `BOARD_DROP_TYPES`, `isBoardDropTarget`, `boardDropValue` and `boardRowKey` in `packages/core/src/databases/board-drag.ts` with `apps/web/src/components/databases/DatabaseBoard.tsx`; covered by `packages/core/tests/database-board-drag.test.ts`.
- **Arabic and RTL:** columns lay out inline-start first; drop indicators mirror.

### DBS-316 Board cards: content and actions

- **Parent / sub-features:** DBS-201. Children: DBS-230 (row panel).
- **What it does:** what a card shows and what you can do on it without opening the row.
- **Rules and edge cases:**
  1. Card content per view config: title, cover image (first image property or first body image, per DBS-203's rule, `unknown` until aligned), and up to 3 chosen properties rendered as chips (proposal).
  2. Quick actions on hover: open, complete-toggle (when a checkbox property is marked as the board's done property, proposal), and menu.
  3. Card click opens the row panel (DBS-230); Ctrl+click opens the row page (DBS-231) (proposal).
  4. Overdue date chips render in the overdue style (proposal; the rule is display-only, no filtering).
- **Data:** card content config on the view.
- **API and events:** none.
- **UI:** card, hover actions.
- **Repo placement:** web board (new), tests (new).
- **Dependencies:** DBS-201, DBS-203, DBS-230, DBS-231.
- **Acceptance:**
  - [ ] Card content config respected (test).
  - [ ] Open versus open-page paths tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [~] cards render the properties chosen in the board presentation (`presentationColumns` in `packages/core/src/databases/presentation.ts`); card-level actions beyond open and drag were not found.
- **Arabic and RTL:** cards mirror; chips `dir="auto"`.

### DBS-317 Board column management

- **Parent / sub-features:** DBS-201. Children: DBS-275 (group settings).
- **What it does:** managing the columns themselves: add, rename, reorder, hide groups from the board.
- **Rules and edge cases:**
  1. Column operations are group operations: adding a column adds a select option (DBS-013 rules apply); renaming renames the option; this requires structure permission (DBS-252) and respects the structure lock (DBS-250) (proposal).
  2. Column reorder is view-local display order, not option order (proposal; the option list keeps its own order).
  3. Hiding a column is the DBS-275 hidden-groups mechanism (rows excluded, footer note).
  4. A column can set a work-in-progress limit (number); exceeding it tints the column header, never blocks drops (proposal; limits inform, they do not police).
- **Data:** view-local column order and WIP limits on the view config.
- **API and events:** option changes are property changes (DBS-294 propagation applies).
- **UI:** column header menu.
- **Repo placement:** web board (new), core view config (DBS-278 validation), tests (new).
- **Dependencies:** DBS-013, DBS-201, DBS-250, DBS-252, DBS-275, DBS-294.
- **Acceptance:**
  - [ ] Structure permission and lock enforcement tested.
  - [ ] WIP tint tested; drop not blocked.
- **Test plan:** UI; unit.
- **Sources:** proposal.
- **Baseline:** [~] a board column is a group key, so columns follow the grouping property and its options (`query.ts:186`); there is no column add, rename or hide control of its own.
- **Arabic and RTL:** column headers `dir="auto"`; header menu mirrors.

### DBS-318 Calendar drag and resize

- **Parent / sub-features:** DBS-204. Children: DBS-224 (date editing).
- **What it does:** moving and resizing events on the calendar edits their dates.
- **Rules and edge cases:**
  1. Dragging an event to another day moves the date, keeping the time-of-day (proposal); dragging an all-day event moves the day.
  2. Resizing an edge changes the start or end of a range (DBS-205's timeline rule applies here too, pinned pattern); a single-date event gains a range when resized (proposal).
  3. Week and day views allow time-slot drags at 15-minute snap, Alt for 1-minute (proposal; DBS-224's snap rules shared).
  4. Every drag is a write through DBS-220 with undo (proposal).
  5. Drags on locked databases or without permission refuse per DBS-256 with the card returning (DBS-315 rule 5 pattern).
- **Data:** none new.
- **API and events:** row write events.
- **UI:** drag ghost, snap indicators.
- **Repo placement:** web calendar (new), tests (new).
- **Dependencies:** DBS-204, DBS-205, DBS-220, DBS-224, DBS-256.
- **Acceptance:**
  - [ ] Move-keeps-time and resize-to-range tested.
  - [ ] Undo after drag tested.
- **Test plan:** UI.
- **Sources:** calendar interactions per `appflowy-inventory-04-calendars.md` (verified as concepts); semantics proposal.
- **Baseline:** [x] drag and resize: `moveCalendarDate` and `resizeCalendarDate` in `packages/core/src/databases/calendar.ts`; covered by `packages/core/tests/database-calendar.test.ts`.
- **Arabic and RTL:** week direction follows the locale; drag mirrors.

### DBS-319 Calendar event creation

- **Parent / sub-features:** DBS-204. Children: DBS-076 (templates), DBS-077 (defaults).
- **What it does:** creating rows from the calendar surface.
- **Rules and edge cases:**
  1. Click an empty day: creates a row with that date and the default template applied (DBS-077 rules), opened in the row panel (proposal).
  2. Drag across days creates a range event (proposal).
  3. Quick-create parses typed text for a title only (proposal; natural-language date parsing is v2, recorded).
  4. Creation in a read-only or locked context refuses per DBS-256 (pattern per DBS-315 rule 5).
- **Data:** none new.
- **API and events:** row write events.
- **UI:** quick-create popover.
- **Repo placement:** web calendar (new), tests (new).
- **Dependencies:** DBS-076, DBS-077, DBS-204, DBS-256.
- **Acceptance:**
  - [ ] Click-create with template default tested.
  - [ ] Range-drag create tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [x] creating an event writes a row through the calendar route `[id]/calendar` (`queryCalendar` in `packages/core/src/databases/calendar.ts`); covered by `apps/web/tests/database-calendar-api.test.ts`.
- **Arabic and RTL:** the popover localizes and mirrors.

### DBS-320 Multi-day and range display on the calendar

- **Parent / sub-features:** DBS-204. Children: DBS-224.
- **What it does:** how ranges and odd cases render across the grid.
- **Rules and edge cases:**
  1. A range spanning days renders as one continuous bar across its days, once per week row (proposal; no per-day duplicates).
  2. Bars order within a day: all-day first, then by start time, then by title (DBS-130 collation, proposal).
  3. Overflow: a day shows at most 4 bars plus a "+N more" expansion (proposal; the count reflects the view's filters, DBS-270 rule 5).
  4. An event with end before start (bad import) renders on its start day with a data-issue chip (DBS-262 rule 2 pattern, proposal).
  5. Events crossing midnight show on both days with a continuation marker (proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** bars, overflow expansion, chips.
- **Repo placement:** web calendar (new), tests (new).
- **Dependencies:** DBS-130, DBS-204, DBS-224, DBS-270.
- **Acceptance:**
  - [ ] Spanning, overflow and midnight rules tested with fixtures.
  - [ ] Bad-range chip tested.
- **Test plan:** unit fixtures; visual.
- **Sources:** proposal.
- **Baseline:** [x] a `DateValue` with `end` renders across its days (`calendarGrid` and `queryCalendar` in `packages/core/src/databases/calendar.ts`); covered by `packages/core/tests/database-calendar.test.ts`.
- **Arabic and RTL:** bars flow inline-start; continuation markers mirror.

### DBS-321 Calendar view modes and navigation

- **Parent / sub-features:** DBS-204. Children: CAL entries.
- **What it does:** month, week and agenda modes; moving through time.
- **Rules and edge cases:**
  1. Modes: month, week, agenda (proposal; day view is v2, recorded).
  2. "Today" returns to the current date in the viewer's zone (CAL-004).
  3. The visible range's events fetch paginated per DBS-271 rules (proposal).
  4. Agenda mode lists the next 30 days from the focused date with infinite continuation (proposal).
  5. Week start and Hijri overlay per the workspace calendar settings (CAL-003, CAL-004; the calendar view reads them, never overrides per view, proposal).
- **Data:** mode on the view config (per user per view? proposal: per view, shared).
- **API and events:** none.
- **UI:** mode switcher, today button.
- **Repo placement:** web calendar (new), tests (new).
- **Dependencies:** CAL-003, CAL-004, DBS-204, DBS-271.
- **Acceptance:**
  - [ ] Zone-correct "today" tested with a fixed clock in two zones.
  - [ ] Hijri overlay tested when enabled.
- **Test plan:** UI with fixed clock.
- **Sources:** calendar modes per `appflowy-inventory-04-calendars.md` (verified as concepts); rules proposal.
- **Baseline:** [~] navigation is a focused week grid with `calendarGrid` and `CALENDAR_LIMITS` (`packages/core/src/databases/calendar.ts`); there is no month or agenda mode switch.
- **Arabic and RTL:** Hijri overlay and week-start rules are the Arabic-surface rules here.

### DBS-322 Timeline interactions

- **Parent / sub-features:** DBS-205. Children: DBS-074 (dependencies).
- **What it does:** drag, resize and dependency editing on the timeline.
- **Rules and edge cases:**
  1. Bars drag to move (span preserved) and resize at edges; dependency violations flag both rows with a warning badge, never block (DBS-205 rule 2, pinned).
  2. Creating a dependency: drag from a bar's edge handle to the target bar (proposal); the dependency record is a relation on the row (DBS-074, coordinate with that entry's storage).
  3. Deleting a dependency is a line click plus confirm (proposal).
  4. Zoom levels: day, week, month, quarter (proposal); the timeline keeps 3 years visible maximum for performance (proposal).
  5. Rows without dates live in an "unscheduled" tray and drag onto the timeline to get dates (proposal).
- **Data:** dependency records per DBS-074.
- **API and events:** row write events.
- **UI:** dependency lines, unscheduled tray.
- **Repo placement:** web timeline (new), tests (new).
- **Dependencies:** DBS-074, DBS-205, DBS-220.
- **Acceptance:**
  - [ ] Dependency create and delete tested.
  - [ ] Unscheduled tray drag-in tested.
- **Test plan:** UI.
- **Sources:** timeline dependencies per DBS-205 and DBS-074 (short entries, authority LANES and parent); interactions proposal.
- **Baseline:** [~] timeline bars can be moved and resized through `timelinePosition` and the route `[id]/timeline`; the drag interaction itself is in `apps/web/src/components/databases/DatabaseTimeline.tsx` and has no dedicated test.
- **Arabic and RTL:** time axis flows inline-start; labels localize.

### DBS-323 Gallery card details

- **Parent / sub-features:** DBS-203. Children: DBS-316 (shared card patterns).
- **What it does:** the gallery's visual cards: cover, fit, and content.
- **Rules and edge cases:**
  1. Cover source per view config: first image property, first body image, or none (DBS-203 family rule; the precedence list is data, proposal).
  2. Cover fit: crop-to-fill or fit-whole, per view (proposal).
  3. Card body: title plus up to 3 chosen properties (DBS-316 rule 1 pattern, shared).
  4. Card size: small, medium, large presets per view (proposal); the grid reflows to fill width.
  5. Empty cover shows a placeholder pattern derived from the row's id (proposal; deterministic, not random, so it is stable between sessions).
- **Data:** cover and size config on the view.
- **API and events:** none.
- **UI:** cards, placeholders.
- **Repo placement:** web gallery (new), tests (new).
- **Dependencies:** DBS-203, DBS-316.
- **Acceptance:**
  - [ ] Cover precedence and fit tested.
  - [ ] Placeholder stability tested (same id, same pattern).
- **Test plan:** UI; visual.
- **Sources:** proposal.
- **Baseline:** [~] gallery cards use `defaultGalleryPresentation` (cover property, card size, inline properties) in `packages/core/src/databases/presentation.ts`; card actions were not found.
- **Arabic and RTL:** cards mirror; placeholders are direction-neutral.

### DBS-324 Feed view interactions

- **Parent / sub-features:** DBS-207. Children: DBS-230.
- **What it does:** the feed's reading flow: preview, expand, open.
- **Rules and edge cases:**
  1. Cards show the row page's first blocks as plain text per DBS-207's rule (pinned there); the "show more" expansion is per user (pinned there).
  2. Feed order: the view's sorts apply; a "recently edited" default sort exists for feeds (proposal).
  3. Clicking a card opens the row panel at the preview's position (proposal; the feed is a reading entry point to the full page).
  4. The feed virtualizes per BLK-287's windowing rules (the row previews can be long, proposal).
- **Data:** none new.
- **API and events:** none.
- **UI:** cards, expansion.
- **Repo placement:** web feed (new), tests (new).
- **Dependencies:** BLK-287, DBS-207, DBS-230.
- **Acceptance:**
  - [ ] Preview content rule tested (plain text, capped).
  - [ ] Open-at-position tested.
- **Test plan:** UI.
- **Sources:** proposal.
- **Baseline:** [~] feed rows use `defaultFeedPresentation` (first date property, newest first) in `packages/core/src/databases/presentation.ts`; feed-specific interactions were not found.
- **Arabic and RTL:** feed cards mirror; previews follow per-block direction (BLK-108).
