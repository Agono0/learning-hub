# 08.04 Ambient focus: habits, routines and streaks

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/habits/page.tsx` (a habits page exists) and `packages/core/src/habits.ts` (habit domain module exists); the rules below describe the model this area needs, and anything already true is marked `[~]`. Entries below are our design unless a Sources line says otherwise.

## Definition

### AMB-300 Habit definition and schedule

- **Parent / sub-features:** child of AMB-033 area, children AMB-300.1 (schedule types), AMB-300.2 (target), AMB-300.3 (pause)
- **What it does:** A habit is a named routine with a schedule (daily, specific weekdays, times per week, or every N days), an optional target (minutes, pages, count), a cue and an optional link to a study task.
- **Rules and edge cases:**
  - 1. Schedule types are daily, weekdays (a set of weekdays), times per week (1 to 7), and every N days (2 to 30).
  - 2. A target has a unit (count, minutes, pages) and a value from 1 to 1,000; a habit without a target counts as done when checked.
  - 3. A habit can be paused with a start and end date; paused days never break a streak and never appear as missed.
  - 4. Week boundaries follow the user's locale, with Monday as the default and Sunday or Saturday selectable.
  - 5. A habit keeps its id when edited, so history stays attached; changing the schedule does not rewrite past days.
  - 6. Archiving hides a habit from today's list and keeps its history readable.
  - 7. The habit list is ordered by the user's manual order, then by cue time.
- **Data:** `habits(id, name, schedule json, target json, cue text, task_id, paused_from, paused_to, archived_at, sort)` in the synced store, migration `042`.
- **API and events:** `POST /api/habits`, `PATCH /api/habits/:id`; events `habit.created`, `habit.updated`, `habit.archived`.
- **UI:** a form with schedule presets, a target row and a cue field; the list shows today's due habits first.
- **Repo placement:** core `packages/core/src/habits/schedule.ts` (new), repo `packages/db/src/repos/habits.ts` (new), page `apps/web/app/habits/page.tsx` (extended).
- **Dependencies:** existing `packages/core/src/habits.ts`, 19 study planning area.
- **Acceptance:**
  - [ ] Each schedule type computes due days correctly across a month.
  - [ ] Paused days never count as missed.
  - [ ] Editing keeps history attached.
  - [ ] Week start follows the locale setting.
- **Test plan:** unit (schedule matrix over 90 days for each type), UI (form and list), manual script (change schedule mid week).
- **Sources:** our design; `../research/forest-inventory-03.md` (habit style focus streaks as an idea input only).
- **Baseline:** `[x]` `packages/core/src/habits/schedule.ts` holds all four schedule types (daily, weekdays, times per week, every N days), the 1 to 1,000 target, paused days that are never missed, a locale week start and the due-day range; `packages/core/src/habits.ts` and the habits page exist, and the schedule form is not built.
- **Arabic and RTL:** Weekday names and the week start follow the locale; the form mirrors, and the cue text accepts Arabic with its own direction.

### AMB-301 Check-in, streak rules and repairs

- **Parent / sub-features:** child of AMB-300, children AMB-301.1 (check-in), AMB-301.2 (streak), AMB-301.3 (repair)
- **What it does:** Checking in records a completion for the local day, updates the streak with fixed rules, and offers a limited repair for a missed day so one slip does not erase weeks of work.
- **Rules and edge cases:**
  - 1. A day is complete when the check-in happens or the target is reached, whichever comes first.
  - 2. The streak counts consecutive scheduled days; unscheduled days neither add nor break.
  - 3. A completion after local midnight but before 3 AM counts for the previous day if the user has the late night option on, and the record shows which day it counted for.
  - 4. Repair is available once per 30 days per habit, covers at most 2 missed scheduled days, and marks the day as repaired, never as done.
  - 5. Unchecking a day within 24 hours reverts the streak exactly; after 24 hours the day is locked and a correction is recorded as an edit.
  - 6. A streak never exceeds the number of scheduled days since the habit was created, including repairs.
  - 7. Time zone changes are handled by storing the local date string with the check-in, not a UTC instant alone.
- **Data:** `habit_entries(habit_id, local_date, value, state 'done'|'repaired'|'skipped', source, created_at)`.
- **API and events:** `POST /api/habits/:id/check`, `DELETE /api/habits/:id/check`; events `habit.checked`, `habit.repaired`.
- **UI:** a check circle per habit, a streak number with a small calendar strip, and a Repair action on a missed day in the strip.
- **Repo placement:** core `packages/core/src/habits/streak.ts` (new), handler `apps/web/src/server/handlers/habits/[id]/check/route.ts` (new), test `packages/core/tests/habits-streak.test.ts` (new).
- **Dependencies:** AMB-300.
- **Acceptance:**
  - [ ] Streak rules match the schedule over a 90 day fixture.
  - [ ] Late night window works only when enabled.
  - [ ] Repair is limited and marked distinctly.
  - [ ] Uncheck within 24 hours is exact.
- **Test plan:** unit (streak and repair over fixtures with time zones), handler (double check-in), UI (calendar strip), manual script (device clock change).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/habits/checkin.ts` holds the late night window before 3 AM, the streak over scheduled days with a repaired day counted and marked repaired, the repair offer limited to two days once per 30 days, and the 24 hour uncheck window that reverts exactly and is an edit after that; the check route and the calendar strip are not built.
- **Arabic and RTL:** Dates use the locale calendar and digits, the calendar strip runs right to left, and weekday letters are localized.

### AMB-302 Habit reminders and quiet hours

- **Parent / sub-features:** child of AMB-300, children AMB-302.1 (reminder time), AMB-302.2 (quiet hours), AMB-302.3 (nag rules)
- **What it does:** A habit can remind at a cue time, respects the user's quiet hours and notification permission, and never nags more than once a day.
- **Rules and edge cases:**
  - 1. One reminder per habit per day, at the cue time, skipped if the habit is already complete.
  - 2. Quiet hours suppress reminders entirely; suppressed reminders are not sent later in a burst, they are dropped for that day.
  - 3. If notification permission is denied, the app shows an in-app banner on next open instead of asking again for 30 days.
  - 4. Reminders use the exact alarm capability only when the user granted it, and fall back to an inexact time otherwise with no error shown.
  - 5. A habit paused for the day sends no reminder.
  - 6. Reminder text is short, names the habit and avoids guilt wording; the same text is used in every locale.
  - 7. Time zone changes recompute the next reminder from the local cue time.
- **Data:** `habits.reminder_minutes` (minutes from local midnight), `user_prefs.quiet_hours`.
- **API and events:** scheduling through the notification center; events `habit.reminder.scheduled`, `habit.reminder.suppressed`.
- **UI:** a time picker per habit, a quiet hours row in settings, and a permission row that explains the consequence of denying.
- **Repo placement:** core `packages/core/src/habits/reminders.ts` (new), integration in `packages/core/src/notification-center` (existing).
- **Dependencies:** AMB-300, notification center, permissions area.
- **Acceptance:**
  - [ ] At most one reminder per habit per day.
  - [ ] Quiet hours drop rather than delay.
  - [ ] Denial is respected for 30 days.
  - [ ] Paused habits are silent.
- **Test plan:** unit (scheduling across DST changes), UI (permission states), manual script (deny permission, confirm the banner).
- **Sources:** our design.
- **Baseline:** `[~]` the rules are built and tested; the UI and the notification centre wiring are
  not. `packages/core/src/habits/reminders.ts` decides one reminder per habit per day, quiet hours
  that drop instead of delaying, the 30 day permission re-ask and the reminder text.
  `reminder-plan.ts` plans a day's reminders and names why each one was dropped.
  `reminder-schedule.ts` turns a local cue into the next instant, recomputes it from the same local
  cue after a zone change (rule 7), and picks an exact or inexact alarm without telling the user
  (rule 4). Tests: `packages/core/tests/habits-rules.test.ts` and
  `packages/core/tests/habit-reminder-schedule.test.ts`. Open: the time picker and quiet hours
  settings row, the permission row, and the `habit.reminder.scheduled` / `habit.reminder.suppressed`
  events from the notification centre.
- **Arabic and RTL:** Reminder text is translated and kept under 90 characters in both languages; the time picker uses the locale clock format.

### AMB-303 Habit stacking and cues

- **Parent / sub-features:** child of AMB-300, children AMB-303.1 (stack), AMB-303.2 (cue display), AMB-303.3 (ordering)
- **What it does:** A habit can be stacked after another habit or after a daily anchor (waking, first study session, prayer time only when the user added it), and the cue shows in the check-in row.
- **Rules and edge cases:**
  - 1. A stack names one parent habit or one anchor; a cycle in the stack graph is rejected with the two habits named.
  - 2. A stacked habit appears in today's list after its parent is complete, and before that sits in a "later" group.
  - 3. Anchors are a fixed list the user opts into; no anchor is inferred from location, language or religion.
  - 4. A cue is shown as one short line, and a habit without a cue shows the schedule instead.
  - 5. Stack order never changes the streak rules; a stacked habit still counts on its own scheduled days.
  - 6. Removing a parent habit re-parents children to no stack with a one time notice.
- **Data:** `habits.stack_after` (habit id or anchor key).
- **API and events:** habit update route; event `habit.stack.changed`.
- **UI:** a "After" selector in the habit form and a "Later today" group in the list.
- **Repo placement:** core `packages/core/src/habits/stack.ts` (new), test `packages/core/tests/habits-stack.test.ts` (new).
- **Dependencies:** AMB-300, AMB-301.
- **Acceptance:**
  - [ ] Cycles are rejected with both habit names.
  - [ ] Stacked habits move groups when the parent completes.
  - [ ] No anchor is ever inferred.
  - [ ] Deleting a parent leaves children usable.
- **Test plan:** unit (cycle detection and ordering), UI (group move), manual script (three habit chain).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/habits/stack.ts` holds the closed anchor list, cycle rejection that names both habits, the ready and later groups, the cue falling back to the schedule and re-parenting when a parent habit is removed; the form and the later-today group are not built.
- **Arabic and RTL:** Anchor names are translated; the cue line and the Later group mirror.

### AMB-304 Missed days, skip and pause semantics

- **Parent / sub-features:** child of AMB-301, children AMB-304.1 (skip), AMB-304.2 (pause), AMB-304.3 (missed display)
- **What it does:** A user can skip a scheduled day on purpose or pause a habit for a range. Skips and pauses are different states from missed days, and the calendar shows each distinctly.
- **Rules and edge cases:**
  - 1. A skip is recorded for one scheduled day, keeps the streak intact, and is limited to 2 skips per habit per 30 days.
  - 2. A pause covers a date range, sends no reminders, and resumes on the end date inclusive.
  - 3. A missed day is any scheduled day that is neither done, repaired, skipped nor paused.
  - 4. The calendar uses four distinct marks (done, repaired, skipped, missed) plus paused days shaded; marks are not color only, each has a shape or letter.
  - 5. Skipping a day after it ended is allowed only within the same 24 hour window as unchecking.
  - 6. Statistics count skips and pauses separately and never fold them into misses.
- **Data:** `habit_entries.state` extended with `skipped`; `habits.paused_from` and `paused_to`.
- **API and events:** check route with `{ state: 'skipped' }`; events `habit.skipped`, `habit.paused`.
- **UI:** a day menu on the calendar strip with Skip, Repair (when available) and details.
- **Repo placement:** core `packages/core/src/habits/states.ts` (new), component `apps/web/src/components/habits/HabitCalendarStrip.tsx` (new).
- **Dependencies:** AMB-301.
- **Acceptance:**
  - [ ] Skips are limited to 2 per 30 days.
  - [ ] Pause ranges are inclusive and silent.
  - [ ] Marks are distinguishable without color.
  - [ ] Statistics separate skips, pauses and misses.
- **Test plan:** unit (state machine over a month), UI (calendar marks), accessibility check (marks without color).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/habits/states.ts` holds two skips per 30 days, inclusive pauses, the six day marks each with a letter and a shape so none is colour only, the past-day skip window and separate counts for done, repaired, skipped, missed and paused; the calendar strip is not built.
- **Arabic and RTL:** Mark letters are localized (done, repaired, skipped, missed) and the calendar runs right to left.

### AMB-305 Adherence statistics and export

- **Parent / sub-features:** child of AMB-033, children AMB-305.1 (adherence), AMB-305.2 (trends), AMB-305.3 (export)
- **What it does:** Each habit shows adherence over 7, 30 and 90 days, the longest streak, and a small trend line, with an export of the raw entries.
- **Rules and edge cases:**
  - 1. Adherence is completed scheduled days divided by scheduled days, excluding paused days, and shown as a percentage with the counts behind it.
  - 2. A habit younger than 7 days shows "not enough data" instead of a misleading 100 percent.
  - 3. Trends compare the current window with the previous window of the same length and say when the difference is within noise (under 5 points).
  - 4. The longest streak is computed from stored entries, not from a running counter, so a data fix corrects it.
  - 5. Export writes CSV with one row per entry: habit, local date, state, value, source.
  - 6. Statistics never leave the device unless the user exports or enables sync.
  - 7. Deleting a habit removes its entries after a 30 day trash window, and the trash entry is named.
- **Data:** computed from `habit_entries`; no new table.
- **API and events:** `GET /api/habits/:id/stats`; export through the existing export route.
- **UI:** a stats card per habit with three windows, the counts behind the percentage and a trend arrow with its meaning.
- **Repo placement:** core `packages/core/src/habits/stats.ts` (new), component `apps/web/src/components/habits/HabitStats.tsx` (new).
- **Dependencies:** AMB-301, AMB-304.
- **Acceptance:**
  - [ ] Adherence excludes paused days.
  - [ ] Young habits show not enough data.
  - [ ] Trends state the noise threshold.
  - [ ] CSV has one row per entry.
- **Test plan:** unit (stats fixtures), UI (cards), manual script (export and reimport).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/habits/stats.ts` holds adherence with paused days excluded and the counts behind the percentage, the not-enough-data message for a habit younger than a week, the five point noise threshold, the longest streak recomputed from entries, the one row per entry CSV and the rule that statistics stay on the device; the stats card is not built.
- **Arabic and RTL:** Percentages and counts use locale digits; the trend arrow direction follows the value, not the text direction, and is labelled.

### AMB-306 Optional practice aware profiles

- **Parent / sub-features:** child of AMB-300, children AMB-306.1 (opt in), AMB-306.2 (schedule), AMB-306.3 (off switch)
- **What it does:** A user may add prayer times or a Ramadan routine as anchors for habits. Nothing is inferred from location, language or name, and everything is off until the user turns it on.
- **Rules and edge cases:**
  - 1. The feature is off by default and appears only after the user enables it in settings; no prompt is shown otherwise.
  - 2. Prayer time anchors use a calculation method the user picks and a city the user enters; the app does not read GPS for this purpose.
  - 3. Ramadan profile changes reminder times and quiet hours for a date range the user confirms, and ends automatically at the range end.
  - 4. Turning the feature off removes the anchors from habits but keeps the habits and their history.
  - 5. No string in this feature claims religious merit for using the app or for a streak.
  - 6. Times are shown with a one minute tolerance note, and the app never asserts a religious ruling.
- **Data:** `user_prefs.practice_profile { enabled, method, city, ramadan_range }`.
- **API and events:** settings route; events `practice.enabled`, `practice.disabled`.
- **UI:** a settings section with the switch, method list and city field, and an explanation that it is optional.
- **Repo placement:** core `packages/core/src/practices/prayer.ts` (new), settings page section.
- **Dependencies:** AMB-302, 13 settings area.
- **Acceptance:**
  - [ ] Nothing is enabled or inferred by default.
  - [ ] Location is never read for this feature.
  - [ ] Disabling removes anchors and keeps habits.
  - [ ] No merit claims in copy.
- **Test plan:** unit (time calculation with a fixed method and city), UI (enable and disable), copy review.
- **Sources:** our design; the project rule that practice features are opt-in only and never inferred.
- **Baseline:** `[ ]` none.
- **Arabic and RTL:** The section is Arabic first in `ar`, uses the locale clock format, and the copy avoids religious assertions in both languages.
