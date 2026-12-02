# 24.278 Exam text answer spellcheck policy depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1776+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1776 Policy model

- **Parent / sub-features:** Exam rules: Spellcheck policy.
- **What it does:** the teacher decides whether device spelling aids work in text answers.
- **Rules and edge cases:**
  1. Choices are off, underline only, or on, tested.
  2. The choice is per question, tested.
  3. It versions with the exam (ARE-378), tested.
  4. Learners see the rule in plain words, tested.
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

### ARE-1777 Arabic spelling

- **Parent / sub-features:** Exam rules: Spellcheck policy.
- **What it does:** Arabic spelling aids differ by device.
- **Rules and edge cases:**
  1. Diacritics sensitivity follows ARE-752, tested.
  2. Support is stated, not promised [unverified], tested.
  3. Tashkeel is not auto added, tested.
  4. Length display stays correct (ARE-395), tested.
  5. Tests cover each, tested.
- **Data:** Arabic rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Arabic spelling behavior (unit tests).
  - [ ] Arabic spelling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1778 Autocorrect

- **Parent / sub-features:** Exam rules: Spellcheck policy.
- **What it does:** autocorrect can change an answer.
- **Rules and edge cases:**
  1. Autocorrect is off by default [unverified], tested.
  2. Predictive text follows the same rule, tested.
  3. Changes are not logged as events, tested.
  4. Autosave covers the text (ARE-023), tested.
  5. Tests cover each, tested.
- **Data:** Autocorrect rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Autocorrect behavior (unit tests).
  - [ ] Autocorrect display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1779 Accessibility

- **Parent / sub-features:** Exam rules: Spellcheck policy.
- **What it does:** assistive tools are never blocked.
- **Rules and edge cases:**
  1. Screen readers are always allowed, tested.
  2. Accommodations apply (ARE-452), tested.
  3. Preview with accommodations is available (ARE-1081), tested.
  4. Alternatives exist (ARE-326), tested.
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

### ARE-1780 Accessibility

- **Parent / sub-features:** Exam rules: Spellcheck policy.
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

### ARE-1781 Export and import

- **Parent / sub-features:** Exam rules: Spellcheck policy.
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
