# 35-02 Agenda item derivation

**Status:** reachable - `apps/web/src/components/dashboard/DailyLoopWidget.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

How each row is built from the facts the dashboard handler gathers. The builder is `buildAgenda` in `packages/core/src/agenda.ts`.

### AGD-103 Builder contract and shared row guards

- **Parent / sub-features:** Parent: area 35. Children: AGD-104, AGD-116, AGD-117, AGD-118, AGD-119, AGD-120 (one per row kind).
- **What it does:** `buildAgenda(input: AgendaInput): AgendaItem[]` in `packages/core/src/agenda.ts` is a pure function with no imports, no clock and no I/O. The caller gathers seven facts and the builder emits one row per pending commitment and nothing for a satisfied one. Each row has `kind`, `priority`, `title`, optional `detail` and `href`. The kinds are exam, review, lesson, focus, quest and journal. The function is exported from core through `export * from './agenda'` in `packages/core/src/index.ts`, and `FOCUS_TARGET_MINUTES` (25) is exported beside it.
- **Rules and edge cases:**
  1. Absent facts produce no rows. The module comment says all facts are optional in effect: zero, empty and null each mean "nothing pending".
  2. Each guard is a plain comparison, so a negative or `NaN` count produces no row (`dueCount > 0` is false for both). No guard throws.
  3. The input arrays are read, never mutated, so the caller can reuse them for the notification builder in the same request.
  4. Two calls with equal input return equal output, which is what lets the unit tests use `toEqual`.
  5. The output is sorted by `priority` at the end (see AGD-105), so row order does not depend on which guard runs first.
  6. Output rows carry no ids. A client that needs a stable key must build one from `kind` and `href`.
- **Data:** Input type `AgendaInput`: `dueCount`, `exams[]`, `inProgressLessons[]`, `focusMinutesToday`, `focusTargetMinutes`, `quest`, `journalDoneToday`. No table, no migration.
- **API and events:** No route of its own. Served inside `GET /api/dashboard`. No events.
- **UI:** None directly; see AGD-121 for the card that renders the first row.
- **Repo placement:** `packages/core/src/agenda.ts`. Tests: `packages/core/tests/agenda.test.ts`.
- **Dependencies:** AGD-107 for how the caller computes the facts.
- **Acceptance:**
  - [ ] `agenda.ts` has no import statements (check by reading the file or an architecture test).
  - [ ] Calling the builder twice with the same input returns deeply equal arrays, and the input is unchanged.
  - [ ] Input with `dueCount` -3 yields no review row (new test, not in the current suite).
- **Test plan:** Unit tests in `agenda.test.ts`; the first two checks are new.
- **Sources:** `packages/core/src/agenda.ts` (read), `packages/core/tests/agenda.test.ts` (read), `packages/core/src/index.ts` (read, export line).
- **Baseline:** [x] `packages/core/src/agenda.ts` implements the contract; five tests cover empty, order, skips, lesson cap with past exam, and singular card.
- **Arabic and RTL:** Titles are English literals. See AGD-115.

### AGD-104 Quest row title comes from the caller, and the caller passes a placeholder

- **Parent / sub-features:** Parent: AGD-103. Children: none.
- **What it does:** AS-BUILT: the quest row title is `Daily quest: ${input.quest.title}`. The handler builds the quest input as `{ title: 'daily quest', completed: todayQuest.completed }`, so the learner reads "Daily quest: daily quest" instead of the real quest text. The divergence is against the code's own sibling surface: the unit fixture in `agenda.test.ts` and the builder expect a real quest title, and no owned entry is involved. It stays open for reconciliation. The target behavior is that the row names the real quest, for example "Daily quest: Answer 20 cards" as the unit test fixture shows.
- **Rules and edge cases:**
  1. The row must use the label of the first quest item that is not done. If `items` is empty or labels are blank, the row falls back to "Daily quest" with no repeated words. The quest-level `completed` flag stays the gate for showing any row.
  2. A completed quest produces no row. A quest that is null produces no row.
  3. Quest text can be long. The Next up card truncates the title with CSS, but the row still carries the full string for assistive tech.
  4. Quest text can contain user or generated text and is rendered as plain text only, never as markup.
  5. If the day rolls over between the quest lookup and the agenda build, the row can show the previous day's quest for one refresh. Both use the same `today` key within one request, so this only occurs across requests.
- **Data:** Reads the row from `getDailyQuest(today)` in `packages/db/src/repos/quests.ts`. The `quests` table (`packages/db/src/schema.ts`) has `date`, `items` (JSON array of `QuestItem`), `completed` and `xpReward`, and no title column. So the real text must come from `items`, each with `type`, `label`, `target`, `progress` and `done` (`packages/core/src/types.ts`). The proposed row text uses the label of the first item not done, for example "Daily quest: Answer 20 cards".
- **API and events:** `GET /api/dashboard`, field `agenda[]` and the existing `quest` field in the same payload.
- **UI:** Quest row in the agenda; verb "Work on quest" on the Next up button when the quest is first.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts` (the `quest:` argument to `buildAgenda`). Tests: new handler test beside the dashboard handler.
- **Dependencies:** AGD-103.
- **Acceptance:**
  - [ ] With a stored quest whose text is "Answer 20 cards", the agenda row title is "Daily quest: Answer 20 cards".
  - [ ] With a completed quest, no quest row is returned.
- **Test plan:** Handler test with a seeded quest; unit fixture already exists in `agenda.test.ts` for the core side.
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts` (read, the literal `'daily quest'`), `packages/db/src/schema.ts` (read, `quests` table), `packages/core/src/types.ts` (read, `QuestItem`), `packages/core/src/agenda.ts` (read), `packages/core/tests/agenda.test.ts` (read).
- **Baseline:** [x] `route.ts` passes `questAgendaLabel(todayQuest.items)`; `agenda.ts` falls back to "Daily quest"; `agenda.test.ts` covers the label helper and the unlabeled row.
- **Arabic and RTL:** Quest text may be Arabic. Render it with `dir="auto"` so the title aligns by its own first strong character.

### AGD-116 Exam row

- **Parent / sub-features:** Parent: AGD-103. Children: none.
- **What it does:** Each exam with `daysLeft >= 0` becomes a row of kind exam at priority 0, the top of the list. The title is the exam title as stored. The detail is "today" when `daysLeft` is 0 and "in N day(s)" otherwise. The link is `/courses` for every exam. The handler passes at most the two soonest exams, soonest first.
- **Rules and edge cases:**
  1. The title is shown unchanged, with no trimming. An exam with an empty title makes a row with an empty headline, so the exam form must reject empty titles.
  2. The detail is not singularized. One day left reads "in 1 day(s)". Changing the copy is a product decision and stays open.
  3. The link ignores which exam it is. Two exams share one destination, while `openLoops` links to `/courses/exam?id=<courseId>` when a course is set (see AGD-102).
  4. How `daysLeft` is computed, and why "today" never appears through the handler, is covered in AGD-107. This entry does not repeat it.
  5. Which exams qualify, including the missing countdown window, is covered in AGD-108.
  6. Two exams on one date keep database order, so the row order for them is not controlled (see AGD-105).
- **Data:** Reads `examDates` rows: `id`, `title`, `date`, `courseId`. No migration.
- **API and events:** `GET /api/dashboard`, `agenda[]` entries with `kind: 'exam'`. No events.
- **UI:** Icon CalendarClock and verb "Prepare" on the Next up card when the exam is first.
- **Repo placement:** `packages/core/src/agenda.ts` (exam loop), `apps/web/src/server/handlers/dashboard/route.ts` (`upcomingExams`), `apps/web/src/components/dashboard/NextUpCard.tsx`.
- **Dependencies:** AGD-103, AGD-107, AGD-108.
- **Acceptance:**
  - [ ] An exam 5 days away gives title as stored, detail "in 5 day(s)", href `/courses`, priority 0.
  - [ ] An exam at `daysLeft` 0 given directly to the builder gives detail "today".
  - [ ] Past exams give no row.
- **Test plan:** Unit tests (the first and third exist in `agenda.test.ts`); the second is new.
- **Sources:** `packages/core/src/agenda.ts` (read), `packages/core/tests/agenda.test.ts` (read), `apps/web/src/server/handlers/dashboard/route.ts` (read).
- **Baseline:** [x] exam rows in `packages/core/src/agenda.ts`, tested by the order and lesson-cap tests.
- **Arabic and RTL:** Exam titles may be Arabic; use `dir="auto"` on the title element.

### AGD-117 Review row

- **Parent / sub-features:** Parent: AGD-103. Children: none.
- **What it does:** When at least one card is due, one row of kind review at priority 1 reads "Review N due card" for one and "Review N due cards" otherwise. It has no detail line and links to `/review`. The count is the live value of `getDueCardCount({ now })` from the shared stats repo in `@learning-hub/db`, the same count the dashboard payload exposes as `dueCount`.
- **Rules and edge cases:**
  1. The row is the only one whose title is a bare count, so it changes on almost every refresh while the learner studies, and reaches zero and vanishes at the end of a session.
  2. Large counts print in full with no thousands separator, for example "Review 1500 due cards".
  3. The count is a snapshot at request time. A card that comes due a minute later appears on the next poll (see AGD-112), not live.
  4. The row never splits by deck. A per-deck breakdown is not built.
  5. The row is separate from the bell's due notification, which uses different wording, "N cards due" (see AGD-101).
  6. The hero tile builds its own review sentence from `dueCount` and does not read this row (see AGD-106).
- **Data:** Reads the due count only. No stored field.
- **API and events:** `GET /api/dashboard`, field `dueCount` and the review row in `agenda`. No events.
- **UI:** Icon Brain, verb "Review" on the Next up card.
- **Repo placement:** `packages/core/src/agenda.ts`, `apps/web/src/server/handlers/dashboard/route.ts` (`getDueCardCount`), `apps/web/src/components/dashboard/NextUpCard.tsx`.
- **Dependencies:** AGD-103.
- **Acceptance:**
  - [ ] `dueCount` 1 gives "Review 1 due card" and `dueCount` 12 gives "Review 12 due cards".
  - [ ] `dueCount` 0 gives no row.
  - [ ] The row href is `/review` and it has no `detail`.
- **Test plan:** Unit tests; "singularizes one due card" and the order test already cover the first and third checks.
- **Sources:** `packages/core/src/agenda.ts` (read), `packages/core/tests/agenda.test.ts` (read), `apps/web/src/server/handlers/dashboard/route.ts` (read, `getDueCardCount`).
- **Baseline:** [x] `packages/core/src/agenda.ts`, tested in `agenda.test.ts`.
- **Arabic and RTL:** Needs Arabic plural forms and a numeral choice (see AGD-115).

### AGD-118 Lesson rows (open loops)

- **Parent / sub-features:** Parent: AGD-103. Children: none.
- **What it does:** Lessons that were started and not finished become "Continue: <lesson title>" rows at priority 2, with the course title as the detail and a link to `/courses/lesson?id=<lessonId>`. The handler reads `lessonProgress` rows with status in_progress, joins lesson, unit and course, orders by `startedAt` descending and takes 3. The builder keeps the first 2. The module comment gives the reason: unfinished tasks stay in mind, so showing them invites completion.
- **Rules and edge cases:**
  1. Only two rows ever show, even if ten lessons are open. The third fetched row exists only for `openLoops`.
  2. There is no age cutoff. A lesson abandoned months ago ranks by recency but still appears if it is among the two newest.
  3. The inner joins drop a progress row whose lesson, unit or course no longer exists, so a deleted course never leaves a dead link.
  4. Ordering is by start time, not by last touched time, so a lesson revisited today can rank below one started earlier this week if started later. This follows the stored `startedAt` only.
  5. Two lessons from different courses can have the same title. The detail line is what tells them apart.
  6. The lesson title is placed after a fixed English prefix; long titles are truncated by CSS in the card.
- **Data:** Reads `lessonProgress` (`status`, `startedAt`), `lessons`, `units`, `courses` via `@learning-hub/db`.
- **API and events:** `GET /api/dashboard`, `agenda[]` with `kind: 'lesson'`, and `openLoops[]`. No events.
- **UI:** Icon BookOpen, verb "Continue".
- **Repo placement:** `packages/core/src/agenda.ts`, `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/NextUpCard.tsx`.
- **Dependencies:** AGD-103, AGD-102.
- **Acceptance:**
  - [ ] Three in-progress lessons produce two rows, the two most recently started.
  - [ ] Each row detail is its course title and href carries its lesson id.
  - [ ] A progress row whose course was deleted produces no row.
- **Test plan:** The cap is covered in `agenda.test.ts`; add a handler test for the join and the deleted-course case.
- **Sources:** `packages/core/src/agenda.ts` (read), `packages/core/tests/agenda.test.ts` (read), `apps/web/src/server/handlers/dashboard/route.ts` (read).
- **Baseline:** [x] `packages/core/src/agenda.ts` and the query in `route.ts`; handler join untested.
- **Arabic and RTL:** Prefix and title mix; build with isolated spans (see AGD-115).

### AGD-119 Focus row and what counts as focus today

- **Parent / sub-features:** Parent: AGD-103. Children: none.
- **What it does:** One row of kind focus at priority 3 reads "One focus block (25 min)" while today's completed focus minutes are below the target. When some minutes are done the detail reads "N min done today". The link is `/focus`. The target is the constant `FOCUS_TARGET_MINUTES`, 25, which the handler passes as `focusTargetMinutes`. The same constant is imported by `TodayHero.tsx`.
- **Rules and edge cases:**
  1. The target is one global constant. There is no per-user target, so a learner who sets a longer timer still sees a 25 minute goal.
  2. Only sessions with `completed = true` count. A session ended early is not completed, so its minutes are lost to this row.
  3. A session in progress does not count. The row still shows while a session runs, even though `runningFocus` is in the same payload and the Daily Loop widget shows it as running. The two surfaces can disagree for up to the session length.
  4. The sum is rounded to whole minutes before the comparison.
  5. At exactly 25 the row disappears. Above 25 it stays gone.
  6. The day window is UTC (see AGD-107).
- **Data:** Reads `focusSessions` (`actualMinutes`, `startedAt`, `completed`). Alternative sources `runningFocus` are in the payload and unused by the builder.
- **API and events:** `GET /api/dashboard`, `agenda[]`, `focusMinutesToday`, `runningFocus`. No events.
- **UI:** Icon Timer, verb "Start focus". While a session runs, hiding the row is a proposal, not built.
- **Repo placement:** `packages/core/src/agenda.ts` (`FOCUS_TARGET_MINUTES`), `apps/web/src/server/handlers/dashboard/route.ts` (focus sum), `apps/web/src/components/dashboard/DailyLoopWidget.tsx`.
- **Dependencies:** AGD-103, AGD-107.
- **Acceptance:**
  - [ ] 0 minutes gives the row with no detail; 10 minutes gives "10 min done today".
  - [ ] 25 minutes gives no row.
  - [ ] A running, not completed session does not change the row.
- **Test plan:** Unit tests for the first two; handler test for the third.
- **Sources:** `packages/core/src/agenda.ts` (read), `apps/web/src/server/handlers/dashboard/route.ts` (read), `apps/web/src/components/dashboard/TodayHero.tsx` (read, import), `apps/web/src/components/dashboard/DailyLoopWidget.tsx` (read, `runningFocus` use).
- **Baseline:** [x] `packages/core/src/agenda.ts`; running-session mismatch is open.
- **Arabic and RTL:** Number in the detail follows AGD-115.

### AGD-120 Journal row

- **Parent / sub-features:** Parent: AGD-103. Children: none.
- **What it does:** The last row, kind journal at priority 5, reads "Log a small win" and links to `/journal`. It shows until a journal entry exists for today. The handler selects one `journalEntries` row where `date` equals the day key, and passes `journalDoneToday` as true when a row is found.
- **Rules and edge cases:**
  1. Any entry dated today clears the row. The row says small win, but a long reflective entry counts the same.
  2. The check is by the date string, so an entry created for a different date through import or editing does not clear it.
  3. The row sits last by design. It is never the headline unless nothing else is pending.
  4. A learner who never journals sees the row every day with no way to hide it (see AGD-114).
  5. The check runs on every dashboard request as a one-row query with limit 1.
  6. The UTC day window applies (see AGD-107), so a late evening entry in a time zone ahead of UTC counts toward the right day, and one in a zone behind UTC may count toward the next.
- **Data:** Reads `journalEntries.date` and `id`. No migration.
- **API and events:** `GET /api/dashboard`, `agenda[]`. No events.
- **UI:** Icon Compass, verb "Reflect".
- **Repo placement:** `packages/core/src/agenda.ts`, `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/NextUpCard.tsx`.
- **Dependencies:** AGD-103, AGD-107.
- **Acceptance:**
  - [ ] With no entry today the row is last in the list.
  - [ ] With an entry dated today the row is gone.
  - [ ] An entry dated yesterday leaves the row in place.
- **Test plan:** Unit test for `journalDoneToday`; handler test with seeded entries dated today and yesterday.
- **Sources:** `packages/core/src/agenda.ts` (read), `packages/core/tests/agenda.test.ts` (read), `apps/web/src/server/handlers/dashboard/route.ts` (read).
- **Baseline:** [x] `packages/core/src/agenda.ts` and the query in `route.ts`.
- **Arabic and RTL:** Needs an Arabic string (see AGD-115).
