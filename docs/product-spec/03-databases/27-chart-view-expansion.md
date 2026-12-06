# 03.27 Chart view expansion (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/notion-inventory-01-databases.md` (chart concepts, verified where cited), `../research/airtable-inventory-01-views-automations-interfaces.md` (chart and interface concepts, ideas).

These entries expand DBS-206 (chart view basics) into per-type detail. DBS-206 owns the shared settings, group limit, empty states, color stability and the data-table toggle; this file owns each chart type's behavior, axes, interactions and export.

### DBS-354 Bar chart specifics

- **Parent / sub-features:** DBS-206. Children: DBS-358 (multi-series).
- **What it does:** grouped values as vertical or horizontal bars.
- **Rules and edge cases:**
  1. Orientation: vertical up to 12 groups (the DBS-206 rule 2 limit, pinned); horizontal bars when group labels exceed 8 characters on average (proposal; labels read better sideways) or the user sets orientation manually.
  2. Bar spacing: 40 percent of bar width between bars in a group, 80 percent between groups (proposal; pinned constants for visual tests).
  3. Group ordering follows the view's group sort (DBS-140), defaulting to value descending for aggregates, natural order for ordered property types (select order, date order) (proposal).
  4. A bar for an empty group (count 0, sum of nulls) renders as a zero-height bar with a faint baseline tick, not omitted (proposal; an omitted group hides that the group exists).
  5. Single-group result renders one bar plus a caption naming the group; no axis crowding logic distorts it (proposal).
- **Data:** none beyond view config.
- **API and events:** aggregation payload per DBS-206.
- **UI:** bars, axis, labels, tooltips per DBS-360.
- **Repo placement:** web `apps/web/src/components/database/charts/BarChart.tsx` (new), tests (new).
- **Dependencies:** DBS-002, DBS-140, DBS-206.
- **Acceptance:**
  - [ ] Auto-orientation rule tested at the label-length boundary.
  - [ ] Zero-height group rendering tested.
  - [ ] Ordering modes tested against DBS-140 fixtures.
- **Test plan:** unit layout tests; visual tests.
- **Sources:** bar chart concepts per `notion-inventory-01-databases.md` (verified); rules proposal.
- **Baseline:** [x] `bar` is a `ChartType` (`packages/core/src/databases/types.ts:263`) rendered by `apps/web/src/components/databases/DatabaseChart.tsx` over `queryChart` in `packages/core/src/databases/chart.ts`; covered by `packages/core/tests/database-chart.test.ts`.
- **Arabic and RTL:** axes stay LTR per DBS-205 (pinned); Arabic group labels render RTL within their label boxes.

### DBS-355 Line chart specifics

- **Parent / sub-features:** DBS-206. Children: DBS-359 (scales).
- **What it does:** values over an ordered axis, almost always time.
- **Rules and edge cases:**
  1. The x-axis requires an ordered group property (date, number, ordered select); the view refuses line charts for unordered groups with an inline explanation and a bar suggestion (proposal).
  2. Missing points: a group with no value renders as a gap, never an interpolated zero (proposal; interpolation invents data). A tooltip over the gap says no data.
  3. Smoothing is off by default; a `smoothing: boolean` setting draws monotone curves when on, never splines that overshoot the data range (proposal).
  4. Line width 2 px, point radius 3 px shown only at 30 or fewer points; denser series hide points and show hover markers per DBS-360 (proposal; pinned constants).
  5. Multiple series (DBS-358) render with a 1-px white stroke between overlapping lines so distinct lines stay readable (proposal).
- **Data:** `smoothing` in the view config.
- **API and events:** none beyond DBS-206.
- **UI:** the line chart.
- **Repo placement:** web `apps/web/src/components/database/charts/LineChart.tsx` (new), tests (new).
- **Dependencies:** DBS-002, DBS-142, DBS-206, DBS-359, DBS-360.
- **Acceptance:**
  - [ ] Gap-not-zero rule tested.
  - [ ] Unordered-group refusal message tested.
  - [ ] Point-hiding threshold tested at 30/31 points.
- **Test plan:** unit; visual tests.
- **Sources:** line chart concepts per `notion-inventory-01-databases.md` (verified); rules proposal.
- **Baseline:** [x] `line` is a `ChartType` (`packages/core/src/databases/types.ts:263`) rendered by `apps/web/src/components/databases/DatabaseChart.tsx`; covered by `packages/core/tests/database-chart.test.ts`.
- **Arabic and RTL:** axes stay LTR per DBS-205; Arabic labels localize.

### DBS-356 Donut chart specifics

- **Parent / sub-features:** DBS-206. Children: none.
- **What it does:** group shares of a total as ring segments.
- **Rules and edge cases:**
  1. The aggregate must produce non-negative values; a negative sum or min-based aggregate disables the donut option in the picker with a hint (proposal; shares of negative totals are meaningless).
  2. Segment order starts at 12 o'clock, clockwise, in group order (DBS-140); the "Other" segment (DBS-206 rule 2) is always last and gray (proposal).
  3. Segments under 2 percent of the total have no label, only tooltips; labels sit outside with leader lines up to 8 segments, then only legend (proposal).
  4. The center shows the total value with its aggregation label (proposal; "1,240 total" or "Avg 3.2").
  5. A single-segment donut renders as a full ring, not a blank disc (proposal; zero-width segments of other groups still get legend entries).
- **Data:** none beyond view config.
- **API and events:** none beyond DBS-206.
- **UI:** the donut, legend, center label.
- **Repo placement:** web `apps/web/src/components/database/charts/DonutChart.tsx` (new), tests (new).
- **Dependencies:** DBS-002, DBS-140, DBS-206.
- **Acceptance:**
  - [ ] Negative-value disabling tested.
  - [ ] Label suppression under 2 percent tested.
  - [ ] Single-segment ring test.
- **Test plan:** unit; visual tests.
- **Sources:** donut concepts per `airtable-inventory-01-views-automations-interfaces.md` (ideas); rules proposal.
- **Baseline:** [x] `donut` is a `ChartType` (`packages/core/src/databases/types.ts:263`) rendered by `apps/web/src/components/databases/DatabaseChart.tsx`; covered by `packages/core/tests/database-chart.test.ts`.
- **Arabic and RTL:** the ring itself is direction-neutral; legend and labels mirror per DBS-205.

### DBS-357 Number card specifics

- **Parent / sub-features:** DBS-206. Children: DBS-360.
- **What it does:** one big number: the aggregate over all rows.
- **Rules and edge cases:**
  1. The number formats per its property type's display rules (currency with its currency, percent 0-100, count as integer); formula results format per DBS-118's display type (proposal, pinned to the property display pipeline).
  2. An optional comparison setting `compareTo: 'previous-period' | 'none'` for date-grouped views shows a delta line ("+12 percent vs previous week") computed on the previous equal-length period (proposal; timezone per DBS-117's workspace rule).
  3. Delta coloring: up is good or bad depending on a `trendMeaning: 'up-good' | 'down-good'` setting (proposal; a bug-count card wants down-good).
  4. Empty data shows a dash with the DBS-206 rule 3 hint, never 0 (proposal; 0 is a value, empty is not).
  5. The card scales its font to the value width with a 3-step size scale; values longer than 12 characters abbreviate (1.2k, 3.4M) with the exact value in a tooltip (proposal).
- **Data:** `compareTo`, `trendMeaning` in the view config.
- **API and events:** the comparison period needs a second aggregation payload (proposal extension).
- **UI:** the card, delta line, tooltip.
- **Repo placement:** web `apps/web/src/components/database/charts/NumberCard.tsx` (new), tests (new).
- **Dependencies:** DBS-002, DBS-117, DBS-118, DBS-206.
- **Acceptance:**
  - [ ] Dash-not-zero test.
  - [ ] Abbreviation threshold and tooltip test.
  - [ ] Previous-period computation tested including month boundaries.
- **Test plan:** unit computation tests; visual tests.
- **Sources:** number card concepts per `notion-inventory-01-databases.md` (verified); rules proposal.
- **Baseline:** [x] `number` is a `ChartType` (`packages/core/src/databases/types.ts:263`) and `chartAggregate` computes its single value in `packages/core/src/databases/chart.ts`; covered by `packages/core/tests/database-chart.test.ts`.
- **Arabic and RTL:** numerals and units localize; the card mirrors.

### DBS-358 Multi-series charts

- **Parent / sub-features:** DBS-206. Children: DBS-354, DBS-355 (series consumers).
- **What it does:** a second group property splits bars and lines into series.
- **Rules and edge cases:**
  1. Setting: `seriesBy: propertyId | null` on bar and line charts (proposal; donut and number never multi-series).
  2. Series limit: top 8 series by total value; the rest merge into "Other series" (proposal; mirrors the DBS-206 rule 2 group limit, distinct cap).
  3. Bar charts stack by default; `stackMode: 'stacked' | 'clustered' | 'percent'` switches (proposal; percent mode normalizes each group to 100 and formats axis as percent).
  4. Line charts draw one line per series with the DBS-206 rule 4 palette extended to 8 series colors (proposal; colors stable by series order, same stability rule).
  5. The legend toggles series visibility; hidden series stay excluded from tooltips and the data table until re-enabled; the toggle state is view config, persisted (proposal).
- **Data:** `seriesBy`, `stackMode`, hidden series list in the view config.
- **API and events:** the aggregation payload carries the second dimension (proposal extension of DBS-140).
- **UI:** legend with toggles, stacked or clustered bars, multi-line chart.
- **Repo placement:** web chart components (new), core aggregation extension (new), tests (new).
- **Dependencies:** DBS-002, DBS-140, DBS-206, DBS-354, DBS-355.
- **Acceptance:**
  - [ ] 8-series cap and Other series tested.
  - [ ] Percent stacking math tested on fixtures.
  - [ ] Legend toggle persistence tested.
- **Test plan:** unit aggregation tests; visual tests.
- **Sources:** multi-series concepts per `airtable-inventory-01-views-automations-interfaces.md` (ideas); rules proposal.
- **Baseline:** [~] `ChartSettings` carries one group property and one metric property (`packages/core/src/databases/types.ts:265`), so a chart is single-series; several metrics or series are not expressible.
- **Arabic and RTL:** legend mirrors; axes stay LTR per DBS-205.

### DBS-359 Axis and scale rules

- **Parent / sub-features:** DBS-206. Children: DBS-354, DBS-355, DBS-358.
- **What it does:** how value axes choose ranges, ticks and scales.
- **Rules and edge cases:**
  1. The value axis includes zero by default; a `scale: { min?: number, max?: number, log?: boolean }` setting overrides (proposal; log scale refuses non-positive values with an inline hint).
  2. Ticks: 3 to 6 ticks chosen by a nice-number algorithm (1, 2, 2.5, 5 steps times powers of ten, proposal; pinned algorithm with fixtures).
  3. Axis labels abbreviate over 4 digits (12k) with full value in tick tooltips (proposal; same abbreviation function as DBS-357 rule 5).
  4. Percent-stacked charts (DBS-358 rule 3) pin the axis 0 to 100 with a percent suffix (proposal).
  5. Date axes choose granularity per DBS-142 and label per the locale's date format; week granularities label with the week start date (proposal).
- **Data:** `scale` in the view config.
- **API and events:** none.
- **UI:** axis rendering.
- **Repo placement:** web `apps/web/src/components/database/charts/axis.ts` (new), core nice-number util `packages/core/src/databases/axis.ts` (new), tests (new).
- **Dependencies:** DBS-002, DBS-142, DBS-206, DBS-358.
- **Acceptance:**
  - [ ] Nice-number fixtures pass.
  - [ ] Log-scale refusal message tested.
  - [ ] Zero-inclusion default and override tests.
- **Test plan:** unit tests with fixtures.
- **Sources:** proposal.
- **Baseline:** [~] dates bucket through `chartDateBucket` and colors through `chartColorIndex` (`packages/core/src/databases/chart.ts`); explicit axis, scale and label rules are not configurable.
- **Arabic and RTL:** axes stay LTR per DBS-205; numerals and date labels localize.

### DBS-360 Chart interactions

- **Parent / sub-features:** DBS-206. Children: DBS-354 to DBS-359 (consumers).
- **What it does:** hover, click-through and keyboard access on charts.
- **Rules and edge cases:**
  1. Hover shows a tooltip with group name, series name when present, exact value and row count (proposal; exact values, never abbreviated, in tooltips).
  2. Clicking a bar, segment or point opens the DBS-339 filtered popover (pinned pattern) filtered to that group and series; the chart does not navigate away (proposal).
  3. Keyboard: tab reaches each interactive element; arrow keys move between bars or segments; Enter opens the popover; the tooltip content is the aria-label (WCAG, BLK-107 pattern).
  4. Hover does not trigger server fetches: tooltips render from the aggregation payload already in memory (proposal; charts never fan out queries on pointer movement).
  5. Touch: tap shows the tooltip; a second tap on the same element opens the popover (proposal; the double-tap disambiguation is documented in the empty-state hint).
- **Data:** none.
- **API and events:** none.
- **UI:** tooltips, focus rings, the filtered popover.
- **Repo placement:** web chart components (new), tests (new).
- **Dependencies:** DBS-002, DBS-206, DBS-339, DBS-354 to DBS-359, BLK-107.
- **Acceptance:**
  - [ ] Keyboard traversal test.
  - [ ] Click-through filter correctness test (group and series applied).
  - [ ] No-network-on-hover test.
- **Test plan:** UI tests; accessibility audit checklist.
- **Sources:** click-through concept per `notion-inventory-01-databases.md` (ideas); rules proposal.
- **Baseline:** [~] group visibility is capped at 12 visible groups (`CHART_LIMITS` in `packages/core/src/databases/chart.ts`); click-through and drill-down interactions were not found.
- **Arabic and RTL:** tooltips localize and mirror.

### DBS-361 Chart export

- **Parent / sub-features:** DBS-206. Children: DBS-176 (export machinery cousin).
- **What it does:** a chart downloads as PNG or SVG.
- **Rules and edge cases:**
  1. Formats: PNG at 2x pixel density and SVG, from the view menu under Export chart (proposal).
  2. The export includes the chart, legend, axis labels and a title line with view name plus export date; it excludes tooltips and hover state (proposal).
  3. Colors export exactly as rendered (the stable assignment, DBS-206 rule 4, makes exports reproducible, proposal).
  4. SVG exports embed text as paths or system-font text elements chosen at implementation (decision recorded; embedding web fonts is not allowed, license check, proposal).
  5. Arabic labels render correctly in PNG (canvas text with RTL direction) and are a required fixture (proposal).
- **Data:** none.
- **API and events:** none (client-side rendering, proposal).
- **UI:** menu items, download.
- **Repo placement:** web `apps/web/src/components/database/charts/export.ts` (new), tests (new).
- **Dependencies:** DBS-002, DBS-176, DBS-206.
- **Acceptance:**
  - [ ] PNG and SVG fixture outputs verified.
  - [ ] Arabic label export fixture.
  - [ ] Title line content test.
- **Test plan:** visual output tests.
- **Sources:** proposal.
- **Baseline:** [ ] no chart export: nothing in `packages/core/src/databases/chart.ts` or `apps/web/src/components/databases/DatabaseChart.tsx` produces an image or PDF.
- **Arabic and RTL:** the Arabic PNG fixture is the RTL test.

### DBS-362 Chart performance and sampling

- **Parent / sub-features:** DBS-206. Children: DBS-181 (query engine cousin).
- **What it does:** charts stay fast on large datasets.
- **Rules and edge cases:**
  1. Aggregation runs server-side (or in the local engine) over the filtered row set; the client receives the aggregate payload, never raw rows (proposal; pinned so chart cost is flat in row count).
  2. Budget: aggregation payload under 100 ms for 100,000 rows on the reference machine (proposal; CI-measured per BLK-115's philosophy).
  3. Recompute triggers follow DBS-206 rule 5 (data change incremental, config change full); filter changes recompute incrementally (proposal).
  4. A view over a sync-out-of-date dataset shows the DBS-227 staleness banner (pinned); charts never mark stale numbers as current.
  5. Rendering caps: line charts over 2,000 points downsample with min-max bucketing per pixel column (proposal; the downsampling preserves peaks, documented with a fixture).
- **Data:** none.
- **API and events:** aggregation payload; staleness flag.
- **UI:** the staleness banner.
- **Repo placement:** core aggregation (new), web rendering (new), performance tests (new).
- **Dependencies:** DBS-002, DBS-140, DBS-181, DBS-206, DBS-227, BLK-115.
- **Acceptance:**
  - [ ] CI aggregation budget test.
  - [ ] Downsampling peak-preservation fixture.
  - [ ] Staleness banner test.
- **Test plan:** performance tests; unit fixtures.
- **Sources:** proposal.
- **Baseline:** [x] `CHART_LIMITS` in `packages/core/src/databases/chart.ts` caps source rows at 50000 and groups at 1000, which is the sampling contract; covered by `packages/core/tests/database-chart.test.ts`.
- **Arabic and RTL:** none.

### DBS-363 The chart data-table alternative

- **Parent / sub-features:** DBS-206 rule 6. Children: DBS-360.
- **What it does:** the toggle that renders any chart as a table of its aggregation payload.
- **Rules and edge cases:**
  1. Columns: group, series when present, value, row count; sorted per the chart's group order (proposal).
  2. The table is a real HTML table with header cells (WCAG, BLK-107 pattern), not styled divs.
  3. Values format per the property display pipeline (DBS-357 rule 1, pinned) and are exact, not abbreviated (proposal).
  4. The toggle state persists in the view config (`tableMode: boolean`, proposal) and syncs across clients (DBS-003).
  5. The table view offers the same click-through rows as DBS-360 rule 2, as a per-row action (proposal).
- **Data:** `tableMode` in the view config.
- **API and events:** none beyond the payload.
- **UI:** the table, the toggle.
- **Repo placement:** web `apps/web/src/components/database/charts/DataTable.tsx` (new), tests (new).
- **Dependencies:** DBS-002, DBS-003, DBS-206, DBS-357, DBS-360, BLK-107.
- **Acceptance:**
  - [ ] Semantic table markup test (th elements present).
  - [ ] Exact-value formatting test.
  - [ ] Toggle persistence and sync test.
- **Test plan:** unit; accessibility audit.
- **Sources:** WCAG data-table requirement per BLK-107 pattern; proposal.
- **Baseline:** [~] `queryChart` returns `ChartGroup` rows with their aggregate, so the data behind a chart is available; there is no data-table view of it in the UI.
- **Arabic and RTL:** the table mirrors per DBS-205's label rules.
