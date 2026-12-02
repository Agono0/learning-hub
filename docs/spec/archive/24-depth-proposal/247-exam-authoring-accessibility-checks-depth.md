# 24.247 Exam authoring accessibility checks depth (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1590+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1590 Check model

- **Parent / sub-features:** Exam rules: Authoring accessibility checks.
- **What it does:** the editor lists simple accessibility checks.
- **Rules and edge cases:**
  1. Checks are missing alt text, empty labels and long text, tested.
  2. Checks never block publishing, tested.
  3. Checks can be hidden, tested.
  4. Items link to the editor (ARE-419), tested.
  5. Results are plain text, tested.
- **Data:** Check rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Check model behavior (unit tests).
  - [ ] Check model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1591 Check and math

- **Parent / sub-features:** Exam rules: Authoring accessibility checks.
- **What it does:** math and diagrams need text alternatives (ARE-326).
- **Rules and edge cases:**
  1. A missing alternative is listed, tested.
  2. The author adds it in place, tested.
  3. The check clears, tested.
  4. Versions are noted (ARE-378), tested.
  5. Text is plain, tested.
- **Data:** Alternative rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Check and math behavior (unit tests).
  - [ ] Check and math display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1592 Check and language

- **Parent / sub-features:** Exam rules: Authoring accessibility checks.
- **What it does:** language tags are checked (ARE-480).
- **Rules and edge cases:**
  1. Untagged mixed text is listed, tested.
  2. The author tags in place, tested.
  3. Direction follows the tag, tested.
  4. Changes are logged, tested.
  5. Text is plain, tested.
- **Data:** Language rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Check and language behavior (unit tests).
  - [ ] Check and language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1593 Check report

- **Parent / sub-features:** Exam rules: Authoring accessibility checks.
- **What it does:** the list can be printed or saved.
- **Rules and edge cases:**
  1. Print follows the regional layout (ARE-155), tested.
  2. A text form exists, tested.
  3. The page names the exam and date, tested.
  4. Print is logged, tested.
  5. No learner data appears, tested.
- **Data:** Report rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Check report behavior (unit tests).
  - [ ] Check report display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1594 Accessibility

- **Parent / sub-features:** Exam rules: Authoring accessibility checks.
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

### ARE-1595 Export and import

- **Parent / sub-features:** Exam rules: Authoring accessibility checks.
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
