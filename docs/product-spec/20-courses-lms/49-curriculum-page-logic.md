# 20.49 Curriculum page logic

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/app/curriculum/page.tsx` (928 lines): the types, queries and mutations at lines 20 to 420 were read; the JSX at lines 420 to 928 was not read in this pass. The API routes, `RemedialPanel` and the skill tree drawing were not read and tests were not run. Findings: unanswered mock questions are graded as wrong and still change the skill estimate; the mock length is fixed at 20 minutes; the timer value is computed at render and does not tick on its own; the average after a mock ignores skills with an estimate of zero; the builder and generator share one panel, and the AI route is offered only when AI is configured.

### LMS-382 Curriculum page data

- **Parent / sub-features:** LMS-023
- **What it does:** The page loads four data sets and a course choice.
- **Rules and edge cases:**
  - 1. The track tree comes from `/api/curriculum` with tracks, courses, units and lessons.
  - 2. Skills come from `/api/curriculum/skills` with skills, a radar and recommendations.
  - 3. The exam target and plan come from `/api/curriculum/exam`.
  - 4. Reading sources come from `/api/reading` and feed the generator's source picker.
  - 5. Each skill has a known probability, a mastery level and label, an unlocked flag, prerequisite and dependant ids and an Elo number.
  - 6. A plan holds days left, a cram warning, a warning text, per day focus skills with minutes, mock exam and expressive writing flags, and an optimal gap range.
  - 7. The chosen course is found by id in the tree, and no choice gives none.
  - 8. A test asserts an empty tree renders without a crash.
- **Data:** four read calls.
- **API and events:** none.
- **UI:** A curriculum page with tracks, a skill tree and exam mode.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:41` to `:134` and `:136` to `:190`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:41` to `:134` and `:136` to `:190`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-383 Generate a course with AI

- **Parent / sub-features:** LMS-023
- **What it does:** A form asks the server to build a course from a topic or a document.
- **Rules and edge cases:**
  - 1. The form takes a topic, an optional reading source id and a depth that defaults to standard.
  - 2. The post carries the topic and source only when set.
  - 3. A reply that is not ok throws the server error or the text generation failed.
  - 4. Success refreshes the tree and skills, closes the panel, selects the new course and shows a toast.
  - 5. The AI choice is offered only when AI is configured.
  - 6. A learner can switch to the manual builder even when AI is configured.
  - 7. Failure shows a toast with the error text, which must hold no server internals, a finding.
  - 8. A test asserts an unconfigured AI shows only the manual builder.
- **Data:** none.
- **API and events:** a post to `/api/curriculum` with topic, pdfId and depth.
- **UI:** A generator panel with a depth choice.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:136` to `:142`, `:166` to `:215`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:136` to `:142`, `:166` to `:215`
- **Baseline:** `[x]` exists, error text rule `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-384 Manual course builder

- **Parent / sub-features:** LMS-023
- **What it does:** A learner can build a course by hand with no AI.
- **Rules and edge cases:**
  - 1. The form has a title, an optional description, units with titles and lessons with a title, an objective and an action verb for the objective.
  - 2. The start state is one empty unit with one empty lesson whose verb is explain.
  - 3. The button is allowed only when the title is set and every unit has a title and at least one lesson, and every lesson has a title, an objective and a verb from the allowed list.
  - 4. The post sends a manual block and the server checks it with the same schema and verb rule as the AI output.
  - 5. Server messages for each fault are joined with semicolons in the toast.
  - 6. Success refreshes the tree and skills and selects the new course.
  - 7. The builder text is English and the verbs are English words, a finding for Arabic courses.
  - 8. A test asserts the button stays off with one empty field.
- **Data:** none.
- **API and events:** a post to `/api/curriculum` with a manual block.
- **UI:** A builder with add unit and add lesson controls.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:176` to `:280`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:176` to `:280`
- **Baseline:** `[x]` exists, Arabic verbs `[ ]`.
- **Arabic and RTL:** Verbs and labels need Arabic text; titles and objectives keep their own direction.

### LMS-385 Mark a lesson done

- **Parent / sub-features:** LMS-023
- **What it does:** A lesson can be marked complete or not complete.
- **Rules and edge cases:**
  - 1. The call patches `/api/curriculum` with a lesson id and a complete flag.
  - 2. Success refreshes the tree.
  - 3. There is no error handler, so a failed call shows nothing, a finding.
  - 4. Completion is stored per lesson with a time, shown as a nullable date in the type.
  - 5. The unlock rule for later lessons is not applied in this file.
  - 6. A learner may undo a completion with the same call.
  - 7. There is no optimistic update, so the tick shows after the refresh.
  - 8. A test asserts a failed call shows an error.
- **Data:** none.
- **API and events:** a patch with lessonId and complete.
- **UI:** A tick on each lesson.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:60` to `:64` and `:285` to `:288`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:60` to `:64` and `:285` to `:288`
- **Baseline:** `[x]` exists, error handler `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-386 Exam target and plan

- **Parent / sub-features:** LMS-023
- **What it does:** A learner saves an exam title and date and sees a plan.
- **Rules and edge cases:**
  - 1. The post carries the action set with the title and date.
  - 2. A reply that is not ok throws the error or failed.
  - 3. Success refreshes the exam data, clears the title and shows a toast.
  - 4. The date is kept in the box after save, a small finding.
  - 5. The plan lists days left, a warning if cramming is likely and an optimal gap range.
  - 6. The plan is computed on the server and this page only shows it.
  - 7. The wording on the page must not promise a result, as in the readiness page.
  - 8. A test asserts a past date is refused by the server and shown as an error.
- **Data:** none.
- **API and events:** a post to `/api/curriculum/exam` with action set.
- **UI:** An exam form and a plan list.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:157` to `:163` and `:291` to `:307`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:157` to `:163` and `:291` to `:307`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-387 Mock exam start and answers

- **Parent / sub-features:** LMS-023
- **What it does:** A learner can start a timed mock built from their own cards.
- **Rules and edge cases:**
  - 1. The start post sends the action mock, 20 minutes and a format match flag.
  - 2. The reply holds questions with an index, a card id, options with a correct index or a list of accepted answers.
  - 3. The time left is the 20 minutes minus whole minutes since the start, never below zero.
  - 4. The time is read when the page renders, so it moves only when something else re-renders the page, a finding.
  - 5. Answers are typed by the learner, kept by question index.
  - 6. A failed start shows a toast.
  - 7. The mock length is not a setting, a gap.
  - 8. A test asserts the time left after 21 minutes is zero.
- **Data:** none.
- **API and events:** a post with action mock.
- **UI:** A timer and an answer list.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:306` to `:331` and `:405` to `:407`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:306` to `:331` and `:405` to `:407`
- **Baseline:** `[x]` exists, timer tick `[~]`, length setting `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-388 Mock exam grading on the page

- **Parent / sub-features:** LMS-023
- **What it does:** The page marks each answer and sends outcomes for the skill estimate.
- **Rules and edge cases:**
  - 1. A choice question is correct when the letter a, b, c and so on for the correct option matches the lower cased answer, or when the option text matches it.
  - 2. A text question is correct when the lower cased trimmed answer equals one accepted answer in lower case.
  - 3. An empty answer is graded wrong and sent as outcome 0, so skipping lowers the estimate, a finding.
  - 4. The post sends a card id and an outcome of 1 or 0 for every question.
  - 5. The reply holds the estimate after for each graded item.
  - 6. The result line shows the average after, over items above zero, as a percent, and states that mastery and Elo were updated.
  - 7. Matching is exact, so a small spelling slip counts wrong, a finding.
  - 8. A test asserts a skipped question and a typo are both outcome 0 and a proposal to ask first.
- **Data:** none.
- **API and events:** a post with action submit and results.
- **UI:** A result line after the mock.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:334` to `:384`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:334` to `:384`
- **Baseline:** `[x]` exists, skipped question rule `[~]`, spelling `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
