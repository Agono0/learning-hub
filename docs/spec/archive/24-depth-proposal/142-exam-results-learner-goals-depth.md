# 24.142 Exam results learner goals depth (detailed entries)

Header: repo checked at commit 208f484. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-960+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-960 Personal goal setting

- **Parent / sub-features:** Exam rules: Learner goals.
- **What it does:** a learner sets a private goal for an exam or term.
- **Rules and edge cases:**
  1. Goals are optional, tested.
  2. Goals are private by default, tested.
  3. A goal is a target score or a topic to improve, tested.
  4. Goals never change grading, tested.
  5. Goals delete on request, tested.
- **Data:** Goal rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Personal goal setting behavior (unit tests).
  - [ ] Personal goal setting display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-961 Goal progress view

- **Parent / sub-features:** Exam rules: Learner goals.
- **What it does:** the learner sees progress against the goal.
- **Rules and edge cases:**
  1. Progress shows after results release, tested.
  2. Absent exams do not count as misses, tested.
  3. The view has a table form, tested.
  4. No comparison with other learners, tested.
  5. Copy is encouraging and plain, tested.
- **Data:** Computed series.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Goal progress view behavior (unit tests).
  - [ ] Goal progress view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-962 Goal sharing

- **Parent / sub-features:** Exam rules: Learner goals.
- **What it does:** the learner can share a goal with a teacher or parent.
- **Rules and edge cases:**
  1. Sharing is a learner choice, tested.
  2. Sharing names the person, tested.
  3. The learner can stop sharing, tested.
  4. Shared goals show as written, tested.
  5. Shares expire after a set time, tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Goal sharing behavior (unit tests).
  - [ ] Goal sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-963 Goal and weak topics

- **Parent / sub-features:** Exam rules: Learner goals.
- **What it does:** goals can link to weak topics (ARE-316).
- **Rules and edge cases:**
  1. Links are a learner choice, tested.
  2. Links never grade, tested.
  3. Suggestions can be hidden, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. Links vanish with the goal, tested.
- **Data:** Link rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Goal and weak topics behavior (unit tests).
  - [ ] Goal and weak topics display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-964 Goal accessibility

- **Parent / sub-features:** Exam rules: Learner goals.
- **What it does:** goal screens work with every input method.
- **Rules and edge cases:**
  1. Labelled fields, tested.
  2. Numbers follow the numeral setting, tested.
  3. Keyboard use is complete, tested.
  4. Drafts survive a refresh, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Goal accessibility behavior (unit tests).
  - [ ] Goal accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-965 Goal export

- **Parent / sub-features:** Exam rules: Learner goals.
- **What it does:** learners export their own goals.
- **Rules and edge cases:**
  1. Export holds only the learner's goals, tested.
  2. No teacher data is included, tested.
  3. The file names the term, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Goal export behavior (unit tests).
  - [ ] Goal export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
