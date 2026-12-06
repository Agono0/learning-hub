# 03.40 Timeline view details (full template entries)

Header: repo checked at commit 48995ae. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (timeline concepts, ideas), `../research/airtable-inventory-01-views-automations-interfaces.md` (timeline concepts, ideas).

These entries expand the timeline view beyond DBS-205 (view details) and DBS-322 (interactions), both pinned. This file owns data requirements, display semantics and the non-interaction surfaces; drag, resize, dependencies and the unscheduled tray stay in DBS-322.

### DBS-484 Timeline data requirements

- **Parent / sub-features:** DBS-205. Children: DBS-322.
- **What it does:** which properties put a row on the timeline.
- **Rules and edge cases:**
  1. A row appears when it has a value in the view's chosen date property, or in both ends of the chosen start-and-end pair (proposal; the view settings pick one model, DBS-205's family).
  2. Single-date rows render as one-day bars (proposal; distinct from milestones per DBS-485).
  3. An end before its start flags the row with a warning badge and renders the bar between the two dates as given (proposal; the DBS-205 rule 2 flag-never-block posture; the data is wrong, the row still shows).
  4. Rows with only a start in pair-mode render open-ended with a fading right edge (proposal; visual honesty about unknown ends).
  5. Changing the date model remaps bars without data changes (proposal; the view reads properties, it never rewrites them).
- **Data:** the date model choice in view config.
- **API and events:** none.
- **UI:** the model picker in settings.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-003, DBS-205, DBS-322.
- **Acceptance:**
  - [ ] End-before-start flag test.
  - [ ] Open-ended rendering test.
  - [ ] Model remap test.
- **Test plan:** UI tests.
- **Sources:** proposal within DBS-205.
- **Baseline:** [x] a timeline needs a date property with a range: `queryTimeline` in `packages/core/src/databases/timeline.ts` reads `DateValue.start` and `end`; covered by `packages/core/tests/database-timeline.test.ts`.
- **Arabic and RTL:** bars flow inline-start to inline-end in RTL.

### DBS-485 Milestones

- **Parent / sub-features:** DBS-484. Children: none.
- **What it does:** zero-duration markers.
- **Rules and edge cases:**
  1. A row marked as a milestone renders as a diamond on its date (proposal; the marker is a row-level toggle in the row's context menu on the timeline, stored on the row as a checkbox property convention or a view-local flag set, implementation choice, proposal).
  2. Milestones ignore duration editing: no resize handles (proposal; a milestone with a range is a contradiction, converting one to the other is an explicit action).
  3. Converting a bar to a milestone keeps its start date as the milestone date (proposal; the end date value stays on the row, untouched, per the no-data-loss posture).
  4. Milestones participate in dependencies like any bar (DBS-322 rule 2, pinned model).
  5. Overdue incomplete milestones get the overdue styling (proposal; the DBS-459 family formatting composes).
- **Data:** the milestone marker (per rule 1's choice).
- **API and events:** none.
- **UI:** the diamond, the toggle.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-322, DBS-459, DBS-484.
- **Acceptance:**
  - [ ] Convert-and-keep-data test.
  - [ ] No-resize test.
  - [ ] Dependency participation test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [ ] no milestones: `TimelineEvent` in `packages/core/src/databases/timeline.ts` has a start and an end and no milestone flag.
- **Arabic and RTL:** the diamond is direction-neutral.

### DBS-486 Today marker and time display

- **Parent / sub-features:** DBS-205. Children: DBS-484.
- **What it does:** now, on the timeline.
- **Rules and edge cases:**
  1. A today line renders at the current date in the workspace timezone (proposal; the BLK-381 family timezone discipline: the workspace zone, never the viewer's, when they differ, with the zone named in settings).
  2. At day zoom, the line positions by current time within the day (proposal; at coarser zooms it pins to the date boundary, proposal).
  3. A "go to today" action recenters (proposal; the DBS-321 family navigation affordance).
  4. The line is decorative: no interaction, excluded from tab order (proposal; the BLK-427 family decorative-element posture).
  5. The line updates on a minute tick while the view is open, cheaply (proposal; a CSS position update, not a re-render).
- **Data:** none.
- **API and events:** none.
- **UI:** the line, the action.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-381, DBS-205, DBS-321, DBS-484.
- **Acceptance:**
  - [ ] Timezone test.
  - [ ] Tick efficiency test.
  - [ ] Recenter test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] the today marker is `timelineTicks` plus the current day from the window (`packages/core/src/databases/timeline.ts`); covered by `packages/core/tests/database-timeline.test.ts`.
- **Arabic and RTL:** the line renders at the mirrored position in RTL.

### DBS-487 Timeline grouping and swimlanes

- **Parent / sub-features:** DBS-206 (grouping pinned). Children: DBS-331 (group header family).
- **What it does:** grouped timelines render as swimlanes.
- **Rules and edge cases:**
  1. With grouping on, each group renders as a horizontal lane with its header at the inline-start (proposal; the DBS-206 group semantics, timeline rendering).
  2. Lanes collapse per group with row counts (proposal; the DBS-331 collapse state, shared semantics).
  3. Bars render in their lane only; a bar's group change moves lanes live (proposal; the DBS-272 family live-update posture).
  4. Lane height adapts to overlapping bars, stacking up to 5 rows of bars, then scrolling within the lane (proposal; pinned cap for readability).
  5. The ungrouped lane (rows missing the group value) renders last per the DBS-206 family rule (pinned).
- **Data:** lane collapse state (view-local).
- **API and events:** none.
- **UI:** lanes, headers.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-206, DBS-272, DBS-331, DBS-484.
- **Acceptance:**
  - [ ] Lane assignment test.
  - [ ] Stack cap test.
  - [ ] Live lane move test.
- **Test plan:** UI tests.
- **Sources:** proposal applying DBS-206.
- **Baseline:** [~] the timeline is one lane ordered by start (`queryTimeline` in `packages/core/src/databases/timeline.ts`); grouping and swimlanes were not found.
- **Arabic and RTL:** lane headers anchor inline-start, mirrored.

### DBS-488 Timeline scales and axis formatting

- **Parent / sub-features:** DBS-322 rule 4 (zoom levels pinned). Children: DBS-486.
- **What it does:** the time axis: labels, weeks, weekends.
- **Rules and edge cases:**
  1. Zoom levels are day, week, month, quarter (DBS-322 rule 4, pinned); this entry owns their axis rendering only.
  2. Axis labels localize: month and day names in the UI language, numerals per locale convention (proposal; Arabic UI shows Arabic-Indic or Western numerals per the workspace locale setting, 13 lane coordinate).
  3. Week numbering follows the workspace locale's first-day-of-week (proposal; Saturday, Sunday or Monday starts all render correctly, 13 lane setting).
  4. Weekends shade subtly at day and week zooms (proposal; a setting per view, default on; shading uses the token palette's muted surface, never a new color).
  5. The axis never scrolls independently of the bars (proposal; one scroll surface, headers pinned to the viewport top).
- **Data:** the weekend setting (view config).
- **API and events:** none.
- **UI:** the axis.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-381, DBS-322, DBS-486, 13 lane.
- **Acceptance:**
  - [ ] Localized label test (Arabic).
  - [ ] First-day-of-week test.
  - [ ] Sticky axis test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [x] scales are `day`, `week`, `month` and `quarter` (`TimelineZoom` in `packages/core/src/databases/timeline.ts`) with `timelineTicks` and `timelineShift`; covered by `packages/core/tests/database-timeline.test.ts`.
- **Arabic and RTL:** this entry is mostly RTL behavior; axis flows right to left in RTL.

### DBS-489 Timeline export and print

- **Parent / sub-features:** DBS-463 (format export family). Children: BLK-169 (print family).
- **What it does:** the timeline off-screen.
- **Rules and edge cases:**
  1. The timeline exports to PDF as a rendered image per visible range (proposal; vector timelines in PDF are a font-embedding minefield, raster at 2x per the BLK-453 family precedent).
  2. Print fits the visible range to the page width; ranges longer than legible print across pages with repeated axis headers (proposal; axis repetition is the readability rule).
  3. Data exports carry the underlying rows only (DBS-463 rule 1, pinned: formats are not data; the timeline is a rendering).
  4. Conditional formats and milestone markers render in the export (proposal; the DBS-463 rule 2 posture).
  5. The export manifest notes the range exported (proposal; "timeline, March to June 2027" so nobody mistakes a window for the whole).
- **Data:** none.
- **API and events:** none.
- **UI:** print rendering.
- **Repo placement:** exporters (new), tests (new).
- **Dependencies:** BLK-169, BLK-453, DBS-463, DBS-484, DBS-485.
- **Acceptance:**
  - [ ] Axis-repetition print test.
  - [ ] Manifest range note test.
  - [ ] Raster budget test.
- **Test plan:** golden-file; print tests.
- **Sources:** proposal.
- **Baseline:** [ ] no timeline export or print: nothing under `apps/web/src/server/handlers/databases` produces a document from a timeline.
- **Arabic and RTL:** prints mirror per the view direction.

### DBS-490 Timeline accessibility

- **Parent / sub-features:** BLK-107. Children: DBS-443 (canvas a11y family).
- **What it does:** the timeline without sight or pointer.
- **Rules and edge cases:**
  1. The timeline ships a list twin: rows ordered by start date, grouped per DBS-487's lanes, each entry naming row, dates and dependencies (proposal; the DBS-443 rule 1 twin pattern, required).
  2. The twin offers the twin-operations parity: open, edit dates, manage dependencies (proposal; DBS-443 rule 2's tested parity).
  3. Bar focus moves by arrows: left and right by date order, up and down across lanes (proposal; announced as "row name, March 3 to March 17, lane: Design").
  4. The today line and zoom level announce on change (proposal; BLK-358 catalog rows).
  5. Dependency lines have a text representation in the twin ("depends on: X, Y") (proposal; lines are not accessible graphics, the twin is where they live).
- **Data:** none.
- **API and events:** none.
- **UI:** the twin, announcements.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-107, BLK-358, BLK-367, DBS-322, DBS-443, DBS-487.
- **Acceptance:**
  - [ ] Twin parity test.
  - [ ] Arrow navigation test.
  - [ ] axe inclusion per BLK-367.
- **Test plan:** UI tests; axe.
- **Sources:** proposal implementing BLK-107.
- **Baseline:** [~] the timeline is rendered as ordinary DOM in `apps/web/src/components/databases/DatabaseTimeline.tsx` with no dedicated accessibility test.
- **Arabic and RTL:** the twin mirrors; announcements localize.

### DBS-491 Timeline performance budgets

- **Parent / sub-features:** DBS-276 (budget family). Children: DBS-362 (chart budget cousin).
- **What it does:** the timeline at scale.
- **Rules and edge cases:**
  1. 2,000 bars render and scroll at 60 fps on the reference machine (proposal; CI-measured per BLK-115's philosophy).
  2. Bars virtualize horizontally: only bars intersecting the visible range plus one screen of margin render (proposal; the DBS-362 virtualization posture).
  3. The 3-year visible maximum (DBS-322 rule 4, pinned) bounds the coordinate space; zooming out further groups bars into density strips (proposal; the map's clustering idea applied to time).
  4. Dependency lines compute for visible bars only (proposal; offscreen lines are invisible by definition).
  5. Live updates re-layout the affected lane only (proposal; the DBS-442 rule 3 incremental philosophy).
- **Data:** none.
- **API and events:** none.
- **UI:** density strips.
- **Repo placement:** web (new), performance tests (new).
- **Dependencies:** BLK-115, DBS-276, DBS-322, DBS-362, DBS-442, DBS-487.
- **Acceptance:**
  - [ ] Scroll budget test.
  - [ ] Density strip test.
  - [ ] Incremental layout test.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [x] `TIMELINE_LIMITS` in `packages/core/src/databases/timeline.ts` caps the window and event count; covered by `packages/core/tests/database-timeline.test.ts`.
- **Arabic and RTL:** none.

### DBS-492 Timeline on mobile

- **Parent / sub-features:** DBS-343 (mobile family). Children: DBS-322.
- **What it does:** the timeline on phones.
- **Rules and edge cases:**
  1. Phones default to the list twin (DBS-490) with a "show timeline" toggle (proposal; horizontal timelines on small screens read worse than lists; the timeline remains one tap away).
  2. The timeline on phones supports pinch zoom across the DBS-322 rule 4 levels and drag panning (proposal).
  3. Bar editing (drag, resize) requires a long-press to enter edit mode first (proposal; the DBS-322 interactions, gated so scrolling never moves a bar by accident).
  4. The unscheduled tray becomes a bottom section, not a side tray (proposal; the DBS-343 mobile layout family).
  5. "Go to today" is always visible (proposal; orientation on a pannable canvas is the first thing lost).
- **Data:** the toggle state (view-local).
- **API and events:** none.
- **UI:** the twin, the toggle.
- **Repo placement:** web mobile (new), tests (new).
- **Dependencies:** BLK-322, DBS-322, DBS-343, DBS-490.
- **Acceptance:**
  - [ ] Edit-mode gating test.
  - [ ] Twin default test.
  - [ ] Pinch test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] the timeline is a web component (`apps/web/src/components/databases/DatabaseTimeline.tsx`) and inherits the app shell; a mobile-specific layout was not found.
- **Arabic and RTL:** the twin and controls mirror.

### DBS-493 Timeline empty and error states

- **Parent / sub-features:** DBS-392 (empty-state family). Children: DBS-484.
- **What it does:** the timeline with nothing to show.
- **Rules and edge cases:**
  1. No date property: the empty state explains the requirement and offers to add a date property or pick an existing one (proposal; the DBS-435 rule 1 family posture).
  2. Properties exist, no dated rows: the empty state shows the axis with a "rows with dates appear here" hint and a link to the unscheduled tray's count (proposal; the axis makes the mental model visible even when empty).
  3. All rows unscheduled: the tray takes focus with its drag-in affordance explained (proposal; the DBS-322 rule 5 tray is the star of this state).
  4. A deleted date property drops the view into the DBS-394 family invalidation banner with a property-picker repair (pinned posture).
  5. Loading failure (query error) renders the retry state per the DBS-206 rule 5 family (pinned posture), with the axis never half-rendered (proposal; skeleton or error, never a torn canvas).
- **Data:** none.
- **API and events:** none.
- **UI:** the states.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** DBS-206, DBS-322, DBS-392, DBS-394, DBS-484.
- **Acceptance:**
  - [ ] Three empty variants tested.
  - [ ] Invalidation repair test.
  - [ ] No-torn-canvas test.
- **Test plan:** UI tests.
- **Sources:** proposal.
- **Baseline:** [~] an empty timeline renders its axis with no bars; a dedicated empty or error state was not found.
- **Arabic and RTL:** states mirror and localize.
