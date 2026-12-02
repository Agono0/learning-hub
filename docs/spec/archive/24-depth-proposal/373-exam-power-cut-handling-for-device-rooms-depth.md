# 24.373 Exam power cut handling for device rooms depth (detailed entries)

Header: repo checked at commit 29b67fa. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2346+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2346 Handling model

- **Parent / sub-features:** Exam rules: Power cut handling.
- **What it does:** device rooms plan for a power cut.
- **Rules and edge cases:**
  1. The plan is the teacher's text, tested.
  2. It names who decides, tested.
  3. It names the paper fallback if any, tested.
  4. It prints with the invigilator list, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Handling rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Handling model behavior (unit tests).
  - [ ] Handling model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2347 Recovery

- **Parent / sub-features:** Exam rules: Power cut handling.
- **What it does:** devices recover from saved answers.
- **Rules and edge cases:**
  1. Restart recovery follows ARE-237, tested.
  2. Autosave follows ARE-023, tested.
  3. Low battery notices follow their rule, tested.
  4. Position is kept (ARE-025), tested.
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

### ARE-2348 Time

- **Parent / sub-features:** Exam rules: Power cut handling.
- **What it does:** time rules for a cut are stated.
- **Rules and edge cases:**
  1. Pauses follow ARE-718, tested.
  2. Added time is logged, tested.
  3. Timer follows ARE-026, tested.
  4. Window rules apply (ARE-453), tested.
  5. Tests cover each, tested.
- **Data:** Time rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Time behavior (unit tests).
  - [ ] Time display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2349 Honesty

- **Parent / sub-features:** Exam rules: Power cut handling.
- **What it does:** the product records the plan and does not promise uptime.
- **Rules and edge cases:**
  1. No claim about power reliability, tested.
  2. No claim of backup power, tested.
  3. Staff decide the response, tested.
  4. Notes are plain text, tested.
  5. Tests cover each, tested.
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

### ARE-2350 Accessibility

- **Parent / sub-features:** Exam rules: Power cut handling.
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

### ARE-2351 Export and import

- **Parent / sub-features:** Exam rules: Power cut handling.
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
