# 24.179 Exam question numeric answer tolerance authoring depth (detailed entries)

Header: repo checked at commit 98d53cc. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1182+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1182 Tolerance model

- **Parent / sub-features:** Exam rules: Numeric tolerance.
- **What it does:** a numeric question accepts answers within a range set by the author.
- **Rules and edge cases:**
  1. Tolerance is absolute or percent, tested.
  2. The range shows in the editor, tested.
  3. The model versions with the question (ARE-378), tested.
  4. The editor outline (ARE-419) shows the tolerance, tested.
  5. Zero tolerance is allowed, tested.
- **Data:** Tolerance configs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tolerance model behavior (unit tests).
  - [ ] Tolerance model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1183 Unit handling

- **Parent / sub-features:** Exam rules: Numeric tolerance.
- **What it does:** the author sets whether units are required.
- **Rules and edge cases:**
  1. Units are optional by default, tested.
  2. Accepted unit text is a list, tested.
  3. Unit text is shown to the learner, tested.
  4. Digits in either set are read, tested.
  5. Unknown units are marked for manual review, tested.
- **Data:** Unit rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Unit handling behavior (unit tests).
  - [ ] Unit handling display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1184 Number formats

- **Parent / sub-features:** Exam rules: Numeric tolerance.
- **What it does:** learners type numbers in their own format.
- **Rules and edge cases:**
  1. Both digit sets are accepted, tested.
  2. Decimal marks follow the workspace setting, tested.
  3. Ambiguous input asks for a confirm, tested.
  4. Paste is cleaned, tested.
  5. The accepted forms are shown, tested.
- **Data:** Format rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Number formats behavior (unit tests).
  - [ ] Number formats display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1185 Tolerance preview

- **Parent / sub-features:** Exam rules: Numeric tolerance.
- **What it does:** authors preview how answers mark.
- **Rules and edge cases:**
  1. A test field shows marked or not, tested.
  2. The preview matches live marking, tested.
  3. No learner data is used, tested.
  4. Preview with accommodations is available (ARE-1081), tested.
  5. Previews are not stored, tested.
- **Data:** Preview state.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Tolerance preview behavior (unit tests).
  - [ ] Tolerance preview display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1186 Numeric accessibility

- **Parent / sub-features:** Exam rules: Numeric tolerance.
- **What it does:** the field works with every input method.
- **Rules and edge cases:**
  1. Labelled field, tested.
  2. Keyboard use is complete, tested.
  3. Accessible math alternatives apply (ARE-326), tested.
  4. Time extensions apply as in other types, tested.
  5. Direction follows the locale, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numeric accessibility behavior (unit tests).
  - [ ] Numeric accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1187 Numeric question import and export

- **Parent / sub-features:** Exam rules: Numeric tolerance.
- **What it does:** numeric questions travel through import and export.
- **Rules and edge cases:**
  1. Tolerance and units export with the question, tested.
  2. Import checks the tolerance, tested.
  3. Bad rows are listed, not dropped, tested.
  4. Round trip keeps values, tested.
  5. Exports hold no learner data, tested.
- **Data:** Format entries.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Numeric question import and export behavior (unit tests).
  - [ ] Numeric question import and export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
