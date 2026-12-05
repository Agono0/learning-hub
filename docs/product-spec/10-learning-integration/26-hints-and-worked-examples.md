# 10.26 Hints and worked examples

Header: repo read at branch head `1dcc051d` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the help a learner gets inside a practice item before they answer: a hint, a partial step, or a worked example after a failure, and what using one costs. The exercise types and their grading are `11-practice-exercises-and-grading.md` (PRX-001 to PRX-004); type-in normalization is `05-card-formats-and-authoring.md` (CRD-003); the confidence capture is `04-review-session-and-card-state.md` (SES-010).

Read in the tree before writing:

- `packages/core/src/practice/schema.ts`, `catalog.ts` and `grade.ts` define twelve exercise types, `EXERCISE_CATALOG` and `gradeExercise`, and grading returns a result with no notion of help used.
- `packages/core/src/free-recall/index.ts` and `packages/core/src/elaborative-interrogation/` produce feedback text after an answer; neither offers help before one.
- `packages/core/src/dual-coding/` and `packages/core/src/explanation/` produce explanation material, which is what a worked example is built from.
- Nothing in the tree records whether a learner asked for help, so "help was used" is a new fact and this file states where it is stored.

### HNT-001 A hint is offered on request, and using one is recorded

- **Parent / sub-features:** root of 10.26. Children HNT-002 (what a hint costs), HNT-003 (worked example after failure).
- **What it does:** A practice item can carry a hint, the learner reveals it when they want it, and the reveal is recorded against the attempt so the result is not treated as an unassisted answer.
- **Rules and edge cases:**
  - 1. A hint is authored per exercise and per step, not generated, so what the learner reads is what the author wrote; a missing hint is simply absent rather than invented.
  - 2. The hint is hidden until asked for, and asking is one action with no confirmation, because a confirmation turns a small help request into a decision.
  - 3. Revealing a hint is recorded on the attempt with the number of hints used, and the count is visible on the result.
  - 4. A hint never reveals the answer itself; an authoring lint refuses a hint that contains the expected answer string, and the refusal names the field.
  - 5. Revealing every hint on an item marks the attempt as assisted, and an assisted attempt is not counted as evidence of mastery anywhere (PRX-004's rule about what counts).
  - 6. A hint is available on the first attempt only; a retry after a failure shows the explanation instead, so a learner is not left hunting for help twice.
  - 7. A test reveals a hint and asserts the attempt records the count and the result shows it.
  - 8. A test authors a hint containing the answer and asserts the lint refuses it.
  - 9. A test asserts an assisted attempt is excluded from mastery evidence.
- **Data:** `practice_attempts.hints_used` (`new`), and `hints` authored inside the exercise content.
- **API and events:** part of the practice attempt path (`new`). Events `practice.hint_revealed`.
- **UI:** the hint control on the item and the count on the result.
- **Repo placement:** core `packages/core/src/practice/hints.ts` (`new`), tests (`new`).
- **Dependencies:** PRX-001, PRX-002, PRX-004, CRD-001.
- **Acceptance:**
  - [ ] Hints are authored, never generated.
  - [ ] Revealing is one action and is recorded.
  - [ ] A hint never contains the answer.
  - [ ] An assisted attempt is not mastery evidence.
  - [ ] Hints appear on the first attempt only.
- **Test plan:** a reveal-count test; a lint test; a mastery-exclusion test; a retry test.
- **Sources:** our design; the exercise catalog and grading are read in `packages/core/src/practice/`.
- **Baseline:** `[~]` the practice engine exists; there is no hint concept.
- **Arabic and RTL:** Hint text keeps its own direction; the count and control are translated.

### HNT-002 The cost of help is stated before it is taken, and it is not a punishment

- **Parent / sub-features:** HNT-001. Children HNT-002.1 (the statement), HNT-002.2 (no penalty).
- **What it does:** The item states in one line what taking a hint means for the record, and the app never lowers a score, breaks a streak or hides progress because help was used.
- **Rules and edge cases:**
  - 1. The statement is one line, shown beside the hint control, in the learner's words: this attempt will be recorded as assisted.
  - 2. No score, grade or streak is reduced by using help; the only effect is that the attempt does not count as unassisted evidence.
  - 3. The scheduler is not affected: a practice attempt does not write `revlog`, and help therefore cannot change a card's interval (the same separation PRX-004 relies on).
  - 4. The assisted count is shown on the learner's own statistics as its own figure, not folded into an accuracy number where it would look like failure.
  - 5. A learner who uses help on every item sees a stated suggestion to review the underlying material, offered once, and never repeated on every item.
  - 6. The statement and the effect are the same on every exercise type, so a learner does not have to learn twelve different help rules.
  - 7. A test uses help and asserts no score, grade, streak or interval changes.
  - 8. A test asserts the assisted figure is separate on the statistics screen.
  - 9. A test asserts the suggestion appears once per session, not per item.
- **Data:** the assisted count on the attempt (HNT-001).
- **API and events:** part of the attempt result. Events `practice.hint_revealed`.
- **UI:** the one-line statement and the statistics figure.
- **Repo placement:** core `packages/core/src/practice/hints.ts` (`new`), tests (`new`).
- **Dependencies:** HNT-001, PRX-004, STA-001, SCH-001.
- **Acceptance:**
  - [ ] The cost is stated in one line before the hint is taken.
  - [ ] No score, grade, streak or interval is reduced.
  - [ ] Practice never writes `revlog`.
  - [ ] The assisted figure is separate on statistics.
  - [ ] The suggestion appears once per session.
- **Test plan:** a no-penalty test; a revlog-untouched test; a statistics-separation test; a once-per-session test.
- **Sources:** our design.
- **Baseline:** `[ ]` no help accounting exists.
- **Arabic and RTL:** The statement is translated; the figure uses the locale's numerals.

### HNT-003 A worked example appears after a second failure, and it is the same material every time

- **Parent / sub-features:** HNT-001. Children HNT-003.1 (when), HNT-003.2 (content).
- **What it does:** After a learner fails an item twice, the app shows a worked example that walks the steps to the answer, built from the exercise's own explanation, and it does not change between attempts.
- **Rules and edge cases:**
  - 1. The worked example appears after the second failure on the same item within a session, and the rule is stated on the item's result.
  - 2. It is built from the exercise's own explanation and steps (`packages/core/src/explanation/`), so the same item always shows the same example; a generated example would differ between attempts and teach two different methods.
  - 3. It shows every step, including the ones the learner got right, because a worked example with gaps is a puzzle rather than an explanation.
  - 4. It states which step the learner's answer diverged at, when the grading can tell, and says nothing when it cannot rather than guessing.
  - 5. It never presents the answer as the thing to memorize; the closing line names the step that mattered.
  - 6. The example is available again from the item's history after the session, so a learner can return to it without failing twice again.
  - 7. A test fails an item twice and asserts the example appears with every step and the divergence step when known.
  - 8. A test asserts the example is identical across two sessions.
  - 9. A test asserts the example is reachable from history afterwards.
- **Data:** the example is content, authored with the exercise; no new table.
- **API and events:** part of the attempt result. Events `practice.example_shown`.
- **UI:** the example panel on the result and in history.
- **Repo placement:** core `packages/core/src/practice/worked-example.ts` (`new`), tests (`new`).
- **Dependencies:** HNT-001, PRX-003, ELB-001, `packages/core/src/explanation/`.
- **Acceptance:**
  - [ ] It appears after the second failure and the rule is stated.
  - [ ] It is built from the exercise's own explanation.
  - [ ] Every step is shown.
  - [ ] The divergence step is named only when grading can tell.
  - [ ] It is reachable from history afterwards.
- **Test plan:** a second-failure test; a stable-example test; a divergence test; a history test.
- **Sources:** our design.
- **Baseline:** `[ ]` no worked example exists.
- **Arabic and RTL:** Steps keep their own direction and the numbering follows the locale.
