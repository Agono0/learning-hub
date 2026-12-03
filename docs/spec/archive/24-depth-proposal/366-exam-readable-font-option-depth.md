# 24.366 Exam readable font option depth (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2304+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2304 Option model

- **Parent / sub-features:** Exam rules: Readable font option.
- **What it does:** learners can pick a more readable font for exam text.
- **Rules and edge cases:**
  1. Choices are the exam font and one alternative, tested.
  2. The choice is kept for the sitting, tested.
  3. It never changes the content, tested.
  4. Wording is plain, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Option rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Option model behavior (unit tests).
  - [ ] Option model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2305 Arabic text

- **Parent / sub-features:** Exam rules: Readable font option.
- **What it does:** the alternative must support Arabic marks.
- **Rules and edge cases:**
  1. Fonts are checked for Arabic readability (ARE-068), tested.
  2. Marks stay visible (ARE-066), tested.
  3. Line height allows marks, tested.
  4. No claim about medical benefit, tested.
  5. Tests cover each, tested.
- **Data:** Arabic rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Arabic text behavior (unit tests).
  - [ ] Arabic text display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2306 Layout

- **Parent / sub-features:** Exam rules: Readable font option.
- **What it does:** font changes reflow.
- **Rules and edge cases:**
  1. No clipped text, tested.
  2. Page breaks in print stay set (ARE-246), tested.
  3. Navigation stays usable (ARE-025), tested.
  4. Large text works, tested.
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

### ARE-2307 Accommodations

- **Parent / sub-features:** Exam rules: Readable font option.
- **What it does:** the option is open to everyone.
- **Rules and edge cases:**
  1. Accommodations can set a default (ARE-452), tested.
  2. Preview with accommodations is available (ARE-1081), tested.
  3. Keyboard use is complete (ARE-121), tested.
  4. Alternatives exist (ARE-326), tested.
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

### ARE-2308 Accessibility

- **Parent / sub-features:** Exam rules: Readable font option.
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

### ARE-2309 Export and import

- **Parent / sub-features:** Exam rules: Readable font option.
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
