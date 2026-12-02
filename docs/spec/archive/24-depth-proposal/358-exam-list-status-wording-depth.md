# 24.358 Exam list status wording depth (detailed entries)

Header: repo checked at commit 3317f96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-2256+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-2256 Wording model

- **Parent / sub-features:** Exam rules: Exam list status wording.
- **What it does:** each exam shows a short status.
- **Rules and edge cases:**
  1. Statuses are draft, scheduled, open, closed and archived, tested.
  2. Words are plain, tested.
  3. The same words appear everywhere, tested.
  4. They version with the product text, tested.
  5. Colors never stand alone, tested.
- **Data:** Wording rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Wording model behavior (unit tests).
  - [ ] Wording model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2257 Meaning

- **Parent / sub-features:** Exam rules: Exam list status wording.
- **What it does:** statuses match what happens.
- **Rules and edge cases:**
  1. Open means sittings may start, tested.
  2. Closed means the window ended (ARE-453), tested.
  3. Archived follows ARE-474, tested.
  4. Draft is never shown to learners, tested.
  5. Tests cover each, tested.
- **Data:** Meaning rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2258 Language

- **Parent / sub-features:** Exam rules: Exam list status wording.
- **What it does:** wording follows the locale.
- **Rules and edge cases:**
  1. Words are localized, tested.
  2. Digits follow the numeral setting, tested.
  3. Direction follows the locale, tested.
  4. Fonts follow the exam (ARE-068), tested.
  5. Tests cover each, tested.
- **Data:** Language rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Language behavior (unit tests).
  - [ ] Language display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-2259 Accessibility

- **Parent / sub-features:** Exam rules: Exam list status wording.
- **What it does:** status has a text form.
- **Rules and edge cases:**
  1. Screen readers hear the status first, tested.
  2. Keyboard use is complete (ARE-121), tested.
  3. Large text works, tested.
  4. Contrast is kept, tested.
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

### ARE-2260 Accessibility

- **Parent / sub-features:** Exam rules: Exam list status wording.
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

### ARE-2261 Export and import

- **Parent / sub-features:** Exam rules: Exam list status wording.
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
