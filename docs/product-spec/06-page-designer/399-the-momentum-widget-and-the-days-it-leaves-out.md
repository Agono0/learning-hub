# 06.399 Page designer: the momentum widget and the days it leaves out

**Status:** reachable - `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx` exists and the import graph reaches it; `packages/core/tests/analytics.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The widget is `AnalyticsGlimpseWidget` in `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`, registered as "Momentum" (a half span widget) in `apps/web/src/components/dashboard/widgets.tsx`, fed by `GET /api/analytics` in `apps/web/src/server/handlers/analytics/route.ts` through `heatmapData` and `forecastHistogram` in `packages/core/src/analytics.ts`. Widget placement and bindings in general are DSG-100 and the files after it. This entry is about what this one widget draws.

### DSG-39900 A thirty day row that holds only the days with reviews

- **Parent / sub-features:** child of DSG-100, children DSG-39900.1 (the cells), DSG-39900.2 (the gaps), DSG-39900.3 (limits)
- **What it does:** Records that the heatmap draws one square per row the server returns, and sets how a day with no reviews appears.
- **Rules and edge cases:**
  - 1. The widget draws exactly 30 squares, one per calendar day ending today, oldest first.
  - 2. A day with no reviews is drawn as an empty square with the lowest tint and the label "date: 0 reviews".
  - 3. The squares are filled in by the widget from the returned rows, so the server need not send empty days.
  - 4. A person with no reviews in 30 days sees 30 faint squares and the line "No reviews yet", and not an empty row.
  - 5. A square's tint is 15 percent plus 85 percent of its share of the busiest day, as the code does.
  - 6. When every day is 0 the share is 0 and every square has the 15 percent tint.
  - 7. A test returns three rows and finds 30 squares, three of them above the lowest tint.
- **Data:** the series of date and count.
- **API and events:** `GET /api/analytics?tzOffset=`.
- **UI:** the heatmap row of the widget; states: loading, error, empty, filled.
- **Repo placement:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`.
- **Dependencies:** DSG-100.
- **Acceptance:**
  - [ ] Thirty squares.
  - [ ] Empty days drawn.
  - [ ] Oldest first.
  - [ ] Empty case worded.
  - [ ] Tint formula kept.
- **Test plan:** component test (three rows in), manual script (review on two days and open the dashboard).
- **Sources:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`, `packages/core/src/analytics.ts`, `apps/web/src/server/handlers/analytics/route.ts`.
- **Baseline:** `[x]` `heatmapData` returns one point per date found in the rows, sorted by date, the route reads `v_daily_reviews` from 30 days back, and the widget maps over the returned points with the 15 plus 85 percent tint; `[ ]` the widget adds no days, so, on a reading of the code and the view that feeds it, a person who reviewed on 4 of 30 days sees 4 squares, and "No reviews yet" shows only when the list is empty, at commit 37105ab.
- **Arabic and RTL:** The row runs oldest to newest in the reading direction.

### DSG-39901 Overdue cards that fall into a bucket the widget drops

- **Parent / sub-features:** child of DSG-39900, children DSG-39901.1 (the buckets), DSG-39901.2 (the overdue), DSG-39901.3 (limits)
- **What it does:** Records how the forecast buckets cards and what the widget keeps of it.
- **Rules and edge cases:**
  - 1. The forecast has one bucket per day from today for 30 days, then a `later` bucket, as `forecastHistogram` builds it.
  - 2. A card whose due time is before today has no day bucket and goes into `later`, so overdue cards are counted in the bucket the widget hides.
  - 3. The widget shows overdue cards as a first bar, "overdue", before today's bar.
  - 4. A suspended card is never counted, as the function skips it.
  - 5. A card whose due time does not parse goes to `later` too and is not counted as overdue.
  - 6. The widget shows 7 day bars, after the `later` bucket is dropped.
  - 7. A test has 5 overdue cards and 2 due today and finds an overdue bar of 5 and a today bar of 2.
- **Data:** the forecast buckets.
- **API and events:** the same call.
- **UI:** the forecast bars; states: with overdue, without.
- **Repo placement:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx` and `packages/core/src/analytics.ts`.
- **Dependencies:** DSG-39900.
- **Acceptance:**
  - [ ] Overdue bar shown.
  - [ ] Suspended skipped.
  - [ ] Bad dates not overdue.
  - [ ] Seven day bars.
  - [ ] Test counts match.
- **Test plan:** unit (`forecastHistogram` with overdue and suspended cards), component test (the overdue bar).
- **Sources:** `packages/core/src/analytics.ts`, `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`.
- **Baseline:** `[x]` `forecastHistogram` looks a due day up in the map of the next `days` dates and adds to `later` when there is none, skips suspended cards, and the widget filters out `date !== 'later'` and slices to 7; `[ ]` so a card due yesterday is counted in `later` and does not appear in the widget, at commit 37105ab.
- **Arabic and RTL:** The word "overdue" is translated.

### DSG-39902 Labels that say "1 reviews"

- **Parent / sub-features:** child of DSG-39900, children DSG-39902.1 (the words), DSG-39902.2 (the reader), DSG-39902.3 (limits)
- **What it does:** Records the labels of the squares and bars, and sets how they are worded for one and for a date.
- **Rules and edge cases:**
  - 1. A square label reads "2024-05-01: 3 reviews" in the code, with the raw date and a fixed plural.
  - 2. A count of 1 reads "1 review", and a count of 0 reads "no reviews".
  - 3. The date is written in the reader's language, such as "Wed 1 May", and not as the stored key.
  - 4. A bar label reads "date: N cards due" and follows the same rules.
  - 5. Each square and bar is an image role with its label, so a screen reader announces it, as the code does.
  - 6. The `title` stays for hover and holds the same words.
  - 7. A test renders a count of 1 and finds "1 review".
- **Data:** none.
- **API and events:** none.
- **UI:** the labels; states: zero, one, many.
- **Repo placement:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`.
- **Dependencies:** DSG-39900.
- **Acceptance:**
  - [ ] Singular for one.
  - [ ] "No reviews" for zero.
  - [ ] Date in the reader's language.
  - [ ] Roles kept.
  - [ ] Title kept.
- **Test plan:** component test (counts 0, 1, 5), manual script (read the row with a screen reader).
- **Sources:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`.
- **Baseline:** `[x]` squares and bars carry `role="img"` and an `aria-label` and a `title`; `[ ]` the label strings are `${h.date}: ${h.count} reviews` and `${f.date}: ${f.count} cards due` with no plural rule and no date formatting, at commit 37105ab.
- **Arabic and RTL:** The plural follows the language's rules, and Arabic has more than two forms.

### DSG-39903 Five minutes of staleness on a widget about today

- **Parent / sub-features:** child of DSG-39900, children DSG-39903.1 (the cache), DSG-39903.2 (the refresh), DSG-39903.3 (limits)
- **What it does:** Records the cache of the widget's own query and sets when it refreshes.
- **Rules and edge cases:**
  - 1. The query key is `['analytics','glimpse']` with a stale time of 5 minutes, as the code has it.
  - 2. A review made in the last 5 minutes does not appear in the row until the data is stale or the key is refreshed.
  - 3. A finished review session refreshes the key, so the dashboard is right when the person goes back to it.
  - 4. The analytics page uses its own key, so one page's refresh does not reach the other.
  - 5. The call sends the browser's time zone offset, so the day edges follow the person and not the server.
  - 6. A failure shows the danger callout with the message, as the code does.
  - 7. A test finishes a review and finds the new count on return to the dashboard.
- **Data:** the cached series.
- **API and events:** `GET /api/analytics`.
- **UI:** the widget; states: fresh, stale, error.
- **Repo placement:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`.
- **Dependencies:** DSG-39900.
- **Acceptance:**
  - [ ] Stale time 5 minutes.
  - [ ] Refresh after a review.
  - [ ] Separate keys stated.
  - [ ] Time zone sent.
  - [ ] Error callout kept.
- **Test plan:** component test (invalidate after a review), manual script (review, return to the dashboard at once).
- **Sources:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`.
- **Baseline:** `[x]` the query sets `staleTime: 5 * 60_000`, sends `tzOffset` from `getTimezoneOffset()`, and shows a `Callout` with the error message on failure; whether the review flow invalidates the `['analytics','glimpse']` key was not searched in this pass, at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39904 Limits of the momentum widget

- **Parent / sub-features:** child of DSG-39900, children DSG-39904.1 (the limits), DSG-39904.2 (the motion), DSG-39904.3 (checks)
- **What it does:** Holds the limits of the widget and its motion.
- **Rules and edge cases:**
  - 1. The widget loads the whole analytics payload, with every chart set, to draw two small rows, and the spec records it as a cost of one shared route.
  - 2. The heatmap row scrolls sideways inside its own wrapper on a narrow screen and does not widen the page.
  - 3. Squares rise in sequence and bars grow by scale only when motion is allowed, and the static view is the same data.
  - 4. The final state is in the server HTML, so a person with no script sees the bars.
  - 5. Only transform and opacity animate, never height, as the file comment says.
  - 6. The widget links to the analytics page by the text "analytics".
  - 7. A test with reduced motion finds the bars at full height at once.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the widget header link and rows.
- **Repo placement:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`.
- **Dependencies:** DSG-39900.
- **Acceptance:**
  - [ ] Payload cost stated.
  - [ ] Row scrolls in its wrapper.
  - [ ] Motion gated.
  - [ ] Server HTML final.
  - [ ] Only transform animates.
- **Test plan:** component test (reduced motion), manual script (narrow the window to 320 pixels).
- **Sources:** `apps/web/src/components/dashboard/AnalyticsGlimpseWidget.tsx`.
- **Baseline:** `[x]` the row uses a `scroll-x` wrapper, bars use `initial={false}` with `scaleY` set only when `motionOK()`, and the link goes to `/analytics`; the claim about the whole payload is read from the route, which builds forecast, calibration, heatmap and other sets in one call, at commit 37105ab.
- **Arabic and RTL:** The "analytics" link arrow points the reading direction.
