# 24.147 Exam workspace schedule calendar depth (detailed entries)

Header: repo checked at commit 9d29467. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-990+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-990 Teacher schedule view

- **Parent / sub-features:** Exam rules: Schedule calendar.
- **What it does:** teachers see exams by date in a calendar.
- **Rules and edge cases:**
  1. Month and week views, tested.
  2. Only the teacher's own and shared exams show, tested.
  3. Learners never see this view, tested.
  4. The list form is always available, tested.
  5. The workspace calendar setting picks the system, tested.
- **Data:** Schedule view.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Teacher schedule view behavior (unit tests).
  - [ ] Teacher schedule view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-991 Schedule conflicts

- **Parent / sub-features:** Exam rules: Schedule calendar.
- **What it does:** the view flags exams at overlapping times for the same class.
- **Rules and edge cases:**
  1. Flags are warnings, not blocks, tested.
  2. The flag names both exams, tested.
  3. Dismissing is per pair, tested.
  4. No data from other workspaces is used (ARE-585), tested.
  5. Tests cover overlaps, tested.
- **Data:** Conflict flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Schedule conflicts behavior (unit tests).
  - [ ] Schedule conflicts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-992 Schedule dates and formats

- **Parent / sub-features:** Exam rules: Schedule calendar.
- **What it does:** dates follow the workspace settings.
- **Rules and edge cases:**
  1. Date system and digits follow the workspace settings, tested.
  2. Week start follows the setting, tested.
  3. Time zone is shown on every time, tested.
  4. Holiday marks are a teacher option and proposals [unverified], tested.
  5. Tests cover each setting, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Schedule dates and formats behavior (unit tests).
  - [ ] Schedule dates and formats display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-993 Schedule move

- **Parent / sub-features:** Exam rules: Schedule calendar.
- **What it does:** teachers move an exam to a new date from the view.
- **Rules and edge cases:**
  1. Move is a deliberate action, tested.
  2. Learners are told only if the teacher chooses, tested.
  3. The move is logged, tested.
  4. Open sittings block the move, tested.
  5. Archived exams (ARE-474) cannot be moved, tested.
- **Data:** Move log.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Schedule move behavior (unit tests).
  - [ ] Schedule move display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-994 Schedule sharing

- **Parent / sub-features:** Exam rules: Schedule calendar.
- **What it does:** a teacher shares the calendar with co-teachers.
- **Rules and edge cases:**
  1. Sharing names the co-teachers, tested.
  2. Substitutes (ARE-846) see what they are given, tested.
  3. Sharing can be revoked, tested.
  4. Shared views are read only, tested.
  5. No external calendar export in this entry, tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Schedule sharing behavior (unit tests).
  - [ ] Schedule sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-995 Schedule export

- **Parent / sub-features:** Exam rules: Schedule calendar.
- **What it does:** teachers export their exam schedule.
- **Rules and edge cases:**
  1. Export holds exam, date and class only, tested.
  2. No learner data is included, tested.
  3. The time zone is stated, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Schedule export behavior (unit tests).
  - [ ] Schedule export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
