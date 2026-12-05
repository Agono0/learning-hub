# 19.9 Deadlines, slippage and recovery

**Status:** reachable - `packages/core/src/exam-prep/model.ts` exists and the import graph reaches it; `packages/core/tests/planner-deadlines.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..177 and CAL-001..006. Deadline handling rests on the existing block and task model; the exam-prep plan limits in `packages/core/src/exam-prep/model.ts` (perDay 30, maxPerDay 500, minGain 0.01, maxReviewsPerCard 3, maxHorizonDays 366) are the numbers used where a plan is rebuilt. Nothing here promises a grade or a guaranteed finish date.

### PLN-180 Deadlines: hard, soft and the difference

- **Parent / sub-features:** area 19 planning. Children PLN-181 (slippage).
- **What it does:** A deadline is marked hard or soft, and the marker changes what the planner will do: a hard deadline is never moved automatically, and a soft one can be renegotiated with the user's consent.
- **Rules and edge cases:**
  - 1. Every deadline has a kind of hard or soft, and the kind is set at creation with soft as the default.
  - 2. A hard deadline is an exam sitting, a submission cut-off or a date the user marks as fixed, and the planner never proposes moving it.
  - 3. A soft deadline is a target the user set, and the planner may propose moving it only with a preview the user confirms.
  - 4. Moving a hard deadline is a separate action with a confirm that says what it does to the plan.
  - 5. A deadline in the past is shown as missed and is not silently rolled forward.
  - 6. The kind is visible on every surface that shows the deadline, so a soft target is never mistaken for a fixed one.
  - 7. A deadline with no time is an end of day deadline in the user's zone, and the surface says so.
  - 8. The planner never invents a deadline from a course date the user did not set.
- **Data:** `deadline_kind` on the existing deadline record (`new` column): hard or soft.
- **API and events:** `PATCH /api/planner/deadlines/:id/kind`. Events: none.
- **UI:** kind selector on the deadline sheet and a marker in every list.
- **Repo placement:** `packages/core/src/planner/deadlines.ts` (`new`).
- **Dependencies:** PLN-101, PLN-120, CAL-004.
- **Acceptance:**
  - [ ] A hard deadline is never proposed for moving.
  - [ ] A soft deadline move requires a confirmed preview.
  - [ ] A missed deadline is shown as missed, not rolled forward.
  - [ ] The kind is visible wherever the deadline appears.
- **Test plan:** unit tests for both kinds through the rebalance path; a test that a past deadline is not rewritten; a test that no deadline is created from a course date.
- **Sources:** our design; the exam date handling restates PLN-120, and the honest-limits rule is PLN-122's.
- **Baseline:** `[~]` deadlines exist; the kind, its effect on rebalancing and the marker are `[ ]`.
- **Arabic and RTL:** The kind label is translated; the marker sits on the leading side; dates use locale digits.

### PLN-181 Slippage: saying it early, not after the exam

- **Parent / sub-features:** PLN-180, PLN-122. Children PLN-182 (rebalance).
- **What it does:** When the plan falls behind, the planner says so on the day it can tell, with the number behind it, instead of staying quiet until the deadline is close.
- **Rules and edge cases:**
  - 1. Slippage is computed daily from items due against items done over the last 7 days, and needs at least 5 days of data before it says anything.
  - 2. The warning states the gap in items and in days at the current pace, and names the assumption it used.
  - 3. A single missed day does not trigger a warning, because one day is noise; two consecutive misses below 50 percent of target do (`proposal`).
  - 4. The warning appears once per week unless the gap widens, and dismissing it does not hide a widening gap.
  - 5. The warning is never phrased as a prediction of failure, only as a statement about the current pace.
  - 6. A user who has no target set gets no warning, because there is nothing to be behind.
  - 7. The warning links to the rebalance preview and to the catch-up option (PLN-183).
  - 8. The gap figure is recomputed on read, so a warning cannot show a stale number after the user catches up.
- **Data:** none new; reads sessions and plan items.
- **API and events:** `GET /api/planner/slippage`. Events: `planner.slippage_warned` (`new`).
- **UI:** banner on the planner and a line in the weekly review (PLN-156).
- **Repo placement:** `packages/core/src/planner/slippage.ts` (`new`, pure function over daily counts).
- **Dependencies:** PLN-122, PLN-130, PLN-156.
- **Acceptance:**
  - [ ] No warning before 5 days of data.
  - [ ] The warning states the gap in items and days and the assumption.
  - [ ] A single missed day does not trigger it.
  - [ ] The number is recomputed on read.
- **Test plan:** unit tests over fixture daily counts for the threshold, the single miss and the widening gap; a test that the recomputed number matches the stored plan.
- **Sources:** our design; the honest-limits rule from PLN-122 is applied to the wording.
- **Baseline:** `[ ]` no slippage calculation exists.
- **Arabic and RTL:** The banner reads right to left; item and day counts use locale digits; no percentage is shown without its base count.

### PLN-182 A rebalance the user can inspect before accepting

- **Parent / sub-features:** PLN-181, PLN-110. Children PLN-183.
- **What it does:** When the plan is behind, the planner offers a rebalance: a new distribution of the same work over the remaining days, shown as a diff the user confirms or refuses.
- **Rules and edge cases:**
  - 1. The preview lists what moves, by day, with the before and after count per day.
  - 2. A rebalance never exceeds the daily cap in the exam-prep model (`maxPerDay` 500) or the user's own daily ceiling (PLN-185).
  - 3. Nothing moves until the user confirms, and refusing leaves the plan exactly as it was.
  - 4. A rebalance keeps the hard deadlines in place and moves only the work around them.
  - 5. When the remaining work cannot fit, the preview says so plainly with the shortfall in items and offers catch-up or a soft deadline move instead of pretending.
  - 6. Accepted rebalances are recorded as one change so the plan history (PLN-186) shows one entry, not fifty block edits.
  - 7. The rebalance is computed from the same plan the screen shows, so the diff cannot reference a block the user cannot see.
  - 8. A rebalance that would leave a day empty is allowed, because rest days are part of a plan.
- **Data:** `rebalance_runs` (`new`): id, user_id, created_at, accepted_at, moved_count, shortfall.
- **API and events:** `POST /api/planner/rebalance/preview`, `POST /api/planner/rebalance/accept`. Events: `planner.rebalanced` (`new`).
- **UI:** diff sheet on the planner.
- **Repo placement:** `packages/core/src/planner/rebalance.ts` (`new`).
- **Dependencies:** PLN-110, PLN-181, PLN-185.
- **Acceptance:**
  - [ ] The preview shows per day before and after counts.
  - [ ] Refusing leaves the plan unchanged.
  - [ ] An impossible fit states the shortfall in items.
  - [ ] An accepted rebalance is one history entry.
- **Test plan:** unit tests over fixture plans covering a fit, an impossible fit and a day emptied; a test that refusal writes nothing; a test that history gets one entry.
- **Sources:** our design; the caps are read from `packages/core/src/exam-prep/model.ts` in the repo.
- **Baseline:** `[ ]` no rebalance exists.
- **Arabic and RTL:** The diff table reads right to left with before and after columns in reading order; counts use locale digits.

### PLN-183 Catch-up mode with an end

- **Parent / sub-features:** PLN-182. Children PLN-184.
- **What it does:** The user can run a short catch-up period with a higher daily target and a stated end date, and the planner returns to the normal target afterwards without being asked.
- **Rules and edge cases:**
  - 1. Catch-up sets a higher daily target for 3, 5 or 7 days (`proposal`) and shows the new target and the end date before it starts.
  - 2. The target never exceeds the model cap (`maxPerDay` 500) or the user's ceiling (PLN-185), and the screen says which limit applied.
  - 3. At the end the target returns to its previous value automatically, and the return is stated in the plan.
  - 4. Ending early is one action and keeps the work already done.
  - 5. Catch-up never adds a new card type for the first time, matching the last-review rule in PLN-161, because cramming new material is not catch-up.
  - 6. The days left are counted from the user's zone and the end date is shown as a date, not a countdown alone.
  - 7. A second catch-up cannot start until the first ends, so targets cannot stack.
  - 8. If the user misses the higher target on the first day, the mode continues and the warning is shown once, not repeated daily.
- **Data:** `catchup_periods` (`new`): id, user_id, starts_on, ends_on, target, ended_early_at.
- **API and events:** `POST /api/planner/catchup`, `DELETE /api/planner/catchup/:id`. Events: `planner.catchup_started`, `planner.catchup_ended` (`new`).
- **UI:** catch-up card on the planner.
- **Repo placement:** `packages/core/src/planner/catchup.ts` (`new`).
- **Dependencies:** PLN-130, PLN-182, PLN-185.
- **Acceptance:**
  - [ ] The new target and end date are shown before starting.
  - [ ] The target never exceeds either cap, and the limit used is named.
  - [ ] The target returns automatically at the end.
  - [ ] A second catch-up cannot start while one runs.
- **Test plan:** unit tests with fake clocks for start, end and early end; a test at both caps; a test that a second start is refused.
- **Sources:** our design; the cap is read from `packages/core/src/exam-prep/model.ts`.
- **Baseline:** `[ ]` no catch-up mode exists.
- **Arabic and RTL:** The end date uses locale digits and the user's date order; the card reads right to left.

### PLN-184 Deferring and dropping work, with a reason

- **Parent / sub-features:** PLN-183. Children PLN-186 (history).
- **What it does:** The user can push work to a later date or drop it, and the planner records which, so the plan stays honest about what is no longer planned.
- **Rules and edge cases:**
  - 1. Deferring moves the item to a date the user picks and keeps it in the plan.
  - 2. Dropping removes it from the plan and keeps a record that it was dropped, with the reason from a fixed short list.
  - 3. Deferring work past a hard deadline is refused with the deadline named.
  - 4. A dropped item is not re-added by a later rebalance, which is the main way a plan silently undoes a decision.
  - 5. Deferring counts are shown in the weekly review, because repeated deferral is the same as dropping with extra steps.
  - 6. An item deferred three times in a row is offered for dropping with the count shown.
  - 7. Dropping is reversible for 30 days from the item's own history, and the restore puts it back at its last planned date.
  - 8. Reasons are stored as a code plus optional text, and the text is capped at 280 characters.
- **Data:** `plan_item_events` (`new`): item_id, kind (deferred, dropped, restored), reason_code, note, from_date, to_date, created_at.
- **API and events:** `POST /api/planner/items/:id/defer`, `POST /api/planner/items/:id/drop`, `POST /api/planner/items/:id/restore`. Events: `planner.item_deferred`, `planner.item_dropped` (`new`).
- **UI:** item menu on the planner and a dropped list.
- **Repo placement:** `packages/core/src/planner/item-events.ts` (`new`).
- **Dependencies:** PLN-110, PLN-180, PLN-156.
- **Acceptance:**
  - [ ] Deferring past a hard deadline is refused with the deadline named.
  - [ ] A dropped item is not re-added by a rebalance.
  - [ ] Three consecutive defers offer a drop with the count.
  - [ ] A drop can be restored within 30 days.
- **Test plan:** unit tests for the defer guard and the drop exclusion in rebalance; a fake clock test for the 30 day restore window; a test that the third defer produces the offer.
- **Sources:** our design; the deferral-count idea follows the honest-counts rule the owner asked for.
- **Baseline:** `[ ]` no defer or drop record exists.
- **Arabic and RTL:** Reason labels are translated; the note accepts Arabic; the dropped list reads right to left.

### PLN-185 A daily ceiling the planner respects

- **Parent / sub-features:** PLN-182, PLN-183. Children none.
- **What it does:** The user sets the most they are willing to do in a day, and the planner treats that ceiling as a hard limit rather than a suggestion it can talk itself past.
- **Rules and edge cases:**
  - 1. The ceiling is a number of items and an optional number of minutes, and both are enforced.
  - 2. The ceiling can never be set above the model cap of 500 items per day (`maxPerDay` in `packages/core/src/exam-prep/model.ts`).
  - 3. Every generated plan, rebalance and catch-up respects the ceiling, and a plan that cannot fit says so instead of exceeding it.
  - 4. The ceiling is per user and applies to every course the user has, not per course.
  - 5. A day at the ceiling is marked as full on the planner so the user can see why nothing else fits.
  - 6. Lowering the ceiling does not delete work already planned; it flags the days over the new ceiling and offers a rebalance.
  - 7. Raising the ceiling is allowed and does not automatically add work; the user runs a rebalance if they want it.
  - 8. The ceiling is never adjusted by the app on the user's behalf, including when a deadline is close.
- **Data:** `planner_ceiling` (`new`): user_id, max_items, max_minutes, updated_at.
- **API and events:** `GET /api/planner/ceiling`, `PATCH /api/planner/ceiling`. Events: none.
- **UI:** ceiling fields in planner settings and a full day marker on the grid.
- **Repo placement:** `packages/core/src/planner/ceiling.ts` (`new`), read by the plan, rebalance and catch-up builders.
- **Dependencies:** PLN-110, PLN-182, PLN-183.
- **Acceptance:**
  - [ ] The ceiling cannot be set above 500 items.
  - [ ] No generated plan exceeds it.
  - [ ] Lowering it flags over ceiling days instead of deleting work.
  - [ ] The app never changes the ceiling itself.
- **Test plan:** unit tests for each builder against a low ceiling; a test that a plan that cannot fit reports a shortfall; a test that no code path writes the ceiling except the settings endpoint.
- **Sources:** the cap is read from `packages/core/src/exam-prep/model.ts`; the ceiling concept is our design.
- **Baseline:** `[ ]` no ceiling exists.
- **Arabic and RTL:** The ceiling fields use locale digits; the full day marker sits on the leading side; settings read right to left.

### PLN-186 Plan history: what changed and why

- **Parent / sub-features:** PLN-182, PLN-184. Children PLN-187.
- **What it does:** The user can see how the plan changed over time in a short list of changes, each with a date and a reason, so a plan that looks different from last week has an explanation.
- **Rules and edge cases:**
  - 1. The history lists changes of these kinds only: plan created, rebalance accepted, catch-up started or ended, deadline changed, item deferred or dropped, ceiling changed.
  - 2. Each entry has a date, a one line summary and the counts it touched.
  - 3. A rebalance is one entry (PLN-182), not one per block.
  - 4. The list is capped at the last 100 entries with an older page, and entries older than a year are dropped.
  - 5. An entry cannot be edited or deleted by the user, because it is a record of what happened.
  - 6. The history is per user and is never shown to a teacher, a group or a league.
  - 7. Each entry links to the current plan view at the affected date, so the user can see where it landed.
  - 8. The history carries no card text and no answers, only counts and dates.
- **Data:** `plan_history` (`new`): id, user_id, kind, summary_code, counts (jsonb), effective_date, created_at.
- **API and events:** `GET /api/planner/history`. Events: none.
- **UI:** history panel on the planner.
- **Repo placement:** `packages/core/src/planner/history.ts` (`new`), written by the builders above.
- **Dependencies:** PLN-182, PLN-184, PLN-185, SOC-605.
- **Acceptance:**
  - [ ] A rebalance appears as one entry.
  - [ ] An entry cannot be edited or deleted.
  - [ ] The history is not visible to a teacher or a group.
  - [ ] No entry carries card text.
- **Test plan:** unit tests that each builder writes one entry; an API test that the teacher payload excludes history; a test that the older page stops at the cap.
- **Sources:** our design; the record keeping follows the audit style used in REL-101.
- **Baseline:** `[ ]` no history exists.
- **Arabic and RTL:** Summaries are translated; the panel reads right to left; counts and dates use locale digits.

### PLN-187 What the planner will not promise

- **Parent / sub-features:** PLN-186. Children none.
- **What it does:** One short page states the limits of the planner in plain words: it schedules time, it does not guarantee a mark, and its estimates come from the user's own past pace.
- **Rules and edge cases:**
  - 1. The page is reachable from the planner and from the readiness summary (PLN-163), and it is one screen long.
  - 2. It states that pace figures come from the user's own recorded sessions and are not a prediction of an exam result.
  - 3. It states that a plan is a suggestion and the user can change or ignore it.
  - 4. It states that the app cannot know what the exam will contain and does not claim coverage of unseen material.
  - 5. It states that a missed day is not a failure and that the plan will not nag beyond the rules in PLN-181.
  - 6. It states what the app does with the user's data in one line, pointing to the privacy controls in SOC-605.
  - 7. The page is versioned, and the version shown is recorded with the plan so a later change is visible.
  - 8. No number on the page is a promise; every figure is labelled as an estimate or a count.
- **Data:** none new.
- **API and events:** none.
- **UI:** `apps/web/app/planner/limits/page.tsx` (`new`).
- **Repo placement:** copy lives with the planner pages; no core code.
- **Dependencies:** PLN-163, PLN-181, SOC-605.
- **Acceptance:**
  - [ ] The page states the pace figure source.
  - [ ] It states no exam outcome is predicted.
  - [ ] Every figure is labelled as an estimate or a count.
  - [ ] The version shown is recorded with the plan.
- **Test plan:** a copy review against the four acceptance points; a test that the recorded version matches the rendered one.
- **Sources:** our design; the honesty rules restate PLN-122 and PLN-163 in this folder.
- **Baseline:** `[ ]` no such page exists.
- **Arabic and RTL:** The page reads right to left and is written in the UI language; no figure is shown without its label.
