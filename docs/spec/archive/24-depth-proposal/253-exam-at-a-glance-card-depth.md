# 24.253 Exam at a glance card depth (detailed entries)

Header: repo checked at commit 3dd521d. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1626+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1626 Card content

- **Parent / sub-features:** Exam rules: At-a-glance card.
- **What it does:** before the start learners see a small summary card.
- **Rules and edge cases:**
  1. Content: number of questions, total marks and length, tested.
  2. Digits follow the numeral setting, tested.
  3. Section count shows, tested.
  4. Versions are noted (ARE-378), tested.
  5. Text is plain, tested.
- **Data:** Card fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Card content behavior (unit tests).
  - [ ] Card content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1627 Card and accommodations

- **Parent / sub-features:** Exam rules: At-a-glance card.
- **What it does:** length shows the learner's own time (ARE-452).
- **Rules and edge cases:**
  1. Extra time applies (ARE-320), tested.
  2. Only the learner's own values show, tested.
  3. No reasons are shown, tested.
  4. Preview with accommodations is available (ARE-1081), tested.
  5. Wording is plain, tested.
- **Data:** Scale rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Card and accommodations behavior (unit tests).
  - [ ] Card and accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1628 Card and choice sections

- **Parent / sub-features:** Exam rules: At-a-glance card.
- **What it does:** choose-N rules show in the card.
- **Rules and edge cases:**
  1. The rule shows as text, tested.
  2. Counts reflect N, tested.
  3. Totals follow the exam rules, tested.
  4. Direction follows the locale, tested.
  5. Text forms exist, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Card and choice sections behavior (unit tests).
  - [ ] Card and choice sections display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1629 Card print

- **Parent / sub-features:** Exam rules: At-a-glance card.
- **What it does:** the card prints with the paper (ARE-246).
- **Rules and edge cases:**
  1. It prints on the cover, tested.
  2. Regional layout applies (ARE-155), tested.
  3. A text form exists (ARE-527), tested.
  4. Reprints keep the version (ARE-525), tested.
  5. Prints are logged, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Card print behavior (unit tests).
  - [ ] Card print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1630 Accessibility

- **Parent / sub-features:** Exam rules: At-a-glance card.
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

### ARE-1631 Export and import

- **Parent / sub-features:** Exam rules: At-a-glance card.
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
