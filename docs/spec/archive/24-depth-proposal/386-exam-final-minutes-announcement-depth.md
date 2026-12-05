# 24.386 Exam final minutes announcement depth (detailed entries)

Header: repo checked at commit f0c77b6. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2424+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2424 Announcement model

- **Parent / sub-features:** Exam rules: Final minutes announcement.
- **What it does:** staff can show a notice that few minutes remain.
- **Rules and edge cases:**
  1. The text is plain, tested.
  2. The minutes left are the teacher's choice, tested.
  3. It shows as a banner, tested.
  4. It stays until dismissed, tested.
  5. Each notice is logged, tested.
- **Data:** Announcement rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Announcement model behavior (unit tests).
  - [ ] Announcement model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2425 Time

- **Parent / sub-features:** Exam rules: Final minutes announcement.
- **What it does:** the notice follows the real clock.
- **Rules and edge cases:**
  1. Timer follows ARE-026, tested.
  2. Extra time stays per learner (ARE-320), tested.
  3. Pauses follow ARE-718, tested.
  4. Window end follows ARE-453, tested.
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

### ARE-2426 Saving

- **Parent / sub-features:** Exam rules: Final minutes announcement.
- **What it does:** answers keep saving.
- **Rules and edge cases:**
  1. Autosave follows ARE-023, tested.
  2. Position is kept (ARE-025), tested.
  3. Nothing is submitted by the notice, tested.
  4. The notice never blocks input, tested.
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

### ARE-2427 Accessibility

- **Parent / sub-features:** Exam rules: Final minutes announcement.
- **What it does:** the notice works with every input method.
- **Rules and edge cases:**
  1. Screen readers hear it politely, tested.
  2. Keyboard use is complete (ARE-121), tested.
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

### ARE-2428 Accessibility

- **Parent / sub-features:** Exam rules: Final minutes announcement.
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

### ARE-2429 Export and import

- **Parent / sub-features:** Exam rules: Final minutes announcement.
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
