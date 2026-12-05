# 24.266 Exam unanswered review list depth (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1704+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1704 List model

- **Parent / sub-features:** Exam rules: Unanswered review list.
- **What it does:** before submit a list shows unanswered and flagged questions.
- **Rules and edge cases:**
  1. The list is built from the saved answers, tested.
  2. Each row jumps to the question, tested.
  3. Flagged rows are marked (ARE-025), tested.
  4. The list never shows correct answers, tested.
  5. Counts are plain numbers, tested.
- **Data:** List rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] List model behavior (unit tests).
  - [ ] List model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1705 Submit flow

- **Parent / sub-features:** Exam rules: Unanswered review list.
- **What it does:** the list is part of the submit step.
- **Rules and edge cases:**
  1. It appears before the confirmation (ARE-392), tested.
  2. Skipping it is allowed, tested.
  3. Time keeps running (ARE-026), tested.
  4. Auto-submit skips the list, tested.
  5. Receipt follows ARE-392, tested.
- **Data:** Flow rules.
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

### ARE-1706 Sections

- **Parent / sub-features:** Exam rules: Unanswered review list.
- **What it does:** the list groups by section.
- **Rules and edge cases:**
  1. Sections that are closed are marked, tested.
  2. Locked sections show no jump, tested.
  3. Group names are the teacher's, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Group rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sections behavior (unit tests).
  - [ ] Sections display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1707 Accommodations

- **Parent / sub-features:** Exam rules: Unanswered review list.
- **What it does:** extra time applies as usual (ARE-320).
- **Rules and edge cases:**
  1. Preview with accommodations is available (ARE-1081), tested.
  2. The list never exposes the accommodation, tested.
  3. Timezone rules apply (ARE-453), tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Access rules.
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

### ARE-1708 Accessibility

- **Parent / sub-features:** Exam rules: Unanswered review list.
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

### ARE-1709 Export and import

- **Parent / sub-features:** Exam rules: Unanswered review list.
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
