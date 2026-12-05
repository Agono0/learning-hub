# 10.11 Practice exercises, grading and partial credit

Header: repo read at branch head `0ebd8a0b` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the practice engine as a product surface: the exercise types, the authoring contract other people's AIs produce against, grading on the server, partial credit, and what a learner sees after answering. Curriculum authoring is `09-curriculum-authoring.md`; the review session that consumes a grade is `04-review-session-and-card-state.md`.

Read in the tree before writing:

- `packages/core/src/practice/schema.ts` declares 12 exercise types as zod schemas: `mcq`, `multi`, `truefalse`, `numeric`, `typein`, `cloze`, `ordering`, `parsons`, `matching`, `categorize`, `freetext`, `code`. The file header states it is a public contract other people's AIs produce, and that it must be extended additively and never repurpose a field. Its comment also states the reason for the count: varied retrieval formats and matching the format to the skill (recognition, recall, production), with production formats giving the strongest testing effect.
- Every exercise shares `id`, `prompt` (Markdown with KaTeX), `explanation`, `hint`, `skill` (linking to the skill graph) and `difficulty` 1 to 5.
- `packages/core/src/practice/grade.ts` holds `gradeExercise(exercise, answer)` returning one `GradeResult`, `scoreToGrade(score)` mapping a score to an FSRS grade, `clozeBlanks` and `clozePrompt`. Its header states that grading runs on the backend and is never trusted from the UI so XP, FSRS and mastery stay honest, and that partial credit for `multi`, `ordering`, `matching`, `categorize` and `cloze` gives the FSRS grade, so "almost right" schedules sooner than "right".
- `packages/core/src/practice/catalog.ts` exports `EXERCISE_CATALOG` with a label, a `trains` value and a minimal valid example per type, used by the curriculum prompt template, the docs and the UI pickers.

### PRX-001 Twelve types, one shared contract, extended additively

- **Parent / sub-features:** root of 10.11. Children PRX-002 (authoring contract), PRX-003 (grading). Related CUR-001.
- **What it does:** The practice engine offers twelve exercise types behind one schema set, and a change to that contract is additive so an exercise produced by an older author still loads.
- **Rules and edge cases:**
  - 1. The twelve types are fixed by `schema.ts` and listed in `EXERCISE_CATALOG`; a type not in both does not exist.
  - 2. A new field is optional with a default, and an existing field is never repurposed, because the header calls this a public contract for other people's AIs.
  - 3. A removed field is a new type, not a change to an old one.
  - 4. Every type shares `prompt`, and `prompt` is Markdown with KaTeX, so a formula renders the same in every type.
  - 5. `skill` is optional and, when present, links to the skill graph so mastery accrues to the right skill (CRS-003).
  - 6. `difficulty` is 1 to 5 and is authored, not inferred from a learner's history.
  - 7. `hint` is shown only on request, and using it is recorded so a later analysis can see whether hints correlate with wrong answers.
  - 8. `explanation` is shown after answering, never before, including on a second attempt.
  - 9. An exercise whose type is unknown to this build is skipped with a reported reason rather than rendered as a broken card.
  - 10. A test round-trips one example of every type from `EXERCISE_CATALOG` through the schema, so the catalog cannot drift from the contract.
- **Data:** exercises are stored inside lesson and curriculum content (LHCF); no separate table.
- **API and events:** practice routes in the server's advanced area. Events `practice.answered`.
- **UI:** the exercise renderer and the type picker in authoring.
- **Repo placement:** `packages/core/src/practice/schema.ts`, `catalog.ts` (exist), tests (`new` for the catalog round trip).
- **Dependencies:** CUR-001, CRS-003, PRX-003.
- **Acceptance:**
  - [ ] Every catalog type round-trips through its schema.
  - [ ] An unknown type is skipped with a reason.
  - [ ] An explanation never appears before an answer.
  - [ ] Hint use is recorded.
  - [ ] A field removal fails the contract test.
- **Test plan:** a catalog round-trip test; an unknown-type test; an explanation-ordering test; a hint-recording test.
- **Sources:** our design; the schema header's contract rule and the catalog are read directly.
- **Baseline:** `[~]` the 12 schemas, the catalog and the shared base fields exist; the contract test does not.
- **Arabic and RTL:** Prompts and options keep their direction; a mixed Arabic and Latin prompt renders per its own marks, and KaTeX stays left to right inside a right-to-left paragraph.

### PRX-002 An AI-authored exercise is validated before a learner sees it

- **Parent / sub-features:** PRX-001. Children PRX-002.1 (validation), PRX-002.2 (rejection), PRX-002.3 (provenance).
- **What it does:** An exercise produced by a model or an imported curriculum is validated against the schema and against its own answer key before it can be practised, and a rejected exercise is reported rather than shown.
- **Rules and edge cases:**
  - 1. Validation is the zod schema plus the type's own consistency rules, for example `mcq.answer` below the option count, which `schema.ts` already refines.
  - 2. An exercise with an answer key that does not grade to full score against itself is rejected, because an authoring bug would otherwise reach a learner as an impossible question.
  - 3. A rejected exercise is reported with its position in the source, its type and the failing rule, and the rest of the set still imports.
  - 4. Provenance is stored: authored by a person, generated by a model, or imported, with the model or source named where known.
  - 5. A generated exercise is marked in the UI as generated, so a learner knows the difference.
  - 6. An exercise whose `skill` does not exist in the graph is accepted with the skill dropped and a report line, because a missing skill is not a reason to lose the exercise.
  - 7. A `code` exercise states its language, and validation refuses one without it.
  - 8. A `numeric` exercise states its tolerance and unit, and validation refuses an empty tolerance rather than guessing exact equality.
  - 9. The same validation runs on import, on generation and on edit, so a hand-edited exercise cannot bypass it.
  - 10. The rejection report is downloadable, so an author can fix the source in one pass.
- **Data:** provenance fields inside the exercise record (`new`).
- **API and events:** validation on the authoring and import paths. Events `practice.exercise.rejected`.
- **UI:** the authoring report and the generated badge.
- **Repo placement:** core `packages/core/src/practice/validate.ts` (`new`), tests with fixtures (`new`).
- **Dependencies:** PRX-001, PRX-003, CUR-002.
- **Acceptance:**
  - [ ] A self-inconsistent answer key is rejected.
  - [ ] A rejected exercise does not stop the rest of the set.
  - [ ] Provenance is stored and shown.
  - [ ] A `code` exercise without a language is refused.
  - [ ] A `numeric` exercise without a tolerance is refused.
  - [ ] The same validation runs on all three paths.
- **Test plan:** a self-grading test per type; a partial-import test; a provenance test; a language and tolerance test.
- **Sources:** our design; the `mcq` refine and the `code` and `numeric` fields are read in `schema.ts`.
- **Baseline:** `[ ]` there is no self-grading check and no provenance field.
- **Arabic and RTL:** A rejected report keeps the source text as authored; the report table mirrors.

### PRX-003 Grading runs on the server, and partial credit is honest

- **Parent / sub-features:** PRX-001. Children PRX-003.1 (server), PRX-003.2 (score), PRX-003.3 (feedback).
- **What it does:** An answer is graded by `gradeExercise` on the server, a score becomes an FSRS grade through `scoreToGrade`, and a partially correct answer earns partial credit and schedules sooner than a full one.
- **Rules and edge cases:**
  - 1. The client never sends a grade; it sends the answer, and the server computes the result, because the file header states XP, FSRS and mastery must stay honest.
  - 2. `multi`, `ordering`, `matching`, `categorize` and `cloze` give partial credit, and the score is the fraction correct, not a binary.
  - 3. `scoreToGrade` maps the score to a grade, so "almost right" schedules sooner than "right" and later than "wrong".
  - 4. `freetext` is graded by a stated method (keyword or model) and the method is recorded with the result, so a later dispute can be explained.
  - 5. `code` is graded by the stated runner and its output comparison, and a runner failure is recorded as an error, not as a wrong answer.
  - 6. The `GradeResult` is one shape for every type, so the review session and the XP path do not branch per type.
  - 7. An answer submitted twice for the same exercise and attempt is idempotent, and the second result matches the first.
  - 8. A grade is stored with the exercise id, the attempt, the score and the derived grade, so a later change to `scoreToGrade` does not rewrite history.
  - 9. The learner sees which parts were wrong, not only the score, because partial credit exists to teach.
  - 10. A test grades one example of every type through `gradeExercise` and asserts the `GradeResult` shape and the derived grade.
- **Data:** grades are recorded through the existing review path (`revlog`) with the score and the exercise reference (`new` field).
- **API and events:** practice answer routes. Events `practice.answered`, `practice.graded`.
- **UI:** the answer feedback view with per-part marking.
- **Repo placement:** `packages/core/src/practice/grade.ts` (exists), tests (`new` for the per-type grade table).
- **Dependencies:** PRX-001, SES-003 (review grades), CRS-003.
- **Acceptance:**
  - [ ] A client-sent grade is ignored.
  - [ ] Partial credit produces a middle grade.
  - [ ] A runner failure is recorded as an error.
  - [ ] A duplicate submission returns the first result.
  - [ ] The stored grade keeps its derived value after a mapping change.
  - [ ] Every type's result matches the shared shape.
- **Test plan:** a per-type grade table test; a partial-credit mapping test; an idempotency test; a stored-grade test.
- **Sources:** our design; `grade.ts` and its header are read directly, including the partial-credit list.
- **Arabic and RTL:** Per-part feedback keeps the answer text's direction; the score and the marks are numbers and are locale-formatted.

### PRX-004 A practice set matches the skill it claims to train

- **Parent / sub-features:** PRX-001. Children PRX-004.1 (format), PRX-004.2 (mix), PRX-004.3 (difficulty).
- **What it does:** A practice set states what it trains and uses formats that fit that stage, so recognition is not used to train production and a set is not twelve multiple-choice questions in a row.
- **Rules and edge cases:**
  - 1. `EXERCISE_CATALOG` labels each type as recognition, recall or production, and a set's mix follows the stage it claims.
  - 2. A first exposure uses recognition and recall; a later set moves to production, which the catalog describes as the strongest testing effect.
  - 3. A set with more than a stated share of one type is flagged in authoring, not blocked, because a deliberate drill is legitimate.
  - 4. `difficulty` is used to order a set from warm-up to challenge, and a set that jumps from 1 to 5 is flagged.
  - 5. A skill with no production exercise in its whole course is flagged, because mastery measured only by recognition is weak.
  - 6. The mix rule is a stated ratio per stage, held in one place, and the authoring screen shows the current mix as it is built.
  - 7. A generated set is checked against the mix rule before it is accepted, and the report says which rule it broke.
  - 8. A learner's own practice picker offers the same rule, so a learner choosing formats sees which stage they are training.
  - 9. The rule is `proposal` where it sets a ratio, and the ratio is in one constant rather than scattered.
  - 10. A test builds a set per stage and asserts the mix and the difficulty order.
- **Data:** the mix rule as a constant in core (`new`).
- **API and events:** authoring validation. Events `practice.set.flagged`.
- **UI:** the authoring mix indicator and the learner's format picker.
- **Repo placement:** core `packages/core/src/practice/mix.ts` (`new`), tests (`new`).
- **Dependencies:** PRX-001, PRX-002, CUR-003.
- **Acceptance:**
  - [ ] A set's mix follows its claimed stage.
  - [ ] A single-type set is flagged and not blocked.
  - [ ] A course with no production exercise is flagged.
  - [ ] A generated set is checked before acceptance.
  - [ ] The ratio lives in one constant.
- **Test plan:** a per-stage mix test; a difficulty-order test; a production-coverage test.
- **Sources:** our design; the `trains` labels and their stated rationale are read in `catalog.ts`.
- **Baseline:** `[ ]` no mix rule exists.
- **Arabic and RTL:** The mix indicator mirrors; type labels are translated and the type keys stay ASCII.
