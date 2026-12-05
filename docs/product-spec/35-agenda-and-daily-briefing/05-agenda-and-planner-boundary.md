# 35-05 Agenda and planner boundary

**Status:** reachable - `apps/web/src/server/handlers/calendar/route.ts` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

### AGD-109 The briefing feed does not read planner state

- **Parent / sub-features:** Parent: area 35. Neighbour: the planner, calendar and reminders area (folder 19, owned elsewhere, compared by content in the manifest where readable).
- **What it does:** The agenda is the briefing feed: derived rows for today, no authoring. It does not create, move or reschedule anything. Planner views, study-plan blocks and reminders are a different product surface. Today the code keeps them apart: `buildAgenda` takes seven facts and none is a plan block or a reminder. The calendar feed (`GET /api/calendar.ics`) lists exams, 30 days of study-plan blocks and 7 days of review forecast, and it does not call the agenda builder.
- **Rules and edge cases:**
  1. The agenda must not import `study-plan` or `reminders` from core. It stays a pure function of `AgendaInput`.
  2. If a planner block is later shown in the briefing, it arrives as a new fact in `AgendaInput` and a new `kind`, with its own priority, not as a side channel.
  3. A reminder firing is an event, not a row. The agenda never fires, snoozes or schedules reminders.
  4. A study-plan block for today and a due-card row can point at the same work. The briefing then shows both unless a dedupe rule exists. No such rule is built.
  5. Exams are the one shared fact: the agenda, the bell and the calendar feed all read `examDates`. A change in exam data must show up in all three on the next request.
  6. The `dayKey` helper in `calendar/route.ts` is a local copy (`toISOString().slice(0, 10)`), separate from the one the dashboard handler imports. Both are UTC today, so they agree, but they can drift.
- **Data:** None added. Reads `examDates` in both handlers.
- **API and events:** `GET /api/dashboard` (agenda) versus `GET /api/calendar.ics` (planner feed). No events from either.
- **UI:** Agenda in Today. Planner views live on their own pages.
- **Repo placement:** `packages/core/src/agenda.ts`, `apps/web/src/server/handlers/calendar/route.ts`, `packages/core/src/reminders/index.ts` (not read beyond its entry file), `packages/core/src/study-plan.ts` (not read).
- **Dependencies:** The planner and reminders entries in folder 19 (not enumerable on this branch at time of writing, see manifest).
- **Acceptance:**
  - [ ] `agenda.ts` has no import from `study-plan` or `reminders` (check with the architecture test pattern).
  - [ ] An exam added today appears in the agenda row and in the `.ics` output on the next requests.
  - [ ] No agenda code path writes to a database or schedules a reminder.
- **Test plan:** Architecture-style import test in core; handler test comparing exam titles in both feeds.
- **Sources:** `packages/core/src/agenda.ts` (read), `apps/web/src/server/handlers/calendar/route.ts` (read, header and `dayKey`), `packages/core/src/reminders.ts` (read, entry only), `packages/core/tests/architecture.test.ts` (named, header only).
- **Baseline:** [x] separation holds in `agenda.ts`, which has no imports at all.
- **Arabic and RTL:** No direction-specific behavior at this boundary.
