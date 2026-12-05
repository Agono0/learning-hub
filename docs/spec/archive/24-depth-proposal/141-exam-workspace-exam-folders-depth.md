# 24.141 Exam workspace exam folders depth (detailed entries)

Header: repo checked at commit 208f484. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-954+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-954 Folder structure

- **Parent / sub-features:** Exam rules: Exam folders.
- **What it does:** teachers group exams in folders.
- **Rules and edge cases:**
  1. Folders nest up to three levels, tested.
  2. Names are unique within a parent, tested.
  3. Folders are per workspace, tested.
  4. An exam sits in one folder, tested.
  5. Deleting a folder moves exams to its parent, tested.
- **Data:** Folder rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Folder structure behavior (unit tests).
  - [ ] Folder structure display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-955 Folder sharing

- **Parent / sub-features:** Exam rules: Exam folders.
- **What it does:** folders follow workspace roles.
- **Rules and edge cases:**
  1. Folders are visible to workspace teachers, tested.
  2. Learners never see folders, tested.
  3. Substitutes (ARE-846) see the folders they are given, tested.
  4. Role changes apply at once, tested.
  5. No cross-workspace folders (ARE-585), tested.
- **Data:** Role rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Folder sharing behavior (unit tests).
  - [ ] Folder sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-956 Folder move and duplicate

- **Parent / sub-features:** Exam rules: Exam folders.
- **What it does:** exams move between folders and duplicate (ARE-379).
- **Rules and edge cases:**
  1. Move keeps the exam id, tested.
  2. Duplicate lands in the same folder, tested.
  3. Bulk move is allowed up to fifty exams, a proposal [unverified], tested.
  4. Moves are logged, tested.
  5. Undo is one action, tested.
- **Data:** Move log.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Folder move and duplicate behavior (unit tests).
  - [ ] Folder move and duplicate display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-957 Folder search and sort

- **Parent / sub-features:** Exam rules: Exam folders.
- **What it does:** the exam list searches and sorts inside folders.
- **Rules and edge cases:**
  1. Search can cover all folders, tested.
  2. Sort by name, date or status, tested.
  3. Archived exams (ARE-474) show only on request, tested.
  4. Counts show per folder, tested.
  5. Keyboard navigation is complete, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Folder search and sort behavior (unit tests).
  - [ ] Folder search and sort display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-958 Folder archive

- **Parent / sub-features:** Exam rules: Exam folders.
- **What it does:** archiving a folder archives its exams after a confirm.
- **Rules and edge cases:**
  1. The confirm lists the exams, tested.
  2. Archive follows ARE-474 rules, tested.
  3. Restore returns the folder structure, tested.
  4. Archive is logged, tested.
  5. Open sittings block the action, tested.
- **Data:** Archive log.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Folder archive behavior (unit tests).
  - [ ] Folder archive display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-959 Folder export

- **Parent / sub-features:** Exam rules: Exam folders.
- **What it does:** teachers export the folder structure.
- **Rules and edge cases:**
  1. Export holds names and exam lists only, tested.
  2. No learner data is included, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Folder export behavior (unit tests).
  - [ ] Folder export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
