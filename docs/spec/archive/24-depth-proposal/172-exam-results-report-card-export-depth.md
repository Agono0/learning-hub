# 24.172 Exam results report card export depth (detailed entries)

Header: repo checked at commit dce52e5. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1140+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1140 Report card export

- **Parent / sub-features:** Exam rules: Report card export.
- **What it does:** teachers export exam marks for a report card.
- **Rules and edge cases:**
  1. Export is a deliberate action, tested.
  2. Fields are chosen by the teacher, tested.
  3. Only the teacher's own classes are included, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Report card export behavior (unit tests).
  - [ ] Report card export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1141 Export field mapping

- **Parent / sub-features:** Exam rules: Report card export.
- **What it does:** fields map to a fixed layout.
- **Rules and edge cases:**
  1. Layout is a simple table file, tested.
  2. Column names are text, tested.
  3. Dates use one fixed form, tested.
  4. Digits use Western form unless the teacher chooses otherwise, tested.
  5. Tests cover each field, tested.
- **Data:** Mapping config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export field mapping behavior (unit tests).
  - [ ] Export field mapping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1142 Export scale use

- **Parent / sub-features:** Exam rules: Report card export.
- **What it does:** exports can use the grade scale.
- **Rules and edge cases:**
  1. The teacher picks raw score, band or both, tested.
  2. Bands follow the exam's scale, tested.
  3. Scale changes after release are noted, tested.
  4. Rounding follows one fixed rule, tested.
  5. Review (ARE-744) shows the same values, tested.
- **Data:** Scale links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export scale use behavior (unit tests).
  - [ ] Export scale use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1143 Export privacy

- **Parent / sub-features:** Exam rules: Report card export.
- **What it does:** exports carry only what the teacher selects.
- **Rules and edge cases:**
  1. No contact data, tested.
  2. No private notes, tested.
  3. No data from other workspaces (ARE-585), tested.
  4. The file states its scope, tested.
  5. Learners see nothing of the export, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export privacy behavior (unit tests).
  - [ ] Export privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1144 Export versions

- **Parent / sub-features:** Exam rules: Report card export.
- **What it does:** exports note the exam version (ARE-378).
- **Rules and edge cases:**
  1. The version appears in the file header, tested.
  2. Mixed versions are flagged, tested.
  3. Teachers can choose a version, tested.
  4. The flag never changes marks, tested.
  5. Tests cover each, tested.
- **Data:** Version links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export versions behavior (unit tests).
  - [ ] Export versions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1145 Export history

- **Parent / sub-features:** Exam rules: Report card export.
- **What it does:** teachers see a list of their past exports.
- **Rules and edge cases:**
  1. The list shows time, scope and file name, tested.
  2. Files are not kept after download unless the teacher chooses, tested.
  3. Delete is one action, tested.
  4. No cross-teacher view, tested.
  5. The list is private to the teacher, tested.
- **Data:** Export log.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export history behavior (unit tests).
  - [ ] Export history display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
