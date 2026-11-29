# 20.37 Course review report and exercise lint

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/curriculum/authoring/report.ts` (110 lines, header and exports read) and `exercise-lint.ts` (1004 lines; the first rules and export list read): `analyzeCourse(course, options)` runs all checks on a validated course and returns a `CourseReport`; `REPORT_DISCLAIMER` reads that the findings are text heuristics that point at places worth a second look, do not measure how well the course teaches, and can all be dismissed; `ALL_RULES` merges rule lists; `ruleInfo(id)`; `reportToMarkdown(report, title)` with the default title Course review; `EXERCISE_RULES` give each rule an id, a title, a severity, what is measured and a note on when a hit is fine, such as ex.prompt-short (under 4 words, fine for card recall) and ex.prompt-long (over 160 words, fine for case studies); `lintExercise`, `lintLessonMix`, `mcqPositionStats` and `lintExercises`; `answerTexts`. Rules are heuristics and not verdicts.

### LMS-307 A report that says it is heuristics

- **Parent / sub-features:** LMS-253 area 20.
- **What it does:** The review report always carries its disclaimer.
- **Rules and edge cases:**
  - 1. 1. The disclaimer says findings are text heuristics.
  - 2. 2. It says they point at places worth a second look.
  - 3. 3. It says they do not measure how well the course teaches.
  - 4. 4. It says every finding can be dismissed.
  - 5. 5. The disclaimer is in the screen and in the Markdown export.
  - 6. 6. No score or grade of the course is computed from findings.
  - 7. 7. Findings are for the author only.
  - 8. 8. A test asserts the disclaimer text in both outputs and no overall score field.
- **Data:** none.
- **API and events:** none.
- **UI:** a report page with the disclaimer on top.
- **Repo placement:** `packages/core/src/curriculum/authoring/report.ts:56`.
- **Dependencies:** LMS-253.
- **Acceptance:**
  - [ ] The disclaimer always shows.
  - [ ] No course grade exists.
- **Test plan:** a disclaimer test; a no-score test; an export test.
- **Sources:** `packages/core/src/curriculum/authoring/report.ts:56` to `:58`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The disclaimer needs an Arabic version, a gap.

### LMS-308 Every rule explains when it is fine

- **Parent / sub-features:** LMS-307.
- **What it does:** A rule gives its title, severity, what it measures and when a hit is fine.
- **Rules and edge cases:**
  - 1. 1. A rule has an id, a title, a severity, a measure and a note.
  - 2. 2. The note says when a hit is not a problem.
  - 3. 3. Severities are info, warn and error-like levels as defined in the shared type, `[unverified]`.
  - 4. 4. Most exercise rules are info.
  - 5. 5. A rule id is stable and prefixed by its area, such as ex.
  - 6. 6. `ruleInfo(id)` returns the record for help text.
  - 7. 7. Rules can be turned off by the author per course, `proposal`.
  - 8. 8. A test asserts every rule has a non-empty note.
- **Data:** the rule list.
- **API and events:** none.
- **UI:** a rule help popover.
- **Repo placement:** `packages/core/src/curriculum/authoring/report.ts:85` and `exercise-lint.ts:24`.
- **Dependencies:** LMS-307.
- **Acceptance:**
  - [ ] Every rule has a note.
  - [ ] A rule id is stable.
- **Test plan:** a note test; a prefix test; a lookup test.
- **Sources:** `packages/core/src/curriculum/authoring/exercise-lint.ts:24` to `:48` and `report.ts:85`.
- **Baseline:** `[x]` exists, turning off is `[ ]`.
- **Arabic and RTL:** Rule titles are English, Arabic titles are a gap.

### LMS-309 Prompt length rules

- **Parent / sub-features:** LMS-307.
- **What it does:** Very short and very long prompts are flagged gently.
- **Rules and edge cases:**
  - 1. 1. A prompt under 4 words is info, with the note that card style recall is fine.
  - 2. 2. A prompt over 160 words is info, with the note that case studies need length.
  - 3. 3. Words are counted by whitespace.
  - 4. 4. Arabic prompts are counted the same way.
  - 5. 5. A hit does not block saving.
  - 6. 6. A hit can be dismissed.
  - 7. 7. A dismissal is kept with the course.
  - 8. 8. A test asserts a 3 word and a 161 word prompt each give a finding and a 4 and a 160 word prompt do not.
- **Data:** dismissals `[unverified]`.
- **API and events:** none.
- **UI:** a finding row with a dismiss button.
- **Repo placement:** `packages/core/src/curriculum/authoring/exercise-lint.ts:25` and `:32`.
- **Dependencies:** LMS-307.
- **Acceptance:**
  - [ ] The bounds are exact.
  - [ ] A hit never blocks.
- **Test plan:** a bound test; a dismiss test; an Arabic test.
- **Sources:** `packages/core/src/curriculum/authoring/exercise-lint.ts:25` to `:38`.
- **Baseline:** `[x]` the rules exist, dismissal storage `[ ]`.
- **Arabic and RTL:** Whitespace splitting works for Arabic.

### LMS-310 Lint a lesson's mix of exercises

- **Parent / sub-features:** LMS-307.
- **What it does:** A lesson is checked for the balance of its exercise types and answer positions.
- **Rules and edge cases:**
  - 1. 1. `lintLessonMix` checks the kinds of exercises in one lesson.
  - 2. 2. `mcqPositionStats` counts where the right answer sits in multiple choice items.
  - 3. 3. A lesson whose right answers are mostly in one position gets an info finding.
  - 4. 4. Small lessons are not flagged, since the numbers are too small.
  - 5. 5. The check reads positions only and never the text.
  - 6. 6. The finding says when it is fine.
  - 7. 7. The position check follows shuffle settings, since a shuffled item has no fixed position, `[unverified]`.
  - 8. 8. A test builds 10 items with answer 1 in each and asserts a finding, and 3 items give none.
- **Data:** none.
- **API and events:** none.
- **UI:** a finding with a position histogram.
- **Repo placement:** `packages/core/src/curriculum/authoring/exercise-lint.ts:900` and `:959`.
- **Dependencies:** LMS-307.
- **Acceptance:**
  - [ ] Small lessons are not flagged.
  - [ ] The position bias is flagged.
- **Test plan:** a bias test; a small test; a shuffle test.
- **Sources:** `packages/core/src/curriculum/authoring/exercise-lint.ts:900` to `:975`.
- **Baseline:** `[x]` the functions exist, thresholds `[unverified]`.
- **Arabic and RTL:** The histogram mirrors.

### LMS-311 The Markdown review export

- **Parent / sub-features:** LMS-307.
- **What it does:** The report can be exported as Markdown for an author to share or keep.
- **Rules and edge cases:**
  - 1. 1. `reportToMarkdown` takes a report and a title, default Course review.
  - 2. 2. The output starts with the title and the disclaimer.
  - 3. 3. Findings are grouped by rule and listed with their path.
  - 4. 4. The export holds no learner data.
  - 5. 5. It holds no card text beyond the short clip in each finding.
  - 6. 6. The file is built on the device.
  - 7. 7. Findings that were dismissed are marked and not hidden, `proposal`.
  - 8. 8. A test exports a report with 3 findings and asserts the title, the disclaimer and 3 paths.
- **Data:** none.
- **API and events:** none.
- **UI:** an export button.
- **Repo placement:** `packages/core/src/curriculum/authoring/report.ts:90`.
- **Dependencies:** LMS-307.
- **Acceptance:**
  - [ ] The disclaimer is in the file.
  - [ ] No learner data is in the file.
- **Test plan:** a content test; a no-learner test; a path test.
- **Sources:** `packages/core/src/curriculum/authoring/report.ts:90` to `:110`.
- **Baseline:** `[x]` exists, dismissal marks `[ ]`.
- **Arabic and RTL:** The Markdown keeps text direction marks around Arabic clips, `proposal`.

### LMS-312 Running the analysis

- **Parent / sub-features:** LMS-307.
- **What it does:** The analysis is pure, bounded and runs on a validated course only.
- **Rules and edge cases:**
  - 1. 1. `analyzeCourse` takes a validated course and options.
  - 2. 2. It runs the exercise, alignment and other rule groups.
  - 3. 3. It never changes the course.
  - 4. 4. It makes the same report for the same course.
  - 5. 5. A very large course of 500 lessons completes within 5 seconds, `proposal`.
  - 6. 6. An invalid course is refused with a pointer to validation.
  - 7. 7. Findings carry a path to the item.
  - 8. 8. A test analyses the same course twice and asserts equal reports and an unchanged input.
- **Data:** none.
- **API and events:** none.
- **UI:** an analyse button with a count.
- **Repo placement:** `packages/core/src/curriculum/authoring/report.ts:60`.
- **Dependencies:** LMS-307.
- **Acceptance:**
  - [ ] The analysis is pure.
  - [ ] An invalid course is refused.
- **Test plan:** a determinism test; a no-mutation test; a large-course test.
- **Sources:** `packages/core/src/curriculum/authoring/report.ts:60` to `:84`.
- **Baseline:** `[x]` exists, the time bound is a proposal.
- **Arabic and RTL:** Not applicable.
