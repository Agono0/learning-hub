# 24.176 Exam question rating scale authoring depth (detailed entries)

Header: repo checked at commit 9708152. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1164+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1164 Rating scale model

- **Parent / sub-features:** Exam rules: Rating scale.
- **What it does:** a question where the learner picks a point on a scale, used for ungraded checks.
- **Rules and edge cases:**
  1. Scales have three to seven points with text labels, tested.
  2. The question can be ungraded, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the scale and graded state, tested.
  5. Labels render in reading order, RTL-aware, tested.
- **Data:** Scale configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rating scale model behavior (unit tests).
  - [ ] Rating scale model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1165 Rating scale use

- **Parent / sub-features:** Exam rules: Rating scale.
- **What it does:** ungraded scales never change marks.
- **Rules and edge cases:**
  1. Ungraded is the default, tested.
  2. Graded scales need a key set by the author, tested.
  3. The rule shows before the attempt, tested.
  4. Review (ARE-744) shows the chosen point, tested.
  5. Results hide ungraded scales from marks, tested.
- **Data:** Graded flag.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rating scale use behavior (unit tests).
  - [ ] Rating scale use display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1166 Rating scale labels

- **Parent / sub-features:** Exam rules: Rating scale.
- **What it does:** labels are text.
- **Rules and edge cases:**
  1. Each point has a text label, tested.
  2. End labels are required, tested.
  3. Numbers are optional, tested.
  4. Labels never imply a right answer unless graded, tested.
  5. Labels follow the workspace language, tested.
- **Data:** Label rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rating scale labels behavior (unit tests).
  - [ ] Rating scale labels display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1167 Rating scale aggregates

- **Parent / sub-features:** Exam rules: Rating scale.
- **What it does:** teachers see counts per point.
- **Rules and edge cases:**
  1. Aggregates hide below a threshold of five [unverified], tested.
  2. No learner names appear, tested.
  3. The table form is available, tested.
  4. Exports follow the same limits, tested.
  5. No cross-workspace data (ARE-585), tested.
- **Data:** Aggregates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rating scale aggregates behavior (unit tests).
  - [ ] Rating scale aggregates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1168 Rating scale accessibility

- **Parent / sub-features:** Exam rules: Rating scale.
- **What it does:** scales work by keyboard and screen reader.
- **Rules and edge cases:**
  1. Radio group semantics, tested.
  2. Arrow keys move between points, tested.
  3. Labels are spoken, tested.
  4. Time extensions apply as in other types, tested.
  5. Large text works, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rating scale accessibility behavior (unit tests).
  - [ ] Rating scale accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1169 Rating scale import and export

- **Parent / sub-features:** Exam rules: Rating scale.
- **What it does:** scale questions travel through import and export.
- **Rules and edge cases:**
  1. Labels export in order with the graded flag, tested.
  2. Import checks point counts, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rating scale import and export behavior (unit tests).
  - [ ] Rating scale import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
