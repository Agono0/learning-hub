# 24.299 Exam bulk accommodation import depth (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1902+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1902 Import model

- **Parent / sub-features:** Exam rules: Bulk accommodation import.
- **What it does:** staff can import accommodation rows from a file.
- **Rules and edge cases:**
  1. The file holds learner, type and value, tested.
  2. No health reasons are accepted, tested.
  3. Rows are checked before saving, tested.
  4. Bad rows are listed, not dropped, tested.
  5. Import is logged, tested.
- **Data:** Import rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Import model behavior (unit tests).
  - [ ] Import model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1903 Rules

- **Parent / sub-features:** Exam rules: Bulk accommodation import.
- **What it does:** imports follow the accommodation rules (ARE-452).
- **Rules and edge cases:**
  1. Extra time rules apply (ARE-320), tested.
  2. Preview with accommodations shows the result (ARE-1081), tested.
  3. Existing rows are updated only after confirmation, tested.
  4. Conflicts are listed, tested.
  5. Tests cover each, tested.
- **Data:** Rules rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rules behavior (unit tests).
  - [ ] Rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1904 Access

- **Parent / sub-features:** Exam rules: Bulk accommodation import.
- **What it does:** only staff with the exam can import.
- **Rules and edge cases:**
  1. Access is logged, tested.
  2. No cross-workspace import (ARE-585), tested.
  3. Substitutes act within scope (ARE-846), tested.
  4. Learners see their own rows only, tested.
  5. Tests cover each, tested.
- **Data:** Access rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Access behavior (unit tests).
  - [ ] Access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1905 Retention

- **Parent / sub-features:** Exam rules: Bulk accommodation import.
- **What it does:** files are not kept after import.
- **Rules and edge cases:**
  1. Only saved rows remain, tested.
  2. Deletion is logged, tested.
  3. Archiving follows ARE-474, tested.
  4. Exports exclude reasons, tested.
  5. Tests cover each, tested.
- **Data:** Retention rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Retention behavior (unit tests).
  - [ ] Retention display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1906 Accessibility

- **Parent / sub-features:** Exam rules: Bulk accommodation import.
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

### ARE-1907 Export and import

- **Parent / sub-features:** Exam rules: Bulk accommodation import.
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
