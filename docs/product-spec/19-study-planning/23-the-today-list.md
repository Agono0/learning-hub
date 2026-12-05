# 19.23 The today list, and why it stays short

**Status:** reachable - `packages/core/src/agenda.ts` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-110..114 (workload), PLN-180..189 (deadlines and slippage) and PLN-240..247 (motivation). Grounded in `packages/core/src/agenda.ts` (`AgendaInput` with `dueCount`, `exams`, `inProgressLessons`, `focusMinutesToday`, `focusTargetMinutes`, `quest` and `journalDoneToday`; `AgendaItem` with the `kind` union of `exam`, `review`, `lesson`, `focus`, `quest` and `journal`, a numeric `priority` and an `href`; `FOCUS_TARGET_MINUTES` of 25; and `buildAgenda`, which is pure and produces one row per real commitment). The module comment states the intent this file turns into rules: exams first, then due cards, then unfinished lessons, then the supporting loop, and nothing that is not actually pending.

### PLN-310 One list, ordered by what is actually due

- **Parent / sub-features:** PLN-110, area 19. Children PLN-311 (order), PLN-313 (what is left out).
- **What it does:** The app shows one list of what the learner could do next, built from facts gathered for that day rather than from a stored plan of the day.
- **Rules and edge cases:**
  - 1. The list is built by `buildAgenda` from an `AgendaInput`, and the module is pure, so the same facts always produce the same list.
  - 2. The facts are gathered at render time from the learner's own records, and no daily list is stored.
  - 3. Each row has a `kind` from the six-value union, a `priority` number and a link, and no row exists without all three.
  - 4. An absent fact produces no row: no exams in the window, no due cards and no unfinished lessons means those rows do not appear.
  - 5. The list never contains a row for something the learner cannot act on, such as a lesson in a course they withdrew from.
  - 6. The list length is bounded by the number of real commitments and not by a cap, and a very busy day is stated as busy rather than truncated silently.
  - 7. A row's detail states the fact in words ("today", "in 3 day(s)"), and the wording is generated rather than typed per row.
  - 8. A test builds a list from an empty input and asserts an empty list, and a test asserts a withdrawn course's lesson produces no row.
- **Data:** none stored; the facts come from existing tables.
- **API and events:** `GET /api/agenda`. Events: none.
- **UI:** the today list on the dashboard.
- **Repo placement:** `packages/core/src/agenda.ts` (exists).
- **Dependencies:** PLN-110.
- **Acceptance:**
  - [ ] The list is built from gathered facts and stored nowhere.
  - [ ] Every row has a kind, a priority and a link.
  - [ ] An absent fact produces no row.
  - [ ] A busy day is stated, not truncated.
- **Test plan:** the empty-input test; a withdrawn-lesson test; a row-shape test.
- **Sources:** `packages/core/src/agenda.ts:10` (`AgendaInput`), `:27` (`AgendaItem`), `:42` (`buildAgenda`).
- **Baseline:** `[x]` the builder exists and is pure.
- **Arabic and RTL:** The list mirrors and the detail wording is generated in the reader's language.

### PLN-311 The order, and why exams come first

- **Parent / sub-features:** PLN-310. Children PLN-312 (the supporting loop).
- **What it does:** The order is stated and stable, so a learner can predict what the list will say tomorrow.
- **Rules and edge cases:**
  - 1. Exams come first (`priority` 0), then due cards (1), then unfinished lessons, then the supporting loop, matching the priorities in `buildAgenda`.
  - 2. Within exams, the soonest deadline is first, and an exam today is stated as today rather than as a countdown of zero.
  - 3. Within due cards, the row is one row for the whole due count, not one row per card.
  - 4. Within unfinished lessons, the most recently touched is first, which is the Zeigarnik order the module comment names.
  - 5. The order does not change with the time of day, so a learner is not shown a different list at 9am and 9pm.
  - 6. A row's priority is a number and not a label, so a test can assert the order rather than the rendering.
  - 7. A day with two exams and due cards shows three rows in that order and no merged summary row.
  - 8. A test builds a list with one exam, due cards and two lessons and asserts the four kinds in order.
- **Data:** none.
- **API and events:** none.
- **UI:** the list.
- **Repo placement:** `packages/core/src/agenda.ts` (exists).
- **Dependencies:** PLN-310.
- **Acceptance:**
  - [ ] The four groups appear in the stated order.
  - [ ] Due cards are one row, not one per card.
  - [ ] The order is stable across the day.
  - [ ] Priorities are numbers a test can assert.
- **Test plan:** the four-kind order test; an exam-today wording test; a stability test at two times of day.
- **Sources:** `packages/core/src/agenda.ts:42` (the priority values).
- **Baseline:** `[x]` the order is implemented.
- **Arabic and RTL:** The order is by priority, not by visual side, so an Arabic list reads top to bottom the same way.

### PLN-312 The supporting loop: focus, quest and a small win

- **Parent / sub-features:** PLN-311, PLN-245.
- **What it does:** The list also carries the three small things that keep a day going, and each appears only when it is genuinely pending.
- **Rules and edge cases:**
  - 1. A focus row appears while `focusMinutesToday` is below `focusTargetMinutes`, and the target is the constant 25 rather than a per-person number in this release.
  - 2. The focus row's detail states the minutes done and the target, both as numbers, and does not praise or scold.
  - 3. A quest row appears only when `quest` is present and not completed, and the quest comes from the daily quests generator, per PLN-244.
  - 4. A journal row appears only when no small win was journaled today, and it disappears once one is, without a congratulation.
  - 5. Once all three are done, the rows are absent rather than shown as completed, so the list ends.
  - 6. None of the three rows carries a streak warning, a guilt line or a countdown.
  - 7. A day where the learner has already exceeded the focus target shows no focus row and no bonus row.
  - 8. A test sets focus below and above the target and asserts the row's presence, and a test asserts no row appears once the journal has an entry.
- **Data:** none.
- **API and events:** none.
- **UI:** the three rows.
- **Repo placement:** `packages/core/src/agenda.ts` (exists).
- **Dependencies:** PLN-311, PLN-245.
- **Acceptance:**
  - [ ] The focus row uses the stated target constant.
  - [ ] The quest row follows the generator.
  - [ ] The journal row disappears once used.
  - [ ] No row carries a warning or a countdown.
- **Test plan:** the focus-threshold test; a journal-done test; a no-warning copy test.
- **Sources:** `packages/core/src/agenda.ts:36` (`FOCUS_TARGET_MINUTES`), PLN-244.
- **Baseline:** `[x]` the rows are implemented; the copy rules are not stated.
- **Arabic and RTL:** The rows mirror and the minutes use the user's numerals.

### PLN-313 What the list leaves out, on purpose

- **Parent / sub-features:** PLN-310, PLN-311.
- **What it does:** The file states what is deliberately absent from the today list, so a learner does not read it as a full account of their work.
- **Rules and edge cases:**
  - 1. It does not list every card, only a due count, and it does not list every lesson, only unfinished ones.
  - 2. It does not include a teacher's marking queue, a group's messages or another person's deadlines, which belong to their own surfaces.
  - 3. It does not include an item the learner cannot start now, such as a lesson locked by a prerequisite, per LMS-023.
  - 4. It does not include a habit that is not due today, and habits keep their own surface, per PLN-243.
  - 5. It does not rank the learner against anyone, and the list has no comparison line.
  - 6. It does not carry a score, a percentage or a prediction about whether the day will be finished.
  - 7. The list states in one line that it shows what is pending now and not everything the learner owns.
  - 8. A test asserts a locked lesson produces no row, and a test asserts no comparison or score field exists on a row.
- **Data:** none.
- **API and events:** none.
- **UI:** the one-line statement under the list.
- **Repo placement:** `packages/core/src/agenda.ts` (exists) plus the dashboard (`new` work).
- **Dependencies:** PLN-310, LMS-023.
- **Acceptance:**
  - [ ] Only pending, startable items appear.
  - [ ] No other person's work appears.
  - [ ] No score or prediction appears.
  - [ ] The one-line statement is shown.
- **Test plan:** the locked-lesson test; a no-score-field test; a statement-presence test.
- **Sources:** `packages/core/src/agenda.ts` (the input shape, which has no such fields), LMS-023.
- **Baseline:** `[~]` the input shape excludes them, which is the finding; the statement does not exist.
- **Arabic and RTL:** The statement is written in both languages and sits under the list.

### PLN-314 A day where the list is long, and the calm handling of it

- **Parent / sub-features:** PLN-313, PLN-111.
- **What it does:** A heavy day is stated plainly and the app offers one way to reduce it, without hiding the load or shaming the learner.
- **Rules and edge cases:**
  - 1. The list shows every real commitment and adds a line stating the count when it exceeds a stated number (`proposal`: 6).
  - 2. The line offers one action, the rebalance from PLN-182, and no other advice.
  - 3. The list does not collapse rows behind a "show more" that hides the real total.
  - 4. A learner who declines the rebalance sees the full list and is not asked again that day.
  - 5. The count line states what is due and not how far behind the learner is.
  - 6. A day with more exams than the stated number shows them all, because an exam is not something to hide.
  - 7. A test builds a list of nine items and asserts the count line and that all nine rows are present.
  - 8. A test declines the rebalance and asserts the prompt does not return on a re-render.
- **Data:** none.
- **API and events:** none.
- **UI:** the count line and the rebalance action.
- **Repo placement:** `packages/core/src/agenda.ts` (exists) plus the dashboard (`new`).
- **Dependencies:** PLN-313, PLN-111.
- **Acceptance:**
  - [ ] The count is stated above the stated number.
  - [ ] One action is offered and no advice.
  - [ ] No row is hidden behind a show-more.
  - [ ] A declined prompt does not return that day.
- **Test plan:** the nine-item test; a decline test; a hidden-row test.
- **Sources:** `packages/core/src/agenda.ts` (`buildAgenda` returns every item), PLN-182.
- **Baseline:** `[ ]` no count line.
- **Arabic and RTL:** The count uses the user's numerals and the line mirrors.

### PLN-315 What a row links to, and what happens when it is gone

- **Parent / sub-features:** PLN-310, PLN-313.
- **What it does:** Every row opens the thing it names, and a row whose target was deleted or closed opens a plain explanation instead of an error.
- **Rules and edge cases:**
  - 1. A row carries an `href` that resolves to the item, and the app checks the item exists before rendering the row.
  - 2. A row whose target no longer exists is dropped at build time rather than rendered as a dead link.
  - 3. A row whose target exists but is no longer actionable, such as a lesson in a retired course, is dropped and the fact is stated on the course page, per LMS-181.
  - 4. A link to a card row opens the review session with that deck's due cards, not a card page that may have moved.
  - 5. A link is a path in the app, never an external address, so a row cannot send a learner off the app.
  - 6. A row never opens a screen that requires a permission the learner has not granted without explaining it first.
  - 7. A test drops a row for a deleted lesson, and a test asserts every `href` in a built list resolves to a known route.
  - 8. A test asserts no `href` begins with a scheme other than the app's own.
- **Data:** none.
- **API and events:** none.
- **UI:** the row link.
- **Repo placement:** `packages/core/src/agenda.ts` (exists).
- **Dependencies:** PLN-310, LMS-181.
- **Acceptance:**
  - [ ] A dead target produces no row.
  - [ ] Card rows open a session, not a card page.
  - [ ] No external link appears.
  - [ ] Every href resolves to a known route.
- **Test plan:** the deleted-lesson test; a route-resolution test; a scheme test.
- **Sources:** `packages/core/src/agenda.ts:27` (the `href` field).
- **Baseline:** `[~]` the field exists; the resolution rule is not stated.
- **Arabic and RTL:** Links carry no text; the row title mirrors.

### PLN-316 The list on a day with no plan at all

- **Parent / sub-features:** PLN-315, PLN-245.
- **What it does:** A learner with nothing pending sees a calm empty state with one honest next step, not a manufactured task.
- **Rules and edge cases:**
  - 1. With no exams, no due cards, no unfinished lessons and the supporting loop done, the list is empty and an empty state is shown.
  - 2. The empty state offers one action drawn from what the learner actually has: start a lesson in an enrolled course, or open the planner.
  - 3. It never invents a task, a streak repair or a "keep your streak" prompt.
  - 4. It does not show a motivational quote unless the learner has turned quotes on, per the quotes setting in the seed data.
  - 5. The empty state states the date and nothing about the learner's performance.
  - 6. A learner with no enrolments at all is offered the catalogue, which is the only honest next step.
  - 7. A test builds an empty list and asserts one action and no streak prompt, and a test with no enrolments asserts the catalogue action.
  - 8. A test asserts the empty state renders in both languages without a truncated action label.
- **Data:** none.
- **API and events:** none.
- **UI:** the empty state.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** PLN-315, PLN-245.
- **Acceptance:**
  - [ ] An empty day shows an empty state.
  - [ ] One honest action is offered.
  - [ ] No invented task or streak prompt appears.
  - [ ] Quotes appear only when enabled.
- **Test plan:** the empty-list test; a no-enrolment test; a both-language render test.
- **Sources:** `packages/core/src/agenda.ts` (the empty input path), `packages/db/src/seed.ts` (the quotes setting).
- **Baseline:** `[ ]` no stated empty state.
- **Arabic and RTL:** The empty state is written in both languages and the action label fits at the largest text size, per PLN-282.

### PLN-317 What the today list is not

- **Parent / sub-features:** PLN-316.
- **What it does:** The file closes with the things the list must not become, so a later change does not quietly turn it into a dashboard of scores.
- **Rules and edge cases:**
  - 1. It is not a plan: it does not create blocks, move anything or write to the planner, and it is built from facts each time.
  - 2. It is not a scoreboard: no completion percentage, no streak figure and no comparison appears on it.
  - 3. It is not a notification: it does not send anything, and it does not know whether it was seen.
  - 4. It is not a summary of the week, and the weekly review keeps its own surface, per PLN-251.
  - 5. It is not personalised by a model, and the order comes from the priority values rather than from a prediction about the learner.
  - 6. It is not a place to sell anything, and no row promotes a paid feature, per the no-paid-services rule for this spec.
  - 7. A test asserts the agenda path performs no write, and a test asserts no percentage or streak field appears in a row.
  - 8. A test asserts the agenda module imports nothing that sends a notification.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/agenda.ts` (exists).
- **Dependencies:** PLN-316, PLN-251.
- **Acceptance:**
  - [ ] No write happens on the agenda path.
  - [ ] No score, streak or comparison appears.
  - [ ] No notification is sent.
  - [ ] No paid promotion appears.
- **Test plan:** the no-write test; a no-score-field test; an import test.
- **Sources:** `packages/core/src/agenda.ts:1` (the module is pure and gathers facts), PLN-251.
- **Baseline:** `[~]` the module is pure, which is the finding; the rest is not stated.
- **Arabic and RTL:** Not applicable to the rules; any copy that states them mirrors.
