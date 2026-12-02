# 24.322 Exam learner name correction request depth (detailed entries)

Header: repo checked at commit 6a024e7. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2040+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2040 Request model

- **Parent / sub-features:** Exam rules: Name correction request.
- **What it does:** a learner can ask staff to fix how their name is spelled on exam documents.
- **Rules and edge cases:**
  1. The request holds the proposed spelling, tested.
  2. Staff approve or decline, tested.
  3. Approval is one logged action, tested.
  4. The account name is not changed by this feature, tested.
  5. Wording is plain, tested.
- **Data:** Request rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Request model behavior (unit tests).
  - [ ] Request model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2041 Documents

- **Parent / sub-features:** Exam rules: Name correction request.
- **What it does:** approved spellings apply to exam documents.
- **Rules and edge cases:**
  1. Mark slips and receipts use it, tested.
  2. Print follows ARE-246, tested.
  3. Regional layout applies (ARE-155), tested.
  4. Past documents are not rewritten silently, tested.
  5. Tests cover each, tested.
- **Data:** Documents rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Documents behavior (unit tests).
  - [ ] Documents display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2042 Arabic names

- **Parent / sub-features:** Exam rules: Name correction request.
- **What it does:** Arabic spellings keep their letters.
- **Rules and edge cases:**
  1. Direction isolation applies, tested.
  2. Fonts follow the exam (ARE-068), tested.
  3. Marks are kept as typed, tested.
  4. Search matches plain letters, tested.
  5. Tests cover each, tested.
- **Data:** Arabic rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Arabic names behavior (unit tests).
  - [ ] Arabic names display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2043 Privacy

- **Parent / sub-features:** Exam rules: Name correction request.
- **What it does:** requests are staff only.
- **Rules and edge cases:**
  1. No cross-workspace use (ARE-585), tested.
  2. Access is logged, tested.
  3. Retention follows the rules, tested.
  4. Substitutes act within scope (ARE-846), tested.
  5. Tests cover each, tested.
- **Data:** Privacy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2044 Accessibility

- **Parent / sub-features:** Exam rules: Name correction request.
- **What it does:** the feature works with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear each state, tested.
  4. Time extensions apply as in other types, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accessibility behavior (unit tests).
  - [ ] Accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2045 Export and import

- **Parent / sub-features:** Exam rules: Name correction request.
- **What it does:** the feature's settings travel through export and import.
- **Rules and edge cases:**
  1. Export holds settings only, tested.
  2. No learner data is included, tested.
  3. Import checks values, tested.
  4. Bad rows are listed, not dropped, tested.
  5. The file names the exam and date, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Export and import behavior (unit tests).
  - [ ] Export and import display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
