# 20.23 Course exam attempts

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/db/src/schema.ts` `courseExamAttempts` (line 551): `id`, `courseId` with cascade delete, `score` as a 0 to 1 fraction, `passed` boolean, `results` a JSON array of per-question scores in exam order, `takenAt`, index `course_exam_attempts_course_idx`. The table has no user column, which is a finding: one learner per local database is assumed. No cap on attempts or cooldown was found by search of `packages/core/src`.

### LMS-223 Recording an exam attempt

- **Parent / sub-features:** LMS-130 area 20.
- **What it does:** Each finished exam writes one row with its score, pass state and per-question scores.
- **Rules and edge cases:**
  - 1. 1. `score` is a fraction from 0 to 1 and a value outside it is refused.
  - 2. 2. `passed` is stored, not recomputed later, so a later pass-mark change does not rewrite history.
  - 3. 3. `results` has one number per question in the order shown, and its length equals the question count.
  - 4. 4. `takenAt` is an ISO time in UTC.
  - 5. 5. An attempt abandoned before submit writes no row.
  - 6. 6. A write is one transaction and a failure leaves no partial row.
  - 7. 7. Deleting the course deletes its attempts, by the cascade at line 556.
  - 8. 8. A test writes a valid attempt, then one with score 1.2 and one with a short results array, and asserts the two refusals.
- **Data:** `course_exam_attempts`, existing.
- **API and events:** no new route. Events: `exam.attempt.recorded` (`new`).
- **UI:** a result screen.
- **Repo placement:** `packages/db/src/schema.ts:551`, `packages/core/src/courses/exam.ts` (`new`) `[unverified]` whether a module exists.
- **Dependencies:** LMS-130.
- **Acceptance:**
  - [ ] An out of range score is refused.
  - [ ] The pass state is stored at write time.
- **Test plan:** a range test; a length test; a transaction test.
- **Sources:** `packages/db/src/schema.ts:551`.
- **Baseline:** `[x]` the table exists, validation is `[unverified]`.
- **Arabic and RTL:** Scores show as percent in the user's numerals.

### LMS-224 Retaking an exam

- **Parent / sub-features:** LMS-223.
- **What it does:** A learner can retake an exam and every attempt is kept.
- **Rules and edge cases:**
  - 1. 1. A retake is a new row, never an update.
  - 2. 2. The best attempt and the latest attempt are both shown, labelled.
  - 3. 3. A cooldown between attempts is a course setting, off by default, `proposal`.
  - 4. 4. A cooldown shows the time left and the reason in words.
  - 5. 5. No attempt limit exists unless the author sets one, and the limit is shown before starting.
  - 6. 6. A retake draws from the same bank under LMS-210's pin rule when a version is pinned.
  - 7. 7. An older attempt stays viewable.
  - 8. 8. A test takes three attempts and asserts three rows, and best and latest are shown.
- **Data:** a cooldown and a limit on the course spec (`new`).
- **API and events:** none new.
- **UI:** an attempts list.
- **Repo placement:** `packages/core/src/courses/exam.ts` (`new`).
- **Dependencies:** LMS-223, LMS-210.
- **Acceptance:**
  - [ ] Every attempt is a new row.
  - [ ] The limit is shown before starting.
- **Test plan:** a three-attempt test; a cooldown test; a limit test.
- **Sources:** `packages/db/src/schema.ts:551`.
- **Baseline:** `[ ]` no cooldown or limit found.
- **Arabic and RTL:** Time left uses the user's numerals.

### LMS-225 Pass mark and what it means

- **Parent / sub-features:** LMS-223.
- **What it does:** The pass mark is a stated fraction and the pass state follows it exactly.
- **Rules and edge cases:**
  - 1. 1. The pass mark is stored on the course spec as a fraction.
  - 2. 2. A score equal to the pass mark passes.
  - 3. 3. The result screen states the pass mark next to the score.
  - 4. 4. A pass mark of 0 or above 1 is refused in the editor.
  - 5. 5. Changing the pass mark does not change stored `passed` values.
  - 6. 6. A change is logged per LMS-167.
  - 7. 7. A course with no pass mark shows a score only and never a pass or fail.
  - 8. 8. A test scores exactly at the mark and asserts a pass.
- **Data:** `pass_mark` on the course spec (`new`).
- **API and events:** none new. Events: `course.passmark.changed` (`new`).
- **UI:** a pass mark field and a result line.
- **Repo placement:** `packages/core/src/courses/exam.ts` (`new`).
- **Dependencies:** LMS-223.
- **Acceptance:**
  - [ ] A score at the mark passes.
  - [ ] History is not rewritten.
- **Test plan:** an at-the-mark test; a history test; a no-mark test.
- **Sources:** `packages/db/src/schema.ts:551`.
- **Baseline:** `[ ]` no pass mark field found in the table, spec shape not read.
- **Arabic and RTL:** The result line mirrors.

### LMS-226 Per-question results and review

- **Parent / sub-features:** LMS-223.
- **What it does:** A learner reviews which questions they missed after an attempt.
- **Rules and edge cases:**
  - 1. 1. The review reads the `results` array in order.
  - 2. 2. A question scored 1 is shown as correct, 0 as missed, and between as partial with the fraction.
  - 3. 3. The review shows the learner's answer only if the answer was stored, `[unverified]`, since the table holds scores only.
  - 4. 4. The review links each missed question to the unit it tests.
  - 5. 5. A question removed from the bank after the attempt is shown as removed, not hidden.
  - 6. 6. The review is available for 90 days, `proposal`.
  - 7. 7. The review never reveals answers of items still to be asked in a retake, `proposal`.
  - 8. 8. A test reviews an attempt with one removed question and asserts the removal is shown.
- **Data:** none new beyond a stored answer, `proposal`.
- **API and events:** `GET /api/courses/:id/exam-attempts/:attempt` (`new`).
- **UI:** a review list.
- **Repo placement:** `packages/core/src/courses/exam-review.ts` (`new`).
- **Dependencies:** LMS-223.
- **Acceptance:**
  - [ ] Partial scores show as fractions.
  - [ ] Removed questions are shown as removed.
- **Test plan:** a partial test; a removed-question test; a link test.
- **Sources:** `packages/db/src/schema.ts:551`.
- **Baseline:** `[ ]` no review found.
- **Arabic and RTL:** Mark labels are words as well as icons.

### LMS-227 Exam attempts with more than one learner on a device

- **Parent / sub-features:** LMS-223.
- **What it does:** The attempts table has no user column, and the spec states what that means.
- **Rules and edge cases:**
  - 1. 1. A finding: `courseExamAttempts` has no user id at line 551 and so a second learner on one database cannot be told apart.
  - 2. 2. The spec assumes one learner per database, as other tables do `[unverified]`.
  - 3. 3. A shared device is handled by separate databases, not by a column, `proposal`.
  - 4. 4. Export and backup keep the attempts with the database.
  - 5. 5. A merge of two databases does not merge attempts, and says so.
  - 6. 6. A learner who deletes their data removes attempts with it.
  - 7. 7. This assumption is repeated in the help text.
  - 8. 8. A test asserts the schema has no user column so a change to it is noticed.
- **Data:** none.
- **API and events:** none.
- **UI:** a help note.
- **Repo placement:** `packages/db/tests/` (`new`).
- **Dependencies:** LMS-223.
- **Acceptance:**
  - [ ] The assumption is stated.
  - [ ] A schema-shape test exists.
- **Test plan:** a schema-shape test; a merge test; a deletion test.
- **Sources:** `packages/db/src/schema.ts:551`.
- **Baseline:** `[x]` the finding is confirmed by reading the table.
- **Arabic and RTL:** The help note is in both languages.

### LMS-228 Attempt history and storage size

- **Parent / sub-features:** LMS-223.
- **What it does:** Attempt rows stay small and are pruned only by the learner.
- **Rules and edge cases:**
  - 1. 1. A row holds a few numbers and a short array, so a thousand rows stay small, `[unverified]` size.
  - 2. 2. No automatic pruning exists.
  - 3. 3. A learner can delete one attempt or all for a course.
  - 4. 4. A delete states the best score that will be lost.
  - 5. 5. The attempt count shows in the course page.
  - 6. 6. Deleting all attempts does not revoke a certificate already issued.
  - 7. 7. The delete is local and undoable for 10 seconds, `proposal`.
  - 8. 8. A test deletes one of three and asserts two remain and the certificate is unchanged.
- **Data:** none new.
- **API and events:** `DELETE /api/courses/:id/exam-attempts/:attempt` (`new`).
- **UI:** a delete action with a confirm line.
- **Repo placement:** `packages/core/src/courses/exam.ts` (`new`).
- **Dependencies:** LMS-223.
- **Acceptance:**
  - [ ] Delete states what is lost.
  - [ ] A certificate is unaffected.
- **Test plan:** a one-of-three test; a certificate test; an undo test.
- **Sources:** `packages/db/src/schema.ts:551`.
- **Baseline:** `[ ]` no delete path found.
- **Arabic and RTL:** The confirm line mirrors.
