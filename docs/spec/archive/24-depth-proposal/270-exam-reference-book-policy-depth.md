# 24.270 Exam reference book policy depth (detailed entries)

Header: repo checked at commit 771e095. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1728+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1728 Policy model

- **Parent / sub-features:** Exam rules: Reference book policy.
- **What it does:** the teacher states which outside aids are allowed.
- **Rules and edge cases:**
  1. Choices are none, listed aids, or open book, tested.
  2. Aids are listed in plain words, tested.
  3. The choice is per exam, tested.
  4. It versions with the exam (ARE-378), tested.
  5. It shows in the rules summary, tested.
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

### ARE-1729 Honesty

- **Parent / sub-features:** Exam rules: Reference book policy.
- **What it does:** the product states the rule and does not police it.
- **Rules and edge cases:**
  1. Integrity rules apply (ARE-034), tested.
  2. No claim of detection, tested.
  3. Staff decide any follow-up, tested.
  4. Notes are plain text, tested.
  5. Events are not verdicts, tested.
- **Data:** Integrity rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Honesty behavior (unit tests).
  - [ ] Honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1730 Digital aids

- **Parent / sub-features:** Exam rules: Reference book policy.
- **What it does:** built-in aids are separate.
- **Rules and edge cases:**
  1. Calculator rules stay separate, tested.
  2. A reference sheet may be attached, tested.
  3. Opening never pauses the timer, tested.
  4. Language tags are set (ARE-480), tested.
  5. Tests cover each, tested.
- **Data:** Aid rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Digital aids behavior (unit tests).
  - [ ] Digital aids display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1731 Accessibility

- **Parent / sub-features:** Exam rules: Reference book policy.
- **What it does:** assistive tools are never blocked by the policy.
- **Rules and edge cases:**
  1. Screen readers are always allowed, tested.
  2. Accommodations apply (ARE-452), tested.
  3. Preview with accommodations is available (ARE-1081), tested.
  4. Alternatives exist (ARE-326), tested.
  5. Tests cover each, tested.
- **Data:** Access rules.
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

### ARE-1732 Accessibility

- **Parent / sub-features:** Exam rules: Reference book policy.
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

### ARE-1733 Export and import

- **Parent / sub-features:** Exam rules: Reference book policy.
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
