# 24.152 Exam question diagram labeling authoring depth (detailed entries)

Header: repo checked at commit f28dc85. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1020+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1020 Labeling question model

- **Parent / sub-features:** Exam rules: Diagram labeling.
- **What it does:** the learner places labels on points of a diagram.
- **Rules and edge cases:**
  1. Two to eight points per diagram, tested.
  2. Each point has one correct label, tested.
  3. Extra labels may be distractors, tested.
  4. The model versions with the question (ARE-378), tested.
  5. The diagram needs a text alternative (ARE-326), tested.
- **Data:** Point and label configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Labeling question model behavior (unit tests).
  - [ ] Labeling question model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1021 Label placement editor

- **Parent / sub-features:** Exam rules: Diagram labeling.
- **What it does:** the author sets points and labels.
- **Rules and edge cases:**
  1. Points are placed by pointer or by numbers, tested.
  2. Keyboard editing is complete, tested.
  3. The editor outline (ARE-419) shows the point count, tested.
  4. The editor previews the learner view, tested.
  5. Points store relative coordinates, tested.
- **Data:** Draft points.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Label placement editor behavior (unit tests).
  - [ ] Label placement editor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1022 Labeling scoring

- **Parent / sub-features:** Exam rules: Diagram labeling.
- **What it does:** credit is per correct point.
- **Rules and edge cases:**
  1. Equal credit per point by default, tested.
  2. All-or-nothing is optional, tested.
  3. A wrong label costs nothing unless set by the author, tested.
  4. The rule shows before the attempt, tested.
  5. Review (ARE-744) shows each point, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Labeling scoring behavior (unit tests).
  - [ ] Labeling scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1023 Labeling without pointer

- **Parent / sub-features:** Exam rules: Diagram labeling.
- **What it does:** learners can answer without drag or pointer.
- **Rules and edge cases:**
  1. A list of points offers a label choice per point, tested.
  2. Keyboard focus moves between points, tested.
  3. Screen readers hear point names, tested.
  4. Time extensions apply as in other types, tested.
  5. Results are the same as the pointer path, tested.
- **Data:** Point names.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Labeling without pointer behavior (unit tests).
  - [ ] Labeling without pointer display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1024 Labeling in right-to-left layout

- **Parent / sub-features:** Exam rules: Diagram labeling.
- **What it does:** layout mirrors the interface but not the diagram.
- **Rules and edge cases:**
  1. The diagram keeps its drawn orientation, tested.
  2. Label lists follow the reading direction, tested.
  3. Point coordinates never flip, tested.
  4. Tests cover both locales, tested.
  5. Long labels wrap, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Labeling in right-to-left layout behavior (unit tests).
  - [ ] Labeling in right-to-left layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1025 Labeling import and export

- **Parent / sub-features:** Exam rules: Diagram labeling.
- **What it does:** labeling questions travel through import and export.
- **Rules and edge cases:**
  1. Points export with relative coordinates and labels, tested.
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
  - [ ] Labeling import and export behavior (unit tests).
  - [ ] Labeling import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
