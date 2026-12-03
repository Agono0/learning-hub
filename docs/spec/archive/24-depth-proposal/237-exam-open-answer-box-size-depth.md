# 24.237 Exam open answer box size depth (detailed entries)

Header: repo checked at commit e70a565. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1530+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1530 Size model

- **Parent / sub-features:** Exam rules: Answer box size.
- **What it does:** authors set a size hint for open answers.
- **Rules and edge cases:**
  1. Choices are short, medium and long, tested.
  2. The hint is a starting size only, tested.
  3. Boxes grow with text, tested.
  4. The hint versions with the question (ARE-378), tested.
  5. The editor outline (ARE-419) shows it, tested.
- **Data:** Size values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Size model behavior (unit tests).
  - [ ] Size model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1531 Size and length

- **Parent / sub-features:** Exam rules: Answer box size.
- **What it does:** the hint is not a limit.
- **Rules and edge cases:**
  1. Length limits are separate, tested.
  2. Limits show as text, tested.
  3. Word counts follow the Arabic count rules (ARE-395), tested.
  4. Nothing is cut off silently, tested.
  5. Wording is plain, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Size and length behavior (unit tests).
  - [ ] Size and length display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1532 Size in print

- **Parent / sub-features:** Exam rules: Answer box size.
- **What it does:** printed papers match the hint (ARE-246).
- **Rules and edge cases:**
  1. Answer lines follow the size, tested.
  2. Regional layout applies (ARE-155), tested.
  3. Answer sheets match (ARE-523), tested.
  4. A text form exists (ARE-527), tested.
  5. Prints are logged, tested.
- **Data:** Print rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Size in print behavior (unit tests).
  - [ ] Size in print display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1533 Size and accommodations

- **Parent / sub-features:** Exam rules: Answer box size.
- **What it does:** large text and boxes work together.
- **Rules and edge cases:**
  1. Boxes grow with text size, tested.
  2. Extra time applies (ARE-320), tested.
  3. Preview with accommodations is available (ARE-1081), tested.
  4. No scroll traps, tested.
  5. Direction follows the locale, tested.
- **Data:** Access rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Size and accommodations behavior (unit tests).
  - [ ] Size and accommodations display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1534 Accessibility

- **Parent / sub-features:** Exam rules: Answer box size.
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

### ARE-1535 Export and import

- **Parent / sub-features:** Exam rules: Answer box size.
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
