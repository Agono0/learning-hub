# 24.164 Exam question graph plotting authoring depth (detailed entries)

Header: repo checked at commit 534a352. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1092+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1092 Graph plot model

- **Parent / sub-features:** Exam rules: Graph plotting.
- **What it does:** the learner places points or reads values on a graph.
- **Rules and edge cases:**
  1. The author sets axes, ranges and the key points, tested.
  2. One to five points per question, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the point count, tested.
  5. A text alternative is required (ARE-326), tested.
- **Data:** Graph configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Graph plot model behavior (unit tests).
  - [ ] Graph plot model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1093 Graph grid and snapping

- **Parent / sub-features:** Exam rules: Graph plotting.
- **What it does:** points snap to a grid.
- **Rules and edge cases:**
  1. Grid step is set by the author, tested.
  2. Snapping is on by default, tested.
  3. Tolerance is shown to the author, tested.
  4. Keyboard placement uses typed coordinates, tested.
  5. Zoom does not change the key, tested.
- **Data:** Grid config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Graph grid and snapping behavior (unit tests).
  - [ ] Graph grid and snapping display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1094 Graph scoring

- **Parent / sub-features:** Exam rules: Graph plotting.
- **What it does:** credit is per correct point.
- **Rules and edge cases:**
  1. Equal credit per point by default, tested.
  2. All-or-nothing is optional, tested.
  3. A tolerance radius counts as correct, tested.
  4. The rule shows before the attempt, tested.
  5. Review (ARE-744) shows points and key, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Graph scoring behavior (unit tests).
  - [ ] Graph scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1095 Graph without pointer

- **Parent / sub-features:** Exam rules: Graph plotting.
- **What it does:** learners can answer by typing coordinates.
- **Rules and edge cases:**
  1. A coordinate list offers the same answer, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear axes and points, tested.
  4. Time extensions apply as in other types, tested.
  5. Results are the same as the pointer path, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Graph without pointer behavior (unit tests).
  - [ ] Graph without pointer display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1096 Graph in right-to-left layout

- **Parent / sub-features:** Exam rules: Graph plotting.
- **What it does:** axes keep their math orientation.
- **Rules and edge cases:**
  1. Axes are never mirrored, tested.
  2. Labels follow the reading direction, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover both locales, tested.
  5. Long labels wrap, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Graph in right-to-left layout behavior (unit tests).
  - [ ] Graph in right-to-left layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1097 Graph plot import and export

- **Parent / sub-features:** Exam rules: Graph plotting.
- **What it does:** graph questions travel through import and export.
- **Rules and edge cases:**
  1. Axes and key points export with the prompt, tested.
  2. Import checks ranges and point counts, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Graph plot import and export behavior (unit tests).
  - [ ] Graph plot import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
