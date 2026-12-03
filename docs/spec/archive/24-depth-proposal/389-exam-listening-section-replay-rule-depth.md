# 24.389 Exam listening section replay rule depth (detailed entries)

Header: repo checked at commit 68ab76f. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2442+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2442 Rule model

- **Parent / sub-features:** Exam rules: Listening replay rule.
- **What it does:** teachers state how many times each audio clip plays.
- **Rules and edge cases:**
  1. The rule is plain text, tested.
  2. It shows on the cover, tested.
  3. It prints on the paper (ARE-246), tested.
  4. It versions with the exam (ARE-378), tested.
  5. Choices are set per exam, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rule model behavior (unit tests).
  - [ ] Rule model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2443 Playback

- **Parent / sub-features:** Exam rules: Listening replay rule.
- **What it does:** the replay count is shown and enforced by the player.
- **Rules and edge cases:**
  1. Remaining plays show before each clip, tested.
  2. Audio rules follow ARE-1075, tested.
  3. Audio and accessibility follows ARE-1076, tested.
  4. Timer follows ARE-026, tested.
  5. Tests cover each, tested.
- **Data:** Playback rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Playback behavior (unit tests).
  - [ ] Playback display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2444 Recovery

- **Parent / sub-features:** Exam rules: Listening replay rule.
- **What it does:** a restart keeps the used plays.
- **Rules and edge cases:**
  1. Autosave follows ARE-023, tested.
  2. Position is kept (ARE-025), tested.
  3. Plays used are saved, tested.
  4. Staff may grant a replay by a logged action, tested.
  5. Tests cover each, tested.
- **Data:** Recovery rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Recovery behavior (unit tests).
  - [ ] Recovery display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2445 Accessibility

- **Parent / sub-features:** Exam rules: Listening replay rule.
- **What it does:** the rule works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear it, tested.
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

### ARE-2446 Accessibility

- **Parent / sub-features:** Exam rules: Listening replay rule.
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

### ARE-2447 Export and import

- **Parent / sub-features:** Exam rules: Listening replay rule.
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
