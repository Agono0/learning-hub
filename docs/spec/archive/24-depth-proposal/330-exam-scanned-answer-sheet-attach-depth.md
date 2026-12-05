# 24.330 Exam scanned answer sheet attach depth (detailed entries)

Header: repo checked at commit c49e4ec. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2088+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2088 Attach model

- **Parent / sub-features:** Exam rules: Scanned sheet attach.
- **What it does:** staff can attach a scan to a paper sitting.
- **Rules and edge cases:**
  1. One sitting has its scan pages in order, tested.
  2. Files are checked for type and size, tested.
  3. Bad files are listed, not dropped, tested.
  4. Attaching is logged, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Attach rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Attach model behavior (unit tests).
  - [ ] Attach model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2089 Sheets

- **Parent / sub-features:** Exam rules: Scanned sheet attach.
- **What it does:** scans follow the answer sheet rules (ARE-523).
- **Rules and edge cases:**
  1. Candidate number is checked against the sheet, tested.
  2. Reprints keep the version (ARE-525), tested.
  3. Marking uses the scan on screen, tested.
  4. Keyboard workflow follows ARE-364, tested.
  5. Tests cover each, tested.
- **Data:** Sheets rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheets behavior (unit tests).
  - [ ] Sheets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2090 Privacy

- **Parent / sub-features:** Exam rules: Scanned sheet attach.
- **What it does:** scans are staff only.
- **Rules and edge cases:**
  1. Anonymous marking hides names (ARE-361), tested.
  2. No cross-workspace use (ARE-585), tested.
  3. Retention follows the rules, tested.
  4. Archiving follows ARE-474, tested.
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

### ARE-2091 Accessibility

- **Parent / sub-features:** Exam rules: Scanned sheet attach.
- **What it does:** scans have text forms where needed.
- **Rules and edge cases:**
  1. Marker notes are plain text, tested.
  2. Large text works, tested.
  3. Keyboard use is complete (ARE-121), tested.
  4. Direction follows the locale, tested.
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

### ARE-2092 Accessibility

- **Parent / sub-features:** Exam rules: Scanned sheet attach.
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

### ARE-2093 Export and import

- **Parent / sub-features:** Exam rules: Scanned sheet attach.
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
