# 20.4 Teacher views, analysis and reports

**Status:** reachable - `packages/core/src/teaching/access.ts` exists and the import graph reaches it; `packages/core/tests/teaching-access-export-report.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Prefix `LMS`, range 5xx. The repo has no teacher role, no class view and no grade export. The analysis ideas that inform these entries are our own idea files, cited per entry, plus the LMS research files which are ideas only. Every teacher surface is scoped to a cohort (LMS-026), so a teacher sees one run of a course, not the whole app.

### LMS-050 Class overview without a public ranking

- **Parent / sub-features:** LMS-050..057 teaching. Children LMS-053 (learner detail), LMS-055 (guardian report).
- **What it does:** A teacher sees the cohort at a glance: how many are behind, on pace and ahead, which assignments are open, and which learners need attention. The view groups people into bands and never sorts them by score in a list anyone can see.
- **Rules and edge cases:**
  - 1. The overview shows four counts: not started, behind, on pace, ahead. Bands are defined by progress against the cohort's own dates, not by comparing learners to each other.
  - 2. There is no ranking column, no sort by grade and no podium. The learner list can be sorted by name or by last activity.
  - 3. Attention is a small list of named learners with a reason: nothing submitted, two weeks idle, or a failing grade on the last two assessments.
  - 4. A teacher sees only their own cohorts. A co-teacher sees the same cohort, with the permissions in LMS-056.
  - 5. The counts are computed on read from the cohort, so two teachers looking at the same cohort see the same numbers.
  - 6. A cohort with fewer than 5 learners (`proposal`) hides the bands and shows only the attention list, because a band of one is a label on a person.
  - 7. A learner can be excluded from the overview at their own request, and the count then says how many are excluded.
  - 8. Nothing from this view is visible to learners. The learner sees their own progress only.
- **Data:** derived from `lesson_progress`, submissions and grades per cohort. No new table.
- **API and events:** `GET /api/cohorts/:id/overview`. Events: none.
- **UI:** cohort dashboard with the four counts, the attention list and the open assignments.
- **Repo placement:** `packages/core/src/teaching/overview.ts` (`new`), page under `apps/web/app/teaching` (`new`), handler under `apps/web/src/server/handlers/teaching` (`new`).
- **Dependencies:** LMS-026, LMS-041, LMS-005.
- **Acceptance:**
  - [ ] No route returns a score-sorted learner list.
  - [ ] A cohort of 4 learners hides the bands and shows the attention list.
  - [ ] The attention list names a reason for each learner.
  - [ ] Learners cannot reach the overview.
- **Test plan:** handler tests for the small-cohort rule and the learner refusal; a route review for sorting; UI test for the excluded count.
- **Sources:** our design. The argument against public ranking is made in `../23-brainstorm-original-ideas/original-idea-14-classroom-operations.md` (OI-Z2, our own idea file).
- **Baseline:** `[ ]` no teacher role and no cohort view.
- **Arabic and RTL:** Counts use locale digits; the attention list uses per-row direction; band names are translated words.

### LMS-051 The marking queue

- **Parent / sub-features:** LMS-050..057, LMS-005.
- **What it does:** A teacher works through submissions in a queue: one submission at a time, with the rubric beside it, a next and previous action, and a running count of what is left. Grading a batch is the same screen repeated, not a table of empty boxes.
- **Rules and edge cases:**
  - 1. The queue holds submissions that need a grade, ordered by the assignment due date and then by submission time.
  - 2. Each item shows the submission, the rubric, the learner's name and the attempt number.
  - 3. Saving a grade moves to the next item and shows a short confirmation with an undo action.
  - 4. A submission already graded by a co-teacher is skipped unless the teacher chose to review it.
  - 5. A grade can be saved as a draft, and drafts are visible only to teachers.
  - 6. The queue count is the number left, not the number total, and it updates as items are graded.
  - 7. A submission that fails to load stays in the queue with an error and does not block the rest.
  - 8. Closing the tab keeps the draft of the item in progress, restored on return.
- **Data:** reads submissions and grades from LMS-004 and LMS-005; no new table.
- **API and events:** `GET /api/cohorts/:id/marking-queue`, `POST /api/submissions/:id/grade`. Events: grade.drafted, grade.saved.
- **UI:** a focused marking screen with the rubric, two navigation actions and the remaining count.
- **Repo placement:** `packages/core/src/teaching/marking-queue.ts` (`new`), page under `apps/web/app/teaching` (`new`).
- **Dependencies:** LMS-004, LMS-005, LMS-026.
- **Acceptance:**
  - [ ] Saving a grade advances to the next item.
  - [ ] A draft survives a closed tab.
  - [ ] The remaining count decreases by one per saved grade.
  - [ ] A failed load does not block the queue.
- **Test plan:** handler tests for the ordering and the skip rule; UI test for the draft restore; manual marking of ten submissions.
- **Sources:** our design; grading workflow ideas are compared with `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed).
- **Baseline:** `[ ]` no marking queue.
- **Arabic and RTL:** The rubric and submission panes swap sides in RTL; the next action stays on the trailing side.

### LMS-052 Question-level analysis for one assessment

- **Parent / sub-features:** LMS-050..057, LMS-006.
- **What it does:** For a quiz, the teacher sees per-question results: how many chose each option, which distractor caught the most people, and which questions nobody got right. The point is to fix a question, not to name a student.
- **Rules and edge cases:**
  - 1. Each question shows the count and share per option, and marks the correct option.
  - 2. A distractor chosen by more than 30 percent of attempts (`proposal`) is flagged as a likely misconception, and the flag says it may also be an ambiguous question.
  - 3. A question answered correctly by fewer than 20 percent (`proposal`) is flagged for review, with the option counts beside it.
  - 4. No student name appears anywhere in this view. It is aggregate only.
  - 5. A question with fewer than 5 attempts (`proposal`) shows counts and no flags, because the sample is too small.
  - 6. The analysis covers one assessment and one cohort. Comparing cohorts is a separate action that says it compares different people.
  - 7. A question edited after attempts exist shows the attempts against the old version and labels them as such.
  - 8. The view offers no action that changes a grade. A fixed question affects future attempts only.
- **Data:** derived from per-question results in submissions and attempts.
- **API and events:** `GET /api/assessments/:id/analysis`. Events: none.
- **UI:** a question list with bars per option and a flag line.
- **Repo placement:** `packages/core/src/teaching/analysis.ts` (`new`), page under `apps/web/app/teaching` (`new`).
- **Dependencies:** LMS-006, LMS-042.
- **Acceptance:**
  - [ ] Option counts sum to the number of attempts.
  - [ ] A 31 percent distractor is flagged and a 29 percent one is not.
  - [ ] A question with 4 attempts shows no flags.
  - [ ] No student name appears in the response.
- **Test plan:** unit tests at both thresholds; handler test for the small sample; UI test for the flagged line.
- **Sources:** our design; quiz behaviour ideas are compared with `../research/moodle-inventory-01-assessment-release.md` (GPL, ideas only, docs only, nothing executed).
- **Baseline:** `[~]` the part the stored attempts can answer is built in `packages/core/src/courses/item-analysis.ts`: attempts per item and the share that did not earn full marks (a part mark counts as not full), with an attempt counted only against the bank version the course pins now and an older-version attempt reported separately rather than mixed in. It feeds the author's unit view (LMS-222). Not built: the count and share per option, the 30 percent distractor flag and the 20 percent review flag (rules 1 to 3), because an attempt row keeps one score per question and not the answers chosen; the `GET /api/assessments/:id/analysis` route; and the analysis page. `[ ]` no analysis view.
- **Arabic and RTL:** Bars mirror; percentages use locale digits; the flag line is a translated sentence with the share inline.

### LMS-053 What a teacher may and may not see about a learner

- **Parent / sub-features:** LMS-050.
- **What it does:** A teacher sees progress, submissions, grades and attendance for their own cohort. They do not see the learner's private notes, journal, cards, study times outside the course or anything from another course.
- **Rules and edge cases:**
  - 1. Visible: lesson progress, project stage progress, submissions, grades, exam attempts for this course, and attendance in this cohort.
  - 2. Not visible: journal entries, personal notes, deck contents, review history outside the course deck, time spent outside course lessons, and any course the teacher does not teach.
  - 3. The learner detail page states in one line what the teacher can see, and the same line appears in the learner's own settings.
  - 4. A teacher can request a share of a specific deck from the learner, and the learner accepts or declines. A request is not access.
  - 5. Course deck review counts are shown as totals, not as individual cards.
  - 6. A teacher cannot see another teacher's cohort, even for the same course.
  - 7. Every teacher view of a learner detail page is logged with actor and time (SOC-506 pattern).
  - 8. A learner who leaves the cohort disappears from the teacher's list and their grades stay in the cohort record as withdrawn.
- **Data:** no new table; the access rules are enforced in the teaching handlers.
- **API and events:** `GET /api/cohorts/:id/learners/:id`. Events: learner.viewed-by-teacher.
- **UI:** learner detail page with the visibility line and the deck request action.
- **Repo placement:** `packages/core/src/teaching/access.ts` (`new`), handler under `apps/web/src/server/handlers/teaching` (`new`).
- **Dependencies:** LMS-026, area 11 permissions, SOC-506.
- **Acceptance:**
  - [ ] A journal entry is absent from the teacher response.
  - [ ] A deck request creates no access until accepted.
  - [ ] A teacher cannot read another teacher's cohort.
  - [ ] Each detail view writes a log row.
- **Test plan:** handler tests asserting absent keys for each excluded surface; a test for the cross-cohort refusal; a log check.
- **Sources:** our design. The minimal guardian report in `../23-brainstorm-original-ideas/original-idea-14-classroom-operations.md` (OI-Z3, our own idea file) argues the same way for a narrow, stated scope.
- **Baseline:** `[ ]` no teacher access model.
- **Arabic and RTL:** The visibility line is a translated sentence; the detail table mirrors.

### LMS-054 Exporting grades and submissions

- **Parent / sub-features:** LMS-050..057, LMS-008.
- **What it does:** A teacher exports the cohort gradebook as a file with one row per learner and one column per graded item, plus a column for the computed total. The file opens in a spreadsheet without a conversion step.
- **Rules and edge cases:**
  - 1. The export is CSV with a header row, UTF-8 with a byte order mark so Arabic names open correctly in common spreadsheets.
  - 2. Columns are learner handle, display name, then one column per graded item in course order, then the computed total and the letter or band if the course has one.
  - 3. A missing grade is an empty cell, never a zero, so an average cannot be inflated by absence.
  - 4. The file name carries the cohort name and the export date, and no personal data beyond the cohort.
  - 5. The export is generated on demand and never stored on a server.
  - 6. The teacher chooses whether to include display names, because a handle-only file is safer to share.
  - 7. A grade changed after export does not update the file. The teacher is told the export is a snapshot.
  - 8. The same export exists for a single learner as a one-row file, for a parent meeting.
- **Data:** read only.
- **API and events:** `GET /api/cohorts/:id/grades.csv?names=`. Events: grades.exported.
- **UI:** export action with the names toggle and a line stating it is a snapshot.
- **Repo placement:** `packages/core/src/teaching/export.ts` (`new`), handler under `apps/web/src/server/handlers/teaching` (`new`).
- **Dependencies:** LMS-008, LMS-026.
- **Acceptance:**
  - [ ] Arabic names open correctly in a spreadsheet.
  - [ ] A missing grade is an empty cell.
  - [ ] The handle-only file contains no display names.
  - [ ] The file states it is a snapshot.
- **Test plan:** open the export in two spreadsheet programs; a unit test on the CSV writer with an Arabic name and an empty grade.
- **Sources:** our design. No vendor export format is adopted.
- **Baseline:** `[ ]` no export.
- **Arabic and RTL:** The CSV is UTF-8 with a BOM; column order is logical order, and the spreadsheet's own RTL setting handles display.

### LMS-055 A minimal guardian report

- **Parent / sub-features:** LMS-050, LMS-053.
- **What it does:** A guardian receives a short report: what was completed, what is overdue, the last grade, and one sentence from the teacher. It contains no comparison to other learners and no predicted grade.
- **Rules and edge cases:**
  - 1. The report covers one period, default two weeks (`proposal`), and states the period at the top.
  - 2. Contents are completion counts, overdue items with dates, the last graded item with its mark, and the teacher's sentence if one was written.
  - 3. There is no ranking, no percentile, no class average and no predicted grade.
  - 4. The teacher's sentence is optional and limited to 300 characters, and it is written by a person, never generated.
  - 5. The guardian receives the report by the channel the learner's account chose, and the learner can see every report that was sent.
  - 6. A report is not sent when the period has no activity at all, and the guardian is told the period was quiet instead of receiving an empty report.
  - 7. The report never includes chat, notes or another learner's name.
  - 8. A guardian can stop reports at any time, and the setting is visible to the learner.
- **Data:** `guardian_reports` (`new`): id, cohortId, learnerId, periodStart, periodEnd, payload JSON, sentAt.
- **API and events:** `POST /api/cohorts/:id/guardian-reports`, `GET /api/me/guardian-reports`. Events: guardian-report.sent.
- **UI:** a report composer for the teacher and a report list for the learner.
- **Repo placement:** `packages/core/src/teaching/guardian-report.ts` (`new`), handler under `apps/web/src/server/handlers/teaching` (`new`).
- **Dependencies:** LMS-053, SOC-407, area 13 notifications.
- **Acceptance:**
  - [ ] No percentile or class average appears in a report.
  - [ ] A quiet period sends a quiet notice, not an empty report.
  - [ ] The learner can read every report sent about them.
  - [ ] The teacher sentence is never generated.
- **Test plan:** handler tests for the quiet period and the learner view; a copy review for ranking language; UI test for the composer.
- **Sources:** our design, following the minimal guardian report idea in `../23-brainstorm-original-ideas/original-idea-14-classroom-operations.md` (OI-Z3, our own idea file).
- **Baseline:** `[ ]` no guardian report.
- **Arabic and RTL:** The report is a translated template with values inline; dates use the guardian's format.

### LMS-056 Co-teachers and the audit trail

- **Parent / sub-features:** LMS-050..057.
- **What it does:** A cohort can have more than one teacher, with the same grading powers and a full record of who changed what. The owner keeps the settings and the enrollment actions.
- **Rules and edge cases:**
  - 1. Roles are owner, co-teacher and assistant. Owner changes settings and enrollment; co-teacher grades and posts; assistant grades drafts only.
  - 2. Every grade save, draft, release and enrollment change writes an audit row with actor, item, before and after.
  - 3. Two teachers grading the same submission see a conflict, and the second save is refused with the first grade shown.
  - 4. A co-teacher can be removed at any time, and their past grades stay attributed to them.
  - 5. The audit trail is readable by the owner and by a senior moderator, and by a co-teacher for their own actions.
  - 6. A co-teacher cannot remove the owner or change the owner's role.
  - 7. Release of grades is owner or co-teacher only, and it is one action for the whole assignment.
  - 8. The audit trail is exportable by the owner in the same JSON shape it is stored.
- **Data:** `cohort_roles` (`new`): cohortId, userId, role; `cohort_audit` (`new`): id, cohortId, actorId, kind, targetId, before JSON, after JSON, at.
- **API and events:** `POST /api/cohorts/:id/roles`, `GET /api/cohorts/:id/audit`. Events: role.assigned, grade.conflict.
- **UI:** a team tab on the cohort with roles and the audit list.
- **Repo placement:** `packages/core/src/teaching/roles.ts` (`new`), handler under `apps/web/src/server/handlers/teaching` (`new`).
- **Dependencies:** LMS-026, LMS-005, SOC-506.
- **Acceptance:**
  - [ ] An assistant cannot release grades.
  - [ ] A second grade save on the same submission is refused with the first shown.
  - [ ] A removed co-teacher's past grades stay attributed.
  - [ ] The owner can export the audit trail.
- **Test plan:** handler tests for each role and the conflict; db test for the audit row on every write path; UI test for the team tab.
- **Sources:** our design, following the co-teacher permission idea in `../23-brainstorm-original-ideas/original-idea-14-classroom-operations.md` (OI-Z4, our own idea file).
- **Baseline:** `[ ]` no roles or audit.
- **Arabic and RTL:** Role names are translated; the audit table mirrors and keeps ids LTR.

### LMS-057 A classroom session that works with no connection

- **Parent / sub-features:** LMS-050..057, area 12.
- **What it does:** A teacher can run a lesson in a room with no network: the class pack is on the device, learners join a local session, answers are collected and grades sync when the connection returns.
- **Rules and edge cases:**
  - 1. The class pack holds the lesson, its questions and the cohort roster, and is downloaded before the session with its size shown.
  - 2. Learners join over the local network using the discovery model in area 26, or by pairing a code shown on the teacher's screen.
  - 3. Answers are stored on the teacher's device and attributed by the roster id, not by a typed name.
  - 4. A learner not on the roster can join as a guest and their answers are stored separately for the teacher to assign later.
  - 5. Sync on reconnect uploads answers and grades in one batch, and a conflict with an already graded answer is shown, never overwritten.
  - 6. The pack expires after 7 days (`proposal`) so an old lesson is not run by mistake.
  - 7. No answer is lost if the teacher's device runs out of power during the session, because each answer is written to storage as it arrives.
  - 8. The session records that it ran offline, so a later report does not pretend the data was live.
- **Data:** `class_sessions` (`new`): id, cohortId, lessonId, startedAt, endedAt, offline boolean; answers stored locally and synced.
- **API and events:** `POST /api/class-sessions/sync`. Events: class-session.started, class-session.synced.
- **UI:** a session screen with a join code, a live answer count and a sync state.
- **Repo placement:** `packages/core/src/teaching/offline-session.ts` (`new`), sync through `packages/db/src/sync.ts` (exists).
- **Dependencies:** LMS-026, area 12, area 26.
- **Acceptance:**
  - [ ] The pack size is shown before download.
  - [ ] An answer written during a session survives a restart.
  - [ ] A conflicting grade is shown, not overwritten.
  - [ ] The session is marked as offline in later reports.
- **Test plan:** run a session with the network disabled, restart the device, then sync; handler test for the conflict path.
- **Sources:** our design, following the offline classroom idea in `../23-brainstorm-original-ideas/original-idea-14-classroom-operations.md` (OI-Z5, our own idea file). Local discovery limits are `unverified` until area 26 reads the platform docs.
- **Baseline:** `[ ]` no offline class session. Sync primitives exist in `packages/db/src/sync.ts`.
- **Arabic and RTL:** The join code is LTR monospace; the session screen mirrors; the sync state is a translated word.
