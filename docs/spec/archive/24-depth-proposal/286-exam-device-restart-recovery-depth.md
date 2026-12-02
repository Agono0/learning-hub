# 24.286 Exam device restart recovery depth (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1824+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1824 Recovery model

- **Parent / sub-features:** Exam rules: Device restart recovery.
- **What it does:** a restart returns the learner to the same question.
- **Rules and edge cases:**
  1. Recovery follows ARE-237, tested.
  2. Answers come from the saved copy (ARE-023), tested.
  3. The question position is kept (ARE-025), tested.
  4. A plain notice explains, tested.
  5. Time keeps running (ARE-026), tested.
- **Data:** Recovery rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Recovery model behavior (unit tests).
  - [ ] Recovery model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1825 Multiple devices

- **Parent / sub-features:** Exam rules: Device restart recovery.
- **What it does:** a second device may take over.
- **Rules and edge cases:**
  1. Multi-device rules apply (ARE-093), tested.
  2. Only one device is active at a time, tested.
  3. The old device is signed out of the sitting, tested.
  4. Staff see the change, tested.
  5. Tests cover each, tested.
- **Data:** Multiple rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Multiple devices behavior (unit tests).
  - [ ] Multiple devices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1826 Teacher choice

- **Parent / sub-features:** Exam rules: Device restart recovery.
- **What it does:** teachers decide the response.
- **Rules and edge cases:**
  1. No automatic penalty, tested.
  2. Staff can add time by a deliberate action, tested.
  3. Extra time is logged, tested.
  4. Integrity rules stay separate (ARE-034), tested.
  5. Tests cover each, tested.
- **Data:** Teacher rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Teacher choice behavior (unit tests).
  - [ ] Teacher choice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1827 Accessibility

- **Parent / sub-features:** Exam rules: Device restart recovery.
- **What it does:** recovery works with every input method.
- **Rules and edge cases:**
  1. Labelled controls, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Screen readers hear the notice, tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Accessibility rows.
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

### ARE-1828 Accessibility

- **Parent / sub-features:** Exam rules: Device restart recovery.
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

### ARE-1829 Export and import

- **Parent / sub-features:** Exam rules: Device restart recovery.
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
