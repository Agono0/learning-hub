# 24.265 Exam question numbering style depth (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1698+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1698 Style model

- **Parent / sub-features:** Exam rules: Question numbering.
- **What it does:** the teacher picks how questions are numbered.
- **Rules and edge cases:**
  1. Choices are 1 2 3, letters, or by section, tested.
  2. The choice is per exam, tested.
  3. Digits follow the numeral setting, tested.
  4. It versions with the exam (ARE-378), tested.
  5. The editor outline shows it (ARE-419), tested.
- **Data:** Style rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Style model behavior (unit tests).
  - [ ] Style model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1699 Stability

- **Parent / sub-features:** Exam rules: Question numbering.
- **What it does:** numbers stay the same across views.
- **Rules and edge cases:**
  1. Review mode uses the same numbers (ARE-744), tested.
  2. Results refer to the same numbers, tested.
  3. Print uses them (ARE-246), tested.
  4. Shuffled order keeps labels clear, tested.
  5. Tests cover each, tested.
- **Data:** Stability rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Stability behavior (unit tests).
  - [ ] Stability display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1700 Arabic text

- **Parent / sub-features:** Exam rules: Question numbering.
- **What it does:** numbers sit correctly in right-to-left text.
- **Rules and edge cases:**
  1. Mirroring is tested, tested.
  2. Letters follow the exam language, tested.
  3. Digits are readable in both sets, tested.
  4. Regional layout applies (ARE-155), tested.
  5. Bilingual display follows ARE-481, tested.
- **Data:** Direction rules.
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

### ARE-1701 Navigation

- **Parent / sub-features:** Exam rules: Question numbering.
- **What it does:** numbers drive navigation.
- **Rules and edge cases:**
  1. The navigation list uses them (ARE-025), tested.
  2. Flags show beside numbers, tested.
  3. Keyboard jump by number works, tested.
  4. Screen readers hear the number first, tested.
  5. Tests cover each, tested.
- **Data:** Navigation rules.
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

### ARE-1702 Accessibility

- **Parent / sub-features:** Exam rules: Question numbering.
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

### ARE-1703 Export and import

- **Parent / sub-features:** Exam rules: Question numbering.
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
