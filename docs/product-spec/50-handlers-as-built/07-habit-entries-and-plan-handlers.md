# 50.7 Habit entries and plan handlers (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `fbc23572355a94d67dc050de080681caf2c50f0c`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/habits/[id]/entries/route.ts` (106 lines), `apps/web/src/server/handlers/habits/[id]/plan/route.ts` (93 lines), the day rules in `packages/core/src/habits/streak.ts`, `schedule.ts` and `stack.ts`, and the storage code in `packages/db/src/repos/habit-plans.ts`. The habit product rules AMB-300 to AMB-304 in the ambient and habit folders state the intended behavior; the route paths themselves have no entry. These entries state what the two handlers do today and how the sheet calls them. Reminders (`habits/reminders`) are out of scope. Nothing here was run; no test file exercises either route directly (`apps/web/tests/headless-composition.test.ts` only names the registry key).

### HBE-101 Recording a day: check and skip

- **Parent / sub-features:** HBE (habit entries and plan handlers). Children: HBE-102, HBE-103.
- **What it does:** `POST /api/habits/[id]/entries` with `action` of `check` or `skip` writes one day's entry for a habit as done or skipped.
- **Rules and edge cases:**
  1. The id comes from `Number.parseInt`, so "12abc" is read as 12. A value that is not a number returns 400; an unknown habit returns 404. The body is checked after the habit lookup, so an unknown habit with a bad body returns 404, not 400.
  2. The body is `action` (check, skip, repair, uncheck), an optional `date` in `YYYY-MM-DD` form, an optional non-negative `value` and `tzOffset` (whole minutes, -720 to 840, default 0, same sign as `Date.getTimezoneOffset`). The date pattern is checked, not whether it is a real calendar day.
  3. With no `date`, a check uses the late night rule: when the plan has `lateNight` on and the local hour is before 3, the check counts for the previous day and the answer says `countedForPrevious: true`. A skip without a date always means today.
  4. A date after today returns 400 "That day has not started yet." A day older than 24 hours after its local end returns 400 "That day is locked."
  5. A check on a habit whose plan has a target needs a `value` that reaches it, otherwise 400 "The value does not reach the target yet." Without a plan target, any check is accepted and the value, when sent, is stored as is, and a missing value is stored as null (a value of 0 is stored as 0).
  6. A check does not test whether the day is scheduled, paused, or already skipped or repaired. It overwrites the day's entry with state `done` and resets the entry's creation time, which restarts the 24 hour undo window.
  7. A skip needs a scheduled, unpaused day with no entry yet and fewer than 2 skips in the 30 days up to that date (`timesPerWeek` habits count every day as skippable). Otherwise 400 with one combined message, "No skips left in the last 30 days, or the day is already done.", so the caller cannot tell which reason applied.
  8. Success returns 201 with `{ ok: true, date, countedForPrevious }` for a check and `{ ok: true, date }` for a skip.
- **Data:** upserts `habit_entries` on (habit id, local date) with state, value and source `app`. Reads the plan and entries. Legacy `habit_logs` days are merged in as done entries when entries are listed, and a real entry for the same day wins.
- **API and events:** the POST above. No events.
- **UI:** the habit insights panel (`HabitInsights.tsx`) posts only `skip` and `repair`, with no date. Checks in the app go through `/api/habits/checkin`, not this route. No caller sends `date`, `value` or `uncheck`.
- **Repo placement:** handler lines 23 to 83; `streak.ts` lines 181 to 240; `schedule.ts` lines 80 to 98.
- **Dependencies:** HBE-103 (plan target and late night flag); habit tables from `@learning-hub/db`.
- **Acceptance:**
  - [ ] A check dated tomorrow returns 400 and writes nothing.
  - [ ] A check at 01:30 local with late night on and no date is stored under yesterday with `countedForPrevious` true.
  - [ ] A third skip inside 30 days returns 400.
  - [ ] Target: the 400 for a skip names the reason (no skips left, day not scheduled, paused, already recorded); today one message covers all and documents the present state.
- **Test plan:** add route tests for each 400, the late night boundary at 02:59 and 03:00, the overwrite of a skipped day by a check and the legacy merge. No route test exists now.
- **Sources:** the files above (read).
- **Baseline:** [x] works; the missing schedule check on a check-in and the single skip message are as-built gaps.
- **Arabic and RTL:** not applicable; messages are English strings returned as is.

### HBE-102 Repairing missed days and undoing an entry

- **Parent / sub-features:** HBE. Parent HBE-101.
- **What it does:** the same POST with `repair` marks the trailing missed days as repaired, and `uncheck` removes a day's entry within 24 hours.
- **Rules and edge cases:**
  1. `repair` ignores `date` and `value`. It looks back from yesterday over scheduled, unpaused days and takes the unbroken run of misses. A repair is offered when that run is 1 or 2 days long and no repaired entry exists in the last 30 days.
  2. When a repair is not offered the route returns 400 `{ error: 'Repair is not available', reason }` with one of `week-habit` (timesPerWeek habits never repair), `recent-repair`, `nothing-missed` or `too-many-missed` (a run of 3 or more).
  3. A repair writes a `repaired` entry for each day, oldest first, one write per day, with no day-lock check, so a run of two days older than the lock window is still written. The response is 201 with the day list. A repaired day counts toward the streak as done.
  4. `uncheck` works on `date` or today. With no entry it returns 404 "Nothing to undo". An entry that came from the old log (source `legacy`) returns 400 "This check-in came from the old log and stays."
  5. An entry older than 24 hours since its creation time returns 400 "Locked: an entry can be undone within 24 hours only." Because a check overwrite resets the creation time (HBE-101), the clock is measured from the last write, not the first.
  6. `uncheck` removes an entry of any state, so it also undoes a skip or a repair day. Removing a repaired day frees the 30 day repair window only when no other repaired entry sits inside it.
  7. Uncheck returns 200 `{ ok: true, date }`, not 201.
- **Data:** upserts or deletes `habit_entries` rows; reads entries and plan.
- **API and events:** the POST above. No events.
- **UI:** the insights panel sends `repair` and shows one generic failure state on any error, so the `reason` field is not shown to the learner.
- **Repo placement:** handler lines 85 to 106; `streak.ts` lines 132 to 180 and 200 to 207.
- **Dependencies:** HBE-101; `planRepair`, `isEntryLocked` from core.
- **Acceptance:**
  - [ ] A habit missed on exactly 2 trailing days returns 201 with both dates and the next repair inside 30 days returns 400 with reason `recent-repair`.
  - [ ] A habit missed on 3 trailing days returns 400 with reason `too-many-missed`.
  - [ ] An uncheck 25 hours after creation returns 400 and keeps the entry.
  - [ ] Target: the insights panel shows the repair `reason`; it shows a generic failure and documents the present state.
- **Test plan:** add cases for each repair reason, the 30 day window edge (day 30 and 31), the lock at 24 hours, a legacy entry and uncheck of a skip.
- **Sources:** the files above (read).
- **Baseline:** [x] works; the uncheck of non-done states and the undisplayed reason are as-built points.
- **Arabic and RTL:** not applicable.

### HBE-103 Reading and saving a habit plan

- **Parent / sub-features:** HBE. Parent HBE-101.
- **What it does:** `GET /api/habits/[id]/plan` returns the saved plan or null. `PUT` saves any subset of schedule, target, pause range, reminder minute, stack parent, week start and late night flag.
- **Rules and edge cases:**
  1. `GET` returns `{ plan }` where plan is null when the habit has never been planned, meaning daily defaults apply. `GET` is a plain exported function, not wrapped in `withRoute`. It reads `tzOffset` from the query and does nothing with it. A bad id returns 400; an unknown habit 404.
  2. `PUT` accepts four schedule types: `daily`, `weekdays` (days 0 to 6, at least one), `timesPerWeek` (1 to 7) and `everyNDays` (n 2 to 30 with an anchor date). A target is a unit of count, minutes or pages and a whole value from 1 to 1000, or null to clear it.
  3. A reminder is a minute of the day, 0 to 1439, or null. `weekStart` is 0, 1 or 6. Any other value fails body validation with 400.
  4. A pause needs both `pausedFrom` and `pausedTo` to take effect. A request with only one stores it but the rules read no pause. A `pausedFrom` after `pausedTo` returns 400.
  5. A stack parent must be an anchor (`waking`, `first-study-session`, or `prayer-time` only when the client sends `practiceEnabled: true`) or an unarchived habit that exists, must not be the habit itself and must not create a cycle. An archived parent is reported as not found. `practiceEnabled` is used for this check only and is not stored, so a saved `prayer-time` anchor stays after the switch is turned off.
  6. All messages are collected; the response is 400 `{ error: first, errors: all }`.
  7. Fields left out keep their saved values. A null target clears the target; a `weekStart` or `lateNight` left out keeps the old value. The first save sets `createdOn` to the local today and later saves keep it.
  8. Because the plan's `createdOn` replaces the habit's own creation date in the rule context, the first save of a plan on an older habit moves the start of the streak cap and of missed day counting to that day.
  9. A successful `PUT` returns 200 `{ plan }`.
- **Data:** `habit_plans` (one row per habit, schedule and target as JSON text, a null target as SQL NULL). Reads `habits` and other habits' plans for the cycle check.
- **API and events:** GET and PUT above. No events; reminders read the saved minute elsewhere.
- **UI:** `HabitPlanEditor.tsx` loads the plan with GET and saves with PUT, sending `tzOffset` from the browser.
- **Repo placement:** plan handler lines 17 to 93 and `habit-plans.ts` lines 85 to 185.
- **Dependencies:** HBE-101 and HBE-102 (they read the saved plan); AMB-300 and AMB-303 state the intended schedule and stacking rules.
- **Acceptance:**
  - [ ] A weekdays schedule with no days returns 400 "Pick at least one weekday." and saves nothing.
  - [ ] Saving a stack parent that would loop returns 400 naming both habits.
  - [ ] A second save without `schedule` keeps the first save's schedule.
  - [ ] Target: a pause with only one date is rejected with 400; today it is stored and ignored and documents the present state.
- **Test plan:** add route tests for the validation messages, partial saves, the null target and the first-save `createdOn`. No route test exists now.
- **Sources:** the files above (read).
- **Baseline:** [x] works; the one-sided pause, the unstored practice switch and the `createdOn` shift are as-built gaps.
- **Arabic and RTL:** week start 6 (Saturday) is supported for regions that begin the week then; messages are English only.
