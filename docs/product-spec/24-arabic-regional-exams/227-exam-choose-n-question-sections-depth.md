# 24.227 Exam choose-N question sections depth (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1470+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1470 Choice model

- **Parent / sub-features:** Exam rules: Choose-N sections.
- **What it does:** a section can ask the learner to answer any N of M questions.
- **Rules and edge cases:**
  1. N and M are set by the teacher, tested.
  2. The rule shows at the section start, tested.
  3. The model versions with the exam (ARE-378), tested.
  4. The editor outline (ARE-419) shows the rule, tested.
  5. N is never larger than M, tested.
- **Data:** Choice configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Choice model behavior (unit tests).
  - [ ] Choice model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1471 Choice marking

- **Parent / sub-features:** Exam rules: Choose-N sections.
- **What it does:** only the chosen questions count.
- **Rules and edge cases:**
  1. Extra answers are marked and the best N count, or the first N, as the teacher sets, tested.
  2. The rule shows before the start, tested.
  3. Totals follow the exam rounding (ARE-1017), tested.
  4. Mark values must match across the section, tested.
  5. Nothing is chosen silently, tested.
- **Data:** Marking rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Choice marking behavior (unit tests).
  - [ ] Choice marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1472 Choice navigation

- **Parent / sub-features:** Exam rules: Choose-N sections.
- **What it does:** learners see which questions they chose.
- **Rules and edge cases:**
  1. Selection state is text, tested.
  2. Navigation shows it (ARE-025), tested.
  3. Review shows it (ARE-744), tested.
  4. A summary lists unchosen questions, tested.
  5. Direction follows the locale, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Choice navigation behavior (unit tests).
  - [ ] Choice navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1473 Choice print

- **Parent / sub-features:** Exam rules: Choose-N sections.
- **What it does:** printed papers state the rule (ARE-246).
- **Rules and edge cases:**
  1. The rule prints at the section start, tested.
  2. Answer sheets match (ARE-523), tested.
  3. Regional layout applies (ARE-155), tested.
  4. A text form exists (ARE-527), tested.
  5. Prints are logged, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Choice print behavior (unit tests).
  - [ ] Choice print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1474 Accessibility

- **Parent / sub-features:** Exam rules: Choose-N sections.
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

### ARE-1475 Export and import

- **Parent / sub-features:** Exam rules: Choose-N sections.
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
