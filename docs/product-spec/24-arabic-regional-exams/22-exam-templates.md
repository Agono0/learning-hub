# 24.22 Exam templates and blueprints (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-222+). Templates here are local product structures, not a marketplace; nothing is bought or sold. All regional presets remain `proposal`/`[unverified]` until sourced.

### ARE-222 Exam blueprint documents

- **Parent / sub-features:** ARE-127.
- **What it does:** a blueprint is the reusable structure of an exam: sections, question counts, marks and timing, without the questions.
- **Rules and edge cases:**
  1. Blueprints save from any exam and apply to a new one; applying never copies questions.
  2. Blueprint fields match the exam assembly fields (verified exam-sim interfaces).
  3. Blueprints carry provenance (ARE-186) and an author credit line (ARE-195) when shared.
  4. Editing a blueprint never changes exams built from it.
- **Data:** Blueprint rows. New migration, number assigned at implementation.
- **API and events:** Blueprint routes.
- **UI:** Blueprint editor; apply action.
- **Repo placement:** Exam authoring.
- **Dependencies:** ARE-127, ARE-186, ARE-195.
- **Acceptance:**
  - [ ] Applying a blueprint creates structure only, zero questions (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (sim interfaces verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Blueprint names render bidi-safe.

### ARE-223 Blueprint sharing between users

- **Parent / sub-features:** ARE-222.
- **What it does:** blueprints export and import like exams (ARE-189) but lighter: structure and rubrics only.
- **Rules and edge cases:**
  1. The export file states it contains no questions or keys.
  2. Imported blueprints land as drafts with provenance intact.
  3. Tracked blueprint shares follow ARE-191/192 link and update rules.
  4. Retraction follows ARE-194 with the same keep-or-delete choice.
- **Data:** Blueprint share rows.
- **API and events:** Share routes (existing).
- **UI:** Blueprint export and import.
- **Repo placement:** Exam authoring; share area.
- **Dependencies:** ARE-189, ARE-191, ARE-192, ARE-194, ARE-222.
- **Acceptance:**
  - [ ] A shared blueprint updates propagate per ARE-192 (handler test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (share modules verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-224 Section templates

- **Parent / sub-features:** ARE-222.
- **What it does:** common section shapes (timed MCQ block, essay block, oral block) save as templates with their default settings.
- **Rules and edge cases:**
  1. A section template stores type, timing, grading mode and instructions text.
  2. Applying one inserts a section the author then fills; nothing auto-generates questions.
  3. Templates are per account; sharing follows ARE-223.
  4. Deleting a template never affects sections created from it.
- **Data:** Section template rows.
- **API and events:** Template routes.
- **UI:** Section template picker.
- **Repo placement:** Exam authoring.
- **Dependencies:** ARE-222, ARE-223.
- **Acceptance:**
  - [ ] An inserted section is editable end to end (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Instruction text renders bidi-safe.

### ARE-225 Rubric templates

- **Parent / sub-features:** ARE-177.
- **What it does:** grading rubrics save as templates: criteria, levels and marks reusable across exams.
- **Rules and edge cases:**
  1. A rubric template applies to any exam using rubric grading (ARE-045 block).
  2. Applying copies the rubric; later template edits never propagate silently.
  3. Templates store their locale so Arabic rubrics keep their text direction metadata (ARB-003).
  4. The template list shows where each template is in use.
- **Data:** Rubric template rows.
- **API and events:** Template routes.
- **UI:** Rubric template list; apply action.
- **Repo placement:** Grading area; exam authoring.
- **Dependencies:** ARE-045, ARE-177, ARE-222, ARB-003.
- **Acceptance:**
  - [ ] The in-use list matches actual usage (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Criteria text keeps direction metadata.

### ARE-226 Regional preset packs

- **Parent / sub-features:** ARE-150.
- **What it does:** selecting a region offers a preset pack: blueprint plus school-year template plus subject list, all proposals the learner edits.
- **Rules and edge cases:**
  1. Every preset is marked `proposal`/`[unverified]` until a fetched source exists; the mark shows in the picker.
  2. Installing a preset creates copies; the learner edits or deletes any part.
  3. Presets never assert official exam-board facts; copy says they are starting points.
  4. Preset packs are versioned so updates offer a diff (ARE-192 mechanics).
- **Data:** Preset pack rows.
- **API and events:** Preset routes.
- **UI:** Preset picker with marks.
- **Repo placement:** Exam authoring; regional settings.
- **Dependencies:** ARE-150, ARE-151, ARE-153, ARE-222.
- **Acceptance:**
  - [ ] Every shipped preset renders its proposal mark (UI test).
- **Test plan:** UI; unit.
- **Sources:** No fetched regional sources; marked [unverified].
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preset names render natively with translations alongside.

### ARE-227 Blueprint validation

- **Parent / sub-features:** ARE-222.
- **What it does:** building an exam from a blueprint validates before publish: sections have enough questions, marks sum correctly, timing is consistent.
- **Rules and edge cases:**
  1. Validation errors name the section and the exact problem; publish blocks on errors only.
  2. Warnings (for example a section far heavier than others) never block.
  3. Validation re-runs on every edit; results show inline.
  4. The same checks run on manually built exams (ARE-188 shares the engine).
- **Data:** Validation results per exam.
- **API and events:** Exam routes.
- **UI:** Inline validation panel.
- **Repo placement:** Exam authoring.
- **Dependencies:** ARE-188, ARE-222.
- **Acceptance:**
  - [ ] Each rule has a fixture exam that triggers it (unit tests).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Messages are catalog entries.

### ARE-228 Template gallery, local only

- **Parent / sub-features:** ARE-222.
- **What it does:** the user browses their own blueprints, section templates and rubrics in one gallery with search and usage info.
- **Rules and edge cases:**
  1. The gallery lists local and imported templates only; there is no online catalog.
  2. Each row shows usage count and last-used date (CAL-024).
  3. Search covers names with the SRC-001 normalization for Arabic.
  4. Deleting from the gallery shows the in-use list first (ARE-225 rule).
- **Data:** Template rows (existing entries above).
- **API and events:** Template routes.
- **UI:** Gallery screen.
- **Repo placement:** Exam authoring.
- **Dependencies:** ARE-222, ARE-224, ARE-225, CAL-024, SRC-001.
- **Acceptance:**
  - [ ] Gallery counts match usage fixtures (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Search normalization is the Arabic-specific behavior.
