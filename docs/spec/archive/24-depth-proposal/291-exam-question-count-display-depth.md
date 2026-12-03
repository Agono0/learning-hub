# 24.291 Exam question count display depth (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1854+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1854 Display model

- **Parent / sub-features:** Exam rules: Question count display.
- **What it does:** the cover and header show how many questions there are.
- **Rules and edge cases:**
  1. Counts show total and per section, tested.
  2. Counts come from the exam, tested.
  3. Digits follow the numeral setting, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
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

### ARE-1855 Shuffle

- **Parent / sub-features:** Exam rules: Question count display.
- **What it does:** counts stay true with shuffled order.
- **Rules and edge cases:**
  1. Position shows as N of M, tested.
  2. Labels follow the numbering style, tested.
  3. Review keeps the numbers (ARE-744), tested.
  4. Results use the same numbers, tested.
  5. Tests cover each, tested.
- **Data:** Shuffle rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Shuffle behavior (unit tests).
  - [ ] Shuffle display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1856 Optional questions

- **Parent / sub-features:** Exam rules: Question count display.
- **What it does:** optional questions are labelled.
- **Rules and edge cases:**
  1. Choose-N rules are stated in words, tested.
  2. Counts say how many to answer, tested.
  3. The unanswered list uses the same wording, tested.
  4. Marks follow ARE-005, tested.
  5. Tests cover each, tested.
- **Data:** Optional rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Optional questions behavior (unit tests).
  - [ ] Optional questions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1857 Print

- **Parent / sub-features:** Exam rules: Question count display.
- **What it does:** counts print on the paper (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists (ARE-527), tested.
  3. Reprints keep the version (ARE-525), tested.
  4. The package lists it (ARE-522), tested.
  5. Prints are logged, tested.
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

### ARE-1858 Accessibility

- **Parent / sub-features:** Exam rules: Question count display.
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

### ARE-1859 Export and import

- **Parent / sub-features:** Exam rules: Question count display.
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
