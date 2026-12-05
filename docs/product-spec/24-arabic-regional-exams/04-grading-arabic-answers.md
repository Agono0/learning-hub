# 24.4 Grading, scoring and Arabic answer rules (detailed entries)

**Status:** reachable - `apps/web/app/exam-sim/sitting/page.tsx` exists and the import graph reaches it; `apps/web/tests/l9-route-identity-matrix.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md`. Grading always runs server-side on the saved answers; the client never grades. Arabic answer policy follows `../research/diacritics-keyboard-inventory-09.md` (per-deck and per-task policy, design-only).

## Why these baselines were wrong in the same direction

One fact explains both things this file got wrong. The grading engine shipped in `packages/core/src/exam-sim/` with tests, and no surface ever called it: `apps/web/app/exam-sim/sitting/page.tsx` renders `ExamSittingStudio`, which imports nothing from `@instinct/core`, and a grep for `scoreSection`, `assembleSection` or `gradeTyped` outside `packages/core/` returns no hits. Because nobody connected the two halves, nothing contradicted the claim that the grading did not exist, and nothing contradicted the citation of `ExamGradedResult.results`, a symbol that appears nowhere in the repository. Seven entries carried that same citation. A baseline is only as good as the thing it names, and these named something that was never there.

### ARE-040 Grading pipeline and states

- **Parent / sub-features:** ARE-027. Children: ARE-041..049 per-type rules.
- **What it does:** one grading pipeline takes a submitted or expired attempt and produces the stored result; every attempt passes through the same states.
- **Rules and edge cases:**
  1. States: submitted, grading, graded, grading_failed. The client polls while grading; a failure keeps the answers and retries.
  2. Grading is idempotent: re-running it on a graded attempt returns the same result.
  3. The result stores the profile version id and scoring rule id used (ARE-004, ARE-006).
  4. Grading reads the answer rows frozen at the end instant (ARE-026), never live card content, except display snippets resolved at render time.
  5. A grading_failed attempt older than 24 hours (`proposal`) surfaces to the user with a retry action and keeps the exam reviewable but unscored.
- **Data:** Attempt row gains gradingState and gradedAt; result JSON on the attempt.
- **API and events:** Submit triggers grading; attempt GET exposes the state and result.
- **UI:** Grading interstitial, results screen, the failed state with retry.
- **Repo placement:** Grading route and `packages/core/src/exam-sim/scoring.ts` (new).
- **Dependencies:** ARE-004, ARE-006, ARE-026, ARE-027.
- **Acceptance:**
  - [ ] Re-grading a graded attempt returns an identical result (test).
  - [ ] A forced grader exception leaves answers intact and the retry succeeds (test).
- **Test plan:** Handler state machine tests; unit scoring; manual.
- **Sources:** Our design; `ExamGradedResult` shape verified.
- **Baseline:** [~] result type exists; pipeline states are new.
- **Arabic and RTL:** State messages are catalog entries.

### ARE-041 Diacritics grading policy per deck and task

- **Parent / sub-features:** ARE-040. Related: ARB-003.
- **What it does:** Arabic typed answers grade under the deck's diacritics policy, and decks whose task is diacritics itself always grade diacritic errors as errors.
- **Rules and edge cases:**
  1. Three levels, shared with ARB-003: strict, ignore diacritics, ignore diacritics and hamza.
  2. Mark, spelling and vocalization tasks force strict, whatever the deck default says; normalization must not hide the errors the task is about (research rule).
  3. Search and discovery stay normalized regardless of deck policy; only grading follows the policy.
  4. The graded review shows which policy was applied in one line, so a wrong mark is explainable.
  5. The policy is per deck with a per-question override on vocalization questions.
- **Data:** Deck settings enum (ARB-003); question-level override on the question record.
- **API and events:** Grading route applies it per question.
- **UI:** Deck settings picker; the policy line on graded answers.
- **Repo placement:** Scoring module; answer checking shared with `packages/core` review code (ARB-003).
- **Dependencies:** ARB-001, ARB-003.
- **Acceptance:**
  - [ ] A meaning deck ignores a missing shadda; a vocalization deck marks it wrong (tests).
  - [ ] The applied policy renders on the review (UI test).
- **Test plan:** Unit grading tables per level; UI.
- **Sources:** Research `diacritics-keyboard-inventory-09.md` (the policy is a stated candidate requirement there).
- **Baseline:** [x] built. `packages/core/src/exam-sim/answer-policy.ts:41` `effectivePolicy` resolves the policy per question from the deck default, the task and a question override; `packages/core/src/exam-sim/grading.ts:147` applies it in `matchTyped` and returns the applied policy so the review can print it. The vocabulary is `packages/core/src/i18n/arabic-text.ts:180` `ANSWER_STRICTNESS` (strict, ignore diacritics, ignore diacritics and hamza) with `MARK_SENSITIVE_DECK_KINDS` at `:184` forcing strict for mark, spelling and vocalization tasks. Not built: the deck settings picker and the policy line on the review, which are UI.
- **Arabic and RTL:** Core Arabic requirement.

### ARE-042 Negative marking detail

- **Parent / sub-features:** ARE-004.
- **What it does:** when a profile enables negative marking, wrong answers subtract a configured fraction; unanswered questions never subtract.
- **Rules and edge cases:**
  1. The fraction is per profile, between 0 and 1 exclusive of 1, and shown before the exam starts.
  2. Partially correct multi-part answers (ARE-043) subtract nothing; negative marking applies to fully wrong answers only.
  3. The floor of any section score is zero: negative marking cannot push a section below zero (`proposal`).
  4. The results screen shows gross score, deductions and final score as three lines when negative marking is on.
- **Data:** Scoring block field negativeFraction (ARE-004).
- **API and events:** Grading response carries the three figures.
- **UI:** Pre-start info line; results breakdown.
- **Repo placement:** Scoring module.
- **Dependencies:** ARE-004, ARE-043.
- **Acceptance:**
  - [ ] A section with all answers wrong lands exactly at zero (test).
  - [ ] The three-line breakdown matches the stored rule (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design; no board-specific fraction adopted.
- **Baseline:** [x] built. `packages/core/src/exam-sim/scoring.ts:60` `scoreSection` deducts `unit * negativeFraction` for a fully wrong answer only (a partial answer under `per_part` subtracts nothing), floors the final at zero and returns gross, deductions and final as the three figures. The fraction is validated in range by `:32` `validateScoringRule` and by `packages/core/src/exam-profiles/validate.ts:171`, and the profile carries it at `packages/core/src/exam-profiles/types.ts:67`. Not built: the pre-start info line and the results breakdown, which are UI.
- **Arabic and RTL:** Breakdown labels are catalog entries; fractions render per LAN-006.

### ARE-043 Partial credit for multi-part answers

- **Parent / sub-features:** ARE-004.
- **What it does:** matching, ordering and multi-blank questions can earn a fraction of their points per correct part.
- **Rules and edge cases:**
  1. Per type, the profile chooses all-or-nothing or per-part credit; the choice shows on the results screen.
  2. Per-part credit divides equally across parts; unequal part weights are not supported in v1 (`proposal`).
  3. A matching question with one wrong pair keeps the correct pairs' credit under per-part mode.
  4. Negative marking (ARE-042) never applies to partially correct answers.
- **Data:** Scoring block field partialCredit: none | per_part.
- **API and events:** Grading response carries per-question earned fraction.
- **UI:** Results per-question rows show the fraction.
- **Repo placement:** Scoring module.
- **Dependencies:** ARE-004, ARE-042.
- **Acceptance:**
  - [ ] A 5-pair matching with 4 correct earns 0.8 under per-part and 0 under all-or-nothing (tests).
- **Test plan:** Unit table.
- **Sources:** Our design.
- **Baseline:** [x] built. `packages/core/src/exam-sim/scoring.ts:47` `earnedFraction` credits each correct part when the rule is `per_part` (`:13`) and is all-or-nothing under `none`; `:60` sums the fractions and rounds once after summing, so thirds do not drift question by question.
- **Arabic and RTL:** Fraction display per LAN-006.

### ARE-044 Multiple choice grading

- **Parent / sub-features:** ARE-040.
- **What it does:** how the multiple choice question type grades, including its edge cases.
- **Rules and edge cases:**
  1. Single-answer choice grades by exact option id match.
  2. Multi-select choice (select all that apply) grades per ARE-043 mode: all-or-nothing on the set, or per-option credit with wrong selections canceling correct ones in per-part mode (`proposal`).
  3. Option order at grading is the shuffled order recorded at assembly, so the stored answer always resolves to the same text.
  4. A question whose correct option was deleted from the card after assembly grades against the snapshot text (ARE-039 placeholder rule).
- **Data:** Answer value JSON per type on the answer row (ARE-023); per-question earned fraction on the result.
- **API and events:** Grading route (ARE-040).
- **UI:** Question renderer per type in the exam-sim page; review rows on results.
- **Repo placement:** Scoring module `packages/core/src/exam-sim/scoring.ts` (new); question renderers in `apps/web/app/exam-sim/` (existing page, new components).
- **Dependencies:** ARE-040, ARE-043.
- **Acceptance:**
  - [ ] A unit grading table covers the rules above for this type.
- **Test plan:** Unit table; UI review snapshot.
- **Sources:** Our design; Arabic rules per research where noted.
- **Baseline:** [x] built. `packages/core/src/exam-sim/grading.ts:175` `gradeChoice`; scored by `packages/core/src/exam-sim/scoring.ts:60` `scoreSection`. The earlier baseline here cited `ExamGradedResult.results`, a symbol that exists nowhere in `packages`; it verified nothing and the grading it called unbuilt was shipped.
- **Arabic and RTL:** Options keep their own direction per content (LAN-003).

### ARE-045 True or false grading

- **Parent / sub-features:** ARE-040.
- **What it does:** how the true or false question type grades, including its edge cases.
- **Rules and edge cases:**
  1. Grades by exact boolean match.
  2. The statement renders with its own direction; the true and false buttons keep fixed positions that mirror in RTL (LAN-004).
  3. A blank answer (never selected) counts as unanswered, not wrong, under every scoring rule.
  4. The key is a single boolean with no accepted-answer list, so the regrade flow (ARE-053) for this type flips every affected attempt or none; the regrade report names the direction of the flip.
  5. Statements that contain a negation in Arabic are flagged at authoring time with a readability hint, because negated true-or-false items are the top authoring error; the hint never blocks saving (`proposal`).
- **Data:** Answer value JSON per type on the answer row (ARE-023); per-question earned fraction on the result.
- **API and events:** Grading route (ARE-040).
- **UI:** Question renderer per type in the exam-sim page; review rows on results.
- **Repo placement:** Scoring module `packages/core/src/exam-sim/scoring.ts` (new); question renderers in `apps/web/app/exam-sim/` (existing page, new components).
- **Dependencies:** ARE-040, ARE-043.
- **Acceptance:**
  - [ ] A unit grading table covers the rules above for this type.
- **Test plan:** Unit table; UI review snapshot.
- **Sources:** Our design; Arabic rules per research where noted.
- **Baseline:** [x] built. `packages/core/src/exam-sim/grading.ts:215` `gradeTrueFalse`; scored by `packages/core/src/exam-sim/scoring.ts:60` `scoreSection`. The earlier baseline here cited `ExamGradedResult.results`, a symbol that exists nowhere in `packages`; it verified nothing and the grading it called unbuilt was shipped.
- **Arabic and RTL:** Button labels are catalog entries.

### ARE-046 Typed answer grading

- **Parent / sub-features:** ARE-040.
- **What it does:** how the typed answer question type grades, including its edge cases.
- **Rules and edge cases:**
  1. Compares under the deck's diacritics policy (ARE-041) after trimming and whitespace folding.
  2. Case folding applies to Latin text only; Arabic has no case.
  3. Leading and trailing tatweel typed by the learner is stripped for matching.
  4. Multiple accepted answers on the key: any match passes; the review shows the canonical first answer.
- **Data:** Answer value JSON per type on the answer row (ARE-023); per-question earned fraction on the result.
- **API and events:** Grading route (ARE-040).
- **UI:** Question renderer per type in the exam-sim page; review rows on results.
- **Repo placement:** Scoring module `packages/core/src/exam-sim/scoring.ts` (new); question renderers in `apps/web/app/exam-sim/` (existing page, new components).
- **Dependencies:** ARE-040, ARE-043.
- **Acceptance:**
  - [ ] A unit grading table covers the rules above for this type.
- **Test plan:** Unit table; UI review snapshot.
- **Sources:** Our design; Arabic rules per research where noted.
- **Baseline:** [x] built. `packages/core/src/exam-sim/grading.ts:225` `gradeTyped`; scored by `packages/core/src/exam-sim/scoring.ts:60` `scoreSection`. The earlier baseline here cited `ExamGradedResult.results`, a symbol that exists nowhere in `packages`; it verified nothing and the grading it called unbuilt was shipped.
- **Arabic and RTL:** Core Arabic requirement; uses ARB-001 folding at the deck's strictness.

### ARE-047 Matching grading

- **Parent / sub-features:** ARE-040.
- **What it does:** how the matching question type grades, including its edge cases.
- **Rules and edge cases:**
  1. Each pair grades against its recorded pair id, not position, so shuffled columns grade correctly.
  2. Per-part credit follows ARE-043.
  3. A pair whose target was deleted after assembly counts as wrong with the snapshot shown, not as an error.
  4. A target used in two pairs is an authoring error caught by the health check (ARE-017), not something grading must arbitrate.
  5. An unmatched learner pairing (a source left unpaired) counts that pair as wrong in all-or-nothing mode and simply earns no credit in per-part mode; unpaired is never unanswered because the question as a whole was attempted.
  6. Column shuffle order is recorded at assembly (ARE-012 seed) so the review screen shows the pairing the learner actually saw.
- **Data:** Answer value JSON per type on the answer row (ARE-023); per-question earned fraction on the result.
- **API and events:** Grading route (ARE-040).
- **UI:** Question renderer per type in the exam-sim page; review rows on results.
- **Repo placement:** Scoring module `packages/core/src/exam-sim/scoring.ts` (new); question renderers in `apps/web/app/exam-sim/` (existing page, new components).
- **Dependencies:** ARE-040, ARE-043.
- **Acceptance:**
  - [ ] A unit grading table covers the rules above for this type.
- **Test plan:** Unit table; UI review snapshot.
- **Sources:** Our design; Arabic rules per research where noted.
- **Baseline:** [x] built. `packages/core/src/exam-sim/grading.ts:246` `gradeMatching`; scored by `packages/core/src/exam-sim/scoring.ts:60` `scoreSection`. The earlier baseline here cited `ExamGradedResult.results`, a symbol that exists nowhere in `packages`; it verified nothing and the grading it called unbuilt was shipped.
- **Arabic and RTL:** Columns lay out per content direction.

### ARE-048 Ordering grading

- **Parent / sub-features:** ARE-040.
- **What it does:** how the ordering question type grades, including its edge cases.
- **Rules and edge cases:**
  1. Grades by exact sequence under all-or-nothing mode.
  2. Per-part mode credits each item that sits in its correct absolute position (`proposal` rule; relative-pair scoring is out of scope for v1).
  3. Ties in display height or wrapping never change the recorded order; the order is data, not pixels.
- **Data:** Answer value JSON per type on the answer row (ARE-023); per-question earned fraction on the result.
- **API and events:** Grading route (ARE-040).
- **UI:** Question renderer per type in the exam-sim page; review rows on results.
- **Repo placement:** Scoring module `packages/core/src/exam-sim/scoring.ts` (new); question renderers in `apps/web/app/exam-sim/` (existing page, new components).
- **Dependencies:** ARE-040, ARE-043.
- **Acceptance:**
  - [ ] A unit grading table covers the rules above for this type.
- **Test plan:** Unit table; UI review snapshot.
- **Sources:** Our design; Arabic rules per research where noted.
- **Baseline:** [x] built. `packages/core/src/exam-sim/grading.ts:278` `gradeOrdering`; scored by `packages/core/src/exam-sim/scoring.ts:60` `scoreSection`. The earlier baseline here cited `ExamGradedResult.results`, a symbol that exists nowhere in `packages`; it verified nothing and the grading it called unbuilt was shipped.
- **Arabic and RTL:** The list direction mirrors in RTL.

### ARE-049 Fill the blank grading

- **Parent / sub-features:** ARE-040.
- **What it does:** how the fill the blank question type grades, including its edge cases.
- **Rules and edge cases:**
  1. Each blank grades independently as a typed answer (ARE-046) with its own accepted answers.
  2. Per-blank credit follows ARE-043.
  3. Blank markers in the passage render inline with an isolate so surrounding Arabic punctuation stays on the right side (bidi isolation rule from research).
- **Data:** Answer value JSON per type on the answer row (ARE-023); per-question earned fraction on the result.
- **API and events:** Grading route (ARE-040).
- **UI:** Question renderer per type in the exam-sim page; review rows on results.
- **Repo placement:** Scoring module `packages/core/src/exam-sim/scoring.ts` (new); question renderers in `apps/web/app/exam-sim/` (existing page, new components).
- **Dependencies:** ARE-040, ARE-043.
- **Acceptance:**
  - [ ] A unit grading table covers the rules above for this type.
- **Test plan:** Unit table; UI review snapshot.
- **Sources:** Our design; Arabic rules per research where noted.
- **Baseline:** [x] built. `packages/core/src/exam-sim/grading.ts:305` `gradeFillBlank`; scored by `packages/core/src/exam-sim/scoring.ts:60` `scoreSection`. The earlier baseline here cited `ExamGradedResult.results`, a symbol that exists nowhere in `packages`; it verified nothing and the grading it called unbuilt was shipped.
- **Arabic and RTL:** Blank inputs use dir=auto; isolation per `cldr-arabic-numbers-dates-bidi-04.md`.

### ARE-050 Numeric answer grading

- **Parent / sub-features:** ARE-040.
- **What it does:** how the numeric question type grades, including its edge cases.
- **Rules and edge cases:**
  1. Parses Western and Arabic-Indic digits and both decimal separators before comparing (ARE-016).
  2. Grades within the inclusive tolerance; the review shows the accepted range.
  3. Unit-graded questions compare the normalized unit string after case fold; Arabic unit aliases are per-question accepted lists, never a global guess.
- **Data:** Answer value JSON per type on the answer row (ARE-023); per-question earned fraction on the result.
- **API and events:** Grading route (ARE-040).
- **UI:** Question renderer per type in the exam-sim page; review rows on results.
- **Repo placement:** Scoring module `packages/core/src/exam-sim/scoring.ts` (new); question renderers in `apps/web/app/exam-sim/` (existing page, new components).
- **Dependencies:** ARE-040, ARE-043.
- **Acceptance:**
  - [ ] A unit grading table covers the rules above for this type.
- **Test plan:** Unit table; UI review snapshot.
- **Sources:** Our design; Arabic rules per research where noted.
- **Baseline:** [x] built. `packages/core/src/exam-sim/grading.ts:336` `gradeNumeric` and `:116` `parseExamNumber` for units and Arabic-Indic digits; scored by `packages/core/src/exam-sim/scoring.ts:60` `scoreSection`. The earlier baseline here cited `ExamGradedResult.results`, a symbol that exists nowhere in `packages`; it verified nothing and the grading it called unbuilt was shipped.
- **Arabic and RTL:** Digit parsing per CLDR numeral families.

### ARE-051 Dictation grading

- **Parent / sub-features:** ARE-040.
- **What it does:** how the dictation question type grades, including its edge cases.
- **Rules and edge cases:**
  1. Grades as a typed answer under the deck's policy; vocalization decks force strict (ARE-041).
  2. The accepted form displays fully vowelled on the review regardless of policy, so the learner sees the target.
  3. Homophone acceptance (same sound, different spelling) is per question through the accepted-answers list, never automatic.
- **Data:** Answer value JSON per type on the answer row (ARE-023); per-question earned fraction on the result.
- **API and events:** Grading route (ARE-040).
- **UI:** Question renderer per type in the exam-sim page; review rows on results.
- **Repo placement:** Scoring module `packages/core/src/exam-sim/scoring.ts` (new); question renderers in `apps/web/app/exam-sim/` (existing page, new components).
- **Dependencies:** ARE-040, ARE-043.
- **Acceptance:**
  - [ ] A unit grading table covers the rules above for this type.
- **Test plan:** Unit table; UI review snapshot.
- **Sources:** Our design; Arabic rules per research where noted.
- **Baseline:** [ ] not built. The earlier baseline here cited `ExamGradedResult.results`, a symbol that exists nowhere in `packages`; it verified nothing. What exists is `packages/core/src/exam-sim/grading.ts:225` `gradeTyped`, which grades a typed answer and knows nothing about dictation.
- **Arabic and RTL:** Core Arabic requirement.

### ARE-052 Oral reading grading

- **Parent / sub-features:** ARE-040.
- **What it does:** how the oral reading question type grades, including its edge cases.
- **Rules and edge cases:**
  1. Self-scored against the rubric rows shown before recording, or teacher-scored on a shared attempt (ARE-008).
  2. No automatic speech scoring in v1: no speech recognition dependency, paid or free (`proposal` scope cut).
  3. The rubric stores one score per row; the question score is their mean under the profile's rule.
  4. Audio stays on the device unless shared (ARE-014 privacy rule).
- **Data:** Answer value JSON per type on the answer row (ARE-023); per-question earned fraction on the result.
- **API and events:** Grading route (ARE-040).
- **UI:** Question renderer per type in the exam-sim page; review rows on results.
- **Repo placement:** Scoring module `packages/core/src/exam-sim/scoring.ts` (new); question renderers in `apps/web/app/exam-sim/` (existing page, new components).
- **Dependencies:** ARE-040, ARE-043.
- **Acceptance:**
  - [ ] A unit grading table covers the rules above for this type.
- **Test plan:** Unit table; UI review snapshot.
- **Sources:** Our design; Arabic rules per research where noted.
- **Baseline:** [~] the rules are built as pure modules with tests in `packages/core/tests/exam-grading-gaps.test.ts`: `packages/core/src/exam-sim/oral-reading.ts:7` RubricRow, `packages/core/src/exam-sim/oral-reading.ts:21` speechScoring, `packages/core/src/exam-sim/oral-reading.ts:26` validateRubricScores, `packages/core/src/exam-sim/oral-reading.ts:45` questionScoreFromRubric, `packages/core/src/exam-sim/oral-reading.ts:60` rubricScorer. The rubric rows with their bilingual labels, the v1 refusal of automatic speech scoring, per-row validation, the mean question score rounded once, and the self-versus-teacher scorer. Not built: the route handler and the exam page that call these, so the acceptance line stays unticked.
- **Arabic and RTL:** Rubric rows are bilingual fields.

### ARE-053 Regrade after an answer-key fix

- **Parent / sub-features:** ARE-040.
- **What it does:** when a teacher fixes a wrong answer key, affected attempts can regrade; regrading creates a new result version, never edits history.
- **Rules and edge cases:**
  1. Regrade runs on demand per attempt or for all attempts of a profile version, and reports how many scores changed.
  2. The old result stays attached to the attempt as a prior version with the reason 'answer key corrected'.
  3. Learners see the regrade as a note on their results screen with the old and new score.
  4. Regrade never changes study state (reviews already done stand).
- **Data:** Result versions table (new). New migration, number assigned at implementation.
- **API and events:** Regrade route under profile handlers (owner only).
- **UI:** Owner action with the change count; learner note on results.
- **Repo placement:** Profile handlers; scoring module.
- **Dependencies:** ARE-040, ARE-006.
- **Acceptance:**
  - [ ] Regrade after a key fix updates only affected questions (test).
  - [ ] Prior result versions remain readable (test).
- **Test plan:** Handler; unit; manual.
- **Sources:** Our design.
- **Baseline:** [~] built and wired for courses, not for exam sittings. `packages/core/src/grading/changes.ts:22` `canRegrade`, `:66` `canRequestRegrade`, `:27` `changeRecord` and `:56` `changeNotice`. Called by `apps/web/src/server/handlers/curriculum/grading/route.ts:21` (imports `regrade`) with `action: 'regrade'` at `apps/web/src/components/CourseGradingPanel.tsx:294`, and read back in `LearnerRecordPanel.tsx`. Not built: the same regrade on an exam sitting, which is where ARE-053 applies.
- **Arabic and RTL:** Note strings are catalog entries.

### ARE-054 Teacher score override

- **Parent / sub-features:** ARE-053.
- **What it does:** a teacher can override a question's grade on a shared attempt (essay-style judgment), with the override visible to the learner.
- **Rules and edge cases:**
  1. Override sets a question to correct, wrong or a fractional credit, with a required one-line reason.
  2. The attempt total recomputes under the profile rule and stores a new result version (ARE-053).
  3. The learner sees the override marker and the reason on the review.
  4. Only the workspace role that owns grading can override (PRM-012 family); self-overrides on solo exams do not exist.
- **Data:** Override rows on the result version.
- **API and events:** Override route under attempt handlers with role check.
- **UI:** Teacher review screen; learner marker.
- **Repo placement:** Attempt handlers; scoring module.
- **Dependencies:** ARE-053, PRM-012.
- **Acceptance:**
  - [ ] Override recomputes the total (test).
  - [ ] The reason is required (validation test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built. No teacher score override exists in the exam path: `packages/core/src/exam-sim/` has no override export, and the grading route's actions do not include one.
- **Arabic and RTL:** Reason displays in its written direction (LAN-003).

### ARE-055 Grade visibility timing

- **Parent / sub-features:** ARE-040.
- **What it does:** a profile can delay results: show immediately, show after all sections finish, or show at a set date, so a teacher can run a sitting and release grades together.
- **Rules and edge cases:**
  1. Immediate is the default; delayed modes show a 'results pending' state with the release rule named.
  2. During a delay the learner can review nothing, not even their own answers, so delayed sittings stay fair.
  3. Release happens server-side; the client cannot fetch the result early (authorization check, not just hidden UI).
  4. A teacher can release early; the release is logged.
- **Data:** Profile config resultsRelease: immediate | on_finish_all | at_date.
- **API and events:** Results GET returns 403 with the release state until released.
- **UI:** Pending state; teacher release action.
- **Repo placement:** Grading route; profile config.
- **Dependencies:** ARE-040.
- **Acceptance:**
  - [ ] Results GET before release returns 403 (handler test).
  - [ ] Early release logs and notifies the in-app inbox.
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [~] the rules are built as pure modules with tests in `packages/core/tests/exam-grading-gaps.test.ts`: `packages/core/src/exam-sim/visibility.ts:7` ResultsRelease, `packages/core/src/exam-sim/visibility.ts:29` releaseVerdict, `packages/core/src/exam-sim/visibility.ts:51` resultFetchStatus, `packages/core/src/exam-sim/visibility.ts:58` teacherRelease. The three release modes, the verdict with the pending reason named, the 403 refusal rather than a hidden button, and the teacher release as an authored event. Not built: the route handler and the exam page that call these, so the acceptance line stays unticked.
- **Arabic and RTL:** Pending-state strings are catalog entries.

### ARE-056 Answer key authoring and review

- **Parent / sub-features:** ARE-010.
- **What it does:** every auto-graded question has an answer key authored at card or question level, and the profile editor surfaces questions with missing or suspicious keys.
- **Rules and edge cases:**
  1. A question without a key cannot join an auto-graded exam; the health check (ARE-017) lists it.
  2. Keys carry accepted-answer lists for typed questions (ARE-046).
  3. A 'review keys' view lets a teacher scan all keys of a profile before sharing it.
  4. Key edits version with the profile (ARE-006) and trigger the regrade offer (ARE-053) when attempts exist.
- **Data:** Key fields on the question record; health-check report.
- **API and events:** Key review route under profile handlers.
- **UI:** Key review table; missing-key warnings in the editor.
- **Repo placement:** Profile handlers; assembly module.
- **Dependencies:** ARE-017, ARE-046, ARE-053.
- **Acceptance:**
  - [ ] Assembly refuses a keyless auto-graded question with the question named (test).
- **Test plan:** Unit; handler; UI.
- **Sources:** Our design.
- **Baseline:** [~] the rules are built as pure modules with tests in `packages/core/tests/exam-grading-gaps.test.ts`: `packages/core/src/exam-sim/key-review.ts:25` keyGaps, `packages/core/src/exam-sim/key-review.ts:30` assemblyRefusal, `packages/core/src/exam-sim/key-review.ts:48` keyReviewRows, `packages/core/src/exam-sim/key-review.ts:65` keyEditConsequence. The keyless questions named, the assembly refusal that names the question, the review table with suspicious keys flagged, and the regrade offer on a key edit. Not built: the route handler and the exam page that call these, so the acceptance line stays unticked.
- **Arabic and RTL:** Keys render per content direction.

### ARE-057 Score analytics for the learner

- **Parent / sub-features:** ARE-032.
- **What it does:** per-profile analytics across attempts: score trend, per-section means, per-level means, and time used per section.
- **Rules and edge cases:**
  1. All figures compute from stored results; no figure is estimated.
  2. With one attempt, the view shows that attempt only, no fabricated trend.
  3. Per-question-type accuracy helps pick what to practice; each row links to a filtered review session (ARE-031).
  4. Analytics respect the archive rules (ARE-019): archived profiles keep their history readable.
- **Data:** Reads result JSON across attempts.
- **API and events:** Analytics route per profile.
- **UI:** Analytics tab on the profile.
- **Repo placement:** Profile page; scoring data.
- **Dependencies:** ARE-031, ARE-032.
- **Acceptance:**
  - [ ] A fixture of three attempts computes the stated means (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built. There is no exam-scoped score analytics export: `packages/core/src/` has no analytics module for exam attempts, and the exam-sim modules report per-paper scores only.
- **Arabic and RTL:** Chart numerals per LAN-006; labels are catalog entries.

### ARE-058 Grading audit log

- **Parent / sub-features:** ARE-040.
- **What it does:** every grading-relevant event on an attempt is logged: start, saves, submit, expiry, grading runs, regrades, overrides.
- **Rules and edge cases:**
  1. The log is append-only and visible to the attempt owner; teachers see it for shared attempts.
  2. Log rows carry server timestamps only.
  3. The log answers 'was this answer saved before time ran out' without ambiguity (ARE-026 cutoff).
  4. Log retention follows the attempt: deleting an attempt deletes its log.
- **Data:** Attempt event log table (new). New migration, number assigned at implementation.
- **API and events:** Log route per attempt.
- **UI:** Details expander on the attempt page.
- **Repo placement:** Attempt repo; grading route.
- **Dependencies:** ARE-026, ARE-040.
- **Acceptance:**
  - [ ] A disputed cutoff is decidable from the log alone (fixture test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [~] the rules are built as pure modules with tests in `packages/core/tests/exam-grading-gaps.test.ts`: `packages/core/src/exam-sim/audit-log.ts:16` AttemptEvent, `packages/core/src/exam-sim/audit-log.ts:32` appendEvent, `packages/core/src/exam-sim/audit-log.ts:40` savedBeforeCutoff, `packages/core/src/exam-sim/audit-log.ts:53` attemptTimeline, `packages/core/src/exam-sim/audit-log.ts:58` deleteAttemptLog. The event shape with server timestamps, the append-only write, the cutoff answer computed from the log, server-time ordering and retention that follows the attempt. Not built: the route handler and the exam page that call these, so the acceptance line stays unticked.
- **Arabic and RTL:** Event names are catalog entries; timestamps follow zone and numeral settings.

### ARE-059 Zero-score and empty-exam edge cases

- **Parent / sub-features:** ARE-040.
- **What it does:** the degenerate results are specified: all unanswered, all wrong, zero-question sections, and immediate submit.
- **Rules and edge cases:**
  1. All unanswered scores 0 with no negative marking applied (ARE-042).
  2. An immediate submit grades as all unanswered and is not treated as an error.
  3. A zero-question section (allowed only in non-counted practice sections) shows no bar on results (ARE-029).
  4. A score of exactly the pass threshold passes (inclusive bound, `proposal`).
- **Data:** None new.
- **API and events:** Grading route.
- **UI:** Results states for each case.
- **Repo placement:** Scoring module.
- **Dependencies:** ARE-040, ARE-042.
- **Acceptance:**
  - [ ] Each case has a grading unit test and a results snapshot.
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [~] partial. The zero floor is enforced at `packages/core/src/exam-sim/scoring.ts:60` `scoreSection` (`Math.max(0, gross - deductions)`), so a section of wrong answers lands at zero. Not built: the empty-exam and zero-question cases, which nothing refuses or reports.
- **Arabic and RTL:** State strings are catalog entries.
