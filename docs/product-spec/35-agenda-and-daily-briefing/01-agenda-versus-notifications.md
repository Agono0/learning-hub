# 35-01 Agenda versus notifications

**Status:** reachable - `apps/web/src/components/dashboard/NextUpCard.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

The Today agenda lists what the learner can do next. The notification list names what would be missed. This file fixes the line between the two feeds, as the code draws it today.

### AGD-101 Agenda and notification feeds stay separate

- **Parent / sub-features:** Parent: area 35 (agenda and daily briefing). Children: none. Neighbour: the notification center under `packages/core/src/notification-center/` is owned elsewhere.
- **What it does:** The dashboard payload carries two lists built from the same facts. `agenda` answers "what should I do now" with up to one row per commitment. `notifications` answers "what is at risk of being missed" with a tone per row. A learner with 12 due cards, one exam in 2 days and one open lesson sees all three in both lists, worded differently: the agenda says "Review 12 due cards", the notification says "12 cards due". The agenda never carries a tone and never mentions a streak. The notification list never carries focus, quest or journal rows.
- **Rules and edge cases:**
  1. Agenda row kinds are exactly exam, review, lesson, focus, quest, journal. A new kind needs an entry in the `ICONS` and `VERBS` maps of `NextUpCard.tsx`, or the card throws on render.
  2. Streak-at-risk belongs only to notifications. It must not appear as an agenda row, because a streak is not an action but a consequence.
  3. Focus, quest and journal rows belong only to the agenda. They are never urgent, so they never raise a bell badge.
  4. The two builders are called with the same `daysLeft` values from one helper in the handler, so an exam never shows "in 3 day(s)" in one list and "in 2 day(s)" in the other.
  5. Caps differ today: notifications slice exams and lessons to 2 inside `buildNotifications`; the agenda slices lessons to 2 but never slices exams (the handler query limits them to 2). Changing either cap must not change the other feed.
  6. If one builder throws, the whole `GET /api/dashboard` fails, so neither list is returned. This is accepted until the gap entry on partial payloads is built.
- **Data:** No stored fields. Both feeds are derived per request. Types: `AgendaItem` in `packages/core/src/agenda.ts`, `NotificationItem` in `packages/core/src/notifications.ts`.
- **API and events:** `GET /api/dashboard` returns `agenda: AgendaItem[]` and `notifications: NotificationItem[]` in one payload. No events are emitted.
- **UI:** Agenda surfaces in the Next up card and the hero tile. Notifications surface in the bell. Each has its own empty state.
- **Repo placement:** `packages/core/src/agenda.ts`, `packages/core/src/notifications.ts`, `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/NextUpCard.tsx`. Tests: `packages/core/tests/agenda.test.ts`.
- **Dependencies:** The notification center entries in the owned notification folder (not compared by ID, see manifest). Package `@learning-hub/core`.
- **Acceptance:**
  - [ ] A fixture with 12 due cards, one exam and one open lesson yields agenda kinds exam, review, lesson and notification ids exam:, due, lesson: with no shared row object.
  - [ ] A learner whose streak is at risk and who has nothing else gets zero agenda rows (focus and journal aside) and one streak notification.
  - [ ] No agenda row has a `tone` and no notification has a `kind` of focus, quest or journal.
- **Test plan:** Unit: extend `agenda.test.ts` with a same-input call to both builders and compare kinds. Handler: assert both arrays exist on the payload. Manual: seed a streak of 3 with `lastActiveDate` yesterday and confirm the bell shows it while the card does not.
- **Sources:** `packages/core/src/agenda.ts` (read), `packages/core/src/notifications.ts` (read), `apps/web/src/server/handlers/dashboard/route.ts` (read), `apps/web/src/components/dashboard/NextUpCard.tsx` (read).
- **Baseline:** [x] `packages/core/src/notifications.ts` header comment states the split, and `route.ts` builds both lists.
- **Arabic and RTL:** No direction-specific behavior in the split itself. Row text is covered in AGD-115.

### AGD-102 Overlap rules when one fact feeds both feeds

- **Parent / sub-features:** Parent: AGD-101. Children: none.
- **What it does:** Three facts feed both lists: due cards, upcoming exams and open lessons. This entry says which wording and link each feed uses for the same fact, so the learner never meets two different destinations for one thing. Today the exam row links to `/courses` in both feeds, the due row links to `/review` in both, and the lesson row links to `/courses/lesson?id=<lessonId>` in both. The `openLoops` array in the same payload repeats lessons and exams a third time with a deeper exam link, `/courses/exam?id=<courseId>`.
- **Rules and edge cases:**
  1. The same fact must resolve to the same `href` in agenda and notifications. If one changes, both change in one commit.
  2. The exam link in the agenda and bell is `/courses` while `openLoops` uses the course exam page when `courseId` is not null. This is a known divergence and stays open.
  3. A lesson in progress appears in the agenda only for the two most recent; the handler fetches three for `openLoops`. The third lesson must never appear in agenda or bell.
  4. A learner who has completed all due cards loses the review row and the due notification in the same refresh, never one without the other.
  5. If an exam title is empty, both feeds show an empty title. The handler does not guard this, so the exam entry form must reject empty titles.
- **Data:** None stored.
- **API and events:** `GET /api/dashboard` only.
- **UI:** Next up card, hero tile, bell, open-loops list. No new surface.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts` (one shared link map would live here or in core, new), tests in `packages/core/tests/agenda.test.ts`.
- **Dependencies:** AGD-101.
- **Acceptance:**
  - [ ] For one lesson id 7, agenda and notification hrefs are both `/courses/lesson?id=7`.
  - [ ] For one exam, agenda and notification hrefs are equal.
  - [ ] With three in-progress lessons in the database, exactly two lesson rows appear in each feed.
- **Test plan:** Unit with a shared fixture. Handler test with three seeded `lessonProgress` rows with status in_progress.
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (read, `OpenLoop` and both builder calls), `packages/core/src/notifications.ts` (read), `packages/core/tests/agenda.test.ts` (read, lesson cap test).
- **Baseline:** [x] `AGENDA_HREFS` and `lessonHref` in `packages/core/src/agenda.ts` are shared by `notifications.ts`; `agenda.test.ts` ("sends the same fact to the same place from both lists") pins them. Exam notifications add the course and exam id (NTI-124) by design.
- **Arabic and RTL:** No direction-specific behavior. Links carry no locale prefix in the current code.
