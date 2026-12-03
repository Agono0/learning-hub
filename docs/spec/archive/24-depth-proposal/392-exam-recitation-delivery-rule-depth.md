# 24.392 Exam recitation delivery rule depth (detailed entries)

Header: repo checked at commit 68ab76f. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2460+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2460 Rule model

- **Parent / sub-features:** Exam rules: Recitation delivery rule.
- **What it does:** teachers state how a recited passage is delivered, live or recorded.
- **Rules and edge cases:**
  1. The rule is plain text, tested.
  2. It shows on the cover, tested.
  3. It prints on the paper (ARE-246), tested.
  4. It versions with the exam (ARE-378), tested.
  5. Choices are set per exam, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rule model behavior (unit tests).
  - [ ] Rule model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2461 Live

- **Parent / sub-features:** Exam rules: Recitation delivery rule.
- **What it does:** a live delivery is a staff run step.
- **Rules and edge cases:**
  1. Slots follow the oral scheduling rules, tested.
  2. Staff record the result, tested.
  3. No automatic marks, tested.
  4. Notes are plain text, tested.
  5. Tests cover each, tested.
- **Data:** Live rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Live behavior (unit tests).
  - [ ] Live display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2462 Recorded

- **Parent / sub-features:** Exam rules: Recitation delivery rule.
- **What it does:** a recording follows the recording rules.
- **Rules and edge cases:**
  1. Takes are shown before recording, tested.
  2. Access is staff only, tested.
  3. Retention follows the rules, tested.
  4. Times follow ARE-453, tested.
  5. Tests cover each, tested.
- **Data:** Recorded rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Recorded behavior (unit tests).
  - [ ] Recorded display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2463 Honesty

- **Parent / sub-features:** Exam rules: Recitation delivery rule.
- **What it does:** the product records the choice and does not judge delivery.
- **Rules and edge cases:**
  1. Passage text is the teacher's, tested.
  2. Marking stays with staff, tested.
  3. Religious texts are teacher supplied and opt in [unverified], tested.
  4. No claim of correctness checks, tested.
  5. Tests cover each, tested.
- **Data:** Honesty rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2464 Accessibility

- **Parent / sub-features:** Exam rules: Recitation delivery rule.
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

### ARE-2465 Export and import

- **Parent / sub-features:** Exam rules: Recitation delivery rule.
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
