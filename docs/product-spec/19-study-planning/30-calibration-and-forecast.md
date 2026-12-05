# 19.30 Calibration and forecast views

**Status:** reachable - `packages/core/src/analytics.ts` exists and the import graph reaches it; `packages/core/tests/analytics.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/analytics.ts` (427 lines): `forecastHistogram` at line 26, `calibrationCurve` at line 88, `CalibrationMetrics` at line 117 (brier score, mean predicted, mean actual, bias, status well-calibrated, overconfident, underconfident or insufficient-data), `computeBrierScore` at line 131 (skips predictions that are missing, not finite or outside 0 to 1, counts a rating above 1 as recalled, rounds to 4 decimals, returns null for no usable review; doc comment says perfect is 0.0 and a coin flip is 0.25), `computeCalibrationMetrics` line 154, `calibrationByCard` line 227, `heatmapData` line 254, `timeOfDayPerformance` line 287. These views help a learner plan. They compare the learner to their own past only.

### PLN-356 The review forecast

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A learner sees how many reviews are due on each coming day, to plan time.
- **Rules and edge cases:**
  - 1. `forecastHistogram` groups cards into daily buckets.
  - 2. The window is a stated number of days, shown on the chart.
  - 3. A day count is exact and the chart also states the total.
  - 4. A card with no due date is not counted and the count of such cards is shown.
  - 5. The forecast is local and is recomputed on change.
  - 6. A day above the learner's daily limit is marked as heavy in words.
  - 7. The chart has a text table alternative.
  - 8. A test builds cards due on three days and asserts bucket counts, and a no-date card asserts the extra count.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a forecast chart and table.
- **Repo placement:** `packages/core/src/analytics.ts:26`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] The table matches the chart.
  - [ ] No-date cards are counted separately.
- **Test plan:** a bucket test; a no-date test; a heavy-day test.
- **Sources:** `packages/core/src/analytics.ts:26`.
- **Baseline:** `[x]` the function exists, the chart is `[unverified]`.
- **Arabic and RTL:** Day labels follow the user's calendar and numerals.

### PLN-357 The Brier score in plain words

- **Parent / sub-features:** PLN-356.
- **What it does:** Calibration is shown as how well the learner's predicted recall matched what happened.
- **Rules and edge cases:**
  - 1. The score is the mean squared error between predicted recall and the outcome, per the doc comment.
  - 2. A predicted value outside 0 to 1 or not finite is skipped.
  - 3. A rating above 1 counts as recalled.
  - 4. No usable review returns null and the screen says not enough data.
  - 5. The value is rounded to 4 decimals.
  - 6. The screen explains 0 as perfect and 0.25 as a coin flip in words.
  - 7. The screen never grades the learner as good or bad.
  - 8. A test feeds four reviews and asserts the exact score, and an empty list asserts null.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a calibration card.
- **Repo placement:** `packages/core/src/analytics.ts:131`.
- **Dependencies:** PLN-356.
- **Acceptance:**
  - [ ] Null shows not enough data.
  - [ ] The explanation is shown.
- **Test plan:** an exact-score test; an empty test; a skip-invalid test.
- **Sources:** `packages/core/src/analytics.ts:131`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numbers use the user's numerals and decimals use the right mark.

### PLN-358 Overconfident and underconfident

- **Parent / sub-features:** PLN-356.
- **What it does:** The status says which way predictions lean, with a floor of data.
- **Rules and edge cases:**
  - 1. `CalibrationMetrics.status` has four values.
  - 2. A bias above zero means predicted above actual, so overconfident, `[unverified]` sign convention.
  - 3. Too few reviews gives insufficient-data and no bias claim.
  - 4. The minimum review count is a constant recorded when read at lines 154 to 210, `[unverified]` here.
  - 5. The interpretation text is advice about study, not a verdict.
  - 6. The status changes only when the data supports it, with no flicker from one review.
  - 7. The learner can see the number of reviews used.
  - 8. A test feeds 5 reviews and asserts insufficient-data.
- **Data:** none.
- **API and events:** none.
- **UI:** a status line.
- **Repo placement:** `packages/core/src/analytics.ts:154`.
- **Dependencies:** PLN-356.
- **Acceptance:**
  - [ ] Few reviews make no claim.
  - [ ] The review count is shown.
- **Test plan:** a few-reviews test; a sign test; a stability test.
- **Sources:** `packages/core/src/analytics.ts:117`.
- **Baseline:** `[x]` exists, thresholds `[unverified]`.
- **Arabic and RTL:** The interpretation text is English as read, Arabic is a gap.

### PLN-359 The calibration curve

- **Parent / sub-features:** PLN-356.
- **What it does:** A curve compares predicted recall bands to actual recall.
- **Rules and edge cases:**
  - 1. `calibrationCurve` returns buckets of predicted value with the actual rate.
  - 2. A bucket with fewer than a stated number of reviews is drawn faint and labelled few.
  - 3. The chart has a text table alternative.
  - 4. The diagonal reference is labelled as perfect.
  - 5. Hovering or focusing a bucket shows its count.
  - 6. No bucket is hidden.
  - 7. The curve uses the learner's own reviews only.
  - 8. A test feeds reviews across three bands and asserts counts per bucket.
- **Data:** none.
- **API and events:** none.
- **UI:** a curve and a table.
- **Repo placement:** `packages/core/src/analytics.ts:88`.
- **Dependencies:** PLN-356.
- **Acceptance:**
  - [ ] Few-review buckets are labelled.
  - [ ] The table matches the chart.
- **Test plan:** a band test; a few-label test; a table test.
- **Sources:** `packages/core/src/analytics.ts:88`.
- **Baseline:** `[x]` exists, chart `[unverified]`.
- **Arabic and RTL:** The chart mirrors in right to left, axes keep order.

### PLN-360 The activity heatmap

- **Parent / sub-features:** PLN-356.
- **What it does:** A heatmap shows reviews per day without ranking or streak pressure.
- **Rules and edge cases:**
  - 1. `heatmapData` takes day and review counts and returns points.
  - 2. A day with no reviews is shown as empty, not as a failure.
  - 3. No streak counter is shown on this view.
  - 4. Colour has a text alternative with the number.
  - 5. The window is stated.
  - 6. The view is for the learner only.
  - 7. Days follow the learner's time zone, via the zone rules.
  - 8. A test feeds three days and asserts points, with the empty day present.
- **Data:** none.
- **API and events:** none.
- **UI:** a heatmap and a table.
- **Repo placement:** `packages/core/src/analytics.ts:254`.
- **Dependencies:** PLN-356.
- **Acceptance:**
  - [ ] Empty days are neutral.
  - [ ] A text alternative exists.
- **Test plan:** a points test; an empty-day test; a zone test.
- **Sources:** `packages/core/src/analytics.ts:254`.
- **Baseline:** `[x]` exists, view `[unverified]`.
- **Arabic and RTL:** Weeks start on the user's chosen day.

### PLN-361 Best time of day from your own reviews

- **Parent / sub-features:** PLN-356.
- **What it does:** The learner sees which hours their recall is stronger, and the planner may suggest them.
- **Rules and edge cases:**
  - 1. `timeOfDayPerformance` groups by hour with options.
  - 2. An hour with few reviews is marked low data.
  - 3. The suggestion uses hours with enough data only.
  - 4. The suggestion is a range and an override is always possible.
  - 5. The view is shown with the number of reviews per hour.
  - 6. A time zone change moves reviews to local hours by their stored time.
  - 7. No comparison with other learners exists.
  - 8. A test feeds two hours of unequal data and asserts the low-data mark.
- **Data:** none.
- **API and events:** none.
- **UI:** an hour chart and a suggestion.
- **Repo placement:** `packages/core/src/analytics.ts:287`.
- **Dependencies:** PLN-356.
- **Acceptance:**
  - [ ] Low-data hours are marked.
  - [ ] The suggestion needs enough data.
- **Test plan:** a low-data test; a zone-change test; a suggestion test.
- **Sources:** `packages/core/src/analytics.ts:287`.
- **Baseline:** `[x]` exists, thresholds `[unverified]`.
- **Arabic and RTL:** Hours use the user's numerals.
