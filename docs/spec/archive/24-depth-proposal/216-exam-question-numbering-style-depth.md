# 24.216 Exam question numbering style depth (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1404+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1404 Numbering choices

- **Parent / sub-features:** Exam rules: Question numbering.
- **What it does:** questions are numbered with Arabic-Indic digits, Western digits or the workspace setting.
- **Rules and edge cases:**
  1. Choice is per exam, tested.
  2. Digits follow the numeral setting by default, tested.
  3. Numbers are text, tested.
  4. Numbering versions with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) shows it, tested.
- **Data:** Numbering configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numbering choices behavior (unit tests).
  - [ ] Numbering choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1405 Numbering with sections

- **Parent / sub-features:** Exam rules: Question numbering.
- **What it does:** numbers restart or continue across sections.
- **Rules and edge cases:**
  1. Choice is the teacher's, tested.
  2. Navigation shows the same numbers (ARE-025), tested.
  3. Review shows them (ARE-744), tested.
  4. Prints match (ARE-246), tested.
  5. Cross references use the shown numbers, tested.
- **Data:** Numbering rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numbering with sections behavior (unit tests).
  - [ ] Numbering with sections display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1406 Numbering speech

- **Parent / sub-features:** Exam rules: Question numbering.
- **What it does:** numbers are spoken as numbers.
- **Rules and edge cases:**
  1. Language tags are set, tested.
  2. No digit-by-digit reading, tested.
  3. Screen readers hear question and section, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Speech rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numbering speech behavior (unit tests).
  - [ ] Numbering speech display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1407 Numbering in exports

- **Parent / sub-features:** Exam rules: Question numbering.
- **What it does:** exports keep stable ids.
- **Rules and edge cases:**
  1. Files carry ids and shown numbers, tested.
  2. Round trips keep the numbers, tested.
  3. The file names the exam and date, tested.
  4. Export is logged, tested.
  5. No learner data is included, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numbering in exports behavior (unit tests).
  - [ ] Numbering in exports display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1408 Accessibility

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

### ARE-1409 Export and import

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
