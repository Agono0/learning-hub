# 24.436 Exam clone for next term rule depth (detailed entries)

Header: repo checked at commit 20b7f44. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2778+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2778 Archive model

- **Parent / sub-features:** Exam rules: Clone for next term rule.
- **What it does:** teachers can copy an exam as the base for a new term.
- **Rules and edge cases:**
  1. It is optional per workspace, tested.
  2. Wording is plain, tested.
  3. It versions with the exam (ARE-378), tested.
  4. Dates follow ARE-453, tested.
  5. No automatic deletion, tested.
- **Data:** Archive rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Archive model behavior (unit tests).
  - [ ] Archive model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2779 Content

- **Parent / sub-features:** Exam rules: Clone for next term rule.
- **What it does:** a copy starts as a new version.
- **Rules and edge cases:**
  1. Old results are not copied, tested.
  2. Learner data is not copied, tested.
  3. Dates must be set again, tested.
  4. The source is linked in plain text, tested.
  5. Tests cover each, tested.
- **Data:** Content rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2780 Privacy

- **Parent / sub-features:** Exam rules: Clone for next term rule.
- **What it does:** access is limited to staff.
- **Rules and edge cases:**
  1. Staff only, tested.
  2. No cross-workspace use (ARE-585), tested.
  3. Access is logged, tested.
  4. Retention follows the rules, tested.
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

### ARE-2781 Accessibility

- **Parent / sub-features:** Exam rules: Clone for next term rule.
- **What it does:** the feature works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear it in order, tested.
  3. Large text works, tested.
  4. Direction follows the locale, tested.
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

### ARE-2782 Accessibility

- **Parent / sub-features:** Exam rules: Clone for next term rule.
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

### ARE-2783 Export and import

- **Parent / sub-features:** Exam rules: Clone for next term rule.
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
