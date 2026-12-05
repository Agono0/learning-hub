# 24.132 Exam workspace question tags depth (detailed entries)

Header: repo checked at commit e533e4e. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-900+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-900 Question tags

- **Parent / sub-features:** Exam rules: Question tags.
- **What it does:** teachers tag questions with topics and skills.
- **Rules and edge cases:**
  1. Tags are free text with a suggestion list, tested.
  2. Tags are per workspace, tested.
  3. Tags version with the question (ARE-378), tested.
  4. A question holds up to ten tags, tested.
  5. Tags never show to learners unless the teacher chooses, tested.
- **Data:** Tag rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Question tags behavior (unit tests).
  - [ ] Question tags display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-901 Tag management

- **Parent / sub-features:** Exam rules: Question tags.
- **What it does:** teachers rename, merge and delete tags.
- **Rules and edge cases:**
  1. Rename updates every question, tested.
  2. Merge keeps both usage counts, tested.
  3. Delete asks first and shows usage, tested.
  4. Changes are logged, tested.
  5. Only workspace teachers manage tags, tested.
- **Data:** Tag registry.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tag management behavior (unit tests).
  - [ ] Tag management display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-902 Filter by tag

- **Parent / sub-features:** Exam rules: Question tags.
- **What it does:** the editor outline (ARE-419) filters questions by tag.
- **Rules and edge cases:**
  1. Filters combine with and or or, tested.
  2. Counts show per tag, tested.
  3. Clearing shows all, tested.
  4. Filters never change the exam, tested.
  5. Results are keyboard navigable, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Filter by tag behavior (unit tests).
  - [ ] Filter by tag display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-903 Tag-based weak-topic links

- **Parent / sub-features:** Exam rules: Question tags.
- **What it does:** results tie weak tags to practice suggestions (ARE-316).
- **Rules and edge cases:**
  1. Suggestions use the teacher's tags, tested.
  2. Learners see them only if the teacher allows, tested.
  3. Small groups hide aggregates, tested.
  4. No cross-workspace use (ARE-585), tested.
  5. Suggestions are never graded, tested.
- **Data:** Aggregates only.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tag-based weak-topic links behavior (unit tests).
  - [ ] Tag-based weak-topic links display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-904 Tag import and duplication

- **Parent / sub-features:** Exam rules: Question tags.
- **What it does:** tags move with exam duplication (ARE-379).
- **Rules and edge cases:**
  1. Tags copy by name, tested.
  2. Missing tags are created in the target, tested.
  3. Existing names merge by exact match, tested.
  4. The copy report lists new tags, tested.
  5. Tags never copy across workspaces unless duplication is allowed there, tested.
- **Data:** Copy records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tag import and duplication behavior (unit tests).
  - [ ] Tag import and duplication display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-905 Tag export

- **Parent / sub-features:** Exam rules: Question tags.
- **What it does:** teachers export their tag lists.
- **Rules and edge cases:**
  1. Export holds tags and counts only, tested.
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
  - [ ] Tag export behavior (unit tests).
  - [ ] Tag export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
