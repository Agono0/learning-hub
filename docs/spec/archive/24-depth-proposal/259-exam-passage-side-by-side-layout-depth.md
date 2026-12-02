# 24.259 Exam passage side by side layout depth (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1662+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1662 Layout model

- **Parent / sub-features:** Exam rules: Passage layout.
- **What it does:** a passage can sit beside its questions on wide screens.
- **Rules and edge cases:**
  1. Wide screens show two panes, tested.
  2. Narrow screens stack them, tested.
  3. The passage keeps its place while questions change, tested.
  4. The choice is the teacher's, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Layout rules.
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

### ARE-1663 Layout direction

- **Parent / sub-features:** Exam rules: Passage layout.
- **What it does:** panes follow the reading direction.
- **Rules and edge cases:**
  1. The passage sits on the reading start side, tested.
  2. Mirroring is tested, tested.
  3. Digits follow the numeral setting, tested.
  4. Keyboard use is complete, tested.
  5. Bilingual display follows ARE-481, tested.
- **Data:** Direction rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout direction behavior (unit tests).
  - [ ] Layout direction display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1664 Layout and tashkeel

- **Parent / sub-features:** Exam rules: Passage layout.
- **What it does:** passage marks follow the exam rule (ARE-066).
- **Rules and edge cases:**
  1. Marks toggle in the passage only, tested.
  2. Line height allows marks, tested.
  3. Fonts are checked for Arabic readability (ARE-068), tested.
  4. Large text works, tested.
  5. Review keeps the layout (ARE-744), tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout and tashkeel behavior (unit tests).
  - [ ] Layout and tashkeel display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1665 Layout and print

- **Parent / sub-features:** Exam rules: Passage layout.
- **What it does:** printed papers keep passage and questions together (ARE-246).
- **Rules and edge cases:**
  1. Page breaks avoid splitting a passage, tested.
  2. Regional layout applies (ARE-155), tested.
  3. A text form exists (ARE-527), tested.
  4. Prints are logged, tested.
  5. Reprints keep the version (ARE-525), tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout and print behavior (unit tests).
  - [ ] Layout and print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1666 Accessibility

- **Parent / sub-features:** Exam rules: Passage layout.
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

### ARE-1667 Export and import

- **Parent / sub-features:** Exam rules: Passage layout.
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
