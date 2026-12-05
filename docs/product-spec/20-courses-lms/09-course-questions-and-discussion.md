# 20.9 Course questions and discussion

**Status:** reachable - `packages/core/src/discussion/answers.ts` exists and the import graph reaches it; `packages/core/tests/discussion-answers.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-020..097 and SOC-501..506. The course tree is `courses` (`packages/db/src/schema.ts` line 355), `units` (383) and `lessons` (about 400). A course discussion does not exist in the repo; the entries below state what is missing. The design rule is that a course question is answered by the people in that course, and the app's job is to make the answer findable, not to score the asker.

### LMS-100 Asking a question on a lesson

- **Parent / sub-features:** LMS-020 area, LMS-060. Children LMS-101 (answers).
- **What it does:** A learner can ask a question attached to a lesson, and the question shows the lesson and the exact place in it, so an answer is not a guess about context.
- **Rules and edge cases:**
  - 1. A question is attached to a lesson and optionally to a block within it, and the lesson is always shown with the question.
  - 2. The question text is capped at 1000 characters (`proposal`) and passes the safety filter used elsewhere in the app.
  - 3. A learner can ask only in a course they are enrolled in (LMS-083), and the check runs on the server.
  - 4. A question is visible to the course's teachers and enrolled learners, and to nobody else.
  - 5. A learner can ask anonymously to other learners, and the teacher still sees who asked, and the composer says that in one line.
  - 6. A duplicate check runs against open questions on the same lesson and offers similar ones before the learner posts.
  - 7. A question can be edited for 15 minutes after posting (`proposal`), and after that only a teacher can edit it, with the edit marked.
  - 8. A question can be deleted by its author and leaves no content, only a line saying it was removed by the author.
- **Data:** `course_questions` (`new`): id, course_id, lesson_id, block_id, author_id, body, anonymous, created_at, edited_at, removed_at.
- **API and events:** `POST /api/courses/:id/questions`. Events: `question.asked` (`new`).
- **UI:** questions panel on the lesson page.
- **Repo placement:** `packages/core/src/discussion/questions.ts` (`new`).
- **Dependencies:** LMS-020, LMS-083, SOC-501.
- **Acceptance:**
  - [ ] A question always shows its lesson and block.
  - [ ] Only enrolled learners and the course's teachers can read it.
  - [ ] Anonymous to learners still shows the asker to the teacher, stated in the composer.
  - [ ] A removed question leaves a line and no content.
- **Test plan:** unit tests for the caps and the edit window; an access test across enrolled, unenrolled and teacher; a test that the anonymous payload hides the author from a learner and not from a teacher.
- **Sources:** our design; the safety filter is the one in `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no discussion exists.
- **Arabic and RTL:** The panel reads right to left; question text follows its own direction; the lesson and block labels are translated.

### LMS-101 Answers, accepted answers and what counts

- **Parent / sub-features:** LMS-100. Children LMS-102 (search).
- **What it does:** Anyone in the course can answer, the asker or a teacher can mark one answer as the accepted one, and the mark is the only ranking the app uses.
- **Rules and edge cases:**
  - 1. An answer is capped at 2000 characters and passes the safety filter.
  - 2. The asker can accept one answer, and a teacher can accept or change it; the accepted answer is shown first with a label.
  - 3. Accepting an answer does not change any score, streak, badge or league figure.
  - 4. Answers are ordered by accepted first, then by teacher answers, then by time, and never by a vote count, because there are no votes in the first version.
  - 5. A teacher answer is labelled as such, and the label is applied by the server from the role, not by the client.
  - 6. An answer can be edited for 15 minutes and afterwards only by a teacher, with the edit marked.
  - 7. A question with an accepted answer stays open for more answers, and the accepted mark is one per question.
  - 8. A question with no answer after 7 days (`proposal`) is shown to teachers as unanswered and is listed in their queue.
- **Data:** `course_answers` (`new`): id, question_id, author_id, body, accepted, teacher_answer, created_at, edited_at.
- **API and events:** `POST /api/questions/:id/answers`, `POST /api/questions/:id/accept/:answerId`. Events: `answer.posted`, `answer.accepted` (`new`).
- **UI:** answer list under the question.
- **Repo placement:** `packages/core/src/discussion/answers.ts` (`new`).
- **Dependencies:** LMS-100, LMS-067, SOC-501.
- **Acceptance:**
  - [ ] Exactly one accepted answer per question.
  - [ ] The teacher label comes from the server role.
  - [ ] Accepting changes no score, streak or league figure.
  - [ ] Unanswered questions appear in a teacher queue after 7 days.
- **Test plan:** unit tests for the single accepted rule and the ordering; a test that no score table is written on accept; a fake clock test for the 7 day queue.
- **Sources:** our design; the role label rule follows LMS-067.
- **Baseline:** `[ ]` no answers exist.
- **Arabic and RTL:** Answers follow their own direction; the accepted label is translated; the order is preserved in RTL.

### LMS-102 Finding an answer that already exists

- **Parent / sub-features:** LMS-101. Children LMS-103 (moderation).
- **What it does:** Questions and answers are searchable within a course, and the search shows the accepted answer inline, so the same question is not asked five times.
- **Rules and edge cases:**
  - 1. Search covers question and answer text within one course and never across courses.
  - 2. Results show the lesson, the question, whether it has an accepted answer and the first 200 characters of that answer.
  - 3. The search index excludes removed questions and answers, and an item removed after indexing is dropped from results on the next write.
  - 4. An anonymous question shows as asked by a learner in results, with no name.
  - 5. Search is ranked by text match and then by whether the answer was accepted, and never by author.
  - 6. An empty result offers the ask action with the query prefilled as the question.
  - 7. The index is updated within 60 seconds (`proposal`) of a post, and the search screen states that a brand new answer may not appear yet.
  - 8. A course with fewer than 10 questions shows the list instead of a search box, because search is noise at that size.
- **Data:** none new; an index over the two tables.
- **API and events:** `GET /api/courses/:id/questions/search?q=`. Events: none.
- **UI:** search box on the questions panel.
- **Repo placement:** `packages/core/src/discussion/search.ts` (`new`).
- **Dependencies:** LMS-100, LMS-101, REL-202.
- **Acceptance:**
  - [ ] Search never returns a question from another course.
  - [ ] Removed items do not appear.
  - [ ] The accepted answer preview appears in results.
  - [ ] A small course shows a list instead of search.
- **Test plan:** unit tests over fixtures with a removed item and two courses; a test for the small course rule; a test that ranking ignores author.
- **Sources:** our design; the indexing delay rule follows the honest limits used in REL-101.
- **Baseline:** `[ ]` no search exists.
- **Arabic and RTL:** Search accepts Arabic and matches without requiring diacritics; results read right to left.

### LMS-103 Moderating a course discussion

- **Parent / sub-features:** LMS-102, SOC-501. Children LMS-104.
- **What it does:** Teachers moderate their own course discussion with the same actions as the app's moderators, and every action is recorded so a removal can be explained.
- **Rules and edge cases:**
  - 1. A teacher may remove a question or an answer in their course, and the removal leaves a placeholder with the reason code.
  - 2. The reasons are: off topic, harassment, sharing answers to a graded quiz, personal data, and other.
  - 3. Removing an answer that was accepted unaccepts it and the question returns to unanswered.
  - 4. A removed item's author is told the reason code and can appeal once within 14 days (`proposal`) to the course publisher.
  - 5. A teacher cannot remove an item from a course they do not teach, checked on the server.
  - 6. Every removal is recorded with the actor, the item, the reason and the time, and the record keeps no content.
  - 7. Sharing answers to a live graded quiz is the one reason that also locks the item from being reposted with the same text in that course for 7 days.
  - 8. A learner can report an item, and the report goes to the course's teachers only, not to the app's moderators, unless the teacher declines to act.
- **Data:** `discussion_moderation` (`new`): item_id, item_kind, action, reason_code, actor_id, created_at.
- **API and events:** `POST /api/discussion/:itemKind/:itemId/remove`. Events: `discussion.removed` (`new`).
- **UI:** moderation actions in the questions panel for teachers and a report action for learners.
- **Repo placement:** `packages/core/src/discussion/moderation.ts` (`new`).
- **Dependencies:** LMS-101, SOC-501, SOC-504.
- **Acceptance:**
  - [ ] A removal leaves a placeholder with the reason code.
  - [ ] Removing an accepted answer unaccepts it.
  - [ ] A teacher outside the course is refused on the server.
  - [ ] The audit record carries no content.
- **Test plan:** unit tests for the unaccept side effect and the reason codes; a scope test across two courses; a test that the audit row has no body.
- **Sources:** our design; the reason list and appeal shape follow SOC-501 and SOC-504.
- **Baseline:** `[ ]` no moderation exists.
- **Arabic and RTL:** Reason codes are translated; the placeholder line reads right to left; the appeal form accepts Arabic.

### LMS-104 Notifications for a course discussion

- **Parent / sub-features:** LMS-103, SOC-708. Children LMS-105.
- **What it does:** A learner is told when their question is answered and when a teacher answers, and nothing else by default, so a busy course does not become a stream.
- **Rules and edge cases:**
  - 1. The default notices are: your question was answered, an answer was accepted, and a teacher answered a question you follow.
  - 2. A learner can follow a question to get its answers, and following is one tap on the question.
  - 3. Notices are deduplicated by item id and batched within 30 minutes with a count, matching SOC-708.
  - 4. A notice carries the lesson name and no question or answer text, so a lock screen shows no content.
  - 5. A teacher can turn off notices for their own course and still see the unanswered queue.
  - 6. Quiet hours hold notices and keep their event time (PLN-142).
  - 7. A removed item produces no notice to anyone except its author, who gets the moderation notice in LMS-103.
  - 8. The notice settings for discussion sit on the same settings screen as the other categories (SOC-808).
- **Data:** `question_follows` (`new`): question_id, user_id, created_at.
- **API and events:** `POST /api/questions/:id/follow`, `DELETE /api/questions/:id/follow`. Events: `question.answered` (`new`).
- **UI:** follow action and the notice settings row.
- **Repo placement:** `packages/core/src/discussion/notices.ts` (`new`), using the existing notification centre.
- **Dependencies:** LMS-101, SOC-708, PLN-142.
- **Acceptance:**
  - [ ] Following is one action and reversible.
  - [ ] Notices are batched within 30 minutes.
  - [ ] A notice carries no question or answer text.
  - [ ] A removed item notifies only its author.
- **Test plan:** unit tests for the batching and the dedupe; a payload test asserting no body text; a test that a removal suppresses other notices.
- **Sources:** our design; the batching and quiet hours restate SOC-708 and PLN-142.
- **Baseline:** `[ ]` no follow or notice exists.
- **Arabic and RTL:** Notices are translated; the lesson name keeps direction; counts use locale digits.

### LMS-105 A teacher's unanswered queue

- **Parent / sub-features:** LMS-104, LMS-057. Children LMS-106.
- **What it does:** A teacher sees the questions nobody has answered, oldest first, with how long each has waited, so nothing rots at the bottom of a list.
- **Rules and edge cases:**
  - 1. The queue lists questions with no answer after 7 days, and questions with answers but no accepted answer after 14 days (`proposal`), in two groups.
  - 2. Each row shows the lesson, the wait in days and the number of answers, and opens the question.
  - 3. Answering from the queue is the same action as answering on the lesson page, with no separate reply form.
  - 4. The queue is per course and only for teachers of that course, checked on the server.
  - 5. A question can be dismissed from the queue by a teacher with a reason, and dismissal is recorded and shown to the asker as a decision.
  - 6. The queue count appears on the course page for teachers only, and never for learners.
  - 7. The queue is computed on read from the same tables as the discussion, so it cannot show a question that has been answered.
  - 8. The queue is capped at 100 rows with a count of the rest, and the cap is stated.
- **Data:** none new.
- **API and events:** `GET /api/courses/:id/questions/queue`. Events: none.
- **UI:** queue page for teachers.
- **Repo placement:** `packages/core/src/discussion/queue.ts` (`new`).
- **Dependencies:** LMS-101, LMS-057, LMS-067.
- **Acceptance:**
  - [ ] The two groups use the stated day thresholds.
  - [ ] The queue is visible only to that course's teachers.
  - [ ] Answering from the queue is the same action as on the lesson page.
  - [ ] The cap and the remaining count are stated.
- **Test plan:** fake clock tests for both thresholds; a scope test across two teachers; a test that an answered question leaves the queue.
- **Sources:** our design; the teacher surface rules follow LMS-057 and LMS-067.
- **Baseline:** `[ ]` no queue exists.
- **Arabic and RTL:** The queue reads right to left with the wait count leading; lesson names keep direction; counts use locale digits.

### LMS-106 What a course discussion keeps, and for how long

- **Parent / sub-features:** LMS-105, REL-601. Children LMS-107.
- **What it does:** Discussion content is kept while the course is live and deleted on a stated schedule, so a course's history is useful and finite.
- **Rules and edge cases:**
  - 1. Questions and answers are kept for the life of the course and deleted 24 months after the course is archived (`proposal`).
  - 2. Removed items are deleted 30 days after removal, and only the audit record of the removal remains.
  - 3. An anonymous question keeps no link to its author after the author's account is deleted, matching REL-604.
  - 4. Discussion content is not included in the learner's account export as their own content, because it is course content, and the export screen says so.
  - 5. A teacher's export of a course (LMS-071) includes the discussion only when they choose it, and the choice is off by default.
  - 6. The retention job in REL-601 enforces these periods and records the counts.
  - 7. Deletion never leaves a dangling reference in a lesson page; a deleted question is removed from the panel entirely.
  - 8. The periods are stated on the course settings page, so a teacher can see them without reading code.
- **Data:** none new; the retention schedule gains two entries.
- **API and events:** none.
- **UI:** retention line on the course settings page.
- **Repo placement:** `packages/core/src/discussion/retention.ts` (`new`), read by the retention job.
- **Dependencies:** LMS-071, REL-601, REL-604.
- **Acceptance:**
  - [ ] The two retention periods are in the schedule and enforced by the job.
  - [ ] A removed item is deleted after 30 days and the audit record remains.
  - [ ] A deleted account leaves an anonymous question without a link.
  - [ ] The periods are shown on the course settings page.
- **Test plan:** fake clock tests for each period; a test that the audit row survives; a test that the course export excludes discussion by default.
- **Sources:** our design; the schedule shape restates REL-601.
- **Baseline:** `[ ]` no discussion retention exists.
- **Arabic and RTL:** The settings line reads right to left; periods are shown as counts of months, not as dates.

### LMS-107 Discussion and the rest of the course, kept separate

- **Parent / sub-features:** LMS-106. Children none.
- **What it does:** One short statement in the course says what discussion is not: it is not graded, not a substitute for the material, and not a place where a teacher promises an outcome.
- **Rules and edge cases:**
  - 1. The statement appears at the top of the questions panel, once per course, in one sentence.
  - 2. It states that an answer is not graded and does not change a score.
  - 3. It states that a teacher's answer is not a guarantee about an exam.
  - 4. It states that sharing answers to a live quiz is a removal ground, matching LMS-103.
  - 5. The statement is course level and editable by the course owner, with a default text.
  - 6. Editing it is recorded with the actor and the time, and the previous text is kept in the course's revision history.
  - 7. The statement cannot be removed entirely; it can be edited, and the default can be restored in one action.
  - 8. A test asserts the panel renders the statement for every course, including one created before the feature existed, which gets the default.
- **Data:** `courses.discussion_notice` (`new` column).
- **API and events:** `PATCH /api/authoring/courses/:id/discussion-notice`. Events: none.
- **UI:** the statement above the questions panel.
- **Repo placement:** `packages/core/src/discussion/notice.ts` (`new`).
- **Dependencies:** LMS-103, LMS-060, LMS-065.
- **Acceptance:**
  - [ ] The statement appears for every course, with a default where none is set.
  - [ ] It states that answers are not graded.
  - [ ] It states the quiz sharing ground.
  - [ ] Editing is recorded and the previous text is kept.
- **Test plan:** a render test for a course with and without the column set; a test that the edit is recorded; a test that restoring the default works.
- **Sources:** our design; the honesty wording follows the same rule as LMS-057 and PLN-187.
- **Baseline:** `[ ]` no statement exists.
- **Arabic and RTL:** The statement reads right to left in the course language; the default text is translated.
