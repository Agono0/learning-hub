# 24.119 Exam question short-answer rubric depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-822+). Anchors: rubrics ARE-404, grading ARE-360, editor ARE-419, review ARE-744.

### ARE-822 Short-answer rubric attachment

- **Parent / sub-features:** ARE-404.
- **What it does:** short-answer questions attach a compact rubric of one to four criteria; the rubric travels with the question version.
- **Rules and edge cases:**
  1. The author defines one to four criteria, each with a points value; criterion points sum to the question's score, validated in the editor.
  2. Each criterion carries a one-line descriptor per level (full, partial, none), documented as the minimum rubric shape.
  3. The rubric versions with the question (ARE-378); attempts grade against the version they started with.
  4. Questions without a rubric grade free-form per the existing grading rules (ARE-360); the editor states the difference.
  5. The rubric shows on the exam info screen where the author chooses to publish it, default published.
- **Data:** Rubric rows per question version.
- **API and events:** Exam routes.
- **UI:** Rubric editor.
- **Repo placement:** Exam editor; exam info.
- **Dependencies:** ARE-360, ARE-378, ARE-404.
- **Acceptance:**
  - [ ] Sum validation (unit test).
  - [ ] Versioning (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rubric editor fully RTL; descriptors localize.

### ARE-823 Rubric-assisted grading flow

- **Parent / sub-features:** ARE-822.
- **What it does:** the grading queue presents rubric criteria beside the answer; the teacher taps levels and the score computes, with free adjustment.
- **Rules and edge cases:**
  1. Criteria list beside the answer with their levels; selecting levels computes the suggested score, tested.
  2. The teacher can adjust the final score outside the computed value with a required note, documented.
  3. Partial level selections are impossible; every criterion gets a level before submit, enforced.
  4. The flow matches the keyboard grading contract (ARE-360 rules), tested.
  5. Grading one answer never shows other learners' answers, enforced.
- **Data:** Grading rows per criterion.
- **API and events:** Exam routes.
- **UI:** Grading queue.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-360, ARE-822, KBD-001.
- **Acceptance:**
  - [ ] Level completion enforcement (unit test).
  - [ ] Adjustment note requirement (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Level labels localize; queue renders RTL-correct.

### ARE-824 Learner-facing rubric display

- **Parent / sub-features:** ARE-822.
- **What it does:** learners see the rubric before answering where the author published it, and their per-criterion results in review.
- **Rules and edge cases:**
  1. Published rubrics render on the question in the player with descriptors, tested.
  2. Review shows per-criterion levels with the teacher's notes where the exam allows showing them (ARE-744).
  3. Unpublished rubrics stay hidden until review, per the author's choice, documented.
  4. Review never shows rubric detail when the exam hides answers, enforced.
  5. Per-criterion results export with the result exports (ARE-810 rules apply to transcripts).
- **Data:** Derived from grading rows.
- **API and events:** Exam routes.
- **UI:** Player; review.
- **Repo placement:** Exam player; review; exports.
- **Dependencies:** ARE-744, ARE-810, ARE-822.
- **Acceptance:**
  - [ ] Player rendering (UI test).
  - [ ] Hidden-answer enforcement (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Rubric display renders RTL; level text localizes.

### ARE-825 Rubric reuse across questions

- **Parent / sub-features:** ARE-822.
- **What it does:** a rubric can copy between questions inside the exam; reuse copies, never links, so edits stay local.
- **Rules and edge cases:**
  1. Copying a rubric creates an independent copy on the target question; later edits do not propagate, documented.
  2. The copy action names the source question, tested.
  3. No workspace-level shared rubric library exists in this block; the docs note it as a possible future block.
  4. Copied rubrics re-validate their sum against the target question's score, enforced.
  5. Rubric copies version with the target question (ARE-378).
- **Data:** Rubric rows per question version.
- **API and events:** Exam routes.
- **UI:** Rubric editor.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-378, ARE-822.
- **Acceptance:**
  - [ ] Copy independence (unit test).
  - [ ] Re-validation (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Copy action labels localize.

### ARE-826 Rubric stats for teachers

- **Parent / sub-features:** ARE-822.
- **What it does:** teacher stats break down short-answer scores per criterion across the class, showing which criteria were hardest.
- **Rules and edge cases:**
  1. Per-criterion class means render beside the question's overall stats (ARE-585), tested.
  2. Small-class honesty lines apply (ARE-761 rules): under five graded attempts, the surface says so.
  3. Stats compute from grading rows; no new aggregate tables, documented.
  4. Per-criterion stats never expose individual learners, enforced.
  5. The stats label the exam version they describe (ARE-758 rules).
- **Data:** Computed from grading rows.
- **API and events:** Exam routes.
- **UI:** Teacher stats.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-585, ARE-761, ARE-822.
- **Acceptance:**
  - [ ] Aggregation math (unit tests).
  - [ ] Small-class labeling (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Stats labels localize; charts RTL-correct.

### ARE-827 Rubric import and exchange

- **Parent / sub-features:** ARE-822.
- **What it does:** the exchange format carries rubrics with their questions; imports validate criterion sums and descriptor completeness.
- **Rules and edge cases:**
  1. The exchange format records criteria, points and descriptors per question (ARE-417 format rules).
  2. Import validates the sum against the question score and rejects incomplete descriptors with clear messages, tested.
  3. Round-trip export then import preserves rubrics exactly, tested.
  4. Files without rubric data import the question as free-form graded with a logged note, tested.
  5. The format version notes the addition; migration number assigned at implementation.
- **Data:** Exchange format fields.
- **API and events:** Import/export routes.
- **UI:** Import report.
- **Repo placement:** Exam import; exam exchange.
- **Dependencies:** ARE-417, ARE-822.
- **Acceptance:**
  - [ ] Round-trip (unit test).
  - [ ] Validation messages (unit tests).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Import messages localize.
