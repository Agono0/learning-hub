# 24.284 Exam tab switch notice depth (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1812+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1812 Notice model

- **Parent / sub-features:** Exam rules: Tab switch notice.
- **What it does:** learners see a plain notice when they leave the exam tab.
- **Rules and edge cases:**
  1. The notice says what the rule is, tested.
  2. It never accuses, tested.
  3. It shows once per return, tested.
  4. Wording is plain, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Notice rows.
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

### ARE-1813 Staff view

- **Parent / sub-features:** Exam rules: Tab switch notice.
- **What it does:** staff see counts and times for the sitting.
- **Rules and edge cases:**
  1. Counts are not verdicts, tested.
  2. Learners see only their own, tested.
  3. Retention follows the rules, tested.
  4. No cross-workspace access (ARE-585), tested.
  5. Notes are plain text, tested.
- **Data:** Staff rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Staff view behavior (unit tests).
  - [ ] Staff view display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1814 Fairness

- **Parent / sub-features:** Exam rules: Tab switch notice.
- **What it does:** the teacher decides the response.
- **Rules and edge cases:**
  1. No automatic penalty, tested.
  2. Integrity rules apply (ARE-034), tested.
  3. Device limits are stated [unverified], tested.
  4. Accessibility tools are never counted, tested.
  5. Tests cover each, tested.
- **Data:** Fairness rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Fairness behavior (unit tests).
  - [ ] Fairness display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1815 Time and saving

- **Parent / sub-features:** Exam rules: Tab switch notice.
- **What it does:** leaving the tab changes nothing else.
- **Rules and edge cases:**
  1. Time keeps running (ARE-026), tested.
  2. Answers stay saved (ARE-023), tested.
  3. Return restores the same question (ARE-025), tested.
  4. Offline rules are stated, tested.
  5. Tests cover each, tested.
- **Data:** Time rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Time and saving behavior (unit tests).
  - [ ] Time and saving display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1816 Accessibility

- **Parent / sub-features:** Exam rules: Tab switch notice.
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

### ARE-1817 Export and import

- **Parent / sub-features:** Exam rules: Tab switch notice.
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
