# 24.364 Exam reduced motion behavior depth (detailed entries)

Header: repo checked at commit 92bfbf1. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2292+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2292 Behavior model

- **Parent / sub-features:** Exam rules: Reduced motion behavior.
- **What it does:** the exam screen follows the reduced motion preference.
- **Rules and edge cases:**
  1. Animations are replaced by instant changes, tested.
  2. The timer keeps its meaning, tested.
  3. Progress stays visible, tested.
  4. No flashing content, tested.
  5. It follows the system setting by default, tested.
- **Data:** Behavior rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Behavior model behavior (unit tests).
  - [ ] Behavior model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2293 Timer

- **Parent / sub-features:** Exam rules: Reduced motion behavior.
- **What it does:** time display stays clear (ARE-717).
- **Rules and edge cases:**
  1. Timer rules follow ARE-026, tested.
  2. No moving countdown by default, tested.
  3. Warnings use text, tested.
  4. Pauses follow ARE-718, tested.
  5. Tests cover each, tested.
- **Data:** Timer rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Timer behavior (unit tests).
  - [ ] Timer display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2294 Navigation

- **Parent / sub-features:** Exam rules: Reduced motion behavior.
- **What it does:** moves between questions are instant.
- **Rules and edge cases:**
  1. Navigation follows ARE-025, tested.
  2. Saves are shown in text (ARE-023), tested.
  3. Section changes use plain screens, tested.
  4. Direction follows the locale, tested.
  5. Tests cover each, tested.
- **Data:** Navigation rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Navigation behavior (unit tests).
  - [ ] Navigation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2295 Accessibility

- **Parent / sub-features:** Exam rules: Reduced motion behavior.
- **What it does:** the behavior works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear changes politely, tested.
  3. Large text works, tested.
  4. Contrast is kept, tested.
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

### ARE-2296 Accessibility

- **Parent / sub-features:** Exam rules: Reduced motion behavior.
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

### ARE-2297 Export and import

- **Parent / sub-features:** Exam rules: Reduced motion behavior.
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
