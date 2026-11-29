# 19.45 Course path day plan

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/course-path/schedule.ts` (287 lines, fully read): `planCourse` runs `place` with reviews and, when status is not fits, again with review share 0 so reviews never take time from content; the deadline is exclusive and the window is echoed; lessons wait for unmastered prerequisite skills; reviews at the Cepeda gap (`optimalGapDays`) take at most the review share (default 0.3) of a day, 10 percent of lesson minutes clamped to 5 to 15; results carry status (fits, fits-without-reviews, does-not-fit), shortfall, unfinished, default estimate list, out of order, unmet prerequisites, prerequisite safe, reviews scheduled, reviews overdue unscheduled and reviews after the last study day. Finding: a continued lesson places no review until its last day, and a review is placed once only.

### PLN-445 Day by day plan to a deadline

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A plan places unfinished lessons day by day from a start date to a deadline.
- **Rules and edge cases:**
  - 1. 1. Inputs are the lessons not completed, minutes per day, rest weekdays and an optional mastery threshold.
  - 2. 2. Lessons keep course order unless a prerequisite skill needs another lesson first.
  - 3. 3. A lesson may span several days and is marked continues on the days before its last.
  - 4. 4. Each finished lesson gets one review at the Cepeda gap for the days left.
  - 5. 5. Minutes per day must be at least 1 and is floored to a whole number.
  - 6. 6. The plan is computed again on request and is not stored.
  - 7. 7. The plan never changes the lesson order in the course itself.
  - 8. 8. A test plans 3 lessons over 4 days and asserts order, minutes and the continues marks.
- **Data:** none stored, the plan is computed.
- **API and events:** none.
- **UI:** a plan view.
- **Repo placement:** `packages/core/src/course-path/schedule.ts`:1 to 26 and `:127` to `:139`.
- **Dependencies:** PLN-445.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/course-path/schedule.ts`:`:1` to `:26` and `:127` to `:139`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Dates show in the user's calendar and numerals.

### PLN-446 The deadline is exclusive

- **Parent / sub-features:** PLN-445.
- **What it does:** The last study day is the day before the deadline, and the plan says so.
- **Rules and edge cases:**
  - 1. 1. Study days run from the start date up to but not including the deadline.
  - 2. 2. A caller who means through the end of date D passes D plus one.
  - 3. 3. The window used is echoed back in the result as start and endExclusive.
  - 4. 4. There is no silent one day shift.
  - 5. 5. Dates must be written YYYY-MM-DD and be real calendar dates, else an input error.
  - 6. 6. Dates are calendar dates with no time zone math.
  - 7. 7. The screen shows last study day in words as well as the deadline.
  - 8. 8. A test passes 2026-02-30 and asserts an input error, and a deadline equal to the start gives zero days.
- **Data:** none stored, the plan is computed.
- **API and events:** none.
- **UI:** a plan view.
- **Repo placement:** `packages/core/src/course-path/schedule.ts`:35 to 61 and `:109` to `:125`.
- **Dependencies:** PLN-445.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/course-path/schedule.ts`:`:5` to `:26` and `:109` to `:125`.
- **Baseline:** `[x]` the rule exists, the last study day wording `[ ]`.
- **Arabic and RTL:** Both Hijri and Gregorian dates are shown, `proposal`.

### PLN-447 Rest days and the daily budget

- **Parent / sub-features:** PLN-445.
- **What it does:** Rest weekdays get no study, and each study day has a minutes cap.
- **Rules and edge cases:**
  - 1. 1. Rest weekdays use 0 for Sunday to 6 for Saturday.
  - 2. 2. A rest weekday is skipped as a study day.
  - 3. 3. Capacity is study days times the floored daily minutes.
  - 4. 4. A lesson fills a day up to the cap and the rest goes to the next day.
  - 5. 5. The day card shows minutes used.
  - 6. 6. No day passes its cap.
  - 7. 7. Rest weekdays are the learner's own choice and default to none.
  - 8. 8. A test with Fridays and Saturdays as rest asserts those dates have no entries.
- **Data:** none stored, the plan is computed.
- **API and events:** none.
- **UI:** a plan view.
- **Repo placement:** `packages/core/src/course-path/schedule.ts`:193 to 196 and `:221` to `:259`.
- **Dependencies:** PLN-445.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/course-path/schedule.ts`:`:193` to `:196` and `:221` to `:259`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The week may start on Saturday, so the weekday picker follows the locale.

### PLN-448 Reviews take a share of each day

- **Parent / sub-features:** PLN-445.
- **What it does:** Reviews go first each day and are limited to a share of the day.
- **Rules and edge cases:**
  - 1. 1. The review share is 0 to 1 and defaults to 0.3 of the day's minutes.
  - 2. 2. A review lasts 10 percent of its lesson, rounded, at least 5 and at most 15 minutes.
  - 3. 3. A review is placed on or after its due day if it fits the share left.
  - 4. 4. A review that does not fit waits for a later day.
  - 5. 5. Reviews come before new lesson minutes within a day.
  - 6. 6. Due day is the finish day plus the Cepeda gap for the days left to the deadline, at least 1.
  - 7. 7. The gap is the engine's pedagogy table and is not a promise about recall.
  - 8. 8. A test with budget 60 and share 0.3 asserts at most 18 review minutes.
- **Data:** none stored, the plan is computed.
- **API and events:** none.
- **UI:** a plan view.
- **Repo placement:** `packages/core/src/course-path/schedule.ts`:206 to 219 and `:250` to `:256`.
- **Dependencies:** PLN-445.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/course-path/schedule.ts`:`:6` to `:8` and `:206` to `:219` and `:250` to `:256`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Dates show in the user's calendar and numerals.

### PLN-449 Fits, fits without reviews, does not fit

- **Parent / sub-features:** PLN-445.
- **What it does:** The plan states one of three outcomes and never over-reads it.
- **Rules and edge cases:**
  - 1. 1. Fits means all lesson minutes are placed with reviews where they fit.
  - 2. 2. Fits without reviews means the content fits only when reviews are left out, and then no reviews are scheduled.
  - 3. 3. Does not fit means lesson minutes remain even with no reviews.
  - 4. 4. Reviews never take time from content that already does not fit.
  - 5. 5. Status is about content time only and says nothing about recall.
  - 6. 6. Shortfall minutes and the unfinished lessons with minutes left are listed.
  - 7. 7. The screen names the choices: more minutes, fewer lessons or a later deadline.
  - 8. 8. A test with too little time asserts does-not-fit with a shortfall equal to the unfinished minutes.
- **Data:** none stored, the plan is computed.
- **API and events:** none.
- **UI:** a plan view.
- **Repo placement:** `packages/core/src/course-path/schedule.ts`:127 to 139 and `:72` to `:107`.
- **Dependencies:** PLN-445.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/course-path/schedule.ts`:`:9` to `:16` and `:63` to `:107` and `:127` to `:139`.
- **Baseline:** `[x]` exists, the choices note `[ ]`.
- **Arabic and RTL:** Dates show in the user's calendar and numerals.

### PLN-450 Prerequisite safety

- **Parent / sub-features:** PLN-445.
- **What it does:** The plan waits for prerequisite skills and says when it cannot make the order safe.
- **Rules and edge cases:**
  - 1. 1. A lesson waits until every unmastered prerequisite skill it needs has had its lessons placed earlier.
  - 2. 2. Mastered means at or above the threshold, default the product's prerequisite mastery threshold.
  - 3. 3. An unmastered prerequisite that no remaining lesson trains is listed as an unmet prerequisite.
  - 4. 4. When nothing is eligible the first lesson is placed and listed out of order with a reason.
  - 5. 5. Prerequisite safe is true only when both lists are empty.
  - 6. 6. The screen warns when it is false and the order is a best effort.
  - 7. 7. Lessons using the default minute estimate are listed so the learner can correct them.
  - 8. 8. A test with a prerequisite taught by nothing asserts an unmet entry and a false safe flag.
- **Data:** none stored, the plan is computed.
- **API and events:** none.
- **UI:** a plan view.
- **Repo placement:** `packages/core/src/course-path/schedule.ts`:11 to 14 and `:165` to `:192` and `:221` to `:240`.
- **Dependencies:** PLN-445.
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/course-path/schedule.ts`:`:11` to `:20` and `:165` to `:192` and `:225` to `:240`.
- **Baseline:** `[x]` exists, the warning `[ ]`.
- **Arabic and RTL:** Dates show in the user's calendar and numerals.
