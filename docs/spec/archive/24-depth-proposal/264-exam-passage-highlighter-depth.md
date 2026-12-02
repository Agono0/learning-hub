# 24.264 Exam passage highlighter depth (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1692+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1692 Tool model

- **Parent / sub-features:** Exam rules: Passage highlighter.
- **What it does:** learners can mark text in a passage while sitting.
- **Rules and edge cases:**
  1. Marks are private to the learner, tested.
  2. Colors never carry meaning alone, tested.
  3. Marks clear with one action, tested.
  4. Marks stay for the sitting, tested.
  5. Marks are not graded, tested.
- **Data:** Mark rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tool model behavior (unit tests).
  - [ ] Tool model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1693 Tool honesty

- **Parent / sub-features:** Exam rules: Passage highlighter.
- **What it does:** the tool is the learner's own aid.
- **Rules and edge cases:**
  1. Teachers may turn it off per exam, tested.
  2. The rule shows before the sitting, tested.
  3. Scratch rules are separate, tested.
  4. No marks are shared, tested.
  5. Review mode shows them only to the learner (ARE-744), tested.
- **Data:** Tool rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tool honesty behavior (unit tests).
  - [ ] Tool honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1694 Arabic text

- **Parent / sub-features:** Exam rules: Passage highlighter.
- **What it does:** marks work on Arabic text.
- **Rules and edge cases:**
  1. Selection follows the reading direction, tested.
  2. Tashkeel toggle keeps marks (ARE-066), tested.
  3. Marks never split letter joins, tested.
  4. Fonts follow the exam (ARE-068), tested.
  5. Tests cover each, tested.
- **Data:** Text rules.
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

### ARE-1695 Autosave

- **Parent / sub-features:** Exam rules: Passage highlighter.
- **What it does:** marks survive reloads.
- **Rules and edge cases:**
  1. Autosave covers marks (ARE-023), tested.
  2. Submit confirms nothing about marks (ARE-392), tested.
  3. Time expiry keeps them (ARE-026), tested.
  4. Offline rules are stated, tested.
  5. Tests cover each, tested.
- **Data:** Behavior rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Autosave behavior (unit tests).
  - [ ] Autosave display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1696 Accessibility

- **Parent / sub-features:** Exam rules: Passage highlighter.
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

### ARE-1697 Export and import

- **Parent / sub-features:** Exam rules: Passage highlighter.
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
