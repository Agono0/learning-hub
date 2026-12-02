# 24.274 Exam paper page numbering depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1752+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1752 Numbering model

- **Parent / sub-features:** Exam rules: Paper page numbering.
- **What it does:** printed papers number their pages.
- **Rules and edge cases:**
  1. Format is page N of M, tested.
  2. Digits follow the numeral setting, tested.
  3. Numbers sit in the footer, tested.
  4. Numbering versions with the exam (ARE-378), tested.
  5. Cover pages count as stated, tested.
- **Data:** Numbering rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numbering model behavior (unit tests).
  - [ ] Numbering model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1753 Layout

- **Parent / sub-features:** Exam rules: Paper page numbering.
- **What it does:** regional layout applies (ARE-155).
- **Rules and edge cases:**
  1. Numbers sit on the correct side, tested.
  2. Mirroring is tested, tested.
  3. Fonts follow the exam (ARE-068), tested.
  4. A text form exists (ARE-527), tested.
  5. Tests cover each, tested.
- **Data:** Layout rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout behavior (unit tests).
  - [ ] Layout display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1754 Package

- **Parent / sub-features:** Exam rules: Paper page numbering.
- **What it does:** the print package keeps order (ARE-522).
- **Rules and edge cases:**
  1. Answer sheets are numbered apart (ARE-523), tested.
  2. Reference sheets are listed, tested.
  3. Reprints keep the version (ARE-525), tested.
  4. Prints are logged, tested.
  5. Tests cover each, tested.
- **Data:** Package rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Package behavior (unit tests).
  - [ ] Package display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1755 Missing pages

- **Parent / sub-features:** Exam rules: Paper page numbering.
- **What it does:** a missing page is easy to spot.
- **Rules and edge cases:**
  1. The count shows on every page, tested.
  2. A check line is optional, tested.
  3. Staff can reprint one page, tested.
  4. Reprints are logged, tested.
  5. Tests cover each, tested.
- **Data:** Missing rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Missing pages behavior (unit tests).
  - [ ] Missing pages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1756 Accessibility

- **Parent / sub-features:** Exam rules: Paper page numbering.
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

### ARE-1757 Export and import

- **Parent / sub-features:** Exam rules: Paper page numbering.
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
