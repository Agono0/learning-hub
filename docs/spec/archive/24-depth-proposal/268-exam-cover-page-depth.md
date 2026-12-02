# 24.268 Exam cover page depth (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1716+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1716 Page model

- **Parent / sub-features:** Exam rules: Exam cover page.
- **What it does:** the first screen or sheet names the exam and its rules.
- **Rules and edge cases:**
  1. It shows title, date and length, tested.
  2. It links to the rules summary, tested.
  3. It never shows correct answers, tested.
  4. Wording is plain, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Page fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Page model behavior (unit tests).
  - [ ] Page model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1717 Print

- **Parent / sub-features:** Exam rules: Exam cover page.
- **What it does:** the cover prints with the paper (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. A text form exists (ARE-527), tested.
  3. Prints are logged, tested.
  4. Reprints keep the version (ARE-525), tested.
  5. The package lists it (ARE-522), tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Print behavior (unit tests).
  - [ ] Print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1718 Language

- **Parent / sub-features:** Exam rules: Exam cover page.
- **What it does:** the cover follows the exam language.
- **Rules and edge cases:**
  1. Bilingual display follows ARE-481, tested.
  2. Language tags are set (ARE-480), tested.
  3. Digits follow the numeral setting, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Language rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1719 Honesty

- **Parent / sub-features:** Exam rules: Exam cover page.
- **What it does:** the cover holds teacher text only.
- **Rules and edge cases:**
  1. No product-supplied claims, tested.
  2. Duplicates keep the text (ARE-379), tested.
  3. Archiving keeps it (ARE-474), tested.
  4. Edits are logged, tested.
  5. Tests cover each, tested.
- **Data:** Wording rules.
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

### ARE-1720 Accessibility

- **Parent / sub-features:** Exam rules: Exam cover page.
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

### ARE-1721 Export and import

- **Parent / sub-features:** Exam rules: Exam cover page.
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
