# 24.275 Exam question image zoom depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1758+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1758 Zoom model

- **Parent / sub-features:** Exam rules: Question image zoom.
- **What it does:** learners can enlarge an image in a question.
- **Rules and edge cases:**
  1. Zoom opens without pausing the timer, tested.
  2. Zoom never reveals hidden content, tested.
  3. Zoom resets on close, tested.
  4. Pinch and keys both work, tested.
  5. Wording is plain, tested.
- **Data:** Zoom rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Zoom model behavior (unit tests).
  - [ ] Zoom model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1759 Alternatives

- **Parent / sub-features:** Exam rules: Question image zoom.
- **What it does:** every image has a text alternative (ARE-326).
- **Rules and edge cases:**
  1. Alternatives are required, tested.
  2. Screen readers hear them in order, tested.
  3. Language tags are set (ARE-480), tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Alternatives rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Alternatives behavior (unit tests).
  - [ ] Alternatives display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1760 Arabic labels

- **Parent / sub-features:** Exam rules: Question image zoom.
- **What it does:** labels in images follow the exam language.
- **Rules and edge cases:**
  1. Right-to-left labels are tested, tested.
  2. Bilingual display follows ARE-481, tested.
  3. Digits follow the numeral setting, tested.
  4. Fonts follow the exam (ARE-068), tested.
  5. Tests cover each, tested.
- **Data:** Arabic rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Arabic labels behavior (unit tests).
  - [ ] Arabic labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1761 Print

- **Parent / sub-features:** Exam rules: Question image zoom.
- **What it does:** printed images stay legible (ARE-246).
- **Rules and edge cases:**
  1. Minimum print size is stated, tested.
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

### ARE-1762 Accessibility

- **Parent / sub-features:** Exam rules: Question image zoom.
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

### ARE-1763 Export and import

- **Parent / sub-features:** Exam rules: Question image zoom.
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
