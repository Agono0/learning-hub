# 24.271 Exam clear answer action depth (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1734+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1734 Action model

- **Parent / sub-features:** Exam rules: Clear answer action.
- **What it does:** a learner can clear one answer.
- **Rules and edge cases:**
  1. The action is one labelled button, tested.
  2. A short confirmation can be turned on, tested.
  3. Cleared answers count as unanswered, tested.
  4. The action never touches other answers, tested.
  5. Wording is plain, tested.
- **Data:** Action rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Action model behavior (unit tests).
  - [ ] Action model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1735 Autosave and history

- **Parent / sub-features:** Exam rules: Clear answer action.
- **What it does:** clearing is saved like any change.
- **Rules and edge cases:**
  1. Autosave covers it (ARE-023), tested.
  2. Answer change audit stays staff only, tested.
  3. Undo works until the screen changes, tested.
  4. Time expiry keeps the state (ARE-026), tested.
  5. Tests cover each, tested.
- **Data:** Save rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Autosave and history behavior (unit tests).
  - [ ] Autosave and history display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1736 Question types

- **Parent / sub-features:** Exam rules: Clear answer action.
- **What it does:** each type has a clear meaning.
- **Rules and edge cases:**
  1. Choices unselect, tested.
  2. Text empties, tested.
  3. Matching resets pairs, tested.
  4. Ordering returns to the start order, tested.
  5. Files are removed after confirmation, tested.
- **Data:** Type rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Question types behavior (unit tests).
  - [ ] Question types display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1737 Keyboard

- **Parent / sub-features:** Exam rules: Clear answer action.
- **What it does:** the action works by keyboard.
- **Rules and edge cases:**
  1. A shortcut is listed in help, tested.
  2. Focus moves to the field after clearing, tested.
  3. Screen readers hear the result, tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Input rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Keyboard behavior (unit tests).
  - [ ] Keyboard display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1738 Accessibility

- **Parent / sub-features:** Exam rules: Clear answer action.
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

### ARE-1739 Export and import

- **Parent / sub-features:** Exam rules: Clear answer action.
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
