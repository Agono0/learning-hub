# 24.128 Exam question matching-pairs authoring depth (detailed entries)

Header: repo checked at commit 933b7de. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-876+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-876 Matching question model

- **Parent / sub-features:** Exam rules: Matching pairs.
- **What it does:** matching questions ask the learner to join items in two lists; the model stores both lists and the correct pairs.
- **Rules and edge cases:**
  1. The author enters three to eight pairs, tested.
  2. Distractors may be added to the right list, tested.
  3. Each left item has one correct right item, tested.
  4. The model versions with the question (ARE-378), tested.
  5. The editor renders lists in reading order, RTL-aware, tested.
- **Data:** Pair configs per question version.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Matching question model behavior (unit tests).
  - [ ] Matching question model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-877 Matching pair editor

- **Parent / sub-features:** Exam rules: Matching pairs.
- **What it does:** the editor lets the author add, reorder and remove pairs.
- **Rules and edge cases:**
  1. Add and remove are keyboard reachable, tested.
  2. Drag reorder has a button alternative, tested.
  3. Empty pair rows block saving, tested.
  4. Deleting a pair asks only when attempts exist, tested.
  5. The editor outline (ARE-419) shows the pair count, tested.
- **Data:** Draft pair rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Matching pair editor behavior (unit tests).
  - [ ] Matching pair editor display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-878 Matching partial credit

- **Parent / sub-features:** Exam rules: Matching pairs.
- **What it does:** scoring gives credit per correct pair.
- **Rules and edge cases:**
  1. Each pair counts equally by default, tested.
  2. The author can choose all-or-nothing, tested.
  3. A wrong pair never takes marks away unless the author sets it, stated, tested.
  4. The score line shows pairs right out of total, tested.
  5. Rules show to the learner before the attempt, tested.
- **Data:** Scoring config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Matching partial credit behavior (unit tests).
  - [ ] Matching partial credit display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-879 Matching shuffle

- **Parent / sub-features:** Exam rules: Matching pairs.
- **What it does:** the right list shuffles per attempt.
- **Rules and edge cases:**
  1. Shuffle is on by default, tested.
  2. The shuffle seed is stored with the attempt, tested.
  3. Review shows the order the learner saw, tested.
  4. The author can fix the order, tested.
  5. Shuffle never changes the answer key, tested.
- **Data:** Seed per attempt.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Matching shuffle behavior (unit tests).
  - [ ] Matching shuffle display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-880 Matching accessibility

- **Parent / sub-features:** Exam rules: Matching pairs.
- **What it does:** matching works without drag.
- **Rules and edge cases:**
  1. Select and place by keyboard, tested.
  2. Screen readers hear both lists and the current pairs, tested.
  3. Touch uses tap-tap, not only drag, tested.
  4. Time extensions apply as in other types, tested.
  5. Review (ARE-744) shows pairs as text lines, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Matching accessibility behavior (unit tests).
  - [ ] Matching accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-881 Matching import and export

- **Parent / sub-features:** Exam rules: Matching pairs.
- **What it does:** matching questions travel in the exam import and export formats.
- **Rules and edge cases:**
  1. Pairs export in order with the key, tested.
  2. Import validates the pair count, tested.
  3. Invalid rows are listed, not dropped, tested.
  4. Round trip keeps the order, tested.
  5. Exports carry no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Matching import and export behavior (unit tests).
  - [ ] Matching import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
