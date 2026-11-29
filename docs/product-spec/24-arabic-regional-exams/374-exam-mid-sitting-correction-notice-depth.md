# 24.374 Exam mid sitting correction notice depth (detailed entries)

Header: repo checked at commit 29b67fa. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2352+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2352 Notice model

- **Parent / sub-features:** Exam rules: Mid sitting correction notice.
- **What it does:** staff can tell all learners of a fix to a question during a sitting.
- **Rules and edge cases:**
  1. The notice names the question, tested.
  2. The notice states the fix in plain words, tested.
  3. It shows as a banner, tested.
  4. It stays until dismissed, tested.
  5. Each notice is logged, tested.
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

### ARE-2353 Content

- **Parent / sub-features:** Exam rules: Mid sitting correction notice.
- **What it does:** the question itself is not changed silently.
- **Rules and edge cases:**
  1. A fixed question versions (ARE-378), tested.
  2. Answers already given are kept, tested.
  3. Marks follow the fixed question, tested.
  4. Rescoring follows the key correction rule, tested.
  5. Tests cover each, tested.
- **Data:** Content rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2354 Late joiners

- **Parent / sub-features:** Exam rules: Mid sitting correction notice.
- **What it does:** learners joining later see active notices.
- **Rules and edge cases:**
  1. Order is oldest first, tested.
  2. Times are shown (ARE-453), tested.
  3. Autosave is unaffected (ARE-023), tested.
  4. Notices are staff written, tested.
  5. Tests cover each, tested.
- **Data:** Late rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late joiners behavior (unit tests).
  - [ ] Late joiners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2355 Accessibility

- **Parent / sub-features:** Exam rules: Mid sitting correction notice.
- **What it does:** notices work with every input method.
- **Rules and edge cases:**
  1. Screen readers hear them politely, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Large text works, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Accessibility rows.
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

### ARE-2356 Accessibility

- **Parent / sub-features:** Exam rules: Mid sitting correction notice.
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

### ARE-2357 Export and import

- **Parent / sub-features:** Exam rules: Mid sitting correction notice.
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
