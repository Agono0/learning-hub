# 24.465 Exam figure text alternative rule depth (detailed entries)

Header: repo checked at commit db32704. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2952+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2952 Figure model

- **Parent / sub-features:** Exam rules: Figure text alternative rule.
- **What it does:** every figure can carry a plain text description.
- **Rules and edge cases:**
  1. It is optional per question, tested.
  2. Wording is plain, tested.
  3. It versions with the exam (ARE-378), tested.
  4. It prints with the paper (ARE-246), tested.
  5. A text form exists (ARE-527), tested.
- **Data:** Figure rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Figure model behavior (unit tests).
  - [ ] Figure model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2953 Content

- **Parent / sub-features:** Exam rules: Figure text alternative rule.
- **What it does:** the description is the teacher's.
- **Rules and edge cases:**
  1. It does not give away the answer, tested.
  2. It is read by screen readers, tested.
  3. It prints on request, tested.
  4. Missing text is flagged to staff, tested.
  5. Tests cover each, tested.
- **Data:** Content rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2954 Language

- **Parent / sub-features:** Exam rules: Figure text alternative rule.
- **What it does:** text follows the exam language.
- **Rules and edge cases:**
  1. Language tags are set (ARE-480), tested.
  2. Direction follows the locale, tested.
  3. Fonts follow ARE-068, tested.
  4. Digits follow the numeral setting, tested.
  5. Tests cover each, tested.
- **Data:** Language rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2955 Accessibility

- **Parent / sub-features:** Exam rules: Figure text alternative rule.
- **What it does:** the feature works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear it in order, tested.
  3. Large text works, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Accessibility rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accessibility behavior (unit tests).
  - [ ] Accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2956 Accessibility

- **Parent / sub-features:** Exam rules: Figure text alternative rule.
- **What it does:** the feature works with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear each state, tested.
  4. Time extensions apply as in other types, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accessibility behavior (unit tests).
  - [ ] Accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2957 Export and import

- **Parent / sub-features:** Exam rules: Figure text alternative rule.
- **What it does:** the feature's settings travel through export and import.
- **Rules and edge cases:**
  1. Export holds settings only, tested.
  2. No learner data is included, tested.
  3. Import checks values, tested.
  4. Bad rows are listed, not dropped, tested.
  5. The file names the exam and date, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export and import behavior (unit tests).
  - [ ] Export and import display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
