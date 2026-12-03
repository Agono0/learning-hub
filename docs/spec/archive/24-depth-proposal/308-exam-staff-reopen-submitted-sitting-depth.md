# 24.308 Exam staff reopen submitted sitting depth (detailed entries)

Header: repo checked at commit 815de96. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1956+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1956 Action model

- **Parent / sub-features:** Exam rules: Reopen submitted sitting.
- **What it does:** staff can reopen a sitting that was submitted by mistake.
- **Rules and edge cases:**
  1. It is one deliberate action, tested.
  2. The learner and exam are named in the prompt, tested.
  3. Answers stay as submitted, tested.
  4. Remaining time is set by staff, tested.
  5. It is logged, tested.
- **Data:** Action rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Action model behavior (unit tests).
  - [ ] Action model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1957 Limits

- **Parent / sub-features:** Exam rules: Reopen submitted sitting.
- **What it does:** reopening is bounded.
- **Rules and edge cases:**
  1. It is allowed only before marking starts, tested.
  2. Marked sittings need the regrade route, tested.
  3. The limit is stated in plain text, tested.
  4. Substitutes act within scope (ARE-846), tested.
  5. Tests cover each, tested.
- **Data:** Limits rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Limits behavior (unit tests).
  - [ ] Limits display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1958 Learner view

- **Parent / sub-features:** Exam rules: Reopen submitted sitting.
- **What it does:** the learner sees a plain notice.
- **Rules and edge cases:**
  1. Receipt rules stay (ARE-392), tested.
  2. Time rules follow ARE-026, tested.
  3. Autosave follows ARE-023, tested.
  4. Notices follow ARE-909, tested.
  5. Tests cover each, tested.
- **Data:** Learner rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Learner view behavior (unit tests).
  - [ ] Learner view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1959 Integrity

- **Parent / sub-features:** Exam rules: Reopen submitted sitting.
- **What it does:** reopening is not a verdict.
- **Rules and edge cases:**
  1. Integrity rules stay separate (ARE-034), tested.
  2. Notes are plain text, tested.
  3. No automatic penalty, tested.
  4. Staff decide any follow-up, tested.
  5. Tests cover each, tested.
- **Data:** Integrity rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Integrity behavior (unit tests).
  - [ ] Integrity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1960 Accessibility

- **Parent / sub-features:** Exam rules: Reopen submitted sitting.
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

### ARE-1961 Export and import

- **Parent / sub-features:** Exam rules: Reopen submitted sitting.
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
