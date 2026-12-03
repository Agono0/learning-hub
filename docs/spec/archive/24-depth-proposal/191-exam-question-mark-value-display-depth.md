# 24.191 Exam question mark value display depth (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1254+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1254 Mark value model

- **Parent / sub-features:** Exam rules: Mark value display.
- **What it does:** each question has a mark value the learner can see.
- **Rules and edge cases:**
  1. Values are set by the teacher, tested.
  2. Values show beside the question, tested.
  3. Totals show per section, tested.
  4. Values version with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) lists values, tested.
- **Data:** Mark values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Mark value model behavior (unit tests).
  - [ ] Mark value model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1255 Mark value wording

- **Parent / sub-features:** Exam rules: Mark value display.
- **What it does:** wording is plain.
- **Rules and edge cases:**
  1. Text says marks, not points, unless the workspace sets otherwise, tested.
  2. Digits follow the numeral setting, tested.
  3. Half marks show as decimals in the locale format, tested.
  4. Text localizes, tested.
  5. Direction follows the locale, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Mark value wording behavior (unit tests).
  - [ ] Mark value wording display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1256 Hidden values

- **Parent / sub-features:** Exam rules: Mark value display.
- **What it does:** a teacher can hide values.
- **Rules and edge cases:**
  1. Hiding is a teacher choice, tested.
  2. The choice shows in the editor, tested.
  3. Review follows the same choice (ARE-744), tested.
  4. Results show totals either way, tested.
  5. Changes are logged, tested.
- **Data:** Visibility flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Hidden values behavior (unit tests).
  - [ ] Hidden values display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1257 Mark values in print

- **Parent / sub-features:** Exam rules: Mark value display.
- **What it does:** printed papers show values (ARE-246).
- **Rules and edge cases:**
  1. Values print in the regional layout (ARE-155), tested.
  2. Answer sheets match (ARE-523), tested.
  3. Prints keep the version (ARE-525), tested.
  4. A text form exists (ARE-527), tested.
  5. Prints are logged, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Mark values in print behavior (unit tests).
  - [ ] Mark values in print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1258 Accessibility

- **Parent / sub-features:** Exam rules: Mark value display.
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

### ARE-1259 Export and import

- **Parent / sub-features:** Exam rules: Mark value display.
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
