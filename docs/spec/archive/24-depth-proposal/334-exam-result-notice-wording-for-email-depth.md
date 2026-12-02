# 24.334 Exam result notice wording for email depth (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2112+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2112 Wording model

- **Parent / sub-features:** Exam rules: Result notice email wording.
- **What it does:** result notices sent by email use short plain text.
- **Rules and edge cases:**
  1. The notice says a result is available, tested.
  2. It holds no marks, tested.
  3. It links to the sign-in page, tested.
  4. It is the teacher's text plus product defaults, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Wording rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Wording model behavior (unit tests).
  - [ ] Wording model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2113 Release

- **Parent / sub-features:** Exam rules: Result notice email wording.
- **What it does:** sending follows release (ARE-909).
- **Rules and edge cases:**
  1. Section release sends per section only if set, tested.
  2. Undo works until sent, tested.
  3. Sending is logged, tested.
  4. No other learner appears, tested.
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

### ARE-2114 Language

- **Parent / sub-features:** Exam rules: Result notice email wording.
- **What it does:** wording follows the learner's language.
- **Rules and edge cases:**
  1. Bilingual display follows ARE-481, tested.
  2. Digits follow the numeral setting, tested.
  3. Direction follows the locale, tested.
  4. Fonts follow the exam (ARE-068), tested.
  5. Tests cover each, tested.
- **Data:** Language rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2115 Privacy

- **Parent / sub-features:** Exam rules: Result notice email wording.
- **What it does:** emails never carry answers or marks.
- **Rules and edge cases:**
  1. No attachments with results, tested.
  2. No cross-workspace use (ARE-585), tested.
  3. Retention follows the rules, tested.
  4. Learners can turn email notices off, tested.
  5. Tests cover each, tested.
- **Data:** Privacy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2116 Accessibility

- **Parent / sub-features:** Exam rules: Result notice email wording.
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

### ARE-2117 Export and import

- **Parent / sub-features:** Exam rules: Result notice email wording.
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
