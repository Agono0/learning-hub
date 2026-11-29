# 20.50 Curriculum page: builder, generator and track list

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/app/curriculum/page.tsx` lines 420 to 620 (manual course builder form, AI generator form, track list, start of the course panel). Lines 620 onward and the component tests were not read or run. Findings: the manual builder has no length limits in the form markup, the builder button label uses an ellipsis character and English text only, the objective placeholder says starts with one Bloom verb but the select and the typed text can disagree, and the lesson completion checkbox sits in a label row with no separate keyboard hint.

### LMS-389 Manual builder form

- **Parent / sub-features:** LMS-023
- **What it does:** A course is built by hand from a title, a description, units and lessons.
- **Rules and edge cases:**
  - 1. The form has a description input marked optional.
  - 2. Each unit has a title input and a remove unit button.
  - 3. The last unit cannot be removed because the button is disabled at one unit.
  - 4. Each lesson has a title, an objective and a Bloom verb select.
  - 5. The last lesson of a unit cannot be removed.
  - 6. Add lesson adds a lesson with the verb explain, and add unit adds a unit with one such lesson.
  - 7. The create button is disabled until the builder is valid or while a create is running.
  - 8. A test asserts the minimum one unit and one lesson rule.
- **Data:** none.
- **API and events:** none.
- **UI:** A builder form.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:420` to `:515`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:420` to `:515`
- **Baseline:** `[x]` exists, limits `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-390 Objective and verb agreement

- **Parent / sub-features:** LMS-074
- **What it does:** The objective text and the verb select can disagree.
- **Rules and edge cases:**
  - 1. The objective placeholder says it starts with one Bloom verb.
  - 2. The verb is also chosen in a select, with the list of verbs from the page.
  - 3. The form keeps the two values separately, so they can differ, a finding.
  - 4. Whether the server checks the objective's first word was not read here.
  - 5. The proposal is to set the first word from the select and to show a warning on a mismatch.
  - 6. The same rule is used by the AI path, per the helper text.
  - 7. A lesson with an empty objective must keep the create button disabled, unverified.
  - 8. A test asserts a mismatch shows a warning once the proposal is built.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:441` to `:460`, `:497` to `:507`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:441` to `:460`, `:497` to `:507`
- **Baseline:** `[~]` fields exist, mismatch check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-391 Builder help text and next step

- **Parent / sub-features:** LMS-023
- **What it does:** The page explains backward design and where cards are added.
- **Rules and edge cases:**
  - 1. The help text says every lesson gets one measurable objective with a Bloom verb.
  - 2. It says it is the same rule as the AI path.
  - 3. It says retrieval cards are added per lesson later from the decks page.
  - 4. The text is in English only, a finding for the Arabic and RTL rule.
  - 5. A transport panel for the course generator feature is shown under the form, closed by default.
  - 6. The panel is given the title or the topic and the depth standard.
  - 7. The help text is plain and has no price or reward.
  - 8. A test asserts the panel is closed by default.
- **Data:** none.
- **API and events:** none.
- **UI:** A help line.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:517` to `:540`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:517` to `:540`
- **Baseline:** `[x]` exists, Arabic `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-392 AI generator form

- **Parent / sub-features:** LMS-023
- **What it does:** A course can be generated from a topic or an imported source.
- **Rules and edge cases:**
  - 1. The form has a topic input, a source select, a depth select and a generate button.
  - 2. Depth choices are light with two units, standard and deep.
  - 3. The source select lists imported sources by title.
  - 4. The button is disabled while generating or when both the topic and the source are empty.
  - 5. Both a topic and a source can be set together, and which wins was not read, a finding.
  - 6. The help text says AI must be configured in Settings and each lesson gets one measurable objective.
  - 7. A cloud AI call may leave the device, so the screen needs the data notice, a proposal.
  - 8. A test asserts the disabled rule.
- **Data:** none.
- **API and events:** a generate call through the course generator.
- **UI:** A generator form.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:542` to `:588`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:542` to `:588`
- **Baseline:** `[x]` exists, both inputs `[~]` unverified, notice `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-393 Track and course list

- **Parent / sub-features:** LMS-023
- **What it does:** The side list groups courses under tracks.
- **Rules and edge cases:**
  - 1. Each track shows an emoji and a title.
  - 2. Each course under it is a button that selects the course id.
  - 3. The selected course is highlighted.
  - 4. An empty tree shows a message that says no courses yet and to generate one.
  - 5. The empty message does not mention the manual builder, a finding.
  - 6. While the tree loads two skeleton blocks show.
  - 7. The skeleton blocks are hidden from assistive tools.
  - 8. A test asserts the empty message and the selection highlight.
- **Data:** none.
- **API and events:** none.
- **UI:** A track list.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:590` to `:618`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:590` to `:618`
- **Baseline:** `[x]` exists, message `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-394 Course panel start

- **Parent / sub-features:** LMS-023
- **What it does:** The selected course shows its title and its units with lesson checkboxes.
- **Rules and edge cases:**
  - 1. The title has a graduation icon.
  - 2. Each unit shows its title as a label.
  - 3. Each lesson is a label row with a checkbox.
  - 4. The checkbox is checked when the lesson has a completed time.
  - 5. Clicking the row toggles completion, and the rest of the handler was not read in this pass.
  - 6. Completion is a self report, so the screen must not show it as proof of mastery.
  - 7. The row has a hover colour for both themes.
  - 8. A test asserts the checked state follows the completed time.
- **Data:** none.
- **API and events:** none.
- **UI:** A lesson checklist.
- **Repo placement:** `apps/web/app/curriculum/page.tsx`:`:620` to `:628`
- **Dependencies:** LMS-023
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `apps/web/app/curriculum/page.tsx`:`:620` to `:628`
- **Baseline:** `[x]` start seen, handler `[ ]` not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
