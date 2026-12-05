# 24.391 Exam dictation section pace depth (detailed entries)

Header: repo checked at commit 68ab76f. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2454+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2454 Rule model

- **Parent / sub-features:** Exam rules: Dictation section pace.
- **What it does:** teachers set the pace at which dictated text is played.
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

### ARE-2455 Playback

- **Parent / sub-features:** Exam rules: Dictation section pace.
- **What it does:** pace is set per clip.
- **Rules and edge cases:**
  1. Choices are slow, standard or teacher set, tested.
  2. Pauses between phrases are set, tested.
  3. Audio rules follow ARE-1075, tested.
  4. Captions are off by default, tested.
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

### ARE-2456 Language

- **Parent / sub-features:** Exam rules: Dictation section pace.
- **What it does:** dictated text follows the exam language.
- **Rules and edge cases:**
  1. Language tags are set (ARE-480), tested.
  2. Direction follows the locale, tested.
  3. Fonts follow the exam (ARE-068), tested.
  4. Spelling is not auto corrected in the answer field, tested.
  5. Tests cover each, tested.
- **Data:** Language rows.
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

### ARE-2457 Accessibility

- **Parent / sub-features:** Exam rules: Dictation section pace.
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

### ARE-2458 Accessibility

- **Parent / sub-features:** Exam rules: Dictation section pace.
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

### ARE-2459 Export and import

- **Parent / sub-features:** Exam rules: Dictation section pace.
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
