# 24.170 Exam question text selection authoring depth (detailed entries)

Header: repo checked at commit dce52e5. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1128+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1128 Text selection model

- **Parent / sub-features:** Exam rules: Text selection.
- **What it does:** the learner selects the correct words or sentences in a passage.
- **Rules and edge cases:**
  1. The author marks correct spans in a passage, tested.
  2. One to six spans per question, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the span count, tested.
  5. The passage renders in reading order, RTL-aware, tested.
- **Data:** Passage and spans.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Text selection model behavior (unit tests).
  - [ ] Text selection model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1129 Span editor

- **Parent / sub-features:** Exam rules: Text selection.
- **What it does:** the author marks spans quickly.
- **Rules and edge cases:**
  1. Select text, then mark it as correct, tested.
  2. Spans never overlap by default, tested.
  3. Keyboard marking is complete, tested.
  4. Edits to the passage warn about moved spans, tested.
  5. The editor previews the learner view, tested.
- **Data:** Draft spans.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Span editor behavior (unit tests).
  - [ ] Span editor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1130 Text selection scoring

- **Parent / sub-features:** Exam rules: Text selection.
- **What it does:** credit is per correct span.
- **Rules and edge cases:**
  1. Equal credit per span by default, tested.
  2. Wrong selections cost nothing unless the author sets it, tested.
  3. All-or-nothing is optional, tested.
  4. The rule shows before the attempt, tested.
  5. Review (ARE-744) shows selections and key, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Text selection scoring behavior (unit tests).
  - [ ] Text selection scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1131 Text selection without pointer

- **Parent / sub-features:** Exam rules: Text selection.
- **What it does:** learners can select by keyboard.
- **Rules and edge cases:**
  1. Word and sentence stepping by keys, tested.
  2. Screen readers hear the selection state, tested.
  3. Touch selection uses handles, tested.
  4. Time extensions apply as in other types, tested.
  5. Results are the same on every path, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Text selection without pointer behavior (unit tests).
  - [ ] Text selection without pointer display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1132 Text selection in Arabic text

- **Parent / sub-features:** Exam rules: Text selection.
- **What it does:** selection handles Arabic correctly.
- **Rules and edge cases:**
  1. Spans use logical offsets, tested.
  2. Diacritics stay inside their word, tested.
  3. Mixed text keeps its order, tested.
  4. Tests cover Arabic and Latin passages, tested.
  5. Long passages scroll without losing the selection, tested.
- **Data:** Logical offsets.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Text selection in Arabic text behavior (unit tests).
  - [ ] Text selection in Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1133 Text selection import and export

- **Parent / sub-features:** Exam rules: Text selection.
- **What it does:** text selection questions travel through import and export.
- **Rules and edge cases:**
  1. Spans export as logical offsets, tested.
  2. Import checks span bounds, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Text selection import and export behavior (unit tests).
  - [ ] Text selection import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
