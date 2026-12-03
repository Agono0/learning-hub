# 24.289 Exam keyboard shortcut list depth (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1842+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1842 List model

- **Parent / sub-features:** Exam rules: Keyboard shortcut list.
- **What it does:** a short list shows the shortcuts available in a sitting.
- **Rules and edge cases:**
  1. The list opens with one key, tested.
  2. Opening never pauses the timer, tested.
  3. Shortcuts are the same on every question type, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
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

### ARE-1843 Keyboard only

- **Parent / sub-features:** Exam rules: Keyboard shortcut list.
- **What it does:** a sitting can be completed by keyboard (ARE-121).
- **Rules and edge cases:**
  1. Navigation keys follow ARE-025, tested.
  2. Flag and clear keys are listed, tested.
  3. Submit needs a deliberate key press, tested.
  4. Focus order is stable, tested.
  5. Tests cover each, tested.
- **Data:** Keyboard rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Keyboard only behavior (unit tests).
  - [ ] Keyboard only display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1844 Arabic keyboards

- **Parent / sub-features:** Exam rules: Keyboard shortcut list.
- **What it does:** shortcuts work on Arabic layouts.
- **Rules and edge cases:**
  1. Layout detection follows ARE-061, tested.
  2. On-screen keyboard follows ARE-062, tested.
  3. Keys do not depend on letters, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Arabic rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Arabic keyboards behavior (unit tests).
  - [ ] Arabic keyboards display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1845 Conflicts

- **Parent / sub-features:** Exam rules: Keyboard shortcut list.
- **What it does:** shortcuts never clash with assistive tools.
- **Rules and edge cases:**
  1. Screen reader keys win, tested.
  2. Browser keys are not overridden, tested.
  3. A conflict is stated in help, tested.
  4. Shortcuts can be turned off, tested.
  5. Tests cover each, tested.
- **Data:** Conflicts rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Conflicts behavior (unit tests).
  - [ ] Conflicts display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1846 Accessibility

- **Parent / sub-features:** Exam rules: Keyboard shortcut list.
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

### ARE-1847 Export and import

- **Parent / sub-features:** Exam rules: Keyboard shortcut list.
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
