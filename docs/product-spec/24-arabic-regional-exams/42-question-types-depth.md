# 24.42 Question types depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-353+). Anchors: exam editor ARE-190, rubric ARE-177, cards validation (verified validateCardContent), speech matching (verified `speech-text.ts`: spokenMatchPercent, normalizeForMatch).

### ARE-353 Multiple choice, single and multi

- **Parent / sub-features:** ARE-190.
- **What it does:** single-answer and multi-answer multiple choice are distinct types with different scoring: multi uses all-or-nothing or partial, teacher-set per question.
- **Rules and edge cases:**
  1. The scoring mode shows to learners on the question itself.
  2. Multi-answer questions state how many options to pick when the teacher sets a count.
  3. Partial scoring awards per correct option minus per wrong option, floored at zero, stated in the question help.
  4. Options support text, images (with alt text, ARE-326) and formulas (spoken form, ARE-326).
  5. The type converts between single and multi in the editor with option data preserved.
- **Data:** Question rows with scoring mode.
- **API and events:** Exam routes.
- **UI:** Question render; editor.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-190, ARE-326.
- **Acceptance:**
  - [ ] Partial scoring math matches fixtures (unit test).
  - [ ] Type conversion preserves options (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (exam-sim verified).
- **Baseline:** [~] basic MCQ exists; [ ] scoring modes.
- **Arabic and RTL:** Option lists mirror RTL with markers on the correct side.

### ARE-354 True-false with correction

- **Parent / sub-features:** ARE-353.
- **What it does:** a true-false variant asks the learner to correct false statements; the correction field is optional per question, teacher-set.
- **Rules and edge cases:**
  1. Scoring: the true-false answer scores automatically; the correction scores manually where enabled (ARE-177 rubric).
  2. The question shows whether a correction is expected before answering.
  3. Correction fields accept Arabic text with full bidi support.
  4. The results page shows the model correction next to the learner's.
  5. Practice generation (ARE-314) turns these into self-graded prompt cards.
- **Data:** Correction text on answer rows.
- **API and events:** Exam routes.
- **UI:** Question render.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-177, ARE-314, ARE-353.
- **Acceptance:**
  - [ ] Auto part scores without the manual part (unit test).
  - [ ] Model correction renders at results (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Correction fields are bidi-safe.

### ARE-355 Fill-in-the-blank with tolerant matching

- **Parent / sub-features:** ARE-353.
- **What it does:** blank questions accept typed answers matched against accepted-answer lists with per-blank tolerance settings.
- **Rules and edge cases:**
  1. Per blank the teacher lists accepted answers and picks matching: exact, normalized (Arabic normalization per SRH-002), or manual review.
  2. Normalized matching ignores diacritics and alef forms only when the teacher enabled it; the blank states its mode.
  3. Multiple blanks score independently with per-blank weights.
  4. Unmatched answers route to the grading queue (ARE-217) when any blank is manual review.
  5. The learner sees which blanks auto-scored and which await review.
- **Data:** Blank rows with match mode.
- **API and events:** Exam routes; grading routes.
- **UI:** Blank render; editor.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-177, ARE-217, ARE-353, SRH-002.
- **Acceptance:**
  - [ ] Normalized matching follows the enabled mode (unit test).
  - [ ] Manual blanks route to the queue (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (language normalize verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic normalization is the core matching case.

### ARE-356 Matching pairs

- **Parent / sub-features:** ARE-353.
- **What it does:** matching questions pair left items to right items via drag or tap-pair selection, with keyboard and screen reader support.
- **Rules and edge cases:**
  1. Right-side order shuffles per attempt within the ARE-348 seed.
  2. Partial scoring awards per correct pair; the mode shows on the question.
  3. Tap-pair mode (tap left, tap right) is always available as the accessible path (ARE-321 rules).
  4. Pairs support images with alt text on either side.
  5. Results show the learner's pairs against the correct pairs visually.
- **Data:** Pair rows per question.
- **API and events:** Exam routes.
- **UI:** Matching render.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-321, ARE-348, ARE-353.
- **Acceptance:**
  - [ ] Keyboard completion works (CI test).
  - [ ] Partial scoring matches fixtures (unit test).
- **Test plan:** CI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both columns mirror correctly in RTL.

### ARE-357 Ordering and sequencing

- **Parent / sub-features:** ARE-353.
- **What it does:** ordering questions ask the learner to arrange items; scoring supports exact-order and adjacent-pair partial credit.
- **Rules and edge cases:**
  1. The scoring mode (exact, adjacent pairs) is teacher-set and shown on the question.
  2. Items move by drag, by up-down controls, and by keyboard, all equivalent.
  3. Long item lists scroll within the question with position numbers always visible.
  4. The answer review animates from the learner's order to the correct order under normal motion settings (ARE-323).
  5. Items support text and images with alt text.
- **Data:** Ordered item rows.
- **API and events:** Exam routes.
- **UI:** Ordering render.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-323, ARE-353.
- **Acceptance:**
  - [ ] Adjacent-pair scoring matches fixtures (unit test).
  - [ ] Keyboard reorder works (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Position numbers follow digit settings (ARB block).

### ARE-358 Short answer with model answer

- **Parent / sub-features:** ARE-354.
- **What it does:** short-answer questions carry a model answer and a self-check option in practice; in exams they grade manually or by accepted-answer matching.
- **Rules and edge cases:**
  1. Exam mode: matching follows ARE-355 modes; unmatched answers queue for manual grading.
  2. Practice mode: the learner self-checks against the model answer and marks themselves, marked as self-graded (ARE-314).
  3. Model answers show after submit, never before.
  4. Length hints (words or lines) are teacher-set and advisory, never enforced.
  5. The answer field autosaves like every exam field (ARE-279).
- **Data:** Answer text rows with match state.
- **API and events:** Exam routes.
- **UI:** Answer field; model display.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-279, ARE-314, ARE-354, ARE-355.
- **Acceptance:**
  - [ ] Model answer hidden pre-submit (UI test).
  - [ ] Autosave covers the field (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fields are bidi-safe with Arabic keyboards (research: diacritics keyboard).

### ARE-359 Speaking questions, honest limits

- **Parent / sub-features:** ARE-358.
- **What it does:** where speech is available (verified isSpeechAvailable), speaking questions record a response and score it by text match (verified spokenMatchPercent, normalizeForMatch) with the match percent shown.
- **Rules and edge cases:**
  1. The question states the match threshold and that scoring is approximate.
  2. Recordings stay on device by default; teacher access requires the ARE-289 scope to list audio explicitly.
  3. Where speech recognition is unavailable, the question falls back to self-record with manual grading.
  4. The learner re-records before submit without limit.
  5. The teacher sees or hears exactly what the learner's results page shows.
- **Data:** Recording rows with match results.
- **API and events:** Speech module; exam routes.
- **UI:** Record control; match display.
- **Repo placement:** Exam editor; exam-sim.
- **Dependencies:** ARE-289, ARE-322, ARE-358, SND-001.
- **Acceptance:**
  - [ ] Match percent from the verified function (unit test).
  - [ ] Fallback offered when unavailable (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (speech-text verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic recognition quality is stated honestly in the question help.
