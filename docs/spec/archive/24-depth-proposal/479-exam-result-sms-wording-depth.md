# 24.479 Exam result sms wording depth (detailed entries)

Header: repo checked at commit 367dfdf. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-3036+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-3036 Result model

- **Parent / sub-features:** Exam rules: Result sms wording.
- **What it does:** a very short text can tell a learner that a result is ready.
- **Rules and edge cases:**
  1. It is optional per exam, tested.
  2. Wording is plain, tested.
  3. It versions with the exam (ARE-378), tested.
  4. Release follows ARE-909, tested.
  5. Scale display follows ARE-1015, tested.
- **Data:** Result rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Result model behavior (unit tests).
  - [ ] Result model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-3037 Content

- **Parent / sub-features:** Exam rules: Result sms wording.
- **What it does:** the text carries no marks.
- **Rules and edge cases:**
  1. It names the exam only, tested.
  2. It links to the result page, tested.
  3. It never includes a mark or grade, tested.
  4. Length is short, tested.
  5. Tests cover each, tested.
- **Data:** Content rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Content behavior (unit tests).
  - [ ] Content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-3038 Privacy

- **Parent / sub-features:** Exam rules: Result sms wording.
- **What it does:** results are private to the learner and staff.
- **Rules and edge cases:**
  1. No other learner appears, tested.
  2. No cross-workspace use (ARE-585), tested.
  3. Access is logged, tested.
  4. Retention follows the rules, tested.
  5. Tests cover each, tested.
- **Data:** Privacy rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Privacy behavior (unit tests).
  - [ ] Privacy display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-3039 Language

- **Parent / sub-features:** Exam rules: Result sms wording.
- **What it does:** text follows the learner's language.
- **Rules and edge cases:**
  1. Language tags are set (ARE-480), tested.
  2. Direction follows the locale, tested.
  3. Fonts follow ARE-068, tested.
  4. Digits follow the numeral setting, tested.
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

### ARE-3040 Accessibility

- **Parent / sub-features:** Exam rules: Result sms wording.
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

### ARE-3041 Export and import

- **Parent / sub-features:** Exam rules: Result sms wording.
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
