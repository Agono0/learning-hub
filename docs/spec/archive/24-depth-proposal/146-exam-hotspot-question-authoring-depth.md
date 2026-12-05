# 24.146 Exam question image hotspot authoring depth (detailed entries)

Header: repo checked at commit 9d29467. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-984+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-984 Hotspot question model

- **Parent / sub-features:** Exam rules: Image hotspot.
- **What it does:** the learner marks a place on an image; the model stores target regions.
- **Rules and edge cases:**
  1. One to four target regions per image, tested.
  2. Regions are shapes with a tolerance edge, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the region count, tested.
  5. Images follow the media rules and need a text alternative (ARE-326), tested.
- **Data:** Region configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Hotspot question model behavior (unit tests).
  - [ ] Hotspot question model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-985 Hotspot region editor

- **Parent / sub-features:** Exam rules: Image hotspot.
- **What it does:** the author draws and edits regions.
- **Rules and edge cases:**
  1. Regions are drawn by pointer or entered by numbers, tested.
  2. Keyboard editing is complete, tested.
  3. Regions never overlap by default, tested.
  4. Zoom is available while editing, tested.
  5. The editor previews the learner view, tested.
- **Data:** Draft regions.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Hotspot region editor behavior (unit tests).
  - [ ] Hotspot region editor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-986 Hotspot scoring

- **Parent / sub-features:** Exam rules: Image hotspot.
- **What it does:** a click inside a region scores.
- **Rules and edge cases:**
  1. One mark per correct region by default, tested.
  2. Partial credit by region count is optional, tested.
  3. Clicks outside cost nothing unless the author sets it, tested.
  4. The rule shows before the attempt, tested.
  5. Review (ARE-744) shows the click and regions, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Hotspot scoring behavior (unit tests).
  - [ ] Hotspot scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-987 Hotspot non-pointer answer

- **Parent / sub-features:** Exam rules: Image hotspot.
- **What it does:** learners can answer without a pointer.
- **Rules and edge cases:**
  1. A list of named areas offers the same choice, tested.
  2. Area names come from the author, tested.
  3. Keyboard focus moves between areas, tested.
  4. Screen readers hear area names, tested.
  5. Time extensions apply as in other types, tested.
- **Data:** Area names.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Hotspot non-pointer answer behavior (unit tests).
  - [ ] Hotspot non-pointer answer display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-988 Hotspot image handling

- **Parent / sub-features:** Exam rules: Image hotspot.
- **What it does:** images keep their shape on every screen.
- **Rules and edge cases:**
  1. Coordinates are stored as shares of the image size, tested.
  2. Zoom never shifts regions, tested.
  3. Right-to-left layout does not mirror the image itself, tested.
  4. Large images load progressively, tested.
  5. Tests cover resizing, tested.
- **Data:** Relative coordinates.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Hotspot image handling behavior (unit tests).
  - [ ] Hotspot image handling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-989 Hotspot import and export

- **Parent / sub-features:** Exam rules: Image hotspot.
- **What it does:** hotspot questions travel through import and export.
- **Rules and edge cases:**
  1. Regions export with relative coordinates, tested.
  2. Import checks region counts, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Hotspot import and export behavior (unit tests).
  - [ ] Hotspot import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
