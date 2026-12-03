# 24.339 Exam blank page notice for paper depth (detailed entries)

Header: repo checked at commit 015a201. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2142+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2142 Notice model

- **Parent / sub-features:** Exam rules: Blank page notice.
- **What it does:** paper answer books can print a notice on pages left blank.
- **Rules and edge cases:**
  1. The wording is the teacher's, tested.
  2. A default line is offered, tested.
  3. It prints in the footer, tested.
  4. It versions with the exam (ARE-378), tested.
  5. It is optional, tested.
- **Data:** Notice rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notice model behavior (unit tests).
  - [ ] Notice model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2143 Print

- **Parent / sub-features:** Exam rules: Blank page notice.
- **What it does:** printing follows the paper rules (ARE-246).
- **Rules and edge cases:**
  1. Regional layout applies (ARE-155), tested.
  2. Direction follows the locale, tested.
  3. Digits follow the numeral setting, tested.
  4. A text form exists (ARE-527), tested.
  5. Tests cover each, tested.
- **Data:** Print rows.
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

### ARE-2144 Marking

- **Parent / sub-features:** Exam rules: Blank page notice.
- **What it does:** markers know blank means no answer.
- **Rules and edge cases:**
  1. Scans keep the notice, tested.
  2. Anonymous marking applies (ARE-361), tested.
  3. Marks entry follows the paper rules, tested.
  4. Keyboard workflow follows ARE-364, tested.
  5. Tests cover each, tested.
- **Data:** Marking rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Marking behavior (unit tests).
  - [ ] Marking display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2145 Sheets

- **Parent / sub-features:** Exam rules: Blank page notice.
- **What it does:** answer sheets follow ARE-523.
- **Rules and edge cases:**
  1. Reprints keep the version (ARE-525), tested.
  2. Prints are logged, tested.
  3. Candidate numbers print on each page, tested.
  4. Package follows ARE-522, tested.
  5. Tests cover each, tested.
- **Data:** Sheets rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sheets behavior (unit tests).
  - [ ] Sheets display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2146 Accessibility

- **Parent / sub-features:** Exam rules: Blank page notice.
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

### ARE-2147 Export and import

- **Parent / sub-features:** Exam rules: Blank page notice.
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
