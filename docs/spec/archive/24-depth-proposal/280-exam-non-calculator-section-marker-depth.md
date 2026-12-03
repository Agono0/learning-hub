# 24.280 Exam non calculator section marker depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1788+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1788 Marker model

- **Parent / sub-features:** Exam rules: Non calculator marker.
- **What it does:** a section can be marked as no calculator.
- **Rules and edge cases:**
  1. The marker shows on screen and paper, tested.
  2. It is the teacher's choice per section, tested.
  3. It versions with the exam (ARE-378), tested.
  4. It shows in the rules summary, tested.
  5. Wording is plain, tested.
- **Data:** Marker rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Marker model behavior (unit tests).
  - [ ] Marker model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1789 Tool state

- **Parent / sub-features:** Exam rules: Non calculator marker.
- **What it does:** the calculator is hidden in marked sections.
- **Rules and edge cases:**
  1. Hiding follows the calculator policy, tested.
  2. Switching sections updates the tool at once, tested.
  3. No state carries over, tested.
  4. Time keeps running (ARE-026), tested.
  5. Tests cover each, tested.
- **Data:** Tool rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tool state behavior (unit tests).
  - [ ] Tool state display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1790 Honesty

- **Parent / sub-features:** Exam rules: Non calculator marker.
- **What it does:** the product states the rule and does not police it.
- **Rules and edge cases:**
  1. Integrity rules apply (ARE-034), tested.
  2. No claim of detection, tested.
  3. Staff decide any follow-up, tested.
  4. Notes are plain text, tested.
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

### ARE-1791 Accessibility

- **Parent / sub-features:** Exam rules: Non calculator marker.
- **What it does:** assistive tools are never blocked.
- **Rules and edge cases:**
  1. Accessible math follows ARE-326, tested.
  2. Accommodations apply (ARE-452), tested.
  3. Preview with accommodations is available (ARE-1081), tested.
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

### ARE-1792 Accessibility

- **Parent / sub-features:** Exam rules: Non calculator marker.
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

### ARE-1793 Export and import

- **Parent / sub-features:** Exam rules: Non calculator marker.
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
