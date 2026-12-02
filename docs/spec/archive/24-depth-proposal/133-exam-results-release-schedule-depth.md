# 24.133 Exam results release schedule depth (detailed entries)

Header: repo checked at commit e533e4e. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-906+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-906 Release modes

- **Parent / sub-features:** Exam rules: Results release.
- **What it does:** results release at once, at a set time or by the teacher's action.
- **Rules and edge cases:**
  1. Manual is the default, tested.
  2. Scheduled release names the date and time zone, tested.
  3. Scheduled times are proposals the teacher confirms, tested.
  4. Learners see the planned time if the teacher allows, tested.
  5. Release is logged, tested.
- **Data:** Release config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release modes behavior (unit tests).
  - [ ] Release modes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-907 Release scope

- **Parent / sub-features:** Exam rules: Results release.
- **What it does:** release can cover score, answers or both.
- **Rules and edge cases:**
  1. Score and answers release separately, tested.
  2. Answers need score release first, tested.
  3. Review (ARE-744) opens only after answers release, tested.
  4. Parents see what the learner sees, tested.
  5. Scope changes are logged, tested.
- **Data:** Scope flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release scope behavior (unit tests).
  - [ ] Release scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-908 Release undo

- **Parent / sub-features:** Exam rules: Results release.
- **What it does:** the teacher can pull a release back.
- **Rules and edge cases:**
  1. Pull back hides results at once, tested.
  2. Learners who saw them are not told details, tested.
  3. The pull back is logged, tested.
  4. A new release follows normal rules, tested.
  5. Exports made earlier are not recalled, stated, tested.
- **Data:** Release log.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release undo behavior (unit tests).
  - [ ] Release undo display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-909 Release notices

- **Parent / sub-features:** Exam rules: Results release.
- **What it does:** learners get a plain notice when results release.
- **Rules and edge cases:**
  1. Notices carry no scores, tested.
  2. Notices use the learner's language, tested.
  3. Notices respect quiet hours, tested.
  4. Parents get one only if they are linked, tested.
  5. Notices are batched per day, tested.
- **Data:** Notice jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release notices behavior (unit tests).
  - [ ] Release notices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-910 Release calendar view

- **Parent / sub-features:** Exam rules: Results release.
- **What it does:** the teacher sees planned releases in one list.
- **Rules and edge cases:**
  1. The list shows exam, time and scope, tested.
  2. Past releases show as done, tested.
  3. Edits are one tap away, tested.
  4. The list is private to teachers, tested.
  5. Dates use the workspace calendar setting, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release calendar view behavior (unit tests).
  - [ ] Release calendar view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-911 Release schedule export

- **Parent / sub-features:** Exam rules: Results release.
- **What it does:** teachers export the release schedule.
- **Rules and edge cases:**
  1. Files hold exam, time and scope, tested.
  2. No scores are included, tested.
  3. The time zone is stated, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Release schedule export behavior (unit tests).
  - [ ] Release schedule export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
