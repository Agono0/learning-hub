# 24.242 Exam question length warnings depth (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1560+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1560 Warning model

- **Parent / sub-features:** Exam rules: Length warnings.
- **What it does:** the editor warns when a question or option is very long.
- **Rules and edge cases:**
  1. Limits are proposals [unverified], tested.
  2. Warnings never block saving, tested.
  3. Warnings can be hidden, tested.
  4. The editor outline (ARE-419) lists them, tested.
  5. Text is plain, tested.
- **Data:** Warning rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Warning model behavior (unit tests).
  - [ ] Warning model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1561 Warning and screens

- **Parent / sub-features:** Exam rules: Length warnings.
- **What it does:** warnings mention small screens and print.
- **Rules and edge cases:**
  1. Text names the surface, tested.
  2. Print is checked (ARE-246), tested.
  3. No device data is used, tested.
  4. Counts follow the Arabic count rules (ARE-395), tested.
  5. Direction follows the locale, tested.
- **Data:** Surface rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Warning and screens behavior (unit tests).
  - [ ] Warning and screens display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1562 Warning and options

- **Parent / sub-features:** Exam rules: Length warnings.
- **What it does:** long options are listed together.
- **Rules and edge cases:**
  1. The list is text, tested.
  2. Items link to the editor, tested.
  3. Fixing clears the warning, tested.
  4. Versions are noted (ARE-378), tested.
  5. Changes are logged, tested.
- **Data:** List rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Warning and options behavior (unit tests).
  - [ ] Warning and options display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1563 Warning accessibility

- **Parent / sub-features:** Exam rules: Length warnings.
- **What it does:** warnings work with every input method.
- **Rules and edge cases:**
  1. Labelled messages, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear them once, tested.
  4. Large text works, tested.
  5. Warnings never rely on color alone, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Warning accessibility behavior (unit tests).
  - [ ] Warning accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1564 Accessibility

- **Parent / sub-features:** Exam rules: Length warnings.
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

### ARE-1565 Export and import

- **Parent / sub-features:** Exam rules: Length warnings.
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
