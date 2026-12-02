# 24.217 Exam completion screen content depth (detailed entries)

Header: repo checked at commit 65d4bb8. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1410+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1410 Screen content

- **Parent / sub-features:** Exam rules: Completion screen.
- **What it does:** after submit the learner sees a calm completion screen.
- **Rules and edge cases:**
  1. Content is submitted time and a receipt, tested.
  2. Wording is plain, tested.
  3. No marks show unless released, tested.
  4. The receipt is the post-submit receipt (ARE-392), tested.
  5. Time zone follows the workspace, tested.
- **Data:** Screen fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Screen content behavior (unit tests).
  - [ ] Screen content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1411 Screen next steps

- **Parent / sub-features:** Exam rules: Completion screen.
- **What it does:** the screen says what happens next.
- **Rules and edge cases:**
  1. Release timing shows if the teacher set it (ARE-909), tested.
  2. Review availability shows (ARE-744), tested.
  3. Text is the teacher's own or the default, tested.
  4. Text localizes, tested.
  5. Direction follows the locale, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Screen next steps behavior (unit tests).
  - [ ] Screen next steps display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1412 Screen offline

- **Parent / sub-features:** Exam rules: Completion screen.
- **What it does:** offline submits say they are waiting to sync.
- **Rules and edge cases:**
  1. Waiting is text, tested.
  2. Sync follows when online, tested.
  3. Events are logged, tested.
  4. No answer is lost, tested.
  5. Conflicts ask first, tested.
- **Data:** Sync rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Screen offline behavior (unit tests).
  - [ ] Screen offline display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1413 Screen practice

- **Parent / sub-features:** Exam rules: Completion screen.
- **What it does:** practice exams word it differently (ARE-765).
- **Rules and edge cases:**
  1. Practice wording says practice, tested.
  2. Marks may show at once, tested.
  3. Labels stay distinct from official exams, tested.
  4. Wording is plain, tested.
  5. Direction follows the locale, tested.
- **Data:** Wording rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Screen practice behavior (unit tests).
  - [ ] Screen practice display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1414 Accessibility

- **Parent / sub-features:** Exam rules: Completion screen.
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

### ARE-1415 Export and import

- **Parent / sub-features:** Exam rules: Completion screen.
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
