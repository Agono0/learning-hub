# 19. Study planning: recurrence, natural-language dates, deadlines and estimates

**Status:** reachable - `apps/web/app/planner/page.tsx` exists and the import graph reaches it; `apps/web/tests/sp-schedule-page-integration.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/todoist-inventory-01-task-workflow-recurrence.md` (official help, nothing tested, Arabic unknown, plan gates dated). Competitor behavior is cited only to that file. The repo already has a large task module, so most entries here compare and extend instead of starting fresh.

## 19.0 What the repo has today (verified)

- `packages/core/src/tasks/repeat.ts`: `repeatCycleSchema` (d, w, m, y), three re-anchor modes (`scheduled`, `completion`, `postponed`), `nextDueAfter`, `projectOccurrences`, `isOccurrenceOn`, month-end clamping (Jan 31 plus one month is Feb 28), skip dates.
- `short-syntax.ts`: `parseShortSyntax`, `tokenizeShortSyntax`, `suggestAt`, `resolveDateWord`, estimate parsing re-exported from `estimates.ts`.
- `deadlines.ts`: `deadlineUrgency` (none, past, today, soon, later) with `DEADLINE_SOON_DAYS = 3`.
- Also present: `reminders.ts`, `today.ts`, `time-tracking.ts`, `trash.ts`, `undo.ts`, `projects.ts`, `subtasks.ts`, `priority.ts`, `tags.ts`. Tests for each live in `packages/core/tests/tasks-*.test.ts`.
- UI: `apps/web/app/tasks/page.tsx` (plus finish-day, projects, tags), `apps/web/app/planner/page.tsx`, `apps/web/app/schedule/page.tsx`.

### PLN-101 Recurrence base: scheduled versus completion

- **Parent / sub-features:** area 19 planning, recurring tasks. Children: PLN-102 end bounds, PLN-103 undo of a completed occurrence.
- **What it does:** a repeating task can compute its next date from the schedule or from the day the user actually completed it. The user picks one when creating the repeat, and the dialog shows the next three dates as a preview.
- **Rules and edge cases:**
  1. `scheduled` keeps the calendar rhythm even if completed late.
  2. `completion` moves the next date relative to the completion day.
  3. `postponed` anchors from the postpone day (already implemented).
  4. Month-end clamping applies in all modes.
  5. A skip date rolls the occurrence forward to the next non-skipped day.
  6. A recurring task always has a date. A new one starts today unless a start date is given.
  7. Completing an occurrence the same day it is due, twice, does not create two occurrences (idempotent on a day key).
- **Data:** `task_repeat_cfgs` table (`RepeatCfg`: cycle, interval, startDate, endDate, skipDates, reAnchor). No new migration expected, `unknown`: confirm the table in `packages/db/src/schema.ts` before changing.
- **API and events:** task handlers under `apps/web/src/server/handlers/tasks` (`unknown`: list the exact route files). Event: task.occurrence.completed.
- **UI:** repeat dialog (S3-47 per the file header, `unknown`: find the component under `apps/web/src/components`), next-dates preview, empty and invalid states from `validateRepeatCfg`.
- **Repo placement:** `packages/core/src/tasks/repeat.ts`; db repo `packages/db/src/repos/tasks.ts`; tests `packages/core/tests/tasks-repeat.test.ts`.
- **Dependencies:** CAL-001 week start, CAL-004 day boundary, HIS-001 trash, NTF-001.
- **Acceptance:**
  - [x] Three re-anchor modes and month-end clamping exist.
  - [ ] A test per rule 1 to 7 above, including the same-day double completion.
  - [ ] The next-three-dates preview uses `projectOccurrences` and matches what is created.
  - [ ] The week start setting changes weekly rules for a Saturday-start user.
- **Test plan:** unit table tests with fixed day keys; handler test for completion; manual: complete a task late in each mode.
- **Sources:** Todoist recurring dates https://www.todoist.com/help/todoist/features/introduction-to-recurring-dates-YUYVJJAV (the vendor distinguishes a schedule-based and a completion-based rule, official help, not tested). Verified: repo code.
- **Baseline:** [x] engine and modes in `repeat.ts`; [ ] full rule coverage and preview unverified.
- **Arabic and RTL:** repeat labels need Arabic strings with correct plurals (six categories); weekdays follow the chosen week start; day names in Arabic (LAN-001).

### PLN-102 Natural-language dates and repeat phrases in Arabic and English

- **Parent / sub-features:** area 19 planning. Children: PLN-104 durations.
- **What it does:** when the user types a task title, date and repeat words are recognized and highlighted, then removed from the title and turned into fields. It works in English and Arabic.
- **Rules and edge cases:**
  1. Recognized words are tokenized with positions so they can be highlighted and edited.
  2. A date word inside quotes or after an escape character is left as text.
  3. English examples: "tomorrow", "next monday", "every weekday". Arabic examples to support: غدًا، بعد غد، الأحد القادم، كل يوم، كل أسبوع، كل شهر. The list is a proposal and needs a native-speaker review.
  4. Arabic-Indic digits are accepted (`٣` equals `3`).
  5. Ambiguous input offers a suggestion instead of guessing (`suggestAt`).
  6. The task title keeps its original language and direction.
- **Data:** none new. Output fields: date, time, repeat config, estimate, tags.
- **API and events:** pure parse function used by client and server so results match.
- **UI:** Quick Add field with inline highlight, suggestion popup, undo of the parse.
- **Repo placement:** `packages/core/src/tasks/short-syntax.ts` (extend `resolveDateWord` and tokenizer with locale word lists), new `packages/core/src/tasks/short-syntax-ar.ts` (new), tests in `packages/core/tests/tasks-short-syntax.test.ts` plus a new Arabic table test.
- **Dependencies:** ARB-001 normalizer, LAN-006 numerals, CAL-001.
- **Acceptance:**
  - [x] English short syntax parses via `parseShortSyntax`.
  - [ ] At least 40 Arabic phrases pass in a table test, with tashkeel and alef variants folded.
  - [ ] Mixed Arabic and Latin input does not break token positions.
  - [ ] A native speaker reviewed the word list. Until then the list is marked draft.
- **Test plan:** unit tables; UI visual test with a mixed sentence; manual review by an Arabic reader.
- **Sources:** Todoist natural-language dates in `../research/todoist-inventory-01-task-workflow-recurrence.md`. Todoist Arabic support is unknown there, so nothing is claimed about it. The Arabic list is an original proposal.
- **Baseline:** [~] English parser exists in `short-syntax.ts`; Arabic is [ ].
- **Arabic and RTL:** this entry is the Arabic work itself. Caret and highlight positions are tested in RTL (LAN-003).

### PLN-103 Deadlines are separate from scheduled dates

- **Parent / sub-features:** area 19 planning. Related: RMD-011.
- **What it does:** a task can have a scheduled date (when to work on it) and a deadline (when it is due). Lists show urgency from the deadline and never move the scheduled date.
- **Rules and edge cases:**
  1. Urgency levels: none, past, today, soon (within 3 days), later. The 3 days is the current constant and is a proposal to confirm.
  2. A past deadline on a done task shows no urgency.
  3. Sorting by deadline places tasks without one last.
  4. A deadline never fires a notification by itself (RMD-011).
  5. For learning, an exam date can act as a deadline for linked study tasks (see exam-prep entries).
- **Data:** `deadline` field on tasks (exists as `TaskItem.deadline`).
- **API and events:** none new.
- **UI:** deadline chip with urgency color and an icon, never color alone (ACC-003).
- **Repo placement:** `packages/core/src/tasks/deadlines.ts`, test `packages/core/tests/tasks-deadlines.test.ts`, UI in task row component (`unknown`: locate).
- **Dependencies:** CAL-004, RMD-011.
- **Acceptance:**
  - [x] `deadlineUrgency` and `sortByDeadline` exist.
  - [ ] Urgency chip passes the contrast tests in light and dark.
  - [ ] A done task with a past deadline shows no urgency (test).
- **Test plan:** unit; visual contrast; manual.
- **Sources:** Todoist deadlines (plan-gated in that product, per the research file) as a comparison only. Verified: repo code.
- **Baseline:** [x] module and tests exist; UI chip unverified.
- **Arabic and RTL:** chip text and arrows mirror (LAN-004).

### PLN-104 Duration estimates in task titles

- **Parent / sub-features:** PLN-102.
- **What it does:** words like "30m" or "1h30" in a title become an estimate used by the planner and the today view.
- **Rules and edge cases:**
  1. A maximum exists (`ESTIMATE_MAX_MS`). Larger values are rejected with a message.
  2. Estimates feed the workload view and the day planner.
  3. Arabic unit words (دقيقة، ساعة) are a proposal.
- **Data:** estimate in milliseconds on the task.
- **API and events:** none new.
- **UI:** estimate chip and edit field.
- **Repo placement:** `packages/core/src/tasks/estimates.ts` (`parseEstimateMs`), tests `packages/core/tests/tasks-estimates.test.ts`.
- **Dependencies:** PLN-102.
- **Acceptance:**
  - [x] `parseEstimateMs` and `ESTIMATE_MAX_MS` exist.
  - [ ] Arabic unit words parse in a table test.
  - [ ] Over-max input shows an error and keeps the text.
- **Test plan:** unit; manual.
- **Sources:** Todoist durations in the research file (official help, not tested). Verified: repo code.
- **Baseline:** [x] English; [ ] Arabic.
- **Arabic and RTL:** unit words and digits per LAN-006 and ARB-001.
