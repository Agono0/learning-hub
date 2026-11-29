# 24.255 Exam questions per screen depth (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1638+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1638 Layout choices

- **Parent / sub-features:** Exam rules: Questions per screen.
- **What it does:** the teacher chooses one question per screen or a scrolling page.
- **Rules and edge cases:**
  1. The choice is per exam, tested.
  2. The default is one per screen for small devices [unverified], tested.
  3. The choice shows in the editor outline (ARE-419), tested.
  4. It versions with the exam (ARE-378), tested.
  5. Learners cannot change it, tested.
- **Data:** Layout configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout choices behavior (unit tests).
  - [ ] Layout choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1639 Layout and navigation

- **Parent / sub-features:** Exam rules: Questions per screen.
- **What it does:** navigation fits the layout (ARE-025).
- **Rules and edge cases:**
  1. Flags stay on questions, tested.
  2. Moving between screens keeps answers (ARE-023), tested.
  3. Section starts are clear, tested.
  4. Direction follows the locale, tested.
  5. Keyboard use is complete, tested.
- **Data:** Navigation rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout and navigation behavior (unit tests).
  - [ ] Layout and navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1640 Layout and print

- **Parent / sub-features:** Exam rules: Questions per screen.
- **What it does:** printed papers do not depend on the layout (ARE-246).
- **Rules and edge cases:**
  1. Print uses the paper layout, tested.
  2. Regional layout applies (ARE-155), tested.
  3. A text form exists (ARE-527), tested.
  4. Prints are logged, tested.
  5. Reprints keep the version (ARE-525), tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout and print behavior (unit tests).
  - [ ] Layout and print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1641 Layout and zoom

- **Parent / sub-features:** Exam rules: Questions per screen.
- **What it does:** large text keeps the layout usable.
- **Rules and edge cases:**
  1. Reflow works at large sizes, tested.
  2. No sideways scrolling for text, tested.
  3. Preview with accommodations is available (ARE-1081), tested.
  4. Time extensions apply (ARE-320), tested.
  5. Tests cover each, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Layout and zoom behavior (unit tests).
  - [ ] Layout and zoom display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1642 Accessibility

- **Parent / sub-features:** Exam rules: Questions per screen.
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

### ARE-1643 Export and import

- **Parent / sub-features:** Exam rules: Questions per screen.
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
