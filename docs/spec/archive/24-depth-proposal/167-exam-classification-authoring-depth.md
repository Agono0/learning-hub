# 24.167 Exam question category sorting authoring depth (detailed entries)

Header: repo checked at commit cb770ae. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1110+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1110 Category sorting model

- **Parent / sub-features:** Exam rules: Category sorting.
- **What it does:** the learner sorts items into named categories.
- **Rules and edge cases:**
  1. Two to five categories and three to twelve items, tested.
  2. Each item belongs to one category, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the counts, tested.
  5. Category names render in reading order, RTL-aware, tested.
- **Data:** Category and item configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Category sorting model behavior (unit tests).
  - [ ] Category sorting model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1111 Category sorting editor

- **Parent / sub-features:** Exam rules: Category sorting.
- **What it does:** the author builds categories and items quickly.
- **Rules and edge cases:**
  1. One item per line paste, tested.
  2. Reorder by button or drag, tested.
  3. Duplicate items are flagged, tested.
  4. Empty categories block saving, tested.
  5. The editor previews the learner view, tested.
- **Data:** Draft items.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Category sorting editor behavior (unit tests).
  - [ ] Category sorting editor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1112 Category sorting scoring

- **Parent / sub-features:** Exam rules: Category sorting.
- **What it does:** credit is per correctly placed item.
- **Rules and edge cases:**
  1. Equal credit per item by default, tested.
  2. All-or-nothing is optional, tested.
  3. Wrong placements cost nothing unless the author sets it, tested.
  4. The rule shows before the attempt, tested.
  5. Review (ARE-744) shows each placement, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Category sorting scoring behavior (unit tests).
  - [ ] Category sorting scoring display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1113 Category sorting without drag

- **Parent / sub-features:** Exam rules: Category sorting.
- **What it does:** learners can place items without drag.
- **Rules and edge cases:**
  1. Select an item, then select a category, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear categories and items, tested.
  4. Time extensions apply as in other types, tested.
  5. Results are the same as the drag path, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Category sorting without drag behavior (unit tests).
  - [ ] Category sorting without drag display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1114 Category sorting with media

- **Parent / sub-features:** Exam rules: Category sorting.
- **What it does:** items can be images with text alternatives (ARE-326).
- **Rules and edge cases:**
  1. Each image item needs a text alternative, tested.
  2. Images follow the media rules, tested.
  3. Large sets load progressively, tested.
  4. Duplication (ARE-379) copies the media, tested.
  5. No media is shared across workspaces (ARE-585), tested.
- **Data:** Media references.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Category sorting with media behavior (unit tests).
  - [ ] Category sorting with media display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1115 Category sorting import and export

- **Parent / sub-features:** Exam rules: Category sorting.
- **What it does:** category sorting questions travel through import and export.
- **Rules and edge cases:**
  1. Categories and items export with the key, tested.
  2. Import checks counts, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps order, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Category sorting import and export behavior (unit tests).
  - [ ] Category sorting import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
