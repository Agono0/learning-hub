# 24.272 Exam section break screen depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1740+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1740 Screen model

- **Parent / sub-features:** Exam rules: Section break screen.
- **What it does:** a short screen can sit between sections.
- **Rules and edge cases:**
  1. It names the section that comes next, tested.
  2. It says whether time keeps running (ARE-026), tested.
  3. It needs one action to continue, tested.
  4. It versions with the exam (ARE-378), tested.
  5. Wording is plain, tested.
- **Data:** Screen rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Screen model behavior (unit tests).
  - [ ] Screen model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1741 Pause rules

- **Parent / sub-features:** Exam rules: Section break screen.
- **What it does:** pauses are the teacher's choice (ARE-718).
- **Rules and edge cases:**
  1. The screen never adds a pause by itself, tested.
  2. Locked sections are stated, tested.
  3. Direction follows the locale, tested.
  4. Keyboard use is complete, tested.
  5. Tests cover each, tested.
- **Data:** Pause rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Pause rules behavior (unit tests).
  - [ ] Pause rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1742 Autosave

- **Parent / sub-features:** Exam rules: Section break screen.
- **What it does:** answers are safe at the break.
- **Rules and edge cases:**
  1. Autosave covers the section (ARE-023), tested.
  2. The break shows a saved state, tested.
  3. Offline rules are stated, tested.
  4. No answers change at the break, tested.
  5. Tests cover each, tested.
- **Data:** Autosave rows.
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

### ARE-1743 Accommodations

- **Parent / sub-features:** Exam rules: Section break screen.
- **What it does:** extra time shows as usual (ARE-320).
- **Rules and edge cases:**
  1. Preview with accommodations is available (ARE-1081), tested.
  2. The screen never exposes the accommodation, tested.
  3. Timezone rules apply (ARE-453), tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Accommodations rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Accommodations behavior (unit tests).
  - [ ] Accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1744 Accessibility

- **Parent / sub-features:** Exam rules: Section break screen.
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

### ARE-1745 Export and import

- **Parent / sub-features:** Exam rules: Section break screen.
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
