# 24.198 Exam learner clarification request depth (detailed entries)

Header: repo checked at commit 7b9de55. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1296+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1296 Request model

- **Parent / sub-features:** Exam rules: Clarification request.
- **What it does:** a learner can ask the teacher to clarify a question during an exam.
- **Rules and edge cases:**
  1. The option is off unless the teacher turns it on, tested.
  2. Requests are short text, tested.
  3. A request names the question, tested.
  4. Requests are logged, tested.
  5. Limits are shown before the start, tested.
- **Data:** Request rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Request model behavior (unit tests).
  - [ ] Request model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1297 Teacher reply

- **Parent / sub-features:** Exam rules: Clarification request.
- **What it does:** teachers reply to the whole group or to one learner.
- **Rules and edge cases:**
  1. Group replies show to every learner as text, tested.
  2. A reply is never a hint to one learner only without a log, tested.
  3. Replies are timestamped, tested.
  4. Wording is plain, tested.
  5. Replies are logged, tested.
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

### ARE-1298 Request fairness

- **Parent / sub-features:** Exam rules: Clarification request.
- **What it does:** clarification never changes marks.
- **Rules and edge cases:**
  1. Replies may amend wording only through a new version (ARE-378), tested.
  2. Amendments show to everyone, tested.
  3. Review shows the amendments (ARE-744), tested.
  4. Changes are logged, tested.
  5. The log is readable as a table, tested.
- **Data:** Version links.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Request fairness behavior (unit tests).
  - [ ] Request fairness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1299 Request offline

- **Parent / sub-features:** Exam rules: Clarification request.
- **What it does:** offline exams use a paper note flow.
- **Rules and edge cases:**
  1. The note flow is the teacher's own, tested.
  2. Notes are entered afterwards by staff, tested.
  3. Entries are logged, tested.
  4. No learner device is needed, tested.
  5. Wording is plain, tested.
- **Data:** Pack rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Request offline behavior (unit tests).
  - [ ] Request offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1300 Accessibility

- **Parent / sub-features:** Exam rules: Clarification request.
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

### ARE-1301 Export and import

- **Parent / sub-features:** Exam rules: Clarification request.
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
