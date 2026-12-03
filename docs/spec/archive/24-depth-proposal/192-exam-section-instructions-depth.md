# 24.192 Exam section instructions depth (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1260+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1260 Section text

- **Parent / sub-features:** Exam rules: Section instructions.
- **What it does:** each section can open with its own instructions.
- **Rules and edge cases:**
  1. Text is optional, tested.
  2. Text is the teacher's own, tested.
  3. It shows when the section opens, tested.
  4. It versions with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) shows it, tested.
- **Data:** Section text.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Section text behavior (unit tests).
  - [ ] Section text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1261 Section text display

- **Parent / sub-features:** Exam rules: Section instructions.
- **What it does:** learners can reopen the text.
- **Rules and edge cases:**
  1. A text link reopens it, tested.
  2. Time keeps running, tested.
  3. It works by keyboard, tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Section text display behavior (unit tests).
  - [ ] Section text display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1262 Section text and navigation

- **Parent / sub-features:** Exam rules: Section instructions.
- **What it does:** section navigation keeps the text in place (ARE-025).
- **Rules and edge cases:**
  1. Moving back shows it again only on request, tested.
  2. Flags stay on questions, tested.
  3. Autosave is unaffected (ARE-023), tested.
  4. Offline packs carry it, tested.
  5. Review shows it (ARE-744), tested.
- **Data:** Navigation rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Section text and navigation behavior (unit tests).
  - [ ] Section text and navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1263 Section text in print

- **Parent / sub-features:** Exam rules: Section instructions.
- **What it does:** printed papers include it (ARE-246).
- **Rules and edge cases:**
  1. It prints at the section start, tested.
  2. Layout follows the regional layout (ARE-155), tested.
  3. A text form exists (ARE-527), tested.
  4. Reprints keep the version (ARE-525), tested.
  5. Prints are logged, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Section text in print behavior (unit tests).
  - [ ] Section text in print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1264 Accessibility

- **Parent / sub-features:** Exam rules: Section instructions.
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

### ARE-1265 Export and import

- **Parent / sub-features:** Exam rules: Section instructions.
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
