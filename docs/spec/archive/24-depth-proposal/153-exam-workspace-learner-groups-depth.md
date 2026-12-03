# 24.153 Exam workspace learner groups depth (detailed entries)

Header: repo checked at commit f28dc85. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1026+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1026 Group definition

- **Parent / sub-features:** Exam rules: Learner groups.
- **What it does:** teachers make groups of learners for exam assignment.
- **Rules and edge cases:**
  1. Groups are per workspace, tested.
  2. Groups hold learners already in the workspace, tested.
  3. Names are unique per teacher, tested.
  4. A learner can be in many groups, tested.
  5. Deleting a group never deletes learners, tested.
- **Data:** Group rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Group definition behavior (unit tests).
  - [ ] Group definition display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1027 Group assignment

- **Parent / sub-features:** Exam rules: Learner groups.
- **What it does:** an exam can be assigned to a group.
- **Rules and edge cases:**
  1. Assignment shows the member count, tested.
  2. Later joiners get the exam only if the teacher chooses, tested.
  3. Removal before a sitting removes the assignment, tested.
  4. Changes are logged, tested.
  5. Archived exams (ARE-474) keep their assignments, tested.
- **Data:** Assignment rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Group assignment behavior (unit tests).
  - [ ] Group assignment display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1028 Group access limits

- **Parent / sub-features:** Exam rules: Learner groups.
- **What it does:** groups follow roles.
- **Rules and edge cases:**
  1. Teachers see their own groups, tested.
  2. Substitutes (ARE-846) see given groups, tested.
  3. Learners never see groups, tested.
  4. No cross-workspace groups (ARE-585), tested.
  5. Role changes apply at once, tested.
- **Data:** Role rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Group access limits behavior (unit tests).
  - [ ] Group access limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1029 Group results view

- **Parent / sub-features:** Exam rules: Learner groups.
- **What it does:** results show per group as aggregates.
- **Rules and edge cases:**
  1. Aggregates hide below a threshold of five [unverified], tested.
  2. No ranking of learners, tested.
  3. Individual drill-down is deliberate and logged, tested.
  4. Exports follow the same limits, tested.
  5. The table form is always available, tested.
- **Data:** Aggregates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Group results view behavior (unit tests).
  - [ ] Group results view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1030 Group privacy

- **Parent / sub-features:** Exam rules: Learner groups.
- **What it does:** group names never describe learners.
- **Rules and edge cases:**
  1. The editor warns about sensitive names, tested.
  2. Names are visible to teachers only, tested.
  3. Learners see only the exam title, tested.
  4. Group data is excluded from learner exports, tested.
  5. Deleting a learner removes them from groups, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Group privacy behavior (unit tests).
  - [ ] Group privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1031 Group export

- **Parent / sub-features:** Exam rules: Learner groups.
- **What it does:** teachers export their groups.
- **Rules and edge cases:**
  1. Export holds group names and member counts, tested.
  2. No learner names are included unless the teacher chooses, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Group export behavior (unit tests).
  - [ ] Group export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
