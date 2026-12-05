# 35-04 Agenda time windows

**Status:** reachable - `apps/web/src/components/dashboard/NextUpCard.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

### AGD-107 The agenda day is a UTC day

- **Parent / sub-features:** Parent: area 35. Children: none.
- **What it does:** AS-BUILT against PLN-271 (A day boundary during travel) and PLN-270 (The time zone is a setting, not a guess from the device), both in `19-study-planning/18-time-zones-travel-and-dst.md`. The agenda day is fixed to UTC and does not follow the learner's time zone or travel. The divergence stays open for reconciliation. "Today" in the briefing is a UTC calendar day. The handler computes `today = dayKey(now)` and uses it for the quest lookup, the exam filter, the journal check and the focus sum. Focus minutes are the sum of `actualMinutes` for completed sessions with `startedAt >= <today>T00:00:00.000Z`, rounded. The journal check looks for any `journalEntries` row whose `date` equals today. Days left for an exam are `ceil((<exam date>T23:59:59.000Z - now) / 86400000)`.
- **Rules and edge cases:**
  1. For a learner in Cairo (UTC+2 in winter), the agenda day rolls over at 02:00 local time. Work done at 01:00 local still counts toward the previous agenda day, so the focus and journal rows do not reset at local midnight. This is shipped behavior. The handler comments describe the day key as a UTC key.
  2. For a learner far west of UTC, the day ends mid-afternoon, and the journal and focus rows reappear while the learner still thinks it is the same day.
  3. The focus sum has no upper bound on `startedAt`, so a session dated in the future (bad clock, imported data) counts toward today.
  4. A session that starts at 23:50 UTC and runs past midnight counts wholly toward its start day.
  5. Because the exam filter is `date >= today` and the day key is UTC, an exam dated today stays listed until 23:59:59 UTC, then disappears at the same moment the key rolls.
  6. Exam `daysLeft` uses `ceil`, so on the exam day itself the value is 1, not 0. The "today" label in `buildAgenda` and "exam is today" in `buildNotifications` are therefore unreachable through this handler. This is a divergence from the intent in `agenda.ts`; it stays open for reconciliation. Folder 36 points here for this arithmetic.
  7. The greeting in the Next up card uses the browser's local hour while the agenda day is UTC, so the two can name different days near midnight.
- **Data:** Reads `focusSessions` (`startedAt`, `actualMinutes`, `completed`), `journalEntries` (`date`), `examDates` (`date`) via `@learning-hub/db`. No migration.
- **API and events:** `GET /api/dashboard` fields `dateKey`, `focusMinutesToday`. No events.
- **UI:** None specific. The focus detail "N min done today" depends on this window.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`; `dayKey` is imported from `@learning-hub/core` (defining file `unknown`). A local-day option would add a setting in the settings area (owned elsewhere).
- **Dependencies:** AGD-103. The folder 19 time zone setting and day-boundary entries (IDs to be filled in at reconciliation).
- **Acceptance:**
  - [ ] With `now` at 23:00 UTC on a given date and an exam on that date, `daysLeft` passed to the builder is 1.
  - [ ] A completed 25-minute session started at 00:10 UTC counts toward that UTC day only.
  - [ ] A journal entry dated today removes the journal row.
- **Test plan:** Handler test with a fixed clock and seeded rows. Unit tests for the `daysLeft` helper once it moves to core (new).
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (read), `packages/core/src/agenda.ts` (read), `apps/web/src/components/dashboard/NextUpCard.tsx` (read, `greetingFor`).
- **Baseline:** [x] UTC day window implemented in `route.ts`; the unreachable "today" label is a known gap.
- **Arabic and RTL:** Dates in the payload are ISO and Gregorian. No Hijri handling exists in this path.

### AGD-108 Exam rows have no countdown window

- **Parent / sub-features:** Parent: AGD-107. Children: none.
- **What it does:** SETTLED, matching the code. An exam outside the countdown window stays on the agenda but drops below review: `buildAgenda` ranks an exam at priority 0 when `daysLeft <= windowDays` (default `AGENDA_EXAM_WINDOW_DAYS` = 7) and at 1.5 otherwise, and reviews sit at 1.0. The owner chose visible-but-calm over dropping: a far exam is a real deadline, so hiding it entirely would lose a commitment the learner still has, while ranking it below due reviews keeps today's list calm. The handler fetches five upcoming exams so a far one cannot take a slot from a nearer one it was never compared against. The earlier reading of this entry asked for a drop; that reading is withdrawn.
- **Rules and edge cases:**
  1. A window must be a number of days. Any value is a `proposal`; none exists in the code today.
  2. An exam outside the window should be dropped from the agenda but stay in `openLoops` and the calendar feed.
  3. A per-exam window (long exams need longer lead) would need a column. None exists in the schema read for this entry.
  4. If the soonest exam is outside the window and the second is also later, both drop. Dropping must happen after the query, not before the limit, or a near exam could be hidden by a far one that sorts earlier by id.
  5. An exam with a date in the past is already excluded by the query and again by the builder.
  6. The window filter must use the same `daysLeft` value shown to the learner.
- **Data:** Proposal: optional `countdownDays` on the exam record, migration number 040 or later (`unknown` which is free). Not built.
- **API and events:** `GET /api/dashboard`. No events.
- **UI:** Exam row appears and disappears as the date nears. Nothing to configure yet.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts` (the `upcomingExams` query), `packages/core/src/agenda.ts` (could take `windowDays`).
- **Dependencies:** AGD-107.
- **Acceptance:**
  - [x] An exam 3 days away ranks at priority 0, above review.
  - [x] An exam 200 days away stays listed at priority 1.5, below review, and does not read as urgent.
  - [x] The far exam still appears in `openLoops`.
- **Test plan:** `packages/core/tests/agenda.test.ts` covers the rank split at the window boundary; the handler needs no window of its own now that the builder owns it.
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (read, `upcomingExams`), `packages/core/src/agenda.ts` (read, `AGENDA_EXAM_WINDOW_DAYS` and the rank split in `buildAgenda`).
- **Baseline:** [x] Window ranking implemented in `agenda.ts` (`windowDays` input, `AGENDA_EXAM_WINDOW_DAYS` default).
- **Arabic and RTL:** No direction-specific behavior.
