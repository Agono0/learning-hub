# 24.206 Exam low battery notice depth (detailed entries)

Header: repo checked at commit 344d1fc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1344+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1344 Notice model

- **Parent / sub-features:** Exam rules: Low battery notice.
- **What it does:** a learner on a device sees a low battery notice during an exam.
- **Rules and edge cases:**
  1. The notice is local to the device, tested.
  2. It is text and a shape, tested.
  3. It never pauses the timer, tested.
  4. It never reaches the teacher, tested.
  5. Wording is plain, tested.
- **Data:** Notice rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notice model behavior (unit tests).
  - [ ] Notice model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1345 Notice timing

- **Parent / sub-features:** Exam rules: Low battery notice.
- **What it does:** the notice appears at set levels.
- **Rules and edge cases:**
  1. Levels are proposals [unverified], tested.
  2. It shows once per level, tested.
  3. It is spoken once, tested.
  4. Dismiss is one action, tested.
  5. Time keeps running as normal, tested.
- **Data:** Level values.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notice timing behavior (unit tests).
  - [ ] Notice timing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1346 Notice and autosave

- **Parent / sub-features:** Exam rules: Low battery notice.
- **What it does:** autosave keeps answers safe (ARE-023).
- **Rules and edge cases:**
  1. Answers save as typed, tested.
  2. The notice says answers are saved, tested.
  3. Resume restores the place, tested.
  4. Offline packs behave the same, tested.
  5. Events stay on the device, tested.
- **Data:** Save rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notice and autosave behavior (unit tests).
  - [ ] Notice and autosave display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1347 Notice honesty

- **Parent / sub-features:** Exam rules: Low battery notice.
- **What it does:** the product does not read battery data for teachers.
- **Rules and edge cases:**
  1. No battery data leaves the device, tested.
  2. No device scanning, tested.
  3. Wording follows ARE-034, tested.
  4. The statement shows in the privacy section, tested.
  5. Text is plain, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Notice honesty behavior (unit tests).
  - [ ] Notice honesty display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1348 Accessibility

- **Parent / sub-features:** Exam rules: Low battery notice.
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

### ARE-1349 Export and import

- **Parent / sub-features:** Exam rules: Low battery notice.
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
