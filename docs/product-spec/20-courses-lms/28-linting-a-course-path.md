# 20.28 Linting a course path

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/course-path/lint.ts`: severities `warning` and `info`; eight codes `duplicate-lesson-slug`, `unknown-skill-ref`, `lesson-without-skills`, `skill-never-trained`, `lesson-without-estimate`, `lesson-too-long`, `chain-too-deep`, `prerequisite-taught-later`; a finding has code, severity, subject slug, message and hint; options `maxLessonMinutes` default 90 and `maxChainDepth` default 5; `lintCourse(model, options)` at line 37. The linter reads a model and changes nothing.

### LMS-253 The eight findings

- **Parent / sub-features:** LMS-247 area 20.
- **What it does:** An author sees eight kinds of path problem, each with a hint.
- **Rules and edge cases:**
  - 1. 1. duplicate-lesson-slug: two lessons share a slug.
  - 2. 2. unknown-skill-ref: a lesson names a skill that does not exist.
  - 3. 3. lesson-without-skills: a lesson trains no skill.
  - 4. 4. skill-never-trained: a skill is required but no lesson trains it.
  - 5. 5. lesson-without-estimate: a lesson has no minutes, so 20 is assumed.
  - 6. 6. lesson-too-long: a lesson is over the limit, 90 minutes by default.
  - 7. 7. chain-too-deep and prerequisite-taught-later: a skill needs a chain longer than 5, or a prerequisite is taught after its user.
  - 8. 8. A test builds one course with each fault and asserts the eight codes.
- **Data:** none stored.
- **API and events:** none new.
- **UI:** a findings list in the editor.
- **Repo placement:** `packages/core/src/course-path/lint.ts:37`.
- **Dependencies:** LMS-247.
- **Acceptance:**
  - [ ] Eight codes are produced.
  - [ ] Each has a hint.
- **Test plan:** an eight-fault test; a clean-course test; a hint test.
- **Sources:** `packages/core/src/course-path/lint.ts:11`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Messages are English in code, Arabic messages are a gap.

### LMS-254 Warnings and info

- **Parent / sub-features:** LMS-253.
- **What it does:** Severity says whether the author must act.
- **Rules and edge cases:**
  - 1. 1. Severity is warning or info.
  - 2. 2. Which code has which severity is a table recorded after reading the file, `[unverified]` here.
  - 3. 3. A warning is shown first.
  - 4. 4. An info item can be hidden per course.
  - 5. 5. A hidden item stays hidden until the subject changes.
  - 6. 6. Findings never block saving.
  - 7. 7. Findings never reach a learner.
  - 8. 8. A test hides an info item and asserts it stays hidden on re-lint.
- **Data:** a hidden findings list on the course `[unverified]`.
- **API and events:** none.
- **UI:** grouped findings.
- **Repo placement:** `packages/core/src/course-path/lint.ts:9`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] Findings never block.
  - [ ] Hidden items persist.
- **Test plan:** a no-block test; a hide test; a learner-hidden test.
- **Sources:** `packages/core/src/course-path/lint.ts:9`.
- **Baseline:** `[~]` severities exist, the table was not read.
- **Arabic and RTL:** The list mirrors.

### LMS-255 Options for limits

- **Parent / sub-features:** LMS-253.
- **What it does:** An author can set the long lesson limit and the chain depth limit.
- **Rules and edge cases:**
  - 1. 1. `maxLessonMinutes` defaults to 90.
  - 2. 2. `maxChainDepth` defaults to 5.
  - 3. 3. A value below 1 is refused.
  - 4. 4. A value above 600 minutes is refused, `proposal`.
  - 5. 5. The limits are saved per course.
  - 6. 6. Changing a limit re-runs the lint at once.
  - 7. 7. A limit change is not a course content change.
  - 8. 8. A test sets limits 30 and 2 and asserts new findings.
- **Data:** limits on the course (`new`).
- **API and events:** none.
- **UI:** two number fields.
- **Repo placement:** `packages/core/src/course-path/lint.ts:30`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] Defaults are 90 and 5.
  - [ ] Bad values are refused.
- **Test plan:** a default test; a bound test; a re-run test.
- **Sources:** `packages/core/src/course-path/lint.ts:30`.
- **Baseline:** `[x]` the options exist, the bound is a proposal.
- **Arabic and RTL:** Fields use the user's numerals.

### LMS-256 Lint on import and on save

- **Parent / sub-features:** LMS-253.
- **What it does:** The linter runs when a course is imported or saved and reports a count.
- **Rules and edge cases:**
  - 1. 1. A lint runs after an import and shows the counts by severity.
  - 2. 2. A lint runs on save in the editor.
  - 3. 3. Lint time is bounded and a slow lint is cancelled with a message.
  - 4. 4. A lint never changes the course.
  - 5. 5. Counts are stored with the edition.
  - 6. 6. A course with only info items is shown as clean in words with the info count.
  - 7. 7. A lint of 500 lessons runs within 1 second, `proposal`.
  - 8. 8. A test imports a course with two warnings and asserts the counts.
- **Data:** counts on the edition (`new`).
- **API and events:** none. Events: `course.linted` (`new`).
- **UI:** a count line.
- **Repo placement:** `packages/core/src/course-path/lint.ts:37`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] A lint never changes data.
  - [ ] Counts are stored.
- **Test plan:** an import-count test; a time test; a no-change test.
- **Sources:** `packages/core/src/course-path/lint.ts:37`.
- **Baseline:** `[ ]` the hook is not found, `[unverified]`.
- **Arabic and RTL:** Counts use the user's numerals.

### LMS-257 A prerequisite taught later

- **Parent / sub-features:** LMS-253.
- **What it does:** The one finding that changes learner experience gets a clear rule.
- **Rules and edge cases:**
  - 1. 1. The finding fires when a lesson needs a skill that a later lesson trains.
  - 2. 2. The subject names the lesson and the skill in the message.
  - 3. 3. The hint says to move one lesson or drop the prerequisite.
  - 4. 4. The learner path is not changed by the finding, so soft-lock rules in LMS-247 still apply.
  - 5. 5. A cycle is reported by the graph analysis, not by this finding.
  - 6. 6. Order is the course order.
  - 7. 7. Reordering lessons re-runs the lint.
  - 8. 8. A test places a lesson before its prerequisite and asserts the finding and the hint.
- **Data:** none.
- **API and events:** none.
- **UI:** a clear message.
- **Repo placement:** `packages/core/src/course-path/lint.ts`.
- **Dependencies:** LMS-253, LMS-247.
- **Acceptance:**
  - [ ] The finding names both parts.
  - [ ] It does not change learners.
- **Test plan:** an order test; a hint test; a reorder test.
- **Sources:** `packages/core/src/course-path/lint.ts:19`.
- **Baseline:** `[x]` the code exists.
- **Arabic and RTL:** Names stay in their language.

### LMS-258 Lint output stays an author tool

- **Parent / sub-features:** LMS-253.
- **What it does:** A learner never sees lint output.
- **Rules and edge cases:**
  - 1. 1. Findings are shown in the editor only.
  - 2. 2. An export of the course does not include findings.
  - 3. 3. A shared course does not carry them.
  - 4. 4. Subjects are slugs of the author's own course.
  - 5. 5. A learner view that counts findings is a defect.
  - 6. 6. A route scan finds none that returns findings to a learner.
  - 7. 7. Logs hold counts only.
  - 8. 8. A test lists learner routes and asserts none returns findings.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/course-path/lint.ts`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] No learner route returns findings.
  - [ ] Exports exclude them.
- **Test plan:** a route-scan test; an export test; a log test.
- **Sources:** `packages/core/src/course-path/lint.ts:21`.
- **Baseline:** `[ ]` not enforced `[unverified]`.
- **Arabic and RTL:** Not applicable.
