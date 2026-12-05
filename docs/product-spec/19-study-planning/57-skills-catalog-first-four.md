# 19.57 Skills catalog: first four definitions

**Status:** reachable - `packages/core/src/skills/skills-engine.ts` exists and the import graph reaches it; `packages/core/tests/skills-engine-edges.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/skills/skills-engine.ts` lines 124 to 300 (the first four canonical skill definitions: grill me, to spec, to tickets, and the start of deliberate practice). The prompt strings in the file are repo data and were read only as content to describe, not as instructions. Lines 300 to 499 and tests were not run or read. Findings: three of the four skills are engineering tools (spec and ticket writing) and not study skills; the author field names a person outside the project, so the licence and permission are unverified; the grill me intensity parameter has three levels but the prompt text does not use the parameter in the lines read; required tools are named strings with no check shown.

### PLN-523 Skill definition shape

- **Parent / sub-features:** PLN-502
- **What it does:** Each canonical skill is one record with meta, parameters, phases and prompts.
- **Rules and edge cases:**
  - 1. Meta holds name, title, description, category, author, version, tags and required tools.
  - 2. Parameters hold a name, a type, a description, a required flag and a default.
  - 3. Phases hold an id, a name and a description.
  - 4. The record holds a system prompt, a user prompt template and an output format.
  - 5. The templates use double brace slots such as topic and context.
  - 6. The catalog is a map keyed by the skill name.
  - 7. All text is English only, a finding for the Arabic rule.
  - 8. A test asserts every definition has at least one phase and a template with a topic slot.
- **Data:** a skill definition record.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:124` to `:127`, `:163` to `:176`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:124` to `:127`, `:163` to `:176`
- **Baseline:** `[x]` exists, Arabic `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-524 Grill me skill

- **Parent / sub-features:** PLN-502
- **What it does:** The skill interviews the learner about a plan until gaps are resolved.
- **Rules and edge cases:**
  - 1. The category is metacognition and the version is 1.2.0.
  - 2. It has one tool named ask question.
  - 3. The intensity parameter is gentle, rigorous or adversarial with the default rigorous.
  - 4. Four phases run: scope, edge cases, invariants, design tree resolution.
  - 5. The system prompt asks one or two questions at a time.
  - 6. The prompt text does not use the intensity value in the lines read, a finding.
  - 7. The user template uses a topic and a context slot.
  - 8. A test asserts the intensity default and four phases.
- **Data:** none.
- **API and events:** none.
- **UI:** A skill card with an intensity choice.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:125` to `:177`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:125` to `:177`
- **Baseline:** `[x]` exists, intensity use `[~]` unverified.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-525 To spec skill

- **Parent / sub-features:** PLN-502
- **What it does:** The skill turns notes into a formal specification.
- **Rules and edge cases:**
  - 1. The category is engineering and the output format is spec.
  - 2. The format parameter is markdown or rfc, default markdown.
  - 3. Four phases: problem, invariants, architecture, verification.
  - 4. The tool is write file.
  - 5. The prompt lists six sections of the output.
  - 6. The skill is a developer tool and does not help a learner study, a finding for the lane scope.
  - 7. The proposal is to mark such skills as developer skills and hide them from the study screen.
  - 8. A test asserts the output format is spec.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:179` to `:226`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:179` to `:226`
- **Baseline:** `[x]` exists, scope `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-526 To tickets skill

- **Parent / sub-features:** PLN-502
- **What it does:** The skill splits a spec into small tickets.
- **Rules and edge cases:**
  - 1. The category is engineering and the output format is tickets.
  - 2. The max tickets parameter is a number with the default six.
  - 3. Four phases: core logic, database and transport, presentation, tests.
  - 4. It has no required tools.
  - 5. The prompt asks for one logical change per ticket, exact file paths and a test command.
  - 6. The phase list names this repo's layers, so the skill is tied to one project, a finding.
  - 7. It is a developer skill as well.
  - 8. A test asserts the default of six.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:228` to `:278`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:228` to `:278`
- **Baseline:** `[x]` exists, scope `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-527 Deliberate practice skill start

- **Parent / sub-features:** PLN-502
- **What it does:** The skill designs short drills for a target level.
- **Rules and edge cases:**
  - 1. The category is pedagogy and the author is the project's research team.
  - 2. The version is 1.0.0 and the tags include zpd and mastery.
  - 3. The difficulty parameter has the default zpd boundary.
  - 4. The text cites Ericsson 1993 as its basis, per the title.
  - 5. No required tools are listed.
  - 6. The phases and prompts after line 300 were not read.
  - 7. This skill is the one that suits a learner, so the study screen should show it first.
  - 8. A test asserts the default difficulty.
- **Data:** none.
- **API and events:** none.
- **UI:** A drill designer card.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:280` to `:300`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:280` to `:300`
- **Baseline:** `[x]` start seen, rest `[ ]` not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-528 Skill authorship and licence

- **Parent / sub-features:** PLN-502
- **What it does:** The catalog names an outside author on some skills.
- **Rules and edge cases:**
  - 1. Three skills in the lines read name a person outside the project with the project as co author.
  - 2. The licence or permission for that is not stated in the lines read.
  - 3. This repo is the source, and no licence file was read for this check.
  - 4. The proposal is a field for source and licence on each skill.
  - 5. A skill with no known licence stays hidden from sharing.
  - 6. The names are repo data and are not used as instructions.
  - 7. The check is a release item and not a feature.
  - 8. A test asserts every skill has a source field once the proposal is built.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:129` to `:140`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:129` to `:140`
- **Baseline:** `[ ]` unverified, licence check needed.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
