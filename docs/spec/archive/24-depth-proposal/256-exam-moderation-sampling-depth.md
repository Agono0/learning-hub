# 24.256 Exam moderation sampling depth (detailed entries)

Header: repo checked at commit 2c87261. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1644+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1644 Sampling model

- **Parent / sub-features:** Exam rules: Moderation sampling.
- **What it does:** a lead teacher picks a sample of marked papers to check.
- **Rules and edge cases:**
  1. Sample size is a count or a percent, tested.
  2. Papers are chosen at random or by the lead, tested.
  3. The sample list is staff only, tested.
  4. Second marking uses it (ARE-363), tested.
  5. The method is stated in text, tested.
- **Data:** Sample rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sampling model behavior (unit tests).
  - [ ] Sampling model display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1645 Sampling and anonymity

- **Parent / sub-features:** Exam rules: Moderation sampling.
- **What it does:** samples can be checked anonymously (ARE-361).
- **Rules and edge cases:**
  1. Markers see numbers, not names, tested.
  2. Names return at release, tested.
  3. The rule shows in text, tested.
  4. Changes are logged, tested.
  5. No ranking of markers, tested.
- **Data:** Anonymity rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sampling and anonymity behavior (unit tests).
  - [ ] Sampling and anonymity display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1646 Sampling outcomes

- **Parent / sub-features:** Exam rules: Moderation sampling.
- **What it does:** differences are listed, not auto-fixed.
- **Rules and edge cases:**
  1. The lead decides, tested.
  2. Marks change only by a deliberate action, tested.
  3. Changed marks are logged, tested.
  4. Affected learners are listed, tested.
  5. Notices follow ARE-909, tested.
- **Data:** Outcome rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sampling outcomes behavior (unit tests).
  - [ ] Sampling outcomes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1647 Sampling and substitutes

- **Parent / sub-features:** Exam rules: Moderation sampling.
- **What it does:** substitutes join within scope (ARE-846).
- **Rules and edge cases:**
  1. Scope is shown, tested.
  2. Changes are logged, tested.
  3. No access beyond the scope, tested.
  4. The log is readable as a table, tested.
  5. Handover keeps the sample, tested.
- **Data:** Scope rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Sampling and substitutes behavior (unit tests).
  - [ ] Sampling and substitutes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1648 Accessibility

- **Parent / sub-features:** Exam rules: Moderation sampling.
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

### ARE-1649 Export and import

- **Parent / sub-features:** Exam rules: Moderation sampling.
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
