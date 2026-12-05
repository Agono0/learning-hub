# 18.13 Reading plan integration with study planning

**Status:** reachable - `packages/core/src/reading.ts` exists and the import graph reaches it; `packages/core/tests/reading-extractor.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how a reading source becomes something planned, scheduled and counted in area 19, and how what the user read feeds review. Area 19 owns the planner itself; this file owns only the reading side of the contract and the ids it hands over. Verified anchors: `nextFragment(source, wordsPerDay = 800)` and `resurfaceHighlights` in `packages/core/src/reading.ts`, `buildStudyPlan` with `PlanCourse` and `PlanBlock` in `packages/core/src/study-plan.ts`.

### RPI-001 A reading source becomes a planned item

- **Parent / sub-features:** RPI-000 reading plan. Children RPI-002 daily target, RPI-003 exam pace, RPI-004 readiness, RPI-005 review material, RPI-006 tracked time, RPI-007 catch-up, RPI-008 course reading list.
- **What it does:** Any document, EPUB, PDF or article in the reader can be added to the plan as a reading item, and it then appears in the planner with its page or word count and an estimated duration.
- **Rules and edge cases:**
  1. The add action is on every reader document and asks for a due date only when the document is not already in a plan.
  2. The item carries the document id, the remaining length, and the position the user is at now.
  3. Estimated duration uses a reading speed the user can set, with a default of 200 words per minute (proposal), and the estimate is shown as an estimate.
  4. A PDF without a text layer is measured in pages, not words, and its estimate is per page (proposal: 90 seconds per page).
  5. The item hands area 19 a `PlanBlock` with a kind of reading, so the planner can place it like any other block (PLN-110).
  6. An item already in a plan is not added twice; the action instead opens the plan entry.
  7. Removing the item from the plan never deletes the document or the reading position.
  8. Completing the reading marks the plan item complete with the finished position, not with a binary done flag.
- **Data:** `reading_plan_items` (id, document id, target kind `words` or `pages`, target amount, due date, plan block id), migration `043` (placeholder).
- **API and events:** `POST /api/reading/plan-items`, `DELETE /api/reading/plan-items/:id`; events `reading.plan_item_added`, `reading.plan_item_completed`.
- **UI:** an add to plan action in the reader toolbar with a due date field, and the plan entry shown at the top of the reader while the item is open.
- **Repo placement:** `packages/core/src/reading/plan-item.ts` (new), `apps/web/src/server/handlers/reading/plan-items/route.ts` (new), reader toolbar in `apps/web/src/components/reading/` (extend), tests `packages/core/tests/reading-plan-item.test.ts` (new).
- **Dependencies:** RDG-001, PDF-001, PLN-110, PLN-136.
- **Acceptance:**
  - [ ] Adding a document creates one plan item and one plan block.
  - [ ] A second add opens the existing entry instead of creating a duplicate.
  - [ ] A page based estimate is used when there is no text layer.
  - [ ] Completion records the finished position.
- **Test plan:** unit on the estimate and the duplicate guard, handler test on both target kinds, manual add from the reader and check in the planner.
- **Sources:** `packages/core/src/reading.ts` and `packages/core/src/study-plan.ts` (verified), `research/gap6-notifications-reminders-calendar.md` (verified).
- **Baseline:** `[~]` `nextFragment` can split a source by words per day, but nothing connects a source to the planner.
- **Arabic and RTL:** the estimate is word based, and Arabic word counting uses the same tokenizer as search so the estimate does not double count; durations and dates format per locale.

### RPI-002 Daily reading target from the word budget

- **Parent / sub-features:** RPI-001.
- **What it does:** A reading item with a due date splits into daily portions using the existing `nextFragment` word budget, and each day's portion becomes that day's reading task with its own start and end position.
- **Rules and edge cases:**
  1. The daily budget defaults to the 800 words already used by `nextFragment` and is editable per item.
  2. The split is computed forward from the current position to the due date, so a late start gives larger portions and the user sees that before saving.
  3. A portion never crosses a chapter boundary when the source has chapters, unless one chapter exceeds two daily budgets.
  4. A source shorter than one budget becomes a single portion due on the first available day.
  5. Portions are recomputed when the user reads ahead or falls behind, and the recompute is shown as a change with an undo (PLN-112 pattern).
  6. The last portion of an item may be shorter than the budget and is never padded.
  7. A due date in the past is refused with a message asking for a new date.
  8. Portions inherit the item's due date and are ordered by position, not by page number alone.
- **Data:** `reading_plan_items.daily_words`, `reading_portions` (item id, day, start position, end position, word count), migration `043` (placeholder).
- **API and events:** `POST /api/reading/plan-items/:id/split` with the budget; event `reading.portions_computed`.
- **UI:** a preview of the portions before saving, with the per day word count and a warning when a day exceeds twice the budget.
- **Repo placement:** `packages/core/src/reading/portions.ts` (new, reusing `nextFragment`), tests `packages/core/tests/reading-portions.test.ts` (new).
- **Dependencies:** RPI-001, PLN-130, PLN-135.
- **Acceptance:**
  - [ ] Portions sum to the remaining length with no gap and no overlap.
  - [ ] A portion respects chapter boundaries except for the stated oversize case.
  - [ ] Reading ahead triggers a recompute with an undo.
  - [ ] A past due date is refused.
- **Test plan:** unit on five source shapes including chapters and a source shorter than one budget, manual split and read ahead, check of the recompute undo.
- **Sources:** `packages/core/src/reading.ts` (verified: `nextFragment` with a default of 800 words per day).
- **Baseline:** `[~]` `nextFragment` exists; portioning against a due date does not.
- **Arabic and RTL:** the split is by position, so it is direction neutral; the day labels and counts format per locale.

### RPI-003 Reading pace against an exam date

- **Parent / sub-features:** RPI-001.
- **What it does:** When an exam date exists, the reading items that belong to that exam show a required pace, whether the user is ahead or behind, and the day the current pace stops finishing in time.
- **Rules and edge cases:**
  1. The pace is remaining length divided by remaining days to the exam, recomputed once per day.
  2. The item shows ahead, on pace or behind, with the words or pages needed today to get back on pace.
  3. When the required pace exceeds twice the daily budget, the item says the reading does not fit before the exam and offers to move the due date, drop pages from scope, or extend the budget.
  4. The pace view never changes the plan by itself; every change is a user action.
  5. Exam dates come from area 19 (PLN-120) and are not duplicated here.
  6. A paused item is excluded from the pace and named in the summary so it cannot hide a shortfall.
  7. Days the user marked unavailable are excluded from the remaining days, using the same calendar area 19 uses.
  8. Pace is shown in the reading view and in the planner, with one wording in both.
- **Data:** reads exam date and unavailable days from area 19; `reading_plan_items.pace_state` is computed, not stored.
- **API and events:** `GET /api/reading/plan-items?examId=` returns the pace per item; no event, it is a read model.
- **UI:** a pace strip at the top of the reader for exam items, and a pace column in the planner reading section.
- **Repo placement:** `packages/core/src/reading/pace.ts` (new), `apps/web/src/components/reading/PaceStrip.tsx` (new), tests `packages/core/tests/reading-pace.test.ts` (new).
- **Dependencies:** RPI-002, PLN-120, PLN-121.
- **Acceptance:**
  - [ ] Pace equals remaining length over remaining days.
  - [ ] A pace over twice the budget produces the three stated options.
  - [ ] A paused item is excluded and named.
  - [ ] Unavailable days are excluded from the day count.
- **Test plan:** unit on ahead, on pace, behind and not fitting, manual check against a planner with one unavailable week.
- **Sources:** `research/gap6-notifications-reminders-calendar.md` (verified), our design.
- **Baseline:** `[ ]` no pace view exists.
- **Arabic and RTL:** the state word and the number sit in one line with correct isolation, and the strip mirrors in RTL.

### RPI-004 Finished reading feeds exam readiness

- **Parent / sub-features:** RPI-001.
- **What it does:** Completing reading portions counts toward the coverage area 19 uses for readiness, so reading moves the readiness estimate instead of sitting outside it.
- **Rules and edge cases:**
  1. A completed portion contributes coverage for the topics the document is tagged with, using the topic tags the user set.
  2. An untagged document contributes nothing to readiness and the item says so with a link to tag it.
  3. Coverage from reading is capped below coverage from recall practice, so reading alone never reports readiness as high (proposal: reading counts at most 40 percent of coverage for a topic).
  4. The contribution is removed if the portion is reopened.
  5. Reading coverage is labeled as reading in the readiness breakdown, never mixed silently into practice.
  6. A document used for two topics splits its contribution by the share of its length tagged to each.
  7. Readiness never goes down because of a completed portion; it can go down when a portion is reopened.
  8. The breakdown links to the reading items that produced it.
- **Data:** reads `documents.topic_tags`; writes `coverage_events` (topic id, source `reading`, weight, item id), migration `043` (placeholder).
- **API and events:** emitted on completion; event `reading.coverage_contributed`.
- **UI:** the readiness breakdown in area 19 shows a reading row with its share and a link back to the items.
- **Repo placement:** `packages/core/src/reading/coverage.ts` (new), tests `packages/core/tests/reading-coverage.test.ts` (new).
- **Dependencies:** RPI-001, PLN-122, PLN-121.
- **Acceptance:**
  - [ ] A tagged document contributes coverage for its topics.
  - [ ] An untagged document contributes nothing and says so.
  - [ ] The cap is applied and the reading share is labeled.
  - [ ] Reopening a portion removes its contribution.
- **Test plan:** unit on the cap, the split and the reopen case, manual check of the breakdown against two documents.
- **Sources:** our design; readiness thresholds belong to area 19 and are not restated here.
- **Baseline:** `[ ]` reading does not feed readiness.
- **Arabic and RTL:** topic tags match exactly regardless of script; the breakdown follows interface direction.

### RPI-005 Highlights and annotations become review material

- **Parent / sub-features:** RPI-001.
- **What it does:** Highlights the user kept become review material through the existing highlight resurfacing, and a reading item can say how many review prompts it has produced.
- **Rules and edge cases:**
  1. Only highlights in the kept state (triage state 1) become review material; new and discarded ones do not.
  2. Resurfacing uses `resurfaceHighlights` and `resurfaceSeen` unchanged, so the schedule stays in one place.
  3. A highlight from a reading item scheduled for an exam is reviewed before the exam date when the schedule allows it, and never after it.
  4. `extractHighlightCandidates` proposes highlights after a portion is finished, at most ten per portion, and nothing is saved without the user's accept.
  5. A cloze prompt built from a highlight by `sourceToClozePrompt` is labeled with its document and page so the answer can be checked in context.
  6. A highlight whose document was removed keeps its prompt but shows the source as missing.
  7. The reading item shows the count of review prompts it produced and a link to them.
  8. Review answers never edit the highlight text.
- **Data:** reads highlight rows and their triage state; `reading_plan_items.review_prompt_count` computed.
- **API and events:** `POST /api/reading/items/:id/highlight-candidates`; events `reading.highlight_kept`, `review.prompt_created`.
- **UI:** a highlight suggestion sheet after a finished portion with accept and discard per item, and a review count in the reading item.
- **Repo placement:** `packages/core/src/reading/review-bridge.ts` (new, calling the existing functions), tests `packages/core/tests/reading-review-bridge.test.ts` (new).
- **Dependencies:** ANN-001, ANN-004, RPI-001, PLN-136.
- **Acceptance:**
  - [ ] Only kept highlights become prompts.
  - [ ] Suggestions are never saved without accept.
  - [ ] An exam item's prompts are scheduled before the exam date.
  - [ ] A missing document keeps the prompt and marks the source.
- **Test plan:** unit on triage states and the exam window, manual finish a portion and accept two suggestions.
- **Sources:** `packages/core/src/reading.ts` (verified: `HighlightTriageState`, `resurfaceHighlights`, `resurfaceSeen`, `extractHighlightCandidates`, `sourceToClozePrompt`).
- **Baseline:** `[~]` the resurfacing functions exist, nothing connects them to a reading plan item.
- **Arabic and RTL:** a highlight keeps its own direction; a cloze prompt around an Arabic highlight is built from the highlight text as stored, without reshaping.

### RPI-006 Reading time counts as study time

- **Parent / sub-features:** RPI-001.
- **What it does:** Time spent in the reader on a planned item counts toward the study session and the daily target, using the same session record area 19 already keeps.
- **Rules and edge cases:**
  1. Reading time accrues only while the reader tab is visible and the user has interacted in the last 90 seconds (proposal).
  2. Time counts toward the session of the plan block that contains the portion, and to a generic reading session when the item has no block.
  3. Idle time is not counted and the gap is visible in the session detail as an idle gap.
  4. Switching documents inside one session keeps one session and records the switch.
  5. A session over four hours is split into two records and the split is shown (proposal).
  6. Correcting tracked time uses the same correction action as area 19 (PLN-133), so there is one editor.
  7. Time read outside a planned item is recorded separately and never counted toward the item.
  8. The count is rounded to the nearest minute on display only, and stored in seconds.
- **Data:** `study_sessions` reused with a source column (`reading`, `practice`), `study_sessions.document_id`, migration `043` (placeholder).
- **API and events:** `POST /api/reading/sessions/heartbeat`; events `reading.session_started`, `reading.session_ended`.
- **UI:** a small timer in the reader for a planned item, and the session in the planner with its idle gaps.
- **Repo placement:** `packages/core/src/reading/session-bridge.ts` (new), tests `packages/core/tests/reading-session.test.ts` (new).
- **Dependencies:** RPI-001, PLN-132, PLN-133, PLN-130.
- **Acceptance:**
  - [ ] Idle time over 90 seconds is not counted.
  - [ ] A document switch stays in one session and is recorded.
  - [ ] Correction uses the area 19 editor.
  - [ ] Unplanned reading is recorded separately.
- **Test plan:** unit on the idle rule and the four hour split, manual session with a deliberate idle gap, check of the planner total.
- **Sources:** our design; session records follow `packages/core/src/study-session/` (verified directory).
- **Baseline:** `[ ]` the reader does not record study time.
- **Arabic and RTL:** durations and clock times format per locale; the timer is direction neutral.

### RPI-007 Missed reading days and catch-up

- **Parent / sub-features:** RPI-001.
- **What it does:** When reading days are missed, the user gets one catch-up choice per item with the real cost of each option, instead of a silently growing backlog.
- **Rules and edge cases:**
  1. A missed day is a day whose portion was not finished by the end of the day in the user's timezone.
  2. Catch-up offers three options: spread the shortfall over the remaining days, read it in one block today, or move the due date and say by how much.
  3. Each option shows the resulting daily words and whether it exceeds twice the budget.
  4. The choice is per item and is remembered as a preference for that item's future misses.
  5. Ignoring the prompt leaves the shortfall in the backlog and the planner shows it as behind, not as lost.
  6. A missed day inside a period the user marked unavailable is not a miss.
  7. Catch-up never silently moves an exam dated item past its exam date; that case shows the not fitting message from RPI-003.
  8. Undo restores the previous portions exactly, including the previous due date.
- **Data:** reads portions and completion rows; writes portions and `reading_plan_items.catch_up_preference`.
- **API and events:** `POST /api/reading/plan-items/:id/catch-up` with the option; event `reading.catch_up_applied`.
- **UI:** one prompt per item on the planner day view, never a modal per missed day, with the three options and their costs.
- **Repo placement:** `packages/core/src/reading/catch-up.ts` (new), tests `packages/core/tests/reading-catch-up.test.ts` (new).
- **Dependencies:** RPI-002, RPI-003, PLN-135.
- **Acceptance:**
  - [ ] Each option shows the resulting daily words.
  - [ ] Ignoring keeps the shortfall visible as behind.
  - [ ] An exam item is never moved past its exam date.
  - [ ] Undo restores portions and due date exactly.
- **Test plan:** unit on the three options and the exam guard, manual miss three days and apply each option once.
- **Sources:** our design; the behind state reuses the pace model in RPI-003.
- **Baseline:** `[ ]` no catch-up exists.
- **Arabic and RTL:** the prompt follows interface direction and the day names use the locale calendar settings.

### RPI-008 Course reading list and per source order

- **Parent / sub-features:** RPI-001.
- **What it does:** A course in the planner can hold an ordered reading list, so the user reads sources in the order the course needs rather than in the order they were added.
- **Rules and edge cases:**
  1. A course from area 19 (`PlanCourse`) can hold an ordered list of reading items, each with a required or optional mark.
  2. The order is explicit and reorderable; the default order is the order of adding.
  3. Required items are planned first; optional items fill remaining capacity and are dropped first when capacity is short.
  4. A prerequisite mark on an item means its portions are placed after the prerequisite's last portion.
  5. A cycle in prerequisites is refused with the two items named.
  6. Removing an item from the course leaves its plan blocks unless the user removes them too, and the dialog says which will remain.
  7. The course reading total shows required words or pages separately from optional.
  8. The list is visible from the reader as the position of the current item in the course, for example item three of nine.
- **Data:** `course_reading_lists` (course id, item id, position, requirement, prerequisite item id), migration `043` (placeholder).
- **API and events:** `PUT /api/reading/courses/:id/list` with the ordered list; event `reading.course_list_updated`.
- **UI:** a list editor on the course page with drag handles, requirement toggles and prerequisite pickers.
- **Repo placement:** `packages/core/src/reading/course-list.ts` (new), `apps/web/src/components/reading/CourseReadingList.tsx` (new), tests `packages/core/tests/reading-course-list.test.ts` (new).
- **Dependencies:** RPI-001, PLN-110, PLN-126.
- **Acceptance:**
  - [ ] Order is explicit and survives reload.
  - [ ] Optional items are dropped before required ones when capacity is short.
  - [ ] A prerequisite cycle is refused with both items named.
  - [ ] The reader shows the position in the course.
- **Test plan:** unit on ordering, prerequisites and the cycle case, manual reorder and a capacity short week.
- **Sources:** `packages/core/src/study-plan.ts` (verified: `PlanCourse`, `PlanBlock`, `WeeklyPlan`, `buildStudyPlan`), our design.
- **Baseline:** `[ ]` courses hold blocks, not an ordered reading list.
- **Arabic and RTL:** list order is logical and displayed right to left in RTL; course and item titles show as given.
