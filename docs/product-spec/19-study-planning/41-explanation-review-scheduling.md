# 19.41 Explanation review scheduling and daily load

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/elaborative-interrogation/scheduler.ts` (65 lines, read in full): a pure bridge from explanation grades to the FSRS ratings 1 to 4 with no scheduler import; `gradeToFsrsRating` maps a copied answer to 1 always, bands restating and shallow to 1, developing to 2, solid to 3 and deep to 4; `blendIntervals(eiDays, fsrsDays, grade)` rounds both to whole days of at least 1, returns 1 for a copied answer, the rounded average for a deep answer and otherwise the shorter of the two, on the stated reasoning that explanation recall is a deeper test than card recall so it is never scheduled later than the scheduler suggests; `dueForecast(dueDays, today, days)` counts facts due on each of the next days (default 14, at least 1), with overdue facts counted on day 0 and facts beyond the window dropped; `newFactBudget(dueToday, dailyCap, maxNew)` is the lesser of maxNew (default 5) and the cap (default 12) minus the due count, never below 0.

### PLN-421 From an explanation grade to a rating

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A graded explanation maps to one of the four review ratings.
- **Rules and edge cases:**
  - 1. 1. Restating and shallow answers map to 1.
  - 2. 2. Developing maps to 2.
  - 3. 3. Solid maps to 3.
  - 4. 4. Deep maps to 4.
  - 5. 5. A copied answer is always 1, even with a high score.
  - 6. 6. The mapping is pure and sends nothing.
  - 7. 7. The learner sees the rating next to the band.
  - 8. 8. A test asserts the five bands and the copied case give 1, 1, 2, 3, 4 and 1.
- **Data:** none new.
- **API and events:** none.
- **UI:** a rating shown beside the band.
- **Repo placement:** `packages/core/src/elaborative-interrogation/scheduler.ts:19`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] The map is exact.
  - [ ] A copy is always 1.
- **Test plan:** a band test; a copied test; a pure test.
- **Sources:** `packages/core/src/elaborative-interrogation/scheduler.ts:14` to `:32`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Band names are bilingual.

### PLN-422 Never later than the scheduler says

- **Parent / sub-features:** PLN-421.
- **What it does:** The explanation interval and the card interval are blended, and the shorter one wins unless the answer was deep.
- **Rules and edge cases:**
  - 1. 1. Both intervals are rounded to whole days and are at least 1.
  - 2. 2. A copied answer gives 1 day.
  - 3. 3. A deep answer gives the rounded average of the two.
  - 4. 4. Any other answer gives the shorter of the two.
  - 5. 5. The reason is that explaining is a deeper test than flashcard recall.
  - 6. 6. The learner can see both numbers and the result.
  - 7. 7. The blend never gives 0 days.
  - 8. 8. A test with 10 and 20 days asserts 10 for solid, 15 for deep and 1 for copied.
- **Data:** none.
- **API and events:** none.
- **UI:** an interval line with both inputs.
- **Repo placement:** `packages/core/src/elaborative-interrogation/scheduler.ts:40`.
- **Dependencies:** PLN-421.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] Zero days never occur.
- **Test plan:** a 10-20 test; a deep test; a floor test.
- **Sources:** `packages/core/src/elaborative-interrogation/scheduler.ts:34` to `:51`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The line uses the user's numerals.

### PLN-423 A due forecast for the next days

- **Parent / sub-features:** PLN-421.
- **What it does:** A forecast counts how many facts fall due on each coming day.
- **Rules and edge cases:**
  - 1. 1. The window is 14 days by default and at least 1.
  - 2. 2. Each fact due on or before today counts on day 0.
  - 3. 3. A fact due beyond the window is not counted.
  - 4. 4. The result is a list of counts, one per day.
  - 5. 5. Overdue facts all pile on day 0, which shows the backlog.
  - 6. 6. The forecast is private to the learner.
  - 7. 7. It is drawn as bars with a text list.
  - 8. 8. A test with due days 0, 0, 3, 20 and today 0 asserts day 0 is 2, day 3 is 1 and the list sums to 3.
- **Data:** none stored.
- **API and events:** none.
- **UI:** a bar chart with a table.
- **Repo placement:** `packages/core/src/elaborative-interrogation/scheduler.ts:54`.
- **Dependencies:** PLN-421.
- **Acceptance:**
  - [ ] Overdue counts on day 0.
  - [ ] Out of window facts are dropped.
- **Test plan:** a count test; an overdue test; a window test.
- **Sources:** `packages/core/src/elaborative-interrogation/scheduler.ts:53` to `:61`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The chart keeps day order for the user's calendar.

### PLN-424 A new fact budget

- **Parent / sub-features:** PLN-421.
- **What it does:** The number of new facts per day shrinks as reviews pile up.
- **Rules and edge cases:**
  - 1. 1. The cap is 12 reviews a day by default.
  - 2. 2. At most 5 new facts a day by default.
  - 3. 3. The budget is the smaller of 5 and 12 minus facts due today.
  - 4. 4. It is never below 0.
  - 5. 5. With 12 or more due, the budget is 0.
  - 6. 6. The learner can change the cap and the maximum.
  - 7. 7. The learner is told why new facts were held back.
  - 8. 8. A test asserts budgets for 0, 8, 12 and 20 due: 5, 4, 0 and 0.
- **Data:** the cap and the maximum, as settings.
- **API and events:** none.
- **UI:** a budget line with a reason.
- **Repo placement:** `packages/core/src/elaborative-interrogation/scheduler.ts:63`.
- **Dependencies:** PLN-421.
- **Acceptance:**
  - [ ] The budget is exact.
  - [ ] It is never negative.
- **Test plan:** a four-case test; a custom-cap test; a reason test.
- **Sources:** `packages/core/src/elaborative-interrogation/scheduler.ts:63` to `:65`.
- **Baseline:** `[x]` exists, the settings `[unverified]`.
- **Arabic and RTL:** The line uses the user's numerals.

### PLN-425 A backlog is shown, not hidden

- **Parent / sub-features:** PLN-421.
- **What it does:** A pile of overdue reviews is shown plainly with a calm path to catch up.
- **Rules and edge cases:**
  - 1. 1. Overdue counts appear on day 0 of the forecast.
  - 2. 2. The screen names the overdue count.
  - 3. 3. The wording is calm and never says failed.
  - 4. 4. A catch up option spreads overdue items over the next days within the daily cap, `proposal`.
  - 5. 5. Nothing is deleted or reset by a backlog.
  - 6. 6. New facts are held back while the backlog is above the cap.
  - 7. 7. A learner can mark items as paused, per PLN-318 area rules.
  - 8. 8. A test with 30 overdue and a cap of 12 asserts a new fact budget of 0 and a day 0 count of 30.
- **Data:** none.
- **API and events:** none.
- **UI:** a backlog banner.
- **Repo placement:** `packages/core/src/elaborative-interrogation/scheduler.ts:54` and `:63`.
- **Dependencies:** PLN-421.
- **Acceptance:**
  - [ ] The backlog is visible.
  - [ ] No reset happens.
- **Test plan:** a backlog test; a wording test; a no-delete test.
- **Sources:** `packages/core/src/elaborative-interrogation/scheduler.ts:53` to `:65`.
- **Baseline:** `[~]` the numbers exist, the banner and catch up `[ ]`.
- **Arabic and RTL:** The banner mirrors.

### PLN-426 Pure functions, all on the device

- **Parent / sub-features:** PLN-421.
- **What it does:** The scheduling bridge is pure and runs wherever the app runs.
- **Rules and edge cases:**
  - 1. 1. No scheduler library is imported.
  - 2. 2. The caller passes the numeric rating on.
  - 3. 3. The functions have no clock and no random input.
  - 4. 4. The same input always gives the same output.
  - 5. 5. They run on web, native and the CLI alike.
  - 6. 6. They send nothing off the device.
  - 7. 7. They do not write review state, the caller does.
  - 8. 8. A test calls each function twice and asserts equal output.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/elaborative-interrogation/scheduler.ts:1` to `:10`.
- **Dependencies:** PLN-421.
- **Acceptance:**
  - [ ] No hidden input exists.
  - [ ] Output is repeatable.
- **Test plan:** a repeat test; an import-scan test; a no-write test.
- **Sources:** `packages/core/src/elaborative-interrogation/scheduler.ts:1` to `:12`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Not applicable.
