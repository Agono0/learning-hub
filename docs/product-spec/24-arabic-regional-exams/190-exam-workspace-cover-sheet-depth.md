# 24.190 Exam workspace cover sheet depth (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1248+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1248 Cover sheet content

- **Parent / sub-features:** Exam rules: Cover sheet.
- **What it does:** a paper exam can have a cover sheet.
- **Rules and edge cases:**
  1. Content is exam name, date, length and instructions, tested.
  2. Text is the teacher's own, tested.
  3. Fields for the learner to fill are blank lines, tested.
  4. The sheet versions with the exam (ARE-378), tested.
  5. Layout follows the regional print layout (ARE-155), tested.
- **Data:** Sheet fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Cover sheet content behavior (unit tests).
  - [ ] Cover sheet content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1249 Cover sheet language

- **Parent / sub-features:** Exam rules: Cover sheet.
- **What it does:** sheets print in the chosen language.
- **Rules and edge cases:**
  1. Arabic and English can print side by side, tested.
  2. Direction is set per block, tested.
  3. Digits follow the numeral setting, tested.
  4. Fonts embed in files, tested.
  5. The preview shows both, tested.
- **Data:** Language flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Cover sheet language behavior (unit tests).
  - [ ] Cover sheet language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1250 Cover sheet in print packages

- **Parent / sub-features:** Exam rules: Cover sheet.
- **What it does:** the sheet joins the package (ARE-522).
- **Rules and edge cases:**
  1. Order is cover then paper then answer sheet (ARE-523), tested.
  2. Reprints keep the version (ARE-525), tested.
  3. Package checks flag a missing sheet, tested.
  4. Offline packs carry it, tested.
  5. Prints are logged, tested.
- **Data:** Package rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Cover sheet in print packages behavior (unit tests).
  - [ ] Cover sheet in print packages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1251 Cover sheet accessibility

- **Parent / sub-features:** Exam rules: Cover sheet.
- **What it does:** accessible copies exist (ARE-527).
- **Rules and edge cases:**
  1. Large print is available, tested.
  2. A text form is available, tested.
  3. Reading order is correct, tested.
  4. Contrast is kept, tested.
  5. Alternatives are offered without reasons, tested.
- **Data:** Format flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Cover sheet accessibility behavior (unit tests).
  - [ ] Cover sheet accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1252 Accessibility

- **Parent / sub-features:** Exam rules: Cover sheet.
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

### ARE-1253 Export and import

- **Parent / sub-features:** Exam rules: Cover sheet.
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
