# 36.4 Unfinished lessons and stale work

**Status:** reachable - `apps/web/src/server/handlers/dashboard/route.ts` exists and the import graph reaches it; `packages/core/tests/notifications.test.ts` imports it; not driven in a browser.

Header: derived from `packages/core/src/notifications.ts` and the `inProgress` query in `apps/web/src/server/handlers/dashboard/route.ts` on branch docs/product-spec-1.

### NTI-131 Unfinished lesson items

- **Parent / sub-features:** NTI-101. Children: NTI-132.
- **What it does:** lessons the learner started and did not finish appear in the bell as "Unfinished: <lesson title>" with the line "pick up where you left off". Each links to the lesson. At most two show, the most recently started first.
- **Rules and edge cases:**
  1. The handler selects `lesson_progress` rows with `status = 'in_progress'`, joined through lessons, units and courses, ordered by `startedAt` descending, limit 3. `buildNotifications` then keeps two, so the third fetched row is used only by the agenda and open loops.
  2. The id is `lesson:<lessonId>`, unique per lesson, so the same lesson cannot appear twice.
  3. The href is `/courses/lesson?id=<lessonId>`, a query-string form that works in a static export.
  4. A lesson whose course or unit was deleted drops out through the inner joins and does not leave a dead item.
  5. A lesson started months ago still shows as long as it is among the two newest, and one started yesterday does not outrank a newer one.
  6. The course title is selected but not shown in the bell item; only the lesson title is.
- **Data:** `lesson_progress` (`status`, `startedAt`, `lessonId`), `lessons.title`, `units`, `courses.title`.
- **API and events:** `notifications[]` items with ids `lesson:<id>`.
- **UI:** info row at the bottom of the bell panel; never adds to the badge.
- **Repo placement:** `packages/core/src/notifications.ts`, dashboard handler, test `notifications.test.ts`.
- **Dependencies:** lesson progress schema, NTI-101.
- **Acceptance:**
  - [x] Three open lessons yield two items with ids that start `lesson:`.
  - [ ] A handler test asserts newest-first order across three in-progress rows.
  - [ ] A handler test asserts that a lesson whose course was removed is not listed.
- **Test plan:** unit (existing cap test); handler test with seeded rows; manual: start two lessons and reopen the bell.
- **Sources:** `packages/core/src/notifications.ts`, `packages/core/tests/notifications.test.ts`, `apps/web/src/server/handlers/dashboard/route.ts` (read).
- **Baseline:** [x] shipped; handler-level tests not located.
- **Arabic and RTL:** the "Unfinished:" prefix is concatenated to a user-authored title, which can be Arabic. The mixed string needs bidi isolation around the title.

### NTI-132 Aging of unfinished lessons (gap)

- **Parent / sub-features:** NTI-131. Children: none.
- **What it does:** this entry states what is missing. An unfinished lesson looks the same on day one and on day sixty. The bell has no notion of stale work, so a lesson abandoned long ago keeps its place as long as it is among the two newest, and nothing tells the learner it may be worth closing or dropping.
- **Rules and edge cases:**
  1. Proposal: the item carries an age in days from `startedAt`, shown in the detail line once it passes a threshold. The threshold is a proposal to confirm, not a measured value.
  2. Proposal: the learner can mark a lesson "not now", which hides it without changing its progress status.
  3. A lesson that has gone stale must not be silently completed or reset by the bell.
  4. Age uses the same day key as the rest of the dashboard, so it agrees with streak and exam day counts.
  5. Hidden lessons must reappear if the learner opens them again.
- **Data:** no field exists. A new nullable column or a settings JSON entry for hidden lesson ids would be needed (migration number 040 or later).
- **API and events:** extend the notification item with an optional age field; an action route to hide a lesson item would be new.
- **UI:** a muted age phrase on the row and a hide action; both new.
- **Repo placement:** `packages/core/src/notifications.ts` input gains `startedAt`; handler `inProgress` already selects `startedAt`, so the fact is available.
- **Dependencies:** NTI-131, NTI-142.
- **Acceptance:**
  - [ ] The input type accepts `startedAt` and the item shows an age phrase past the threshold.
  - [ ] Hiding a lesson item removes it and opening the lesson restores it.
  - [ ] Progress status is unchanged by hiding.
- **Test plan:** unit for the threshold edge; handler test for the hide action.
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (selects `startedAt` today, read), `packages/core/src/notifications.ts` (no age field, read).
- **Baseline:** [~] built: `ageInDays` ages a lesson from its `startedAt`, and dismissal goes through the shared dismissed list (`applyDismissed`); no test of the age phrase past the threshold.
- **Arabic and RTL:** age phrases need Arabic plural forms. No direction-specific behavior.
