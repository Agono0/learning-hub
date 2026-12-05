# 24.163 Exam results completion certificate depth (detailed entries)

Header: repo checked at commit b0b8e40. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1086+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1086 Certificate option

- **Parent / sub-features:** Exam rules: Completion certificate.
- **What it does:** a teacher can offer a completion certificate for an exam.
- **Rules and edge cases:**
  1. The option is off by default, tested.
  2. The certificate states completion, not a score unless the teacher chooses, tested.
  3. The template is fixed per workspace, tested.
  4. Names come from the workspace record, tested.
  5. Certificates are never auto-issued without the teacher's rule, tested.
- **Data:** Certificate config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Certificate option behavior (unit tests).
  - [ ] Certificate option display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1087 Certificate rules

- **Parent / sub-features:** Exam rules: Completion certificate.
- **What it does:** issue rules are simple and shown.
- **Rules and edge cases:**
  1. Rules are submit, pass mark or teacher choice, tested.
  2. The rule shows before the attempt, tested.
  3. Late and absent learners follow the rule, tested.
  4. Changes never revoke issued certificates without a teacher action, tested.
  5. Issue is logged, tested.
- **Data:** Rule config.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Certificate rules behavior (unit tests).
  - [ ] Certificate rules display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1088 Certificate content

- **Parent / sub-features:** Exam rules: Completion certificate.
- **What it does:** the page is plain and printable.
- **Rules and edge cases:**
  1. Name, exam, date and workspace, tested.
  2. Dates use the workspace calendar setting, tested.
  3. Digits follow the numeral setting, tested.
  4. No ranking text, tested.
  5. A document id is shown for checking by the teacher, tested.
- **Data:** Template fields.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Certificate content behavior (unit tests).
  - [ ] Certificate content display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1089 Certificate sharing

- **Parent / sub-features:** Exam rules: Completion certificate.
- **What it does:** the learner can download or share the certificate.
- **Rules and edge cases:**
  1. Download is one action, tested.
  2. Sharing names the person where allowed, tested.
  3. The learner can stop sharing, tested.
  4. Shares expire after a set time, tested.
  5. No public listing, tested.
- **Data:** Share records.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Certificate sharing behavior (unit tests).
  - [ ] Certificate sharing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1090 Certificate accessibility

- **Parent / sub-features:** Exam rules: Completion certificate.
- **What it does:** the page works with every input method.
- **Rules and edge cases:**
  1. Real text, not an image only, tested.
  2. Keyboard use is complete, tested.
  3. Print layout is readable, tested.
  4. Direction follows the locale, tested.
  5. A text version is available, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Certificate accessibility behavior (unit tests).
  - [ ] Certificate accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1091 Certificate export

- **Parent / sub-features:** Exam rules: Completion certificate.
- **What it does:** teachers export the issued certificate list.
- **Rules and edge cases:**
  1. Export holds names, exam and date only, tested.
  2. No scores are included unless chosen, tested.
  3. The file names the workspace and date, tested.
  4. Export is logged, tested.
  5. The table form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Certificate export behavior (unit tests).
  - [ ] Certificate export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
