# 17.59 Planned and scheduled captures

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover captures planned ahead like reading to do and study tasks created from captures. Core capture is 17.1 to 17.16.

### HRZ-001 Turn a capture into a task

- **Parent / sub-features:** HRZ-000 planned captures. Children HRZ-002 to HRZ-008.
- **What it does:** One action creates a task from a capture with due date.
- **Rules and edge cases:**
  1. Link kept.
  2. Due date optional.
  3. Course carries.
  4. Undo.
  5. Keyboard.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/task.ts` (new), tests `packages/core/tests/task.test.ts` (new)
- **Dependencies:** TGS-001
- **Acceptance:**
  - [ ] Link kept.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-002 Capture to reading list

- **Parent / sub-features:** HRZ-001.
- **What it does:** One action adds a web or file capture to a reading list.
- **Rules and edge cases:**
  1. List picker.
  2. Order end.
  3. Link kept.
  4. Undo.
  5. Bulk.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/list.ts` (new), tests `packages/core/tests/list.test.ts` (new)
- **Dependencies:** RLE-001
- **Acceptance:**
  - [ ] Added to list.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-003 Date detection in captured text

- **Parent / sub-features:** HRZ-001.
- **What it does:** Dates in text are suggested as due dates, never set automatically.
- **Rules and edge cases:**
  1. Local parse.
  2. Suggestion chips.
  3. Zone.
  4. Arabic dates.
  5. Dismiss.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/dates.ts` (new), tests `packages/core/tests/dates.test.ts` (new)
- **Dependencies:** DTP-002
- **Acceptance:**
  - [ ] Suggestion only.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-004 Capture follow up reminders

- **Parent / sub-features:** HRZ-001.
- **What it does:** A capture can have a follow up reminder.
- **Rules and edge cases:**
  1. Time.
  2. Repeat none by default.
  3. Quiet hours.
  4. Snooze.
  5. Cancel.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/followup.ts` (new), tests `packages/core/tests/followup.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Reminder fires.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-005 Planned view

- **Parent / sub-features:** HRZ-001.
- **What it does:** A view of captures with follow ups by date.
- **Rules and edge cases:**
  1. Today, week, later.
  2. Overdue.
  3. Keyboard.
  4. Counts.
  5. Empty state.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/view.ts` (new), tests `packages/core/tests/view.test.ts` (new)
- **Dependencies:** HRZ-004
- **Acceptance:**
  - [ ] Buckets correct.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-006 Planning in the composer

- **Parent / sub-features:** HRZ-001.
- **What it does:** Composer shortcuts for due and reminder.
- **Rules and edge cases:**
  1. Syntax proposal.
  2. Preview.
  3. Zone.
  4. Escape.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/composer.ts` (new), tests `packages/core/tests/composer.test.ts` (new)
- **Dependencies:** CMP-001
- **Acceptance:**
  - [ ] Preview shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-007 Recurring planned captures

- **Parent / sub-features:** HRZ-001.
- **What it does:** Weekly review items repeat.
- **Rules and edge cases:**
  1. Rule.
  2. Skip.
  3. End.
  4. Zone.
  5. Edit series.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/planned/recurring.ts` (new), tests `packages/core/tests/recurring.test.ts` (new)
- **Dependencies:** DRF-007
- **Acceptance:**
  - [ ] Series edit works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### HRZ-008 Planned capture tests

- **Parent / sub-features:** HRZ-001.
- **What it does:** Named tests for date parsing, time zones, quiet hours and series of planned captures, with fixed dates and expected results.
- **Rules and edge cases:**
  1. Fixed clock: now is Sunday 2026-11-29 20:00 in Africa/Cairo (UTC+2, no daylight saving in this period).
  2. Parse cases: 'tomorrow 9am' gives 2026-11-30 09:00 Cairo; 'Friday' gives 2026-12-04 (the next Friday, never today); 'in 3 days' gives 2026-12-02 20:00; '5/12' is ambiguous and is shown as a question 'Day first or month first?' and never guessed; a past date '2026-11-01' is refused with 'That date has passed'.
  3. Zone cases: the same due instant 2026-11-30 09:00 Cairo is 07:00 UTC and shows as 02:00 in New York (UTC-5); a user who changes the device zone sees the same instant, not the same wall clock time.
  4. Quiet hours cases (default 22:00 to 08:00 in the notification center, read): a reminder due 23:30 is held and delivered at 08:00 next day; a reminder due 08:00 is delivered at 08:00; due 07:59 is held to 08:00.
  5. Cap case: the daily cap default is 8; the 9th reminder of a day is deferred to the next day, never dropped.
  6. Series cases: a weekly reading task every Sunday at 18:00 for 4 weeks creates 4 dates 2026-11-29, 12-06, 12-13, 12-20; skipping the second removes only that date.
  7. DST case: a series across 2027-03-28 in Europe/Berlin keeps 18:00 local time on both sides.
  8. Undo (HRZ-001): undo within 10 seconds removes the task and keeps the capture.
- **Data:** Fixtures: fixed clock, 6 phrases, 3 zones, a 4 week series.
- **API and events:** Functions under test: `parseWhen(text, now, zone)`, `scheduleReminder`, `expandSeries(rule, count)`, plus `evaluateDelivery` (exists in `packages/core/src/notification-center/index.ts`).
- **UI:** Render test: the ambiguous date shows a question with two buttons, never a guess.
- **Repo placement:** `packages/core/src/planned/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** HRZ-001
- **Acceptance:**
  - [ ] Each of the 5 parse cases gives the listed result.
  - [ ] The same instant displays as 09:00 Cairo and 02:00 New York.
  - [ ] Reminders at 23:30 and 07:59 are held to 08:00.
  - [ ] The 9th reminder is deferred.
  - [ ] The series gives the 4 listed dates and skipping removes one.
  - [ ] The DST series keeps 18:00 local.
- **Test plan:** Vitest `packages/core/tests/planned-capture.test.ts`: `parse_tomorrow_9am`, `parse_friday_next`, `parse_in_3_days`, `parse_5_12_asks`, `parse_past_refused`, `instant_same_across_zones`, `quiet_2330_held_to_0800`, `quiet_0759_held`, `quiet_0800_delivered`, `cap_9th_deferred`, `series_4_sundays`, `series_skip_second`, `series_dst_keeps_local_time`, `undo_keeps_capture`. Delivery cases extend `packages/core/tests/notification-center.test.ts`.
- **Sources:** our design
- **Baseline:** `[~]` delivery order, quiet hours default 22:00 to 08:00 and cap default 8 exist (`packages/core/src/notification-center/index.ts`, read). Parsing, series and undo are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
