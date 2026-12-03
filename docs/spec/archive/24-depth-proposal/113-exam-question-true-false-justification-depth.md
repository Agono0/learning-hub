# 24.113 Exam question true-false justification depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-786+). Anchors: question types ARE-247, editor ARE-419, grading ARE-360, review ARE-744.

### ARE-786 True-false with justification model

- **Parent / sub-features:** ARE-247.
- **What it does:** a true-false question can require a one-line justification of the answer; the model records whether justification is required, optional or off.
- **Rules and edge cases:**
  1. The author sets justification per question: required, optional or off; default off.
  2. When required, the attempt cannot submit the question with an empty justification, enforced in the player.
  3. The justification is free text with a documented length hint, not a hard cap, stated.
  4. The model versions with the question (ARE-378); attempts keep the setting they started with.
  5. The editor summary shows the justification setting on the question row.
- **Data:** Justification config per question version.
- **API and events:** Exam routes.
- **UI:** Editor toggle; player field.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-247, ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Required enforcement (unit test).
  - [ ] Versioning (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Justification input follows Arabic input rules (FRM rules); RTL layout correct.

### ARE-787 Justification grading split

- **Parent / sub-features:** ARE-786.
- **What it does:** the author chooses how the score splits between the true-false choice and the justification; the split publishes on the question.
- **Rules and edge cases:**
  1. Choices: choice-only (justification ungraded, for reflection), or a percentage split between choice and justification; the split picker offers documented presets.
  2. Choice-only still stores the justification for review, stated.
  3. The split publishes on the exam info screen and shows in review (ARE-744).
  4. The split versions with the question (ARE-378).
  5. Justification grading is manual by the teacher or rubric-assisted (ARE-404); it never auto-scores text, enforced.
- **Data:** Split config per question version.
- **API and events:** Exam routes.
- **UI:** Editor scoring panel.
- **Repo placement:** Exam editor; exam info; review.
- **Dependencies:** ARE-360, ARE-378, ARE-404, ARE-786.
- **Acceptance:**
  - [ ] Split computation (unit tests).
  - [ ] No auto-scoring (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Split labels localize; percentages follow locale formats.

### ARE-788 Teacher grading view for justifications

- **Parent / sub-features:** ARE-787.
- **What it does:** the grading queue shows the true-false choice and the justification together so the teacher grades both in one pass.
- **Rules and edge cases:**
  1. The queue row shows the statement, the learner's choice, correctness and the full justification text without extra taps, tested.
  2. Rubric lines (ARE-404) attach to the justification part when the exam uses a rubric.
  3. The view supports keyboard grading flow like other open answers (ARE-360 rules).
  4. Batch actions grade only the choice part; justification scores set per learner, documented.
  5. The grading view renders justifications RTL-correct with full text, never truncated silently.
- **Data:** Attempt answer rows.
- **API and events:** Exam routes.
- **UI:** Grading queue.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-360, ARE-404, ARE-787, KBD-001.
- **Acceptance:**
  - [ ] Combined row (UI test).
  - [ ] Keyboard flow (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Justifications render RTL; grading labels localize.

### ARE-789 Learner-facing justification guidance

- **Parent / sub-features:** ARE-786.
- **What it does:** the player tells the learner what a good justification looks like for this question, in one line set by the author or a default line.
- **Rules and edge cases:**
  1. A default guidance line ships localized; the author can replace it per question.
  2. Guidance states expectations (for example: cite the fact that decides it), never the answer itself; copy review checks authored guidance on publish for answer leakage in the default templates only.
  3. The length hint shows near the field, not as a blocking counter (ARE-786).
  4. Guidance renders in review so the learner can compare their text against the expectation (ARE-744).
  5. Guidance versions with the question (ARE-378).
- **Data:** Guidance string per question version.
- **API and events:** Exam routes.
- **UI:** Player field hint.
- **Repo placement:** Exam editor; exam player; review.
- **Dependencies:** ARE-378, ARE-744, ARE-786.
- **Acceptance:**
  - [ ] Default line presence (UI test).
  - [ ] Review rendering (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Default guidance ships in native-quality Arabic.

### ARE-790 Justifications in review and stats

- **Parent / sub-features:** ARE-744.
- **What it does:** review shows the learner's justification with its score and any rubric lines; stats count justification scores separately from choice scores.
- **Rules and edge cases:**
  1. Review renders choice, correctness, justification text, its score and rubric detail where the exam allows showing them (ARE-744).
  2. Teacher stats report choice-part and justification-part success separately (ARE-585).
  3. Review hides rubric detail when the exam hides answers, enforced.
  4. Stats compute from existing rows; no new aggregate tables, documented.
  5. Family-shared results (ARE-694) show justifications subject to the share scope.
- **Data:** Existing attempt and stats rows.
- **API and events:** Exam routes.
- **UI:** Review; teacher stats.
- **Repo placement:** Review; teacher board.
- **Dependencies:** ARE-585, ARE-694, ARE-744, ARE-787.
- **Acceptance:**
  - [ ] Split stats (unit test).
  - [ ] Hidden-answer enforcement (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Review renders RTL-correct; stats labels localize.

### ARE-791 Import and exchange of justification settings

- **Parent / sub-features:** ARE-786.
- **What it does:** question import and the exchange format carry the justification settings; older files without them default to off with a noted assumption.
- **Rules and edge cases:**
  1. The exchange format records required/optional/off, the split and the guidance text (ARE-417 format rules).
  2. Importing a file without justification data sets the feature off and logs the assumption in the import report, tested.
  3. Round-trip export then import preserves the settings exactly, tested.
  4. Import validation rejects contradictory rows (justification required with split choice-only without a stored justification policy) with a clear message.
  5. The format version notes the addition; migration number assigned at implementation.
- **Data:** Exchange format fields.
- **API and events:** Import/export routes.
- **UI:** Import report.
- **Repo placement:** Exam import; exam exchange.
- **Dependencies:** ARE-417, ARE-786, ARE-787.
- **Acceptance:**
  - [ ] Round-trip (unit test).
  - [ ] Default-off assumption (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Import report strings localize.
