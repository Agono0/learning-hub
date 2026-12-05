# 24.301 Exam rubric preview for learners depth (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1914+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1914 Preview model

- **Parent / sub-features:** Exam rules: Rubric preview.
- **What it does:** teachers can show the rubric before the sitting.
- **Rules and edge cases:**
  1. The choice is per question, tested.
  2. Show means the rubric text only, tested.
  3. It versions with the exam (ARE-378), tested.
  4. It shows in the rules summary, tested.
  5. Wording is the teacher's, tested.
- **Data:** Preview rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview model behavior (unit tests).
  - [ ] Preview model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1915 Release

- **Parent / sub-features:** Exam rules: Rubric preview.
- **What it does:** showing early is the teacher's choice.
- **Rules and edge cases:**
  1. Default is hidden until release, tested.
  2. Release notices follow ARE-909, tested.
  3. Review mode follows ARE-744, tested.
  4. No marker names show, tested.
  5. Tests cover each, tested.
- **Data:** Release rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release behavior (unit tests).
  - [ ] Release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1916 Arabic text

- **Parent / sub-features:** Exam rules: Rubric preview.
- **What it does:** rubric text follows the exam language.
- **Rules and edge cases:**
  1. Bilingual display follows ARE-481, tested.
  2. Fonts follow the exam (ARE-068), tested.
  3. Digits follow the numeral setting, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Arabic rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1917 Accessibility

- **Parent / sub-features:** Exam rules: Rubric preview.
- **What it does:** the rubric has a text form.
- **Rules and edge cases:**
  1. Tables have text alternatives (ARE-326), tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Large text works, tested.
  4. Print is available (ARE-246), tested.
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

### ARE-1918 Accessibility

- **Parent / sub-features:** Exam rules: Rubric preview.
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

### ARE-1919 Export and import

- **Parent / sub-features:** Exam rules: Rubric preview.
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
