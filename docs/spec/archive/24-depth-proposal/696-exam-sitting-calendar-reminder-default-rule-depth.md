# 24.696 Exam sitting calendar reminder default rule depth (detailed entries)

Header: repo checked at commit 576fffb. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-4338+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-4338 Model

- **Parent / sub-features:** Exam rules: Sitting calendar reminder default rule.
- **What it does:** calendar events carry one default reminder.
- **Rules and edge cases:**
  1. It is optional per exam, tested.
  2. Wording is plain, tested.
  3. It versions with the exam (ARE-378), tested.
  4. Retention follows ARE-178, tested.
  5. It prints as a text form (ARE-527), tested.
- **Data:** Model rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Model behavior (unit tests).
  - [ ] Model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-4339 Rule

- **Parent / sub-features:** Exam rules: Sitting calendar reminder default rule.
- **What it does:** the reminder is a learner choice.
- **Rules and edge cases:**
  1. Default is stated, tested.
  2. It can be removed, tested.
  3. Digits follow the numeral setting, tested.
  4. Tests cover each, tested.
  5. Wording is plain, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rule behavior (unit tests).
  - [ ] Rule display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-4340 Saving

- **Parent / sub-features:** Exam rules: Sitting calendar reminder default rule.
- **What it does:** answers keep saving.
- **Rules and edge cases:**
  1. Autosave follows ARE-023, tested.
  2. Timer follows ARE-026, tested.
  3. Position is kept (ARE-025), tested.
  4. Nothing is lost on reconnect, tested.
  5. Tests cover each, tested.
- **Data:** Saving rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Saving behavior (unit tests).
  - [ ] Saving display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-4341 Accessibility

- **Parent / sub-features:** Exam rules: Sitting calendar reminder default rule.
- **What it does:** the feature works with every input method.
- **Rules and edge cases:**
  1. Keyboard use is complete (ARE-121), tested.
  2. Screen readers hear it in order, tested.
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

### ARE-4342 Accessibility

- **Parent / sub-features:** Exam rules: Sitting calendar reminder default rule.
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

### ARE-4343 Export and import

- **Parent / sub-features:** Exam rules: Sitting calendar reminder default rule.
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
