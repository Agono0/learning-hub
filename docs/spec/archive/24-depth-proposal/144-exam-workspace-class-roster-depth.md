# 24.144 Exam workspace class roster depth (detailed entries)

Header: repo checked at commit 2b62fde. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-972+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-972 Roster list

- **Parent / sub-features:** Exam rules: Class roster.
- **What it does:** teachers see the learners in a class for an exam.
- **Rules and edge cases:**
  1. The roster shows only learners enrolled in the workspace class, tested.
  2. Names show as the workspace allows, tested.
  3. No contact data shows, tested.
  4. Absent and present are marked, tested.
  5. The table form is always available, tested.
- **Data:** Roster view.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Roster list behavior (unit tests).
  - [ ] Roster list display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-973 Roster filters

- **Parent / sub-features:** Exam rules: Class roster.
- **What it does:** the roster filters by status.
- **Rules and edge cases:**
  1. Statuses are not started, in progress, submitted and absent, tested.
  2. Counts show per status, tested.
  3. Filters never change data, tested.
  4. Keyboard use is complete, tested.
  5. Clearing shows all, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Roster filters behavior (unit tests).
  - [ ] Roster filters display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-974 Roster access limits

- **Parent / sub-features:** Exam rules: Class roster.
- **What it does:** roster access follows roles.
- **Rules and edge cases:**
  1. Teachers see their own classes, tested.
  2. Substitutes (ARE-846) see the classes they are given, tested.
  3. Learners never see rosters, tested.
  4. No cross-workspace rosters (ARE-585), tested.
  5. Role changes apply at once, tested.
- **Data:** Role rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Roster access limits behavior (unit tests).
  - [ ] Roster access limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-975 Roster notes

- **Parent / sub-features:** Exam rules: Class roster.
- **What it does:** teachers note a status reason like an excused absence.
- **Rules and edge cases:**
  1. Notes are private to teachers, tested.
  2. Notes never show to learners or parents, tested.
  3. Notes carry author and time, tested.
  4. Notes delete with the sitting, tested.
  5. Notes are excluded from exports unless chosen, tested.
- **Data:** Note rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Roster notes behavior (unit tests).
  - [ ] Roster notes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-976 Roster print

- **Parent / sub-features:** Exam rules: Class roster.
- **What it does:** the roster prints as a sign-in sheet.
- **Rules and edge cases:**
  1. The sheet has names and blank cells, tested.
  2. No scores print, tested.
  3. The layout works in RTL, tested.
  4. Paper size follows the workspace setting, tested.
  5. Printing is logged, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Roster print behavior (unit tests).
  - [ ] Roster print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-977 Roster export

- **Parent / sub-features:** Exam rules: Class roster.
- **What it does:** teachers export a roster status list.
- **Rules and edge cases:**
  1. Export holds names and status only, tested.
  2. No contact data is included, tested.
  3. The file names the exam and date, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Roster export behavior (unit tests).
  - [ ] Roster export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
