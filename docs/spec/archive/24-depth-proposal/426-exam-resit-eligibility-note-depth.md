# 24.426 Exam resit eligibility note depth (detailed entries)

Header: repo checked at commit 23bbae5. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2718+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2718 Display model

- **Parent / sub-features:** Exam rules: Resit eligibility note.
- **What it does:** the result page can state in plain words whether a resit is offered.
- **Rules and edge cases:**
  1. The text is the teacher's plus defaults, tested.
  2. Wording is plain, tested.
  3. Scale display follows ARE-1015, tested.
  4. Regional layout applies (ARE-155), tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Display rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Display model behavior (unit tests).
  - [ ] Display model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2719 Link

- **Parent / sub-features:** Exam rules: Resit eligibility note.
- **What it does:** scheduling stays with staff.
- **Rules and edge cases:**
  1. No automatic booking, tested.
  2. Makeup follows the absence rules, tested.
  3. Dates follow ARE-453, tested.
  4. Notes are plain text, tested.
  5. Tests cover each, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Link behavior (unit tests).
  - [ ] Link display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2720 Honesty

- **Parent / sub-features:** Exam rules: Resit eligibility note.
- **What it does:** the product shows the school's rule and does not decide eligibility.
- **Rules and edge cases:**
  1. Integrity rules stay separate (ARE-034), tested.
  2. No claim of checking, tested.
  3. Staff decide everything else, tested.
  4. Notes are plain text, tested.
  5. Tests cover each, tested.
- **Data:** Honesty rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2721 Accessibility

- **Parent / sub-features:** Exam rules: Resit eligibility note.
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

### ARE-2722 Accessibility

- **Parent / sub-features:** Exam rules: Resit eligibility note.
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

### ARE-2723 Export and import

- **Parent / sub-features:** Exam rules: Resit eligibility note.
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
