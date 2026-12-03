# 24.298 Exam mark distribution preview depth (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1896+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1896 Preview model

- **Parent / sub-features:** Exam rules: Mark distribution preview.
- **What it does:** before release the teacher sees how marks spread.
- **Rules and edge cases:**
  1. The view is staff only, tested.
  2. It shows bands as a table (ARE-005), tested.
  3. It shows raw and rounded values (ARE-1017), tested.
  4. It never changes marks, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Preview rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview model behavior (unit tests).
  - [ ] Preview model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1897 Release

- **Parent / sub-features:** Exam rules: Mark distribution preview.
- **What it does:** the preview comes before release.
- **Rules and edge cases:**
  1. Release notices follow ARE-909, tested.
  2. Release can be undone until sent, tested.
  3. Section release works as set, tested.
  4. No learner names show in charts, tested.
  5. Tests cover each, tested.
- **Data:** Release rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release behavior (unit tests).
  - [ ] Release display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1898 Anonymity

- **Parent / sub-features:** Exam rules: Mark distribution preview.
- **What it does:** the preview respects anonymous marking (ARE-361).
- **Rules and edge cases:**
  1. Names stay hidden until release, tested.
  2. Counts show without names, tested.
  3. Access is logged, tested.
  4. No cross-workspace use (ARE-585), tested.
  5. Tests cover each, tested.
- **Data:** Anonymity rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Anonymity behavior (unit tests).
  - [ ] Anonymity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1899 Accessibility

- **Parent / sub-features:** Exam rules: Mark distribution preview.
- **What it does:** the preview has a table form.
- **Rules and edge cases:**
  1. Charts have text alternatives (ARE-326), tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Digits follow the numeral setting, tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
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

### ARE-1900 Accessibility

- **Parent / sub-features:** Exam rules: Mark distribution preview.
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

### ARE-1901 Export and import

- **Parent / sub-features:** Exam rules: Mark distribution preview.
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
