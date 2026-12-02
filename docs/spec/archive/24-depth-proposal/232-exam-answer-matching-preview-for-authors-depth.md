# 24.232 Exam answer matching preview for authors depth (detailed entries)

Header: repo checked at commit 6875932. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1500+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1500 Preview model

- **Parent / sub-features:** Exam rules: Matching preview.
- **What it does:** authors test which typed answers would count as correct.
- **Rules and edge cases:**
  1. A test field shows matched or not, tested.
  2. The preview uses the real matching rules, tested.
  3. No learner data is used, tested.
  4. Previews are not stored, tested.
  5. Rules are shown in plain text, tested.
- **Data:** Preview state.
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

### ARE-1501 Preview for Arabic forms

- **Parent / sub-features:** Exam rules: Matching preview.
- **What it does:** Arabic spelling variants are shown clearly.
- **Rules and edge cases:**
  1. Letter variants follow the question's rule [unverified], tested.
  2. Marks on letters follow the diacritics choice, tested.
  3. Digits in either set are read, tested.
  4. Differences are listed in text, tested.
  5. Direction follows the locale, tested.
- **Data:** Variant rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview for Arabic forms behavior (unit tests).
  - [ ] Preview for Arabic forms display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1502 Preview and versions

- **Parent / sub-features:** Exam rules: Matching preview.
- **What it does:** a rule change makes a new version (ARE-378).
- **Rules and edge cases:**
  1. Affected past answers are listed, tested.
  2. Marks do not change silently, tested.
  3. Regrades follow the regrade rules, tested.
  4. Changes are logged, tested.
  5. The log is readable as a table, tested.
- **Data:** Change rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview and versions behavior (unit tests).
  - [ ] Preview and versions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1503 Preview accessibility

- **Parent / sub-features:** Exam rules: Matching preview.
- **What it does:** the tool works with every input method.
- **Rules and edge cases:**
  1. Labelled field, tested.
  2. Keyboard use is complete, tested.
  3. Results are spoken, tested.
  4. Large text works, tested.
  5. Preview with accommodations is available (ARE-1081), tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Preview accessibility behavior (unit tests).
  - [ ] Preview accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1504 Accessibility

- **Parent / sub-features:** Exam rules: Matching preview.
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

### ARE-1505 Export and import

- **Parent / sub-features:** Exam rules: Matching preview.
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
