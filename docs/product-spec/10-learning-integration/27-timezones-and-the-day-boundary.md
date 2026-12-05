# 10.27 Timezones and the day boundary

**Status:** reachable - `packages/core/src/circadian/alertness.ts` exists and the import graph reaches it; `packages/core/tests/circadian-alertness.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns what a day means for study: the boundary that separates one day's queue from the next, what happens when the learner travels or the clock changes, and how a due date is stated. Daily limits and queue ordering are `02-scheduling-comparison.md` (SCH-006); the exam row's date is `07-exam-prep-and-mock-exams.md` (XPR-001); the planner's countdown is `../19-study-planning/03-exam-countdown-and-coverage-pace.md` (PLN-120); the review log is `20-review-log-sync.md` (RVS-001).

Read in the tree before writing:

- `packages/db/src/schema.ts`: `revlog.reviewedAt` is an ISO string and `revlog.id` is epoch milliseconds, so the log records instants, not local days. A day boundary is therefore a view over the log, not a stored fact.
- `cards.due` and `cards.state` drive the queue; nothing in the schema stores a timezone, so the day boundary has to be computed from a stated source rather than read from a column.
- `packages/core/src/circadian/alertness.ts` already reasons about the learner's local time of day, which is the precedent for a stated local-clock concept in the core.
- No timezone column exists on any table, so where the app needs one it is `[ ]` new.

### TZP-001 A day is the learner's local day, computed from one stated source

- **Parent / sub-features:** root of 10.27. Children TZP-002 (travel), TZP-003 (how a due date is stated).
- **What it does:** The day boundary that separates one day's queue from the next is the learner's own local midnight, taken from one stated source, and the app says which source it used.
- **Rules and edge cases:**
  - 1. The source is the device's timezone when the app is running locally, and the account's stated timezone when it is not; the two are shown on the settings screen and the app uses the stated one when they disagree.
  - 2. The boundary is local midnight, not UTC midnight and not a rolling 24 hours, and the choice is stated where daily limits are set.
  - 3. A day's work is counted from `revlog.reviewedAt` mapped into the learner's local day, so a review at 00:30 local belongs to the new day even if it is still the previous day in UTC.
  - 4. A daylight-saving change makes one day 23 or 25 hours long, and the boundary stays at local midnight rather than at a fixed hour offset.
  - 5. A learner whose timezone has a half-hour or 45-minute offset is handled the same way; the app never assumes whole-hour offsets.
  - 6. The settings screen states the timezone in the form the learner's locale uses, and a change to it takes effect at the next local midnight rather than immediately, so a day is never counted twice or skipped.
  - 7. A test reviews at 00:30 local with the account timezone set to a zone behind UTC and asserts the review counts to the new day.
  - 8. A test asserts a DST transition day keeps local midnight as the boundary.
  - 9. A test asserts a half-hour-offset zone is handled.
- **Data:** `accounts.time_zone` (`new` column), migration number placeholder.
- **API and events:** part of the queue and stats read paths. Events none.
- **UI:** the timezone line on settings and on the daily-limits screen.
- **Repo placement:** core `packages/core/src/time/day-key.ts` (`new`), tests (`new`).
- **Dependencies:** SCH-006, RVS-001, STA-001.
- **Acceptance:**
  - [ ] The source of the timezone is stated and one wins on disagreement.
  - [ ] The boundary is local midnight.
  - [ ] Reviews map into the local day.
  - [ ] A DST day keeps local midnight.
  - [ ] A timezone change applies at the next local midnight.
- **Test plan:** a 00:30-local test; a DST test; a half-hour-zone test; a timezone-change test.
- **Sources:** our design; `revlog` times are read from `packages/db/src/schema.ts`.
- **Baseline:** `[ ]` no timezone is stored anywhere.
- **Arabic and RTL:** The timezone name is translated where a common name exists; offsets use the locale's numerals.

### TZP-002 Travelling does not duplicate or skip a day

- **Parent / sub-features:** TZP-001. Children TZP-002.1 (travel), TZP-002.2 (what is not re-dated).
- **What it does:** When the learner's device timezone changes because they travelled, the day boundary moves with them once, and the app states what happened to the day they were in.
- **Rules and edge cases:**
  - 1. A device timezone change is detected at the next app open and the app states the change and the new boundary in one line.
  - 2. Travel east can make a local day shorter than 24 hours; travel west can make it longer. Neither causes a day to be counted twice, because a day is identified by its local date, not by its length.
  - 3. A day whose local date is skipped entirely by crossing the date line still exists for the learner: the app keeps the calendar date and states that no work was done, rather than merging two dates.
  - 4. Reviews already recorded keep their instants; the app never re-dates a past review, because the log is append-only (RVS-001).
  - 5. Daily limits are applied per local date, so a traveller does not get two days' limits by moving west and is not locked out by moving east.
  - 6. The app does not change the account's stated timezone automatically; it offers the change and the learner accepts it, because a device's zone is not always the learner's intent.
  - 7. A test simulates an eastward change and asserts no date is counted twice and the limit is not doubled.
  - 8. A test simulates a westward change and asserts the same.
  - 9. A test asserts a past review's `reviewedAt` is unchanged after a timezone change.
- **Data:** a record of the last known device zone per session (`new`), no change to `revlog`.
- **API and events:** part of the queue read. Events `time.zone_changed`.
- **UI:** the one-line statement on the session screen.
- **Repo placement:** core `packages/core/src/time/day-key.ts` (`new`), tests (`new`).
- **Dependencies:** TZP-001, SCH-006, RVS-001.
- **Acceptance:**
  - [ ] A zone change is stated in one line.
  - [ ] No local date is counted twice or skipped.
  - [ ] Past reviews keep their instants.
  - [ ] Daily limits are per local date.
  - [ ] The account timezone changes only when accepted.
- **Test plan:** an eastward test; a westward test; a past-review test; a limit test.
- **Sources:** our design.
- **Baseline:** `[ ]` no device-zone tracking exists.
- **Arabic and RTL:** The statement is translated and mirrors.

### TZP-003 A due date is stated as a local day, and an exact time only when it matters

- **Parent / sub-features:** TZP-001. Children TZP-003.1 (display), TZP-003.2 (exam and reminder).
- **What it does:** The app shows a card's due date as a local day, and shows an exact time only where a time genuinely matters, such as an exam start or a reminder.
- **Rules and edge cases:**
  - 1. A card's due date is shown as today, tomorrow, or a date, in the learner's local calendar, never as a raw timestamp.
  - 2. An overdue card is shown as overdue by a stated number of local days, not by hours, because an hour count implies a precision the scheduler does not have.
  - 3. An exam shows its own date and, when set, its own start time in the exam's stated timezone (XPR-001 rule 1), which may differ from the learner's zone and is named.
  - 4. A reminder shows a time in the learner's zone with the zone named, and the reminder's own schedule is stored as an instant so it fires once.
  - 5. A forecast that spans more than a stated number of days is grouped by local week, not by day, so a long horizon stays readable.
  - 6. Where a locale's week start differs, the grouping uses the locale's week start and states it.
  - 7. A test asserts a card due today in a zone behind UTC shows as today.
  - 8. A test asserts an exam in another zone shows that zone's time and names it.
  - 9. A test asserts a long forecast groups by the locale's week.
- **Data:** none new; uses TZP-001's day key.
- **API and events:** read paths only.
- **UI:** due-date labels, the exam line and the forecast grouping.
- **Repo placement:** core `packages/core/src/time/format.ts` (`new`), tests (`new`).
- **Dependencies:** TZP-001, XPR-001, STA-001, `packages/core/src/reminders/`.
- **Acceptance:**
  - [ ] Due dates are local days, never raw timestamps.
  - [ ] Overdue is stated in local days.
  - [ ] An exam names its own zone.
  - [ ] A reminder names the learner's zone.
  - [ ] A long forecast groups by the locale's week.
- **Test plan:** a due-today test; a cross-zone exam test; a week-grouping test; a reminder-zone test.
- **Sources:** our design.
- **Baseline:** `[ ]` no formatting rules exist.
- **Arabic and RTL:** Dates use the locale's calendar and numerals; the layout mirrors.
