# 24.260 Exam rules summary for learners depth (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1668+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1668 Summary content

- **Parent / sub-features:** Exam rules: Rules summary.
- **What it does:** one page lists the rules for a sitting.
- **Rules and edge cases:**
  1. Time and extra time (ARE-026), tested.
  2. Calculator and open-book rules, tested.
  3. Navigation rules (ARE-025), tested.
  4. Submit rules, tested.
  5. Text is plain, tested.
- **Data:** Summary fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary content behavior (unit tests).
  - [ ] Summary content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1669 Summary source

- **Parent / sub-features:** Exam rules: Rules summary.
- **What it does:** every line comes from the exam settings.
- **Rules and edge cases:**
  1. Nothing is typed twice, tested.
  2. Changes update the page, tested.
  3. The page versions with the exam (ARE-378), tested.
  4. Wording is the product default plus the teacher's text, tested.
  5. The editor outline (ARE-419) links to it, tested.
- **Data:** Source rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary source behavior (unit tests).
  - [ ] Summary source display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1670 Summary access

- **Parent / sub-features:** Exam rules: Rules summary.
- **What it does:** learners can read it before and during the sitting.
- **Rules and edge cases:**
  1. It opens without pausing the timer, tested.
  2. Keyboard use is complete, tested.
  3. Screen readers hear it in order, tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary access behavior (unit tests).
  - [ ] Summary access display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1671 Summary print

- **Parent / sub-features:** Exam rules: Rules summary.
- **What it does:** it prints with the paper (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists (ARE-527), tested.
  3. Prints are logged, tested.
  4. Reprints keep the version (ARE-525), tested.
  5. Language follows the exam, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Summary print behavior (unit tests).
  - [ ] Summary print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1672 Accessibility

- **Parent / sub-features:** Exam rules: Rules summary.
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

### ARE-1673 Export and import

- **Parent / sub-features:** Exam rules: Rules summary.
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
