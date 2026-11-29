# 20.10 Teacher workspace

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-040..107. The course tree is `courses` (`packages/db/src/schema.ts` line 355), `units` (383), `lessons` (about 400), `courseProjectStages` (526), `courseExamAttempts` (551) and `certificates` (569). A teacher workspace does not exist in the repo; the entries state what is missing. The rule across this file is that a teacher sees counts and work to do, not a ranking of learners.

### LMS-110 One screen across the courses a teacher teaches

- **Parent / sub-features:** LMS-050 area. Children LMS-111 (grading queue).
- **What it does:** A teacher opens one screen and sees each course they teach with the work waiting in it: submissions to grade, questions to answer and lessons in review.
- **Rules and edge cases:**
  - 1. The screen lists only courses where the user holds a teacher, publisher or owner role, checked on the server.
  - 2. Each row shows the course, the count of ungraded submissions, unanswered questions and lessons in review, and the last time the teacher opened it.
  - 3. Counts are computed on read from the same tables the course pages use, so a count cannot disagree with the page it opens.
  - 4. A course with nothing waiting is shown with zeros, not hidden, so the teacher knows it was checked.
  - 5. The rows are ordered by the oldest waiting item across the counts, so the most overdue course is first.
  - 6. The screen shows no learner names and no learner ranking.
  - 7. The screen is cached for at most 60 seconds (`proposal`) and the cache key includes the user.
  - 8. A teacher with no courses sees one line saying so and a link to courses they can request to teach.
- **Data:** none new.
- **API and events:** `GET /api/teacher/overview`. Events: none.
- **UI:** `apps/web/app/teach/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/teacher/overview.ts` (`new`).
- **Dependencies:** LMS-050, LMS-067, LMS-105.
- **Acceptance:**
  - [ ] Only courses with a teacher role appear, checked on the server.
  - [ ] Each count comes from the same query as its page.
  - [ ] A course with nothing waiting shows zeros.
  - [ ] No learner ranking appears.
- **Test plan:** a scope test across two teachers; a test that a count equals the page's list length; a cache key test.
- **Sources:** our design; the role rule restates LMS-067.
- **Baseline:** `[ ]` no teacher overview exists.
- **Arabic and RTL:** The screen reads right to left; counts use locale digits; course names keep direction.

### LMS-111 The grading queue

- **Parent / sub-features:** LMS-110, LMS-095. Children LMS-112 (learner list).
- **What it does:** A teacher grades from one queue, oldest first, with the rubric beside the submission, and the queue shrinks as work is released.
- **Rules and edge cases:**
  - 1. The queue lists ungraded submissions across the teacher's courses, oldest first, with the assignment and the submitted time.
  - 2. Opening an item shows the submission, the rubric and the previous version if any, on one screen with no navigation away.
  - 3. Releasing feedback removes the item from the queue in the same request, so a graded item cannot linger.
  - 4. A submission flagged late (LMS-094) shows the late mark and the deduction before grading, so the teacher does not have to remember the policy.
  - 5. The queue is capped at 100 rows with a count of the rest, and the cap is stated.
  - 6. A teacher can claim an item so two teachers do not grade the same submission, and the claim expires after 2 hours (`proposal`).
  - 7. Grading from the queue writes the same records as grading from the submission page, with no separate path.
  - 8. The queue never orders by learner, and no learner is shown as ahead or behind another.
- **Data:** `grading_claims` (`new`): submission_version_id, teacher_id, claimed_at, expires_at.
- **API and events:** `GET /api/teacher/grading-queue`, `POST /api/teacher/claims`. Events: none.
- **UI:** queue page and the grading panel.
- **Repo placement:** `packages/core/src/teacher/grading-queue.ts` (`new`).
- **Dependencies:** LMS-110, LMS-095, LMS-094.
- **Acceptance:**
  - [ ] Releasing feedback removes the item in the same request.
  - [ ] The late mark and deduction are shown before grading.
  - [ ] A claim expires after 2 hours.
  - [ ] Grading from the queue writes the same records as the submission page.
- **Test plan:** unit tests for the queue order and the claim expiry with a fake clock; a test that both grading paths write identical rows; a test at the cap.
- **Sources:** our design; the late policy restates LMS-094.
- **Baseline:** `[ ]` no queue exists.
- **Arabic and RTL:** The queue reads right to left; the rubric panel sits on the trailing side in RTL; times use locale digits.

### LMS-112 A learner list that is not a leaderboard

- **Parent / sub-features:** LMS-111, LMS-057. Children LMS-113.
- **What it does:** A teacher can see the learners in a course with their progress, ordered by name or by last activity, and never by score.
- **Rules and edge cases:**
  - 1. The list shows display name, enrolment state, lessons completed, last activity and ungraded submissions.
  - 2. Sorting is by name or by last activity, and a score sort is not offered.
  - 3. A learner can be filtered by enrolment state and by whether they have ungraded work.
  - 4. The list shows no grade average, no rank and no comparison column.
  - 5. Opening a learner shows their submissions and progress for this course only, and never their other courses.
  - 6. A learner who left the course appears with the left state for 90 days, matching LMS-083, and then drops off.
  - 7. The list is capped at 200 rows with a count of the rest, and a course larger than that is stated as capped rather than shown partially without a note.
  - 8. Exporting the list follows the gradebook export rules in LMS-097, with the same columns and escaping.
- **Data:** none new.
- **API and events:** `GET /api/teacher/courses/:id/learners`. Events: none.
- **UI:** learner list page.
- **Repo placement:** `packages/core/src/teacher/learners.ts` (`new`).
- **Dependencies:** LMS-057, LMS-083, LMS-097.
- **Acceptance:**
  - [ ] No score sort or rank column exists.
  - [ ] A learner view shows this course only.
  - [ ] A left learner drops off after 90 days.
  - [ ] The row cap is stated.
- **Test plan:** a sort test asserting only the two allowed orders; a test that another course's rows are absent; a fake clock test for the 90 day drop.
- **Sources:** our design; the no ranking rule restates the owner's preference and LMS-057.
- **Baseline:** `[ ]` no learner list exists.
- **Arabic and RTL:** The list reads right to left; names keep direction; counts and dates use locale digits.

### LMS-113 Who may see a learner's work in a course

- **Parent / sub-features:** LMS-112, SOC-603. Children LMS-114.
- **What it does:** A teacher sees the work submitted to their own course and nothing else, and the boundary is enforced on the server for every teacher read.
- **Rules and edge cases:**
  - 1. A teacher sees submissions, grades, progress and discussion in the courses where they hold a role.
  - 2. A teacher never sees a learner's other courses, personal decks, notes, planner or study sessions.
  - 3. A co-teacher sees the same as the teacher, and a reviewer sees only lesson content and no learner work (LMS-067).
  - 4. A publisher sees the same learner work as a teacher in that course, because publishing decisions need it.
  - 5. Every teacher read goes through one predicate that takes the course and the actor, and the predicate is tested against every role.
  - 6. A learner can see which teachers have a role in their course, so the boundary is not secret.
  - 7. A support view under a grant (REL-508) does not add learner work to a teacher's view; the two paths are separate.
  - 8. A teacher who loses their role loses access on the next request, with no cached window.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the boundary is stated on the learner list.
- **Repo placement:** `packages/core/src/teacher/access.ts` (`new`, one predicate).
- **Dependencies:** LMS-067, SOC-603, REL-508.
- **Acceptance:**
  - [ ] Every teacher read uses the one predicate, enforced by a test that no route bypasses it.
  - [ ] A teacher cannot reach another course's learner work.
  - [ ] A reviewer sees no learner work.
  - [ ] A role loss takes effect on the next request.
- **Test plan:** a route table test that every teacher endpoint calls the predicate; a matrix test of role against resource; a test that a revoked role fails immediately.
- **Sources:** our design; the role rules restate LMS-067 and the grant separation restates REL-508.
- **Baseline:** `[ ]` no teacher access rule exists.
- **Arabic and RTL:** The boundary statement reads right to left; role names are translated.

### LMS-114 Teacher notifications that do not flood

- **Parent / sub-features:** LMS-113, SOC-808. Children LMS-115.
- **What it does:** A teacher is told about new submissions and unanswered questions in a digest by default, not one notice per event, and can change that per course.
- **Rules and edge cases:**
  - 1. The default for a teacher is a daily digest at a chosen hour, and individual notices are off by default.
  - 2. The digest states the counts of new submissions, questions and lessons in review, and links each count to its queue.
  - 3. A teacher can turn on individual notices per course, and the screen says how many notices that would have been last week.
  - 4. A notice for a submission carries the assignment name and no learner text.
  - 5. Quiet hours hold the digest and deliver it after, with its original content.
  - 6. A course with nothing waiting sends no digest, matching SOC-806.
  - 7. The settings sit on the same notification settings screen as the other categories (SOC-808).
  - 8. A teacher's own role change or removal is always sent as an individual notice and is never batched, because it changes what they can do.
- **Data:** `teacher_digest_settings` (`new`): user_id, course_id, enabled, hour, individual_notices.
- **API and events:** `PATCH /api/notifications/teacher`. Events: `teacher.digest_sent` (`new`).
- **UI:** digest settings row and the digest itself.
- **Repo placement:** `packages/core/src/teacher/notices.ts` (`new`), job in `apps/worker/src/teacher-digest.ts` (`new`).
- **Dependencies:** LMS-110, SOC-806, SOC-808, PLN-142.
- **Acceptance:**
  - [ ] The default is a daily digest with individual notices off.
  - [ ] The digest carries counts and links, and no learner text.
  - [ ] Turning on individual notices states last week's count first.
  - [ ] A role change is always an individual notice.
- **Test plan:** unit tests for the digest content and the last week count; a test that an empty course sends nothing; a test that a role change bypasses the digest.
- **Sources:** our design; the digest shape restates SOC-806 and the settings rule restates SOC-808.
- **Baseline:** `[ ]` no teacher notices exist.
- **Arabic and RTL:** The digest is translated; counts use locale digits; links are labelled in words.

### LMS-115 Grading load, shown honestly

- **Parent / sub-features:** LMS-114, LMS-057. Children LMS-116.
- **What it does:** A teacher sees how much grading is waiting and roughly how long it takes at their own pace, and the estimate says it is an estimate.
- **Rules and edge cases:**
  - 1. The screen shows the count of ungraded submissions and the median time the teacher spent per submission over the last 30 days.
  - 2. The estimate is the count times the median, shown as a range of plus or minus 50 percent, and labelled as an estimate.
  - 3. With fewer than 10 graded submissions in the window, no estimate is shown and the screen says the sample is small.
  - 4. The figure is per teacher, never compared across teachers and never shown to a course owner as a performance measure.
  - 5. The estimate never creates a deadline or a reminder by itself.
  - 6. The median is computed on read from the grading records, so it cannot be stale.
  - 7. A submission that took over an hour is excluded from the median and the count of exclusions is shown, because one long break should not distort it.
  - 8. The screen states that the estimate is about the teacher's own past pace and not a promise to learners.
- **Data:** none new.
- **API and events:** `GET /api/teacher/load`. Events: none.
- **UI:** load card on the teacher overview.
- **Repo placement:** `packages/core/src/teacher/load.ts` (`new`).
- **Dependencies:** LMS-111, LMS-057, REL-101.
- **Acceptance:**
  - [ ] No estimate appears under 10 graded submissions.
  - [ ] The range is shown and labelled as an estimate.
  - [ ] Outliers over an hour are excluded with a count.
  - [ ] The figure is never compared across teachers.
- **Test plan:** unit tests at 5 and 40 graded submissions; a test that an outlier is excluded; a test that no cross teacher comparison field exists.
- **Sources:** our design; the honest estimate rule restates PLN-187 and LMS-057.
- **Baseline:** `[ ]` no load figure exists.
- **Arabic and RTL:** The card reads right to left; durations are shown in hours and minutes, not decimals.

### LMS-116 A learner who may need help, without a prediction

- **Parent / sub-features:** LMS-115, PLN-163. Children LMS-117.
- **What it does:** A teacher can see which learners have stopped working or have not started, stated as facts, with no predicted grade and no risk score.
- **Rules and edge cases:**
  - 1. The list shows learners with no activity for 14 days (`proposal`) and learners enrolled but with zero lessons started.
  - 2. Each row shows the last activity date and the lessons completed, and nothing else.
  - 3. There is no risk score, no predicted grade and no ranking; the list is ordered by last activity.
  - 4. The teacher can send one message to a learner from the row, and the message is a normal in app message with no template that claims to know why they stopped.
  - 5. A learner who has turned off teacher messages is shown as unreachable rather than silently skipped.
  - 6. The list is per course and never crosses courses.
  - 7. The list states in one line that these are activity facts and not a judgement about the learner.
  - 8. A learner who returns drops off the list on the next read, and nothing is recorded about them having been on it.
- **Data:** none new.
- **API and events:** `GET /api/teacher/courses/:id/inactive`. Events: none.
- **UI:** inactive panel on the learner list.
- **Repo placement:** `packages/core/src/teacher/inactive.ts` (`new`).
- **Dependencies:** LMS-112, PLN-163, SOC-807.
- **Acceptance:**
  - [ ] The list uses the 14 day and zero start rules and no score.
  - [ ] No predicted grade or risk score exists anywhere on it.
  - [ ] An unreachable learner is shown as unreachable.
  - [ ] A returning learner drops off with no record of having been listed.
- **Test plan:** fake clock tests for the 14 day rule; a payload test asserting no score fields; a test that a returning learner is absent on the next read.
- **Sources:** our design; the no prediction rule restates PLN-163 and the messaging rule restates SOC-807.
- **Baseline:** `[ ]` no inactive list exists.
- **Arabic and RTL:** The panel reads right to left; dates use locale digits; the statement line is translated.

### LMS-117 A teacher's own data, and leaving a course

- **Parent / sub-features:** LMS-116, REL-604. Children none.
- **What it does:** A teacher who stops teaching a course keeps nothing of the learners' work, and the app states what happens to grades they gave.
- **Rules and edge cases:**
  - 1. When a teacher's role ends, their access ends on the next request, matching LMS-113.
  - 2. Grades and feedback they gave stay with the submissions and are attributed to them by name, because a learner may need to know who graded.
  - 3. A teacher's own notes on a submission, if any, are kept with the submission and are readable by the remaining teachers.
  - 4. The teacher's account export includes nothing of the learners' work, because it is not their content.
  - 5. A teacher who deletes their account leaves grades attributed to a removed teacher label, and the learner sees that label rather than a blank.
  - 6. A course owner cannot remove the last publisher while grading is in progress without a confirm that says grading will pause.
  - 7. Every role end is recorded with the actor and the time, and the teacher is told in app.
  - 8. A teacher's private messages with learners are kept for both parties and are not deleted by the role ending.
- **Data:** none new.
- **API and events:** none new.
- **UI:** role end confirm and the removed teacher label.
- **Repo placement:** `packages/core/src/teacher/offboarding.ts` (`new`).
- **Dependencies:** LMS-113, LMS-067, REL-604, REL-606.
- **Acceptance:**
  - [ ] Access ends on the next request after a role ends.
  - [ ] Grades stay and are attributed by name, or by a removed teacher label.
  - [ ] The account export carries no learner work.
  - [ ] Removing the last publisher warns that grading pauses.
- **Test plan:** a test that a role end fails the next read; a test that grades survive; a test that the export contains no learner rows; a test for the last publisher confirm.
- **Sources:** our design; the export and deletion rules restate REL-606 and REL-604.
- **Baseline:** `[ ]` no offboarding rules exist.
- **Arabic and RTL:** The confirm reads right to left; the removed teacher label is translated; names keep direction.
