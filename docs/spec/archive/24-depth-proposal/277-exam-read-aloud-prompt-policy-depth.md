# 24.277 Exam read aloud prompt policy depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1770+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1770 Policy model

- **Parent / sub-features:** Exam rules: Read aloud policy.
- **What it does:** the teacher decides whether prompts may be read aloud by the device.
- **Rules and edge cases:**
  1. Choices are off, on request, or for listed learners, tested.
  2. The choice is per exam, tested.
  3. It versions with the exam (ARE-378), tested.
  4. Accommodations can turn it on (ARE-452), tested.
  5. Wording is plain, tested.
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

### ARE-1771 Voices

- **Parent / sub-features:** Exam rules: Read aloud policy.
- **What it does:** voice support depends on the device.
- **Rules and edge cases:**
  1. Support is checked before the sitting [unverified], tested.
  2. Arabic voice quality varies [unverified], tested.
  3. Learners can test a voice in the preview (ARE-1081), tested.
  4. No cloud service is assumed, tested.
  5. Tests cover each, tested.
- **Data:** Voices rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Voices behavior (unit tests).
  - [ ] Voices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1772 Honesty

- **Parent / sub-features:** Exam rules: Read aloud policy.
- **What it does:** the product states the rule and does not judge fairness.
- **Rules and edge cases:**
  1. Integrity rules apply (ARE-034), tested.
  2. Reading never reveals answers, tested.
  3. Passages read with marks only if on (ARE-066), tested.
  4. Text alternatives are read (ARE-326), tested.
  5. Staff decide any follow-up, tested.
- **Data:** Honesty rows.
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

### ARE-1773 Controls

- **Parent / sub-features:** Exam rules: Read aloud policy.
- **What it does:** reading is controllable.
- **Rules and edge cases:**
  1. Pause, resume and speed work, tested.
  2. Keyboard use is complete, tested.
  3. Time keeps running unless the teacher pauses (ARE-718), tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Controls rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Controls behavior (unit tests).
  - [ ] Controls display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1774 Accessibility

- **Parent / sub-features:** Exam rules: Read aloud policy.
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

### ARE-1775 Export and import

- **Parent / sub-features:** Exam rules: Read aloud policy.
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
