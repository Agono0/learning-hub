# 24.107 Exam question fill-blank authoring depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-750+). Anchors: question types ARE-247, editor ARE-419, grading ARE-360, review ARE-744.

### ARE-750 Blank definition model

- **Parent / sub-features:** ARE-247.
- **What it does:** fill-blank questions mark blanks inline in the prompt text; each blank carries an accepted-answer list and matching settings, versioned with the question.
- **Rules and edge cases:**
  1. The author marks a blank inline in the prompt text; the editor renders blanks numbered in reading order (RTL-aware).
  2. Each blank holds an accepted-answer list, a case-sensitivity choice and a diacritics-sensitivity choice; all render in the editor summary.
  3. A blank has at most one correct fill; multiple correct variants belong in the accepted-answer list, documented.
  4. The prompt around a blank must give the learner enough context to answer, stated as an authoring guideline in help.
  5. Blank definitions version with the question (ARE-378); attempts in flight keep the blanks they started with.
- **Data:** Blank configs per question version.
- **API and events:** Exam routes.
- **UI:** Fill-blank editor.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-247, ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Blank versioning (unit test with two versions).
  - [ ] RTL numbering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Blanks render inline correctly in RTL text; numbering follows reading order.

### ARE-751 Accepted answer lists and matching honesty

- **Parent / sub-features:** ARE-750.
- **What it does:** matching is exact against the accepted-answer list after documented normalization; the app applies no fuzzy or semantic matching, stated plainly.
- **Rules and edge cases:**
  1. Matching normalizes only what the docs list: leading/trailing whitespace, case when insensitive, and the diacritics rules of ARE-752.
  2. Synonyms are never inferred; each accepted variant authors explicitly into the list.
  3. The editor warns when two blanks in one question hold identical accepted lists, since learners can copy between them.
  4. The learner-facing statement says answers must match the expected wording; no partial credit for near misses unless the author enables ARE-753 partial scoring across blanks.
  5. Normalization behavior has unit tests with fixtures, including Arabic script cases.
- **Data:** Accepted-answer lists per blank.
- **API and events:** Exam routes.
- **UI:** Editor list editor; player input.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-360, ARE-750.
- **Acceptance:**
  - [ ] Normalization (unit tests with fixtures).
  - [ ] Duplicate-list warning (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic normalization covers tatweel removal and diacritics per ARE-752.

### ARE-752 Diacritics and spelling sensitivity choices

- **Parent / sub-features:** ARE-751.
- **What it does:** per-blank sensitivity settings govern Arabic diacritics, letter variants and case; the learner sees the requirement before answering.
- **Rules and edge cases:**
  1. Choices per blank: diacritics-insensitive (default) or diacritics-required; alef/hamza variant folding on (default) or strict; case-sensitivity for Latin-script answers.
  2. The player states the requirement beside the blank when it differs from the defaults, tested.
  3. Diacritics-required blanks suit language-instruction exams; the docs mark this as the intended use.
  4. Defaults follow the locale catalog (FRM rules); authors can override per blank, documented.
  5. Sensitivity choices version with the question (ARE-378).
- **Data:** Sensitivity flags per blank.
- **API and events:** Exam routes.
- **UI:** Editor toggles; player hint.
- **Repo placement:** Exam editor; exam player.
- **Dependencies:** ARE-378, ARE-750, FRM-004.
- **Acceptance:**
  - [ ] Default behaviors (unit tests).
  - [ ] Requirement hint display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Diacritics handling follows the Arabic input rules; defaults stated in help.

### ARE-753 Multi-blank scoring and partial credit

- **Parent / sub-features:** ARE-750.
- **What it does:** a fill-blank question with several blanks scores per blank or as a whole; the choice and any partial credit publish on the question.
- **Rules and edge cases:**
  1. Scoring choice per question: per-blank (each blank an equal share) or all-or-nothing; default per-blank.
  2. Per-blank shares are equal; weighted blanks are out of scope and the docs say so.
  3. The published scoring line shows in the exam info screen and in review (ARE-744).
  4. Zero-fill blanks count as wrong, never as unanswered-pending.
  5. The scoring choice versions with the question (ARE-378).
- **Data:** Scoring config per question version.
- **API and events:** Exam routes.
- **UI:** Editor scoring panel.
- **Repo placement:** Exam editor; exam info; review.
- **Dependencies:** ARE-360, ARE-378, ARE-744, ARE-750.
- **Acceptance:**
  - [ ] Scoring computation (unit tests).
  - [ ] Published line display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Scoring statements localize; numbers follow locale formats.

### ARE-754 Authoring preview and validation

- **Parent / sub-features:** ARE-419.
- **What it does:** the editor validates fill-blank questions before save and previews them exactly as learners see them.
- **Rules and edge cases:**
  1. Validation blocks save when a blank has no accepted answers, when the prompt marks no blanks, or when a marked blank was deleted from the text.
  2. Validation warns on accepted answers with leading or trailing whitespace and on case-sensitive lists holding duplicates after folding.
  3. The preview renders the learner view with blanks as input fields and runs the real matching code (ARE-751).
  4. Preview answers never persist; stated in the preview bar.
  5. Validation messages localize and name the offending blank by number.
- **Data:** None (editor-time).
- **API and events:** Exam routes.
- **UI:** Editor validation; preview pane.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-419, ARE-750, ARE-751.
- **Acceptance:**
  - [ ] Block-save cases (unit tests).
  - [ ] Preview parity (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Validation messages ship in both locales.

### ARE-755 Fill-blank results in review and stats

- **Parent / sub-features:** ARE-744.
- **What it does:** review shows each blank with the learner's fill and the accepted list; per-blank stats aggregate for the teacher without exposing other learners.
- **Rules and edge cases:**
  1. Review renders blanks in reading order with per-blank correctness, the learner's fill, and the accepted answers where the exam allows showing them.
  2. The exam's teacher stats show per-blank success rates across the class (ARE-585); individual rows stay on the learner's own result.
  3. Review never reveals accepted answers for blanks the learner left empty when the exam hides answers, enforced.
  4. Per-blank stats need no new aggregate tables beyond the existing stats pipeline; documented.
  5. Family-shared results (ARE-694) show the same review subject to the share's scope.
- **Data:** Existing attempt and stats rows.
- **API and events:** Exam routes.
- **UI:** Review surface; teacher stats.
- **Repo placement:** Review; teacher board.
- **Dependencies:** ARE-585, ARE-694, ARE-744, ARE-750.
- **Acceptance:**
  - [ ] Hidden-answer enforcement (unit test).
  - [ ] Per-blank aggregation (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Review renders fills RTL-correct; stats labels localize.
