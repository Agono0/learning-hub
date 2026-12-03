# 24.315 Exam grade only result mode depth (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1998+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1998 Mode model

- **Parent / sub-features:** Exam rules: Grade only result mode.
- **What it does:** the teacher can release a band without marks.
- **Rules and edge cases:**
  1. Choices are marks, band or both, tested.
  2. The choice is per exam, tested.
  3. Bands follow ARE-005, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
- **Data:** Mode rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Mode model behavior (unit tests).
  - [ ] Mode model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1999 Release

- **Parent / sub-features:** Exam rules: Grade only result mode.
- **What it does:** release follows the notice rules.
- **Rules and edge cases:**
  1. Notices follow ARE-909, tested.
  2. Section release works as set, tested.
  3. Undo works until sent, tested.
  4. No marks leak in text or exports, tested.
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

### ARE-2000 Review

- **Parent / sub-features:** Exam rules: Grade only result mode.
- **What it does:** review follows the mode (ARE-744).
- **Rules and edge cases:**
  1. Marks per question follow the mode, tested.
  2. Totals follow the mode, tested.
  3. Rounding follows ARE-1017, tested.
  4. Exports follow the mode, tested.
  5. Tests cover each, tested.
- **Data:** Review rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Review behavior (unit tests).
  - [ ] Review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2001 Accessibility

- **Parent / sub-features:** Exam rules: Grade only result mode.
- **What it does:** bands have text forms.
- **Rules and edge cases:**
  1. Color is never the only cue, tested.
  2. Screen readers hear the band, tested.
  3. Keyboard use is complete (ARE-121), tested.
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

### ARE-2002 Accessibility

- **Parent / sub-features:** Exam rules: Grade only result mode.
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

### ARE-2003 Export and import

- **Parent / sub-features:** Exam rules: Grade only result mode.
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
