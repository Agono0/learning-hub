# 24.294 Exam live staff message depth (detailed entries)

Header: repo checked at commit e792099. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1872+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1872 Message model

- **Parent / sub-features:** Exam rules: Live staff message.
- **What it does:** staff can send a short message to all learners in a sitting.
- **Rules and edge cases:**
  1. Messages are plain text, tested.
  2. Messages show as a banner, tested.
  3. They never pause the timer, tested.
  4. Each message is logged for staff, tested.
  5. Wording is the staff member's, tested.
- **Data:** Message rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Message model behavior (unit tests).
  - [ ] Message model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1873 Audience

- **Parent / sub-features:** Exam rules: Live staff message.
- **What it does:** messages go to the sitting only.
- **Rules and edge cases:**
  1. No individual messages in this feature, tested.
  2. No cross-workspace sending (ARE-585), tested.
  3. Substitutes send within scope (ARE-846), tested.
  4. Access is logged, tested.
  5. Tests cover each, tested.
- **Data:** Audience rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Audience behavior (unit tests).
  - [ ] Audience display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1874 Display

- **Parent / sub-features:** Exam rules: Live staff message.
- **What it does:** messages are easy to read.
- **Rules and edge cases:**
  1. Banners stay until dismissed, tested.
  2. Dismissing is one action, tested.
  3. Screen readers hear it politely, tested.
  4. Large text works, tested.
  5. Direction follows the locale, tested.
- **Data:** Display rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Display behavior (unit tests).
  - [ ] Display display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1875 Late joiners

- **Parent / sub-features:** Exam rules: Live staff message.
- **What it does:** learners who join late see the active messages.
- **Rules and edge cases:**
  1. Only messages from the sitting show, tested.
  2. Order is oldest first, tested.
  3. Times are shown (ARE-453), tested.
  4. Autosave is unaffected (ARE-023), tested.
  5. Tests cover each, tested.
- **Data:** Late rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Late joiners behavior (unit tests).
  - [ ] Late joiners display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1876 Accessibility

- **Parent / sub-features:** Exam rules: Live staff message.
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

### ARE-1877 Export and import

- **Parent / sub-features:** Exam rules: Live staff message.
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
