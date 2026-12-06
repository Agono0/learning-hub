# 19.6 Routines, templates and the weekly review

**Status:** reachable - `apps/web/app/planner/page.tsx` exists and the import graph reaches it; `packages/core/tests/planner-learning.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..146. The weekly report exists in `packages/core/src/weekly.ts` (`computeWeeklyReportMetrics`, `ruleBasedSuggestions`) and the page `apps/web/app/weekly/page.tsx` exists. Template ideas are compared with `../research/obsidian-inventory-13-templates.md` (ideas only) and `../research/notion-inventory-03-templates.md` (ideas only).

### PLN-150 Study routines as a weekly template

- **Parent / sub-features:** area 19 planning. Children PLN-151 (templates), PLN-152 (weekly review).
- **What it does:** A routine is a named weekly pattern of blocks, such as weekday mornings at 7 for 45 minutes. Applying it writes blocks for the chosen weeks, and editing the routine never rewrites blocks already written.
- **Rules and edge cases:**
  - 1. A routine has a name, up to 14 entries of weekday, start, minutes and course, and a colour from the theme palette.
  - 2. Applying a routine asks for a start week and a number of weeks, default 4 (`proposal`), and writes blocks only where no block already exists.
  - 3. A block written from a routine keeps a link to it, so the routine can be identified later, but editing the routine changes nothing already written.
  - 4. Deleting a routine keeps the blocks it wrote and removes the link.
  - 5. Two routines can overlap. Applying the second shows the overlapping days and asks whether to skip or replace them.
  - 6. A routine entry with zero minutes is invalid, and a routine with no entries cannot be saved.
  - 7. Applying a routine that would exceed a day's capacity shows the overflow and still applies, because a routine is an intention and the week view already warns.
  - 8. A routine is per user and syncs, so it is available on a new device.
- **Data:** `routines` (`new`): id, userId, name, colour, entries JSON; `blocks.routineId` (`proposal`). Migration 040 or later.
- **API and events:** `POST /api/routines`, `POST /api/routines/:id/apply`. Events: routine.created, routine.applied.
- **UI:** a routines panel on the planner with apply and edit, and an overlap sheet.
- **Repo placement:** `packages/core/src/planner/routines.ts` (`new`), page `apps/web/app/planner/page.tsx` (exists).
- **Dependencies:** PLN-110, PLN-126, PLN-144.
- **Acceptance:**
  - [ ] Applying writes blocks only where none exist.
  - [ ] Editing a routine changes no existing block.
  - [ ] Deleting a routine keeps its blocks.
  - [ ] An overlap sheet appears for two routines on the same day.
- **Test plan:** unit tests on a fixture week with one existing block; handler tests for apply and delete; UI test for the overlap sheet.
- **Sources:** our design; template mechanics are compared at idea level with `../research/obsidian-inventory-13-templates.md` (official docs, nothing tested).
- **Baseline:** `[ ]` no routine model. The planner builds one weekly template from course minutes only.
- **Arabic and RTL:** Routine names render with `dir=auto`; the week strip mirrors; times use locale digits.

### PLN-151 Task templates for repeated study work

- **Parent / sub-features:** PLN-150.
- **What it does:** A template is a task skeleton with a title pattern, an estimate, a checklist and an optional course. Creating a task from a template fills the fields, and the user edits before saving.
- **Rules and edge cases:**
  - 1. A template holds a title pattern with at most three placeholders (`proposal`), an estimate, a checklist of up to 20 items, and an optional course and tag set.
  - 2. A placeholder is filled from the template form, and an unfilled placeholder blocks saving with the field named.
  - 3. A template never creates a task automatically on a schedule. It is applied by a person, or by a routine that names it (PLN-150).
  - 4. Checklist items from a template become subtasks, not text, so they can be ticked.
  - 5. Editing a template changes no existing task.
  - 6. A template can be exported and imported as a small JSON file, so a study system can be shared without sharing an account.
  - 7. An imported template with an unknown field is refused with the field named, not silently dropped.
  - 8. A template list shows the last used time, so the useful ones rise to the top.
- **Data:** `task_templates` (`new`): id, userId, titlePattern, estimateMs, checklist JSON, courseId, tags, lastUsedAt.
- **API and events:** `POST /api/task-templates`, `POST /api/task-templates/:id/use`, `POST /api/task-templates/import`. Events: template.used, template.imported.
- **UI:** a template picker in the quick add and a template list in settings.
- **Repo placement:** `packages/core/src/planner/templates.ts` (`new`), task creation through `packages/core/src/tasks` (exists).
- **Dependencies:** PLN-104, PLN-150.
- **Acceptance:**
  - [ ] An unfilled placeholder blocks saving and names the field.
  - [ ] Checklist items become subtasks.
  - [ ] Editing a template changes no existing task.
  - [ ] An unknown import field is refused.
- **Test plan:** unit tests for placeholders and import validation; handler test for subtask creation; UI test for the picker.
- **Sources:** our design; template sharing ideas are compared at idea level with `../research/notion-inventory-03-templates.md` (official docs, nothing tested).
- **Baseline:** `[~]` Landed: the model and its rules in `packages/core/src/planner/templates.ts`
  (placeholders, the three-placeholder and twenty-line caps, the fill that names a missing
  placeholder, the export file and its strict reader, the picker order); the `task_templates` table
  (migration 717) and its repo `packages/db/src/repos/task-templates.ts` with the one transactional
  apply; the routes `GET/POST /api/task-templates`, `PATCH/DELETE /api/task-templates/:id`,
  `POST /api/task-templates/:id/use`, `GET /api/task-templates/:id/export` and
  `POST /api/task-templates/import`; the picker sheet `apps/web/src/components/tasks/TaskTemplatePicker.tsx`
  wired into the task add bar, with its lane in English and Arabic. Not done: a separate template
  list in settings (the sheet holds create, edit-by-replace, delete, export and import), the
  `template.used` / `template.imported` webhook events (no event type is registered for them), and
  a course link: the task model has no course column, so a template names a task project and the PR
  says so rather than inventing a column.
- **Arabic and RTL:** Placeholders are plain tokens that survive translation; the picker shows titles with `dir=auto`.

### PLN-152 The weekly review, with numbers it can defend

- **Parent / sub-features:** PLN-150. Children PLN-153 (suggestions).
- **What it does:** Once a week the app shows what was planned, what happened, and three suggestions drawn from the week. Every number is computed from stored rows and the screen says which rows.
- **Rules and edge cases:**
  - 1. The review covers the user's week from CAL-001 and names the first and last day.
  - 2. Figures are planned minutes, done minutes, reviews, cards due against cards done, and sessions. The existing weekly metrics in `packages/core/src/weekly.ts` supply them.
  - 3. A figure with no data shows as not measured, not as zero, so a missing input is visible.
  - 4. The review never shows a grade, a score or a comparison with another person.
  - 5. It runs on read for the chosen week, so a correction changes the numbers.
  - 6. The week is not locked when it ends. A late correction updates the review and the screen notes the change time.
  - 7. The review can be skipped, and skipping is recorded so the app does not ask twice for the same week.
  - 8. A user with fewer than 3 days of activity gets a short form of the review and a line saying the week was short.
- **Data:** existing weekly metrics; `weekly_reviews` (`new`): userId, weekStart, skippedAt, note. Migration 040 or later.
- **API and events:** `GET /api/weekly/review?week=`. Events: review.viewed, review.skipped.
- **UI:** `apps/web/app/weekly/page.tsx` (exists) with the numbers, the sources line and a skip action.
- **Repo placement:** `packages/core/src/weekly.ts` (exists: `computeWeeklyReportMetrics`), handler `apps/web/src/server/handlers/weekly/route.ts` (exists).
- **Dependencies:** PLN-113, CAL-001.
- **Acceptance:**
  - [ ] A missing figure shows as not measured.
  - [ ] A correction changes the review on the next read.
  - [ ] Skipping is recorded once per week.
  - [ ] A 2-day week gets the short form.
- **Test plan:** unit tests with a fixture week missing one input; handler test for skip; UI test for the short form.
- **Sources:** our design; `computeWeeklyReportMetrics` is verified in `packages/core/src/weekly.ts`.
- **Baseline:** `[~]` metrics and a weekly page exist; the review framing, the not-measured state and the skip are `[ ]`.
- **Arabic and RTL:** Numbers use locale digits; the week range uses the user's calendar; the sources line is a translated sentence.

### PLN-153 Suggestions the weekly review may make

- **Parent / sub-features:** PLN-152.
- **What it does:** The review offers up to three suggestions from a fixed rule set, each with the figure that produced it and one action. A suggestion never changes anything on its own.
- **Rules and edge cases:**
  - 1. Rules are: capacity repeatedly exceeded, reviews consistently missed, one course untouched for two weeks, sessions shorter than planned, and a rest day that never happened (`proposal`).
  - 2. Each suggestion names the figure, the rule and one action, and the action is a button that opens the right screen with values filled.
  - 3. At most three suggestions appear, ordered by the size of the gap, not by severity words.
  - 4. A suggestion is never repeated in the next week unless the figure is still out of range, and a dismissed suggestion is not shown again for that week.
  - 5. The rule set is a constant in core (`ruleBasedSuggestions` exists in `packages/core/src/weekly.ts`), and adding a rule is a code change with a test.
  - 6. A suggestion never mentions a streak, a rank or another person.
  - 7. The suggestion text uses the user's own words for their courses and blocks, not internal names.
  - 8. Applying a suggestion is logged locally so the review can show what was accepted, and nothing is uploaded.
- **Data:** local log of accepted suggestions; no table.
- **API and events:** read only from the weekly route. Events: suggestion.accepted.
- **UI:** a suggestion list with the figure line and one action each.
- **Repo placement:** `packages/core/src/weekly.ts` (`ruleBasedSuggestions`, exists), page `apps/web/app/weekly/page.tsx` (exists).
- **Dependencies:** PLN-152, PLN-126.
- **Acceptance:**
  - [ ] A week with capacity overrun produces the capacity suggestion with its figure.
  - [ ] At most three suggestions appear.
  - [ ] A dismissed suggestion does not reappear in the same week.
  - [ ] No suggestion mentions a rank or another person.
- **Test plan:** unit tests per rule with fixtures that trip exactly one rule; UI test for the action; a copy review.
- **Sources:** our design; `ruleBasedSuggestions` is verified in `packages/core/src/weekly.ts`.
- **Baseline:** `[~]` `ruleBasedSuggestions` exists; the figure line, the ordering and the dismissal are `[ ]`.
- **Arabic and RTL:** Suggestion sentences are full translated strings with the figure inline; the action label is a verb, not a noun phrase.

### PLN-154 Monthly and term views

- **Parent / sub-features:** PLN-152.
- **What it does:** A month view and a term view roll the weekly numbers up without inventing new ones. A term is a named span the user sets, such as a semester, and it is used by the pace line in PLN-121.
- **Rules and edge cases:**
  - 1. A month is a calendar month in the user's zone, not four weeks.
  - 2. A term is a name, a start date and an end date, and at most two terms can be active at once (`proposal`).
  - 3. Rollups sum the weekly figures and never average an average, so a short week does not skew a month.
  - 4. A month with a term boundary shows both spans and does not merge them.
  - 5. The term is used by the pace line and by the exam countdown, and changing it asks whether to regenerate plans.
  - 6. A term view shows planned against done for the whole span and the same not-measured state as the weekly review.
  - 7. Terms are per user and sync.
  - 8. Deleting a term keeps the weekly figures and removes the span, and the pace line falls back to the course end date.
- **Data:** `terms` (`new`): id, userId, name, startsOn, endsOn.
- **API and events:** `POST /api/terms`, `GET /api/reports/month?month=`, `GET /api/reports/term?term=`. Events: term.created, term.deleted.
- **UI:** month grid of weekly figures and a term summary card.
- **Repo placement:** `packages/core/src/planner/periods.ts` (`new`), page `apps/web/app/weekly/page.tsx` (exists).
- **Dependencies:** PLN-152, PLN-121, CAL-001.
- **Acceptance:**
  - [ ] A month uses calendar boundaries, not four weeks.
  - [ ] Rollups sum weeks and never average averages.
  - [ ] A month crossing a term boundary shows both spans.
  - [ ] Deleting a term keeps the weekly figures.
- **Test plan:** unit tests with a month that starts mid-week and a term boundary mid-month; UI test for the two spans.
- **Sources:** our design.
- **Baseline:** `[ ]` no month or term view.
- **Arabic and RTL:** The month grid mirrors and starts on the user's first weekday; term names render with `dir=auto`.

### PLN-155 Carrying last week forward without guilt

- **Parent / sub-features:** PLN-152, PLN-135.
- **What it does:** At the start of a week the app offers to carry unfinished items forward, drop them, or leave them. The offer is one card with three actions and no wording about failure.
- **Rules and edge cases:**
  - 1. The card appears once, on the first open of the week after the day boundary, and only when there are unfinished items from last week.
  - 2. Actions are carry to this week, drop, and leave where they are. Carry moves dates; drop archives with the trash model; leave changes nothing.
  - 3. The card names counts per course, not a single total, so the user can choose what to carry.
  - 4. The card never mentions a streak, a target missed or a comparison.
  - 5. Dismissing the card without an action is the same as leave, and it is not asked again that week.
  - 6. Carried items keep their estimate and checklist and lose their old block links.
  - 7. The card is skipped entirely when last week had no plan, because there is nothing to carry.
  - 8. The card's action is logged locally so the review can show how often items are carried, and nothing is uploaded.
- **Data:** uses tasks and blocks; no new table.
- **API and events:** `POST /api/planner/carry-forward`. Events: items.carried, items.dropped.
- **UI:** one card on the planner at the start of the week.
- **Repo placement:** `packages/core/src/planner/carry.ts` (`new`), page `apps/web/app/planner/page.tsx` (exists).
- **Dependencies:** PLN-135, PLN-152, HIS-001.
- **Acceptance:**
  - [ ] The card appears once per week.
  - [ ] Counts are per course.
  - [ ] Dismissing equals leave and is not asked again.
  - [ ] Carried items lose old block links.
- **Test plan:** unit tests on the week boundary; handler tests for the three actions; a copy review for guilt wording.
- **Sources:** our design.
- **Baseline:** `[ ]` no carry-forward.
- **Arabic and RTL:** Counts use the correct Arabic plural category; the card mirrors; actions are translated verbs.

### PLN-156 What the planner learns, and what it refuses to learn

- **Parent / sub-features:** PLN-152, PLN-110.
- **What it does:** The planner may use the user's own history to suggest better estimates and block lengths. It does not learn from other people, does not predict a grade, and every learned value is shown as a suggestion the user accepts.
- **Rules and edge cases:**
  - 1. Learned inputs are the median time a task of a kind actually took, and the share of blocks the user finished inside their length.
  - 2. A learned estimate replaces a default only after the user accepts it, and the accepted value is visible in the task.
  - 3. Learning needs at least 5 completed items of a kind (`proposal`), and below that the default stands with no note.
  - 4. Nothing is learned from another account, from a cohort, or from a league, and no model is trained on shared data.
  - 5. No prediction of a grade or an exam result is ever shown. The exam prep plan shows recall estimates under stated assumptions and is not a prediction of a mark.
  - 6. Learned values can be reset in one action, which returns every default.
  - 7. A learned value is stored locally and syncs as part of settings, with no separate model file.
  - 8. The screen states what is used and what is refused, in two short lines, so the limit is not buried.
- **Data:** `learned_estimates` (`new`): userId, kind, medianMs, sampleCount, acceptedAt.
- **API and events:** `GET /api/planner/learned`, `POST /api/planner/learned/reset`. Events: estimate.accepted, estimates.reset.
- **UI:** a learning panel in planner settings with the two lines and a reset.
- **Repo placement:** `packages/core/src/planner/learning.ts` (`new`).
- **Dependencies:** PLN-104, PLN-113, PLN-122.
- **Acceptance:**
  - [x] A learned estimate needs 5 completed items and does not appear below that.
  - [x] No grade prediction exists anywhere in the planner responses.
  - [x] Reset returns every default in one action.
  - [x] No learned value comes from another account.
- **Test plan:** unit tests at the sample threshold; a response review for prediction fields; handler test for reset.
- **Sources:** our design. The refusal to predict a grade is deliberate and matches the honesty rule used in PLN-122 and SOC-208.
- **Baseline:** [~] The learning rules landed as `packages/core/src/planner/learning.ts`: `learnedEstimates` takes the median of the durations it is handed and drops any kind with fewer than five usable samples; `suggestEstimate` returns the suggestion with the line that says where it came from, and nothing at all below the threshold; `resetLearned` clears every value in one action; `hasPredictionField` refuses a grade, score or pass-chance field by name; `LEARNING_STATEMENT` carries the two lines the panel shows. Tests in `packages/core/tests/planner-learning.test.ts` cover the four acceptance items, the median against an outlier, and ignored zero and negative durations. Not done: the `learned_estimates` table and the two endpoints, which need a migration outside my reserved block, and the settings panel that accepts a suggestion.
- **Arabic and RTL:** The two lines are translated sentences; medians are shown in minutes with locale digits.
