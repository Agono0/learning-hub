# 24.183 Exam question image alt text depth (detailed entries)

Header: repo checked at commit eee9603. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1206+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1206 Alt text field

- **Parent / sub-features:** Exam rules: Image alt text.
- **What it does:** authors give each image a text description.
- **Rules and edge cases:**
  1. The field is shown beside the image, tested.
  2. Alt text is required unless marked decorative, tested.
  3. Text localizes per workspace language, tested.
  4. Versions keep alt text (ARE-378), tested.
  5. The editor outline (ARE-419) flags missing text, tested.
- **Data:** Alt text rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Alt text field behavior (unit tests).
  - [ ] Alt text field display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1207 Decorative images

- **Parent / sub-features:** Exam rules: Image alt text.
- **What it does:** authors can mark an image decorative.
- **Rules and edge cases:**
  1. The mark is a deliberate choice, tested.
  2. Screen readers skip it, tested.
  3. The mark shows in the outline, tested.
  4. Review shows the mark, tested.
  5. Marks are logged, tested.
- **Data:** Flags.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Decorative images behavior (unit tests).
  - [ ] Decorative images display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1208 Alt text quality hints

- **Parent / sub-features:** Exam rules: Image alt text.
- **What it does:** the editor gives simple hints.
- **Rules and edge cases:**
  1. Hints are optional, tested.
  2. They never block saving, tested.
  3. They never score the text, tested.
  4. Hints are plain wording, tested.
  5. Hints can be turned off, tested.
- **Data:** Hint settings.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Alt text quality hints behavior (unit tests).
  - [ ] Alt text quality hints display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1209 Alt text in review

- **Parent / sub-features:** Exam rules: Image alt text.
- **What it does:** review keeps alt text (ARE-744).
- **Rules and edge cases:**
  1. Alt text shows in review, tested.
  2. Print layouts include a text form (ARE-246), tested.
  3. Offline packs carry it, tested.
  4. Exports carry it, tested.
  5. Missing text shows as missing, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Alt text in review behavior (unit tests).
  - [ ] Alt text in review display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1210 Accessibility

- **Parent / sub-features:** Exam rules: Image alt text.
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

### ARE-1211 Export and import

- **Parent / sub-features:** Exam rules: Image alt text.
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
