# 20.33 Time estimates versus content size

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/time.ts` (269 lines, header and exports read): the header says `estMinutes`, `estHours` and exam minutes are numbers the AUTHOR typed, that the module never measures real learners, and compares them with a rough reading-and-answering budget from content size; `TimeModel` (line 15) with silent reading words per minute, minutes per worked example, seconds per exercise by type, seconds per reflection prompt and seconds to read feedback; `DEFAULT_TIME_MODEL` (line 28); `exerciseSeconds` (line 61); `lessonReference` (line 68); `timeReferences` (line 84); `TimeSummary` (line 113); `summarizeTime` (line 125); `TIME_RULES` (line 142); `timeFindings` (line 205). The default numbers were not read and are `[unverified]`.

### LMS-283 An author time is not a measured time

- **Parent / sub-features:** LMS-253 area 20.
- **What it does:** The product never presents an author estimate as learner time.
- **Rules and edge cases:**
  - 1. Estimated minutes and hours are typed by the author.
  - 2. The learner page says estimated by the author, not measured.
  - 3. A measured time, if ever shown, is a separate field and labelled.
  - 4. No learner's time is used to change the estimate automatically.
  - 5. The estimate is never used to rank or time learners.
  - 6. An estimate of 0 or missing shows no estimate, and the frontier assumes 20 minutes internally.
  - 7. The word guaranteed never appears near an estimate.
  - 8. A test asserts the label on the course page and the absence of a measured field.
- **Data:** none new.
- **API and events:** none.
- **UI:** an estimate label.
- **Repo placement:** `packages/core/src/curriculum/authoring/time.ts:1`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] Estimates are labelled.
  - [ ] No learner time feeds them.
- **Test plan:** a label test; a no-feedback test; a missing-estimate test.
- **Sources:** `packages/core/src/curriculum/authoring/time.ts:1` to `:8`.
- **Baseline:** `[x]` stated by the header, labels `[unverified]`.
- **Arabic and RTL:** The label is bilingual.

### LMS-284 The reference budget

- **Parent / sub-features:** LMS-283.
- **What it does:** A rough budget from content size gives the author something to compare.
- **Rules and edge cases:**
  - 1. Reading time is word count over a reading speed in words per minute.
  - 2. A worked example costs a fixed number of minutes.
  - 3. Each exercise costs seconds by its type.
  - 4. Each reflection prompt and each feedback read cost fixed seconds.
  - 5. The numbers are defaults in `DEFAULT_TIME_MODEL` and can be overridden.
  - 6. The model is shown on the page with its numbers.
  - 7. The budget is rounded to whole minutes.
  - 8. A test overrides one number and asserts the budget changes by the expected amount.
- **Data:** none.
- **API and events:** none.
- **UI:** a model panel.
- **Repo placement:** `packages/core/src/curriculum/authoring/time.ts:28`.
- **Dependencies:** LMS-283.
- **Acceptance:**
  - [ ] Defaults can be overridden.
  - [ ] The model is shown.
- **Test plan:** an override test; a rounding test; a display test.
- **Sources:** `packages/core/src/curriculum/authoring/time.ts:15` and `:28`.
- **Baseline:** `[x]` exists, default values `[unverified]`.
- **Arabic and RTL:** Reading speed for Arabic differs from the default, which is a gap, since the model has one speed.

### LMS-285 A lesson's reference and a course summary

- **Parent / sub-features:** LMS-283.
- **What it does:** Each lesson shows its author number next to its reference and the course shows a total.
- **Rules and edge cases:**
  - 1. `lessonReference` gives the reference for one lesson.
  - 2. `timeReferences` gives all lessons.
  - 3. `summarizeTime` gives totals for the course.
  - 4. Markdown is stripped before counting words.
  - 5. An exam's minutes are compared the same way.
  - 6. Lessons with no estimate are counted and listed.
  - 7. The summary shows author total and reference total.
  - 8. A test builds three lessons and asserts the totals.
- **Data:** none.
- **API and events:** none.
- **UI:** a time table.
- **Repo placement:** `packages/core/src/curriculum/authoring/time.ts:68`.
- **Dependencies:** LMS-283.
- **Acceptance:**
  - [ ] Both totals are shown.
  - [ ] Missing estimates are listed.
- **Test plan:** a totals test; a strip test; a missing test.
- **Sources:** `packages/core/src/curriculum/authoring/time.ts:68` to `:140`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The table mirrors.

### LMS-286 Findings that look far off

- **Parent / sub-features:** LMS-283.
- **What it does:** An estimate far from its reference raises a question for the author.
- **Rules and edge cases:**
  - 1. `timeFindings` returns findings in the shared shape.
  - 2. A finding fires when the author number is far from the reference, with the factor recorded when read, `[unverified]` here.
  - 3. A finding is worded as a question with both numbers.
  - 4. A finding is info, not a warning, `proposal`.
  - 5. An author can accept an estimate and silence its finding.
  - 6. `TIME_RULES` lists the rules.
  - 7. Findings are authors-only.
  - 8. A test sets an estimate of 5 minutes for 60 minutes of content and asserts a finding with both numbers.
- **Data:** accepted marks `[unverified]`.
- **API and events:** none.
- **UI:** a findings list.
- **Repo placement:** `packages/core/src/curriculum/authoring/time.ts:205`.
- **Dependencies:** LMS-283.
- **Acceptance:**
  - [ ] Both numbers are shown.
  - [ ] An accepted estimate is silent.
- **Test plan:** a far-off test; an accept test; an authors-only test.
- **Sources:** `packages/core/src/curriculum/authoring/time.ts:142` and `:205`.
- **Baseline:** `[x]` exists, factor `[unverified]`.
- **Arabic and RTL:** The list mirrors.

### LMS-287 Exercise time by type

- **Parent / sub-features:** LMS-283.
- **What it does:** Each exercise type has its own seconds and the table is visible.
- **Rules and edge cases:**
  - 1. `exerciseSeconds(e, model)` returns seconds for one exercise.
  - 2. The seconds depend on the exercise type, `Record<ExerciseType, number>`.
  - 3. A type missing from the model is a build error.
  - 4. Feedback reading time is separate from answering time.
  - 5. The table is shown to the author.
  - 6. A type with a long answer such as free text has more seconds than a choice, `[unverified]`.
  - 7. An override applies to one course only.
  - 8. A test asserts every exercise type has a value in the default model.
- **Data:** none.
- **API and events:** none.
- **UI:** a table.
- **Repo placement:** `packages/core/src/curriculum/authoring/time.ts:61`.
- **Dependencies:** LMS-283.
- **Acceptance:**
  - [ ] Every type has a value.
  - [ ] Overrides are per course.
- **Test plan:** a coverage test; an override test; a feedback-separate test.
- **Sources:** `packages/core/src/curriculum/authoring/time.ts:15` and `:61`.
- **Baseline:** `[x]` the type map exists.
- **Arabic and RTL:** The table mirrors.

### LMS-288 Using estimates in a plan

- **Parent / sub-features:** LMS-283.
- **What it does:** A plan uses the author estimate for time blocks and says it is an estimate.
- **Rules and edge cases:**
  - 1. A plan block for a lesson uses its estimate, or 20 minutes when none exists.
  - 2. The block says estimated.
  - 3. A learner can change the block's length.
  - 4. A changed length does not change the lesson's estimate.
  - 5. A plan never promises that a lesson fits.
  - 6. Total planned minutes for a day are shown with the estimate label.
  - 7. A lesson over 90 minutes is offered as two blocks, `proposal`.
  - 8. A test plans a lesson with no estimate and asserts 20 minutes with the label.
- **Data:** none new.
- **API and events:** none.
- **UI:** a block with an estimate label.
- **Repo placement:** `packages/core/src/planning/blocks.ts` (`new`).
- **Dependencies:** LMS-283.
- **Acceptance:**
  - [ ] Missing estimate gives 20.
  - [ ] The label is shown.
- **Test plan:** a default test; a change test; a split test.
- **Sources:** `packages/core/src/course-path/model.ts:15`.
- **Baseline:** `[x]` plan blocks from estimates: `packages/core/src/planner/estimate-blocks.ts` (`planFromEstimates`), shown on `/course-authoring/hand-marks`. `[ ]` the planner page does not use it yet.
- **Arabic and RTL:** The label mirrors.
