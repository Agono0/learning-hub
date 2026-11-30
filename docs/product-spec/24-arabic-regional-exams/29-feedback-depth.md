# 24.29 Feedback depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-269+). Anchors: grading entries ARE-040..059, rubric entries ARE-045 block.

### ARE-269 Per-option feedback

- **Parent / sub-features:** ARE-045.
- **What it does:** authors attach feedback per option: why a distractor is wrong, why the key is right, shown after answering where the embargo allows.
- **Rules and edge cases:**
  1. Feedback shows in practice modes immediately and in exams per the embargo state (ARE-200).
  2. Each option's feedback is optional; missing feedback shows nothing rather than filler.
  3. Feedback text renders bidi-safe and supports the same media rules as questions (ARE-093).
  4. Editing feedback versions with the exam (ARE-210).
- **Data:** Feedback fields per option.
- **API and events:** Question routes.
- **UI:** Feedback display in review.
- **Repo placement:** Exam authoring; exam-sim.
- **Dependencies:** ARE-045, ARE-093, ARE-200, ARE-210.
- **Acceptance:**
  - [ ] Embargoed attempts hide feedback (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bidi-safe rendering is the Arabic-specific rule.

### ARE-270 Worked solutions

- **Parent / sub-features:** ARE-269.
- **What it does:** a question can carry a full worked solution (steps with text and media) shown in review.
- **Rules and edge cases:**
  1. Steps render in order with show-next-step pacing the learner controls.
  2. Solutions follow the same embargo and version rules as feedback (ARE-269).
  3. Math content renders through the math layer (folder 10 owns) with LTR formulas (ARB-004).
  4. Solutions export with the paper export only by explicit choice (ARE-246).
- **Data:** Solution step rows per question.
- **API and events:** Question routes.
- **UI:** Solution view in review.
- **Repo placement:** Exam authoring; exam-sim.
- **Dependencies:** ARE-246, ARE-269, ARB-004.
- **Acceptance:**
  - [ ] Steps page in order (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Solution text renders bidi-safe; formulas stay LTR.

### ARE-271 Hints during practice

- **Parent / sub-features:** ARE-269.
- **What it does:** authors write up to 3 progressive hints per question; practice modes offer them one at a time with a cost choice.
- **Rules and edge cases:**
  1. Hint cost per exam or drill: none, score penalty (stated), or mark-as-seen; the choice shows before start.
  2. Hints reveal progressively; a later hint never shows before its earlier ones.
  3. Hint usage logs per attempt and shows in item analysis (ARE-248).
  4. Simulations under teacher policy (ARE-196) disable hints entirely.
- **Data:** Hint rows per question; usage rows.
- **API and events:** Question routes; session routes.
- **UI:** Hint affordance; usage stats.
- **Repo placement:** Exam authoring; practice area.
- **Dependencies:** ARE-196, ARE-229, ARE-248, ARE-269.
- **Acceptance:**
  - [ ] Hints stay disabled in lockdown policies (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Hint text renders bidi-safe.

### ARE-272 Misconception tags

- **Parent / sub-features:** ARE-144.
- **What it does:** authors tag distractors with misconception labels; results aggregate by misconception so the learner sees patterns.
- **Rules and edge cases:**
  1. Tags are free text per question with reuse suggestions from the exam's existing tags.
  2. The learner's review groups wrong answers by tag with counts.
  3. Class view (ARE-248) aggregates tags the same way with suppression.
  4. Tags version with the exam (ARE-210).
- **Data:** Tag fields per option.
- **API and events:** Question routes; analytics routes.
- **UI:** Tag grouping in review and item analysis.
- **Repo placement:** Exam authoring; stats area.
- **Dependencies:** ARE-038, ARE-144, ARE-210, ARE-248.
- **Acceptance:**
  - [ ] Wrong answers group by tag with correct counts (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tag text renders bidi-safe.

### ARE-273 Feedback delay setting

- **Parent / sub-features:** ARE-271.
- **What it does:** teachers choose when practice feedback lands: immediate, end of session, or next day, per exam.
- **Rules and edge cases:**
  1. End-of-session shows feedback on the summary screen; next-day delivers through the NTF block.
  2. The delay choice shows on the pre-start screen.
  3. Delayed feedback keeps question context; the review opens the exact question.
  4. The setting never delays scores, only explanations.
- **Data:** Delay field per exam.
- **API and events:** Session routes; notification-center.
- **UI:** Delay setting; delivery.
- **Repo placement:** Exam authoring; practice area.
- **Dependencies:** ARE-159, ARE-271, NTF-052.
- **Acceptance:**
  - [ ] Next-day feedback delivers via one notification (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-274 Teacher comment bank

- **Parent / sub-features:** ARE-217.
- **What it does:** teachers save reusable grading comments and insert them while grading, with per-exam and global banks.
- **Rules and edge cases:**
  1. Comments save with a title and body; the bank searches both (SRC-001 normalization).
  2. Inserting a comment leaves it editable before publishing the grade.
  3. The bank lists usage counts; unused comments offer cleanup.
  4. Per-exam banks show only within that exam's queue.
- **Data:** Comment rows per scope.
- **API and events:** Grading routes.
- **UI:** Comment bank picker in the queue.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-217, SRC-001.
- **Acceptance:**
  - [ ] Search finds Arabic comments without diacritics (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Normalization is the Arabic-specific behavior.

### ARE-275 Self-explanation prompts

- **Parent / sub-features:** ARE-273.
- **What it does:** after a wrong answer in practice, an optional prompt asks the learner to write or say why the right answer is right.
- **Rules and edge cases:**
  1. The prompt is opt-in per exam and per session; skipping never penalizes.
  2. Spoken explanations use the ARE-175 recording path; written ones store as text.
  3. Explanations are private to the learner unless they share explicitly.
  4. The review screen links the learner's explanation next to the official solution (ARE-270).
- **Data:** Explanation rows per attempt.
- **API and events:** Session routes.
- **UI:** Prompt card; review link.
- **Repo placement:** Practice area; exam-sim.
- **Dependencies:** ARE-175, ARE-270, ARE-273.
- **Acceptance:**
  - [ ] Skipped prompts log nothing (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Written explanations render bidi-safe.
