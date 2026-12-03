# 24.281 Exam early finish rule depth (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1794+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1794 Rule model

- **Parent / sub-features:** Exam rules: Early finish rule.
- **What it does:** the teacher decides whether learners may submit before time ends.
- **Rules and edge cases:**
  1. Choices are always, after a minimum time, or never, tested.
  2. The choice is per exam, tested.
  3. The rule shows in the rules summary, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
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

### ARE-1795 Submit flow

- **Parent / sub-features:** Exam rules: Early finish rule.
- **What it does:** early finish uses the normal submit step.
- **Rules and edge cases:**
  1. Confirmation follows ARE-392, tested.
  2. The unanswered list is offered, tested.
  3. Time keeps running until submit (ARE-026), tested.
  4. A submit cannot be undone, tested.
  5. Receipt follows ARE-392, tested.
- **Data:** Submit rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Submit flow behavior (unit tests).
  - [ ] Submit flow display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1796 Waiting room

- **Parent / sub-features:** Exam rules: Early finish rule.
- **What it does:** learners who finish early see a plain screen.
- **Rules and edge cases:**
  1. The screen shows no answers, tested.
  2. Marks are not shown unless released (ARE-909), tested.
  3. Leaving a shared device is easy, tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Waiting rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Waiting room behavior (unit tests).
  - [ ] Waiting room display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1797 Accommodations

- **Parent / sub-features:** Exam rules: Early finish rule.
- **What it does:** extra time still applies (ARE-320).
- **Rules and edge cases:**
  1. Minimum time scales with extra time, tested.
  2. Preview with accommodations is available (ARE-1081), tested.
  3. The rule never exposes the accommodation, tested.
  4. Timezone rules apply (ARE-453), tested.
  5. Tests cover each, tested.
- **Data:** Accommodations rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accommodations behavior (unit tests).
  - [ ] Accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1798 Accessibility

- **Parent / sub-features:** Exam rules: Early finish rule.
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

### ARE-1799 Export and import

- **Parent / sub-features:** Exam rules: Early finish rule.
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
