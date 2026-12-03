# 24.285 Exam low bandwidth mode depth (detailed entries)

Header: repo checked at commit 85ed296. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1818+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1818 Mode model

- **Parent / sub-features:** Exam rules: Low bandwidth mode.
- **What it does:** the exam can load in a lighter form on slow connections.
- **Rules and edge cases:**
  1. Images load on tap, tested.
  2. Audio loads on tap, tested.
  3. The text always loads first, tested.
  4. The mode is offered, not forced, tested.
  5. It versions with the exam (ARE-378), tested.
- **Data:** Mode rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Mode model behavior (unit tests).
  - [ ] Mode model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1819 Alternatives

- **Parent / sub-features:** Exam rules: Low bandwidth mode.
- **What it does:** every image has a text alternative (ARE-326).
- **Rules and edge cases:**
  1. Alternatives show before the image loads, tested.
  2. Sizes are shown in plain units, tested.
  3. Language tags are set (ARE-480), tested.
  4. Large text works, tested.
  5. Tests cover each, tested.
- **Data:** Alternatives rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Alternatives behavior (unit tests).
  - [ ] Alternatives display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1820 Saving

- **Parent / sub-features:** Exam rules: Low bandwidth mode.
- **What it does:** answers keep saving on a weak link.
- **Rules and edge cases:**
  1. Autosave rules apply (ARE-023), tested.
  2. The banner rules apply, tested.
  3. Retries are quiet, tested.
  4. Order of answers is kept, tested.
  5. Tests cover each, tested.
- **Data:** Saving rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Saving behavior (unit tests).
  - [ ] Saving display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1821 Fairness

- **Parent / sub-features:** Exam rules: Low bandwidth mode.
- **What it does:** time rules do not change with the mode.
- **Rules and edge cases:**
  1. Time rules follow ARE-026, tested.
  2. Teachers decide any pause rule (ARE-718), tested.
  3. The mode never changes marks, tested.
  4. Staff see no difference in results, tested.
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

### ARE-1822 Accessibility

- **Parent / sub-features:** Exam rules: Low bandwidth mode.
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

### ARE-1823 Export and import

- **Parent / sub-features:** Exam rules: Low bandwidth mode.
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
