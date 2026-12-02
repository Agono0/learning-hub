# 24.279 Exam multi part question layout depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1782+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1782 Layout model

- **Parent / sub-features:** Exam rules: Multi part layout.
- **What it does:** a question can show parts a, b and c together or one at a time.
- **Rules and edge cases:**
  1. The choice is per question, tested.
  2. Part labels follow the numbering style, tested.
  3. It versions with the exam (ARE-378), tested.
  4. The editor outline shows parts (ARE-419), tested.
  5. Wording is plain, tested.
- **Data:** Layout rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout model behavior (unit tests).
  - [ ] Layout model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1783 Marks

- **Parent / sub-features:** Exam rules: Multi part layout.
- **What it does:** part marks show beside parts.
- **Rules and edge cases:**
  1. Marks follow the weight display, tested.
  2. Partial credit follows ARE-043, tested.
  3. Rounding follows ARE-1017, tested.
  4. Marks are never changed by layout, tested.
  5. Tests cover each, tested.
- **Data:** Marks rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Marks behavior (unit tests).
  - [ ] Marks display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1784 Navigation

- **Parent / sub-features:** Exam rules: Multi part layout.
- **What it does:** parts are reachable by keyboard (ARE-025).
- **Rules and edge cases:**
  1. Flags apply to the whole question, tested.
  2. Answers save per part (ARE-023), tested.
  3. Screen readers hear part labels, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Navigation rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Navigation behavior (unit tests).
  - [ ] Navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1785 Print

- **Parent / sub-features:** Exam rules: Multi part layout.
- **What it does:** printed parts keep their space (ARE-246).
- **Rules and edge cases:**
  1. Page breaks avoid splitting parts, tested.
  2. Regional layout applies (ARE-155), tested.
  3. A text form exists (ARE-527), tested.
  4. Reprints keep the version (ARE-525), tested.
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

### ARE-1786 Accessibility

- **Parent / sub-features:** Exam rules: Multi part layout.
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

### ARE-1787 Export and import

- **Parent / sub-features:** Exam rules: Multi part layout.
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
