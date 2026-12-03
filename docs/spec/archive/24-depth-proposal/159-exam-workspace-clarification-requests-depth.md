# 24.159 Exam workspace clarification requests depth (detailed entries)

Header: repo checked at commit 11828d1. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1062+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1062 Ask during exam

- **Parent / sub-features:** Exam rules: Clarification requests.
- **What it does:** a learner can send a question to the teacher during a sitting.
- **Rules and edge cases:**
  1. The feature is off unless the teacher turns it on, tested.
  2. Questions are short text, tested.
  3. Questions never contain other learners' data, tested.
  4. The learner sees the reply, tested.
  5. The clock keeps running, tested.
- **Data:** Request rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Ask during exam behavior (unit tests).
  - [ ] Ask during exam display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1063 Teacher reply

- **Parent / sub-features:** Exam rules: Clarification requests.
- **What it does:** the teacher replies to one learner or to all.
- **Rules and edge cases:**
  1. Reply to all shows to the sitting only, tested.
  2. Replies are plain text, tested.
  3. Replies are logged, tested.
  4. Late replies are marked as late, tested.
  5. Replies never carry hints about the key unless the teacher chooses, tested.
- **Data:** Reply rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Teacher reply behavior (unit tests).
  - [ ] Teacher reply display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1064 Clarification privacy

- **Parent / sub-features:** Exam rules: Clarification requests.
- **What it does:** requests stay inside the sitting.
- **Rules and edge cases:**
  1. Learners see only their own thread and shared replies, tested.
  2. Parents never see threads during a sitting, tested.
  3. Threads delete by the retention rule, tested.
  4. Exports follow role limits, tested.
  5. No cross-workspace use (ARE-585), tested.
- **Data:** Visibility rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Clarification privacy behavior (unit tests).
  - [ ] Clarification privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1065 Clarification and versions

- **Parent / sub-features:** Exam rules: Clarification requests.
- **What it does:** a fix to a question creates a new version (ARE-378).
- **Rules and edge cases:**
  1. The teacher chooses whether to push a change to open sittings, tested.
  2. Learners are told plainly if a question changes, tested.
  3. Answers already given are kept, tested.
  4. The change is logged, tested.
  5. Review (ARE-744) shows the version used, tested.
- **Data:** Version links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Clarification and versions behavior (unit tests).
  - [ ] Clarification and versions display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1066 Clarification accessibility

- **Parent / sub-features:** Exam rules: Clarification requests.
- **What it does:** the panel works with every input method.
- **Rules and edge cases:**
  1. Labelled fields, tested.
  2. Keyboard use is complete, tested.
  3. New replies are announced politely, tested.
  4. The panel never covers the question, tested.
  5. Direction follows the typed language, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Clarification accessibility behavior (unit tests).
  - [ ] Clarification accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1067 Clarification export

- **Parent / sub-features:** Exam rules: Clarification requests.
- **What it does:** teachers export their clarification threads.
- **Rules and edge cases:**
  1. Export covers the teacher's own sittings, tested.
  2. No learner names are included unless the teacher chooses, tested.
  3. The file names the exam and date, tested.
  4. Export is logged, tested.
  5. Large exports run in the background, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Clarification export behavior (unit tests).
  - [ ] Clarification export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
