# 24.303 Exam late arrival entry rule depth (detailed entries)

Header: repo checked at commit 160a661. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1926+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1926 Rule model

- **Parent / sub-features:** Exam rules: Late arrival entry.
- **What it does:** the teacher decides whether late arrivals may start.
- **Rules and edge cases:**
  1. Choices are until a set minute, staff discretion or never, tested.
  2. The rule is plain text, tested.
  3. It shows in the rules summary, tested.
  4. It versions with the exam (ARE-378), tested.
  5. No reasons are stored, tested.
- **Data:** Rule rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Rule model behavior (unit tests).
  - [ ] Rule model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1927 Time

- **Parent / sub-features:** Exam rules: Late arrival entry.
- **What it does:** time rules for late starters are stated.
- **Rules and edge cases:**
  1. Time ends as set, or runs from the start, tested.
  2. Timer rules follow ARE-026, tested.
  3. Timezone rules apply (ARE-453), tested.
  4. Extra time still applies (ARE-320), tested.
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

### ARE-1928 Staff action

- **Parent / sub-features:** Exam rules: Late arrival entry.
- **What it does:** staff open the sitting for a late learner.
- **Rules and edge cases:**
  1. It is one logged action, tested.
  2. Substitutes act within scope (ARE-846), tested.
  3. Learners see the rule beforehand, tested.
  4. No automatic admission, tested.
  5. Tests cover each, tested.
- **Data:** Staff rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Staff action behavior (unit tests).
  - [ ] Staff action display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1929 Honesty

- **Parent / sub-features:** Exam rules: Late arrival entry.
- **What it does:** the product records the rule and does not judge.
- **Rules and edge cases:**
  1. Integrity rules apply (ARE-034), tested.
  2. Notes are plain text, tested.
  3. No verdict is shown, tested.
  4. Staff decide any follow-up, tested.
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

### ARE-1930 Accessibility

- **Parent / sub-features:** Exam rules: Late arrival entry.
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

### ARE-1931 Export and import

- **Parent / sub-features:** Exam rules: Late arrival entry.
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
