# 24.139 Exam results term progress depth (detailed entries)

Header: repo checked at commit c356620. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-942+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-942 Term progress view

- **Parent / sub-features:** Exam rules: Term progress.
- **What it does:** learners see their own scores across a term.
- **Rules and edge cases:**
  1. The view shows exams in date order, tested.
  2. Only the learner's own results show, tested.
  3. Absent exams are marked, not zero, tested.
  4. Scores show only after release, tested.
  5. The table form is always available, tested.
- **Data:** Computed series.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Term progress view behavior (unit tests).
  - [ ] Term progress view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-943 Term progress and weak topics

- **Parent / sub-features:** Exam rules: Term progress.
- **What it does:** the view links weak topics to practice (ARE-316).
- **Rules and edge cases:**
  1. Links appear only for topics the teacher tagged, tested.
  2. Suggestions never grade, tested.
  3. Small groups hide comparisons, tested.
  4. No cross-workspace data (ARE-585), tested.
  5. Learners can hide suggestions, tested.
- **Data:** Aggregates only.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Term progress and weak topics behavior (unit tests).
  - [ ] Term progress and weak topics display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-944 Term progress sharing

- **Parent / sub-features:** Exam rules: Term progress.
- **What it does:** the learner can share the view with a parent.
- **Rules and edge cases:**
  1. Sharing is a learner choice where age rules allow, tested.
  2. Sharing names the parent, tested.
  3. The learner can stop sharing, tested.
  4. Shared views show the same data, tested.
  5. Shares expire after a set time, tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Term progress sharing behavior (unit tests).
  - [ ] Term progress sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-945 Term progress for teachers

- **Parent / sub-features:** Exam rules: Term progress.
- **What it does:** teachers see aggregates across a term, not individuals by default.
- **Rules and edge cases:**
  1. Aggregates hide below a group threshold of five [unverified], tested.
  2. Individual drill-down needs a deliberate action, tested.
  3. Drill-down is logged, tested.
  4. No ranking of learners, tested.
  5. Exports follow the same limits, tested.
- **Data:** Aggregates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Term progress for teachers behavior (unit tests).
  - [ ] Term progress for teachers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-946 Term progress accessibility

- **Parent / sub-features:** Exam rules: Term progress.
- **What it does:** the view works without color or charts.
- **Rules and edge cases:**
  1. Every chart has a table, tested.
  2. Trends are described in text, tested.
  3. Keyboard navigation is complete, tested.
  4. Digits follow the numeral setting, tested.
  5. Print layout is readable, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Term progress accessibility behavior (unit tests).
  - [ ] Term progress accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-947 Term progress export

- **Parent / sub-features:** Exam rules: Term progress.
- **What it does:** learners export their own term view.
- **Rules and edge cases:**
  1. Export holds only the learner's own results, tested.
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
  - [ ] Term progress export behavior (unit tests).
  - [ ] Term progress export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
