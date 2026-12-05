# 24.28 Question types depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-262+). Anchors: card formats in `packages/core/src/types.ts` (verified CardFormat set per `anki-export.ts` comments: mcq, typein, occlusion, proof_step, grammar, matching exist), exam-sim interfaces (verified).

### ARE-262 Matching questions

- **Parent / sub-features:** ARE-127.
- **What it does:** matching questions pair left items with right options; grading is per-pair with a partial-credit choice.
- **Rules and edge cases:**
  1. Authors add 2 to 12 pairs (`proposal`); extra decoy options on the right are allowed.
  2. Partial credit choice per exam: per-pair points or all-or-nothing; the choice shows before the exam starts.
  3. The UI presents drag or tap-to-pair, both keyboard operable (ACC-025).
  4. RTL rendering mirrors the columns; pair content keeps its own direction (ARB-003).
- **Data:** Matching question rows (existing format concept, verified in types).
- **API and events:** Question routes; grading routes.
- **UI:** Matching editor and player.
- **Repo placement:** Exam authoring; exam-sim.
- **Dependencies:** ACC-025, ARB-003, ARE-040, ARE-127.
- **Acceptance:**
  - [ ] Partial credit scores per pair as configured (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (format exists, verified).
- **Baseline:** [x] format exists for cards; [ ] exam rules.
- **Arabic and RTL:** Column mirroring is the Arabic-specific rule.

### ARE-263 Ordering questions

- **Parent / sub-features:** ARE-127.
- **What it does:** ordering questions ask the learner to arrange items (steps, events, verses); grading supports exact and adjacent-pair credit.
- **Rules and edge cases:**
  1. Authors enter items in correct order; the player shuffles with a stored seed (ARE-197).
  2. Grading choice: exact order, or adjacent-pair credit (each correct neighbor pair scores).
  3. Keyboard operation follows ACC-025 with explicit move-up and move-down actions.
  4. The item count bounds at 3 to 10 (`proposal`).
- **Data:** Ordering question rows.
- **API and events:** Question routes; grading routes.
- **UI:** Ordering editor and player.
- **Repo placement:** Exam authoring; exam-sim.
- **Dependencies:** ACC-025, ARE-040, ARE-127, ARE-197.
- **Acceptance:**
  - [ ] Adjacent-pair scoring computes from a fixture answer (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Item text renders bidi-safe.

### ARE-264 Numeric questions with units and tolerance

- **Parent / sub-features:** ARE-127.
- **What it does:** numeric answers accept a value with an optional unit, graded against a target with absolute or percentage tolerance.
- **Rules and edge cases:**
  1. The author sets target, tolerance mode (absolute or percent) and accepted unit list.
  2. The player parses localized digits per FMT-006; Eastern Arabic digits parse equal to Latin ones.
  3. Unit mismatch with a convertible unit (`proposal` simple table: cm/m, g/kg) converts; otherwise marks wrong with the expected units named.
  4. Tolerance grading states its band in the review.
- **Data:** Numeric answer rows; unit table.
- **API and events:** Grading routes.
- **UI:** Numeric player; review.
- **Repo placement:** Exam authoring; exam-sim; grading.
- **Dependencies:** ARE-040, ARE-127, FMT-006.
- **Acceptance:**
  - [ ] Eastern Arabic digit input grades equal to Latin (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design; FMT-006 parsing.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digit parsing is the Arabic-specific requirement.

### ARE-265 Multi-select with partial credit

- **Parent / sub-features:** ARE-262.
- **What it does:** multi-select questions grade per option: correct picks score, wrong picks deduct down to zero, or all-or-nothing per exam choice.
- **Rules and edge cases:**
  1. The author marks correct options and the grading mode; the mode shows before the exam starts.
  2. Deduction never takes the question below zero.
  3. The player states how many options to pick when the author set a count.
  4. Review shows per-option outcomes (ARE-142 integration).
- **Data:** Multi-select rows; grading mode field.
- **API and events:** Grading routes.
- **UI:** Multi-select player; review.
- **Repo placement:** Exam authoring; exam-sim; grading.
- **Dependencies:** ARE-040, ARE-127, ARE-142, ARE-262.
- **Acceptance:**
  - [ ] Deduction floors at zero (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-266 True-false with justification

- **Parent / sub-features:** ARE-127.
- **What it does:** true-false questions can require a one-line justification, graded manually or by key phrases the teacher reviews.
- **Rules and edge cases:**
  1. The author sets whether justification is required and its mark share (`proposal` default half).
  2. Auto-grading by key phrases always routes to teacher review before finalizing (ARE-048 flow).
  3. Justifications display in the grading queue (ARE-217) with the answer.
  4. The player labels the justification field plainly.
- **Data:** Justification fields on answer rows.
- **API and events:** Grading routes.
- **UI:** TF player with justification.
- **Repo placement:** Exam authoring; grading area.
- **Dependencies:** ARE-048, ARE-127, ARE-217.
- **Acceptance:**
  - [ ] Key-phrase grades stay pending until teacher review (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Justification text renders bidi-safe.

### ARE-267 Calculated questions with variable sets

- **Parent / sub-features:** ARE-264.
- **What it does:** calculated questions carry variables with ranges; each attempt draws fresh values, so the class gets different numbers.
- **Rules and edge cases:**
  1. The author writes the formula and variable ranges; the player shows the drawn values.
  2. Grading evaluates the formula against the drawn values with the ARE-264 tolerance rules.
  3. Draws store with the attempt (ARE-197 seed) so review reproduces them.
  4. Formula entry validates before publish (ARE-188 checks cover it).
- **Data:** Variable draw rows per attempt.
- **API and events:** Grading routes.
- **UI:** Calculated editor and player.
- **Repo placement:** Exam authoring; exam-sim; grading.
- **Dependencies:** ARE-188, ARE-197, ARE-264.
- **Acceptance:**
  - [ ] Same seed reproduces the same drawn values (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers render per FMT-001; formulas stay LTR (ARB-004).

### ARE-268 Image region questions

- **Parent / sub-features:** ARE-265.
- **What it does:** the learner answers by tapping a region of an image (diagrams, maps); regions are author-drawn shapes.
- **Rules and edge cases:**
  1. The editor draws regions over the image and marks the correct ones; multi-region questions follow ARE-265 modes.
  2. The player scales the image and maps taps to regions at any zoom.
  3. A text alternative per region exists for screen readers (ACC-003), read in region order.
  4. Images follow ARE-093 storage and ARE-215 budget rules.
- **Data:** Region definitions on question rows; media rows.
- **API and events:** Question routes; grading routes.
- **UI:** Region editor; player.
- **Repo placement:** Exam authoring; exam-sim.
- **Dependencies:** ACC-003, ARE-093, ARE-215, ARE-265.
- **Acceptance:**
  - [ ] A tap at scaled coordinates maps to the right region (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Region labels render bidi-safe.
