# 24.316 Exam question marks display toggle depth (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2004+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2004 Toggle model

- **Parent / sub-features:** Exam rules: Question marks display.
- **What it does:** the teacher decides whether marks show beside questions.
- **Rules and edge cases:**
  1. Choices are shown, hidden or sections only, tested.
  2. The choice is per exam, tested.
  3. The default is shown, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
- **Data:** Toggle rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Toggle model behavior (unit tests).
  - [ ] Toggle model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2005 Meaning

- **Parent / sub-features:** Exam rules: Question marks display.
- **What it does:** marks help learners plan.
- **Rules and edge cases:**
  1. Marks are numbers, not weights, tested.
  2. Weight disclosure is separate, tested.
  3. Partial credit rules are in the rules summary, tested.
  4. Bonus marks are labelled, tested.
  5. Tests cover each, tested.
- **Data:** Meaning rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2006 Print

- **Parent / sub-features:** Exam rules: Question marks display.
- **What it does:** printed papers follow the toggle (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists (ARE-527), tested.
  3. Reprints keep the version (ARE-525), tested.
  4. Prints are logged, tested.
  5. Digits follow the numeral setting, tested.
- **Data:** Print rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2007 Accessibility

- **Parent / sub-features:** Exam rules: Question marks display.
- **What it does:** marks have text forms.
- **Rules and edge cases:**
  1. Screen readers hear marks after the stem, tested.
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

### ARE-2008 Accessibility

- **Parent / sub-features:** Exam rules: Question marks display.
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

### ARE-2009 Export and import

- **Parent / sub-features:** Exam rules: Question marks display.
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
