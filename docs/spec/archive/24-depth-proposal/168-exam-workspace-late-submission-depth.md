# 24.168 Exam workspace late submission depth (detailed entries)

Header: repo checked at commit cb770ae. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1116+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1116 Late policy options

- **Parent / sub-features:** Exam rules: Late submission.
- **What it does:** the teacher sets what happens after the deadline.
- **Rules and edge cases:**
  1. Choices are block, accept with note or accept with a stated mark rule, tested.
  2. Block is the default, tested.
  3. The policy shows before the attempt, tested.
  4. Policies version with the exam (ARE-378), tested.
  5. The editor outline (ARE-419) shows the policy, tested.
- **Data:** Policy config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late policy options behavior (unit tests).
  - [ ] Late policy options display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1117 Late marking

- **Parent / sub-features:** Exam rules: Late submission.
- **What it does:** late work is marked clearly.
- **Rules and edge cases:**
  1. A plain label shows on the attempt, tested.
  2. Mark rules are the teacher's own and shown, tested.
  3. No automatic penalty unless the teacher sets one, tested.
  4. The label is visible to the learner, tested.
  5. Review (ARE-744) shows the label, tested.
- **Data:** Late flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late marking behavior (unit tests).
  - [ ] Late marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1118 Late extension for one learner

- **Parent / sub-features:** Exam rules: Late submission.
- **What it does:** a teacher grants an extension to one learner.
- **Rules and edge cases:**
  1. Extensions are a deliberate action, tested.
  2. The reason is a private note, tested.
  3. The learner is told plainly, tested.
  4. Extensions are logged, tested.
  5. Substitutes (ARE-846) can grant only where allowed, tested.
- **Data:** Extension rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late extension for one learner behavior (unit tests).
  - [ ] Late extension for one learner display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1119 Late and time zones

- **Parent / sub-features:** Exam rules: Late submission.
- **What it does:** deadlines show with their zone.
- **Rules and edge cases:**
  1. Every deadline shows a time zone, tested.
  2. Changes in the learner's zone do not move the deadline, tested.
  3. Dates use the workspace calendar setting, tested.
  4. Digits follow the numeral setting, tested.
  5. Tests cover zone changes, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late and time zones behavior (unit tests).
  - [ ] Late and time zones display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1120 Late notices

- **Parent / sub-features:** Exam rules: Late submission.
- **What it does:** notices are short and plain.
- **Rules and edge cases:**
  1. Notices carry no scores, tested.
  2. Notices follow quiet hours, tested.
  3. Parents get one only if linked, tested.
  4. The learner can see all past notices, tested.
  5. Notices are batched where possible, tested.
- **Data:** Notice jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late notices behavior (unit tests).
  - [ ] Late notices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1121 Late policy export

- **Parent / sub-features:** Exam rules: Late submission.
- **What it does:** teachers export late policies and extension lists.
- **Rules and edge cases:**
  1. Export holds policy and extension status only, tested.
  2. Private reasons are excluded, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late policy export behavior (unit tests).
  - [ ] Late policy export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
