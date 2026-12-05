# 24.356 Exam learner list empty state wording depth (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2244+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2244 Wording model

- **Parent / sub-features:** Exam rules: Learner list empty wording.
- **What it does:** an empty exam list says why it is empty.
- **Rules and edge cases:**
  1. Text is short and plain, tested.
  2. It offers a next step, tested.
  3. It names no exams that are hidden, tested.
  4. It is the teacher's text plus defaults, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Wording rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Wording model behavior (unit tests).
  - [ ] Wording model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2245 Cases

- **Parent / sub-features:** Exam rules: Learner list empty wording.
- **What it does:** different empty cases have different text.
- **Rules and edge cases:**
  1. No exams yet, tested.
  2. No exams in this window, tested.
  3. All exams finished, tested.
  4. Release rules apply (ARE-909), tested.
  5. Tests cover each, tested.
- **Data:** Cases rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Cases behavior (unit tests).
  - [ ] Cases display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2246 Privacy

- **Parent / sub-features:** Exam rules: Learner list empty wording.
- **What it does:** the text never leaks hidden exams.
- **Rules and edge cases:**
  1. No counts of hidden items, tested.
  2. No cross-workspace data (ARE-585), tested.
  3. Access is logged for staff views, tested.
  4. Wording is checked, tested.
  5. Tests cover each, tested.
- **Data:** Privacy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2247 Accessibility

- **Parent / sub-features:** Exam rules: Learner list empty wording.
- **What it does:** the text works with every input method.
- **Rules and edge cases:**
  1. Screen readers hear it first, tested.
  2. Keyboard use is complete (ARE-121), tested.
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

### ARE-2248 Accessibility

- **Parent / sub-features:** Exam rules: Learner list empty wording.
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

### ARE-2249 Export and import

- **Parent / sub-features:** Exam rules: Learner list empty wording.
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
