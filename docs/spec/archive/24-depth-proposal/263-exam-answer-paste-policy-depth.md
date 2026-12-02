# 24.263 Exam answer paste policy depth (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1686+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1686 Policy model

- **Parent / sub-features:** Exam rules: Answer paste policy.
- **What it does:** the teacher chooses whether pasting into answers is allowed.
- **Rules and edge cases:**
  1. Choices are allowed, plain text only, or blocked, tested.
  2. The choice is per question type, tested.
  3. It versions with the exam (ARE-378), tested.
  4. The learner sees the rule in plain words, tested.
  5. The editor outline shows it (ARE-419), tested.
- **Data:** Policy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Policy model behavior (unit tests).
  - [ ] Policy model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1687 Integrity

- **Parent / sub-features:** Exam rules: Answer paste policy.
- **What it does:** the policy is an integrity setting, not a verdict.
- **Rules and edge cases:**
  1. Integrity rules apply (ARE-034), tested.
  2. Blocked paste is never called cheating, tested.
  3. Events are logged for staff only, tested.
  4. No automatic penalty, tested.
  5. Learners are told before the sitting, tested.
- **Data:** Integrity rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Integrity behavior (unit tests).
  - [ ] Integrity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1688 Arabic text

- **Parent / sub-features:** Exam rules: Answer paste policy.
- **What it does:** pasted Arabic text keeps its direction.
- **Rules and edge cases:**
  1. Direction marks are kept, tested.
  2. Tashkeel is kept unless stripped by the rule, tested.
  3. Length display stays correct (ARE-395), tested.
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

### ARE-1689 Offline and autosave

- **Parent / sub-features:** Exam rules: Answer paste policy.
- **What it does:** paste works with autosave.
- **Rules and edge cases:**
  1. Autosave covers pasted text (ARE-023), tested.
  2. Offline rules are stated, tested.
  3. Undo is one action, tested.
  4. No data is lost on a blocked paste, tested.
  5. Tests cover each, tested.
- **Data:** Behavior rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Offline and autosave behavior (unit tests).
  - [ ] Offline and autosave display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1690 Accessibility

- **Parent / sub-features:** Exam rules: Answer paste policy.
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

### ARE-1691 Export and import

- **Parent / sub-features:** Exam rules: Answer paste policy.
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
