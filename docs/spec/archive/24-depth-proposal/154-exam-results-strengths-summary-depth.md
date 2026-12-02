# 24.154 Exam results strengths summary depth (detailed entries)

Header: repo checked at commit f28dc85. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1032+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1032 Strengths summary view

- **Parent / sub-features:** Exam rules: Strengths summary.
- **What it does:** learners see topics they did well in.
- **Rules and edge cases:**
  1. Only the learner's own results show, tested.
  2. Topics come from the teacher's tags, tested.
  3. The summary shows after results release, tested.
  4. A table form is available, tested.
  5. Wording is plain and encouraging, tested.
- **Data:** Computed summary.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Strengths summary view behavior (unit tests).
  - [ ] Strengths summary view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1033 Strengths and practice

- **Parent / sub-features:** Exam rules: Strengths summary.
- **What it does:** the summary can point to extra practice (ARE-316).
- **Rules and edge cases:**
  1. Suggestions are optional, tested.
  2. Learners can hide them, tested.
  3. Suggestions never grade, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. Small topics need a minimum number of questions of three [unverified], tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Strengths and practice behavior (unit tests).
  - [ ] Strengths and practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1034 Strengths summary sharing

- **Parent / sub-features:** Exam rules: Strengths summary.
- **What it does:** the learner can share the summary.
- **Rules and edge cases:**
  1. Sharing is a learner choice where age rules allow, tested.
  2. Sharing names the person, tested.
  3. The learner can stop sharing, tested.
  4. Shares expire after a set time, tested.
  5. Shared views match what the learner sees, tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Strengths summary sharing behavior (unit tests).
  - [ ] Strengths summary sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1035 Strengths for teachers

- **Parent / sub-features:** Exam rules: Strengths summary.
- **What it does:** teachers see topic aggregates, not individual strengths by default.
- **Rules and edge cases:**
  1. Aggregates hide below a threshold of five [unverified], tested.
  2. Drill-down is deliberate and logged, tested.
  3. No ranking, tested.
  4. Exports follow the same limits, tested.
  5. The table form is the default, tested.
- **Data:** Aggregates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Strengths for teachers behavior (unit tests).
  - [ ] Strengths for teachers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1036 Strengths accessibility

- **Parent / sub-features:** Exam rules: Strengths summary.
- **What it does:** the view works without color or charts.
- **Rules and edge cases:**
  1. Every chart has a table, tested.
  2. Trends are described in text, tested.
  3. Keyboard use is complete, tested.
  4. Digits follow the numeral setting, tested.
  5. Print layout is readable, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Strengths accessibility behavior (unit tests).
  - [ ] Strengths accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1037 Strengths summary export

- **Parent / sub-features:** Exam rules: Strengths summary.
- **What it does:** learners export their own summary.
- **Rules and edge cases:**
  1. Export holds only the learner's own topics, tested.
  2. No other learner data is included, tested.
  3. The file names the term, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Strengths summary export behavior (unit tests).
  - [ ] Strengths summary export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
