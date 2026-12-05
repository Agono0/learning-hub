# 24.288 Exam dark display option depth (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1836+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1836 Option model

- **Parent / sub-features:** Exam rules: Dark display option.
- **What it does:** learners can use a dark display during a sitting.
- **Rules and edge cases:**
  1. The option follows the app theme setting, tested.
  2. It can be changed before the start, tested.
  3. Changing it never pauses time, tested.
  4. Images keep readable contrast, tested.
  5. Wording is plain, tested.
- **Data:** Option rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Option model behavior (unit tests).
  - [ ] Option model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1837 Content

- **Parent / sub-features:** Exam rules: Dark display option.
- **What it does:** exam content stays correct.
- **Rules and edge cases:**
  1. Colors never carry meaning alone, tested.
  2. Diagrams have text alternatives (ARE-326), tested.
  3. Highlights stay visible, tested.
  4. Print is unchanged (ARE-246), tested.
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

### ARE-1838 Arabic text

- **Parent / sub-features:** Exam rules: Dark display option.
- **What it does:** Arabic text stays readable.
- **Rules and edge cases:**
  1. Marks stay visible (ARE-066), tested.
  2. Fonts follow the exam (ARE-068), tested.
  3. Contrast is tested, tested.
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

### ARE-1839 Accessibility

- **Parent / sub-features:** Exam rules: Dark display option.
- **What it does:** the option is open to everyone.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers are unaffected, tested.
  3. Large text works, tested.
  4. Accommodations can set a default (ARE-452), tested.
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

### ARE-1840 Accessibility

- **Parent / sub-features:** Exam rules: Dark display option.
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

### ARE-1841 Export and import

- **Parent / sub-features:** Exam rules: Dark display option.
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
