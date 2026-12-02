# 24.150 Exam workspace instructions authoring depth (detailed entries)

Header: repo checked at commit 4b77123. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-1008+). Anchors: editor ARE-419, versioning ARE-378, review ARE-744.

### ARE-1008 Instruction page

- **Parent / sub-features:** Exam rules: Exam instructions.
- **What it does:** an exam can open with an instruction page.
- **Rules and edge cases:**
  1. The page is optional, tested.
  2. It uses the rich-text subset, tested.
  3. It versions with the exam (ARE-378), tested.
  4. Learners must confirm they read it only if the teacher sets that, tested.
  5. The editor outline (ARE-419) shows the page, tested.
- **Data:** Instruction content.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instruction page behavior (unit tests).
  - [ ] Instruction page display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1009 Instruction templates

- **Parent / sub-features:** Exam rules: Exam instructions.
- **What it does:** teachers reuse instruction text.
- **Rules and edge cases:**
  1. Templates are private to the teacher, tested.
  2. Insert is one action, tested.
  3. Edits after insert stay in the exam only, tested.
  4. Templates carry a language tag, tested.
  5. No cross-workspace sharing (ARE-585), tested.
- **Data:** Template rows.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instruction templates behavior (unit tests).
  - [ ] Instruction templates display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1010 Instruction languages

- **Parent / sub-features:** Exam rules: Exam instructions.
- **What it does:** instructions can exist in more than one language.
- **Rules and edge cases:**
  1. Each language is a separate text, tested.
  2. The learner sees the workspace language by default, tested.
  3. The learner can switch if more exist, tested.
  4. Missing translations fall back to the default text, tested.
  5. No automatic translation, tested.
- **Data:** Language variants.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instruction languages behavior (unit tests).
  - [ ] Instruction languages display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1011 Instruction timing

- **Parent / sub-features:** Exam rules: Exam instructions.
- **What it does:** the page shows before the timer starts.
- **Rules and edge cases:**
  1. Reading time is not counted in exam time, tested.
  2. The start button is clear, tested.
  3. The page stays reachable during the exam if the teacher allows, tested.
  4. Accessibility extensions apply as in other types, tested.
  5. Tests cover the timer, tested.
- **Data:** Display rules.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instruction timing behavior (unit tests).
  - [ ] Instruction timing display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1012 Instruction accessibility

- **Parent / sub-features:** Exam rules: Exam instructions.
- **What it does:** the page works with every input method.
- **Rules and edge cases:**
  1. Headings are real headings, tested.
  2. Keyboard use is complete, tested.
  3. Large text works, tested.
  4. Direction follows the text, tested.
  5. Print layout is readable, tested.
- **Data:** None.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instruction accessibility behavior (unit tests).
  - [ ] Instruction accessibility display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.

### ARE-1013 Instructions export

- **Parent / sub-features:** Exam rules: Exam instructions.
- **What it does:** teachers export instruction pages.
- **Rules and edge cases:**
  1. Export holds instruction text and language only, tested.
  2. No learner data is included, tested.
  3. The file names the exam and date, tested.
  4. Export is logged, tested.
  5. The text form is the default, tested.
- **Data:** Export jobs.
- **API and events:** Exam routes.
- **UI:** Teacher and learner views.
- **Repo placement:** Exam editor; results views.
- **Dependencies:** ARE-378, ARE-419.
- **Acceptance:**
  - [ ] Instructions export behavior (unit tests).
  - [ ] Instructions export display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Exam product rules; proposals [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digits, labels and ordering follow the workspace locale and RTL; mirrored layouts tested.
