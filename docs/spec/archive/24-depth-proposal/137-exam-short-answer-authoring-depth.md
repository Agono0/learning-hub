# 24.137 Exam question short-answer authoring depth (detailed entries)

Header: repo checked at commit c356620. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-930+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-930 Short-answer model

- **Parent / sub-features:** Exam rules: Short answer.
- **What it does:** a prompt with a short text answer, graded by hand or by a key list.
- **Rules and edge cases:**
  1. The author sets manual or key-list grading, tested.
  2. Key lists hold up to ten accepted answers, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the grading mode, tested.
  5. Answer length has a cap, tested.
- **Data:** Prompt and key list.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Short-answer model behavior (unit tests).
  - [ ] Short-answer model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-931 Short-answer key matching

- **Parent / sub-features:** Exam rules: Short answer.
- **What it does:** key matching has author options.
- **Rules and edge cases:**
  1. Case and spacing options per question, tested.
  2. Arabic letter-form variants match only where allowed, a proposal [unverified], tested.
  3. Digits in either set match when allowed, tested.
  4. Examples show in the editor, tested.
  5. Rule changes need a new version, tested.
- **Data:** Match options.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Short-answer key matching behavior (unit tests).
  - [ ] Short-answer key matching display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-932 Short-answer manual grading

- **Parent / sub-features:** Exam rules: Short answer.
- **What it does:** hand-graded answers queue for the teacher.
- **Rules and edge cases:**
  1. The queue lists ungraded answers, tested.
  2. Each answer shows with the key hints, tested.
  3. Marks are saved per answer, tested.
  4. Grading never shows learner names where blind grading is on, tested.
  5. Review (ARE-744) shows marks and comments, tested.
- **Data:** Grade rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Short-answer manual grading behavior (unit tests).
  - [ ] Short-answer manual grading display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-933 Short-answer similar answers

- **Parent / sub-features:** Exam rules: Short answer.
- **What it does:** the teacher can group similar answers to grade at once.
- **Rules and edge cases:**
  1. Grouping is by exact text after normalization, tested.
  2. Grouping is a suggestion the teacher confirms, tested.
  3. Group marks apply to members only after confirm, tested.
  4. Undo is available, tested.
  5. No automatic grading from groups, tested.
- **Data:** Group suggestions.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Short-answer similar answers behavior (unit tests).
  - [ ] Short-answer similar answers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-934 Short-answer accessibility

- **Parent / sub-features:** Exam rules: Short answer.
- **What it does:** the answer box works by keyboard and screen reader.
- **Rules and edge cases:**
  1. Labelled field, tested.
  2. Character count is announced on request, tested.
  3. Time extensions apply as in other types, tested.
  4. Draft text survives a refresh, tested.
  5. Direction follows the typed language, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Short-answer accessibility behavior (unit tests).
  - [ ] Short-answer accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-935 Short-answer import and export

- **Parent / sub-features:** Exam rules: Short answer.
- **What it does:** short-answer questions travel through import and export.
- **Rules and edge cases:**
  1. Prompts export with the key list, tested.
  2. Import checks the key list size, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Short-answer import and export behavior (unit tests).
  - [ ] Short-answer import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
