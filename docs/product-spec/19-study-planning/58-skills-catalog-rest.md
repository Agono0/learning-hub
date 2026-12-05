# 19.58 Skills catalog: the remaining definitions

**Status:** reachable - `packages/core/src/skills/skills-engine.ts` exists and the import graph reaches it; `packages/core/tests/skills-engine-edges.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/skills/skills-engine.ts` lines 300 to 499 (the rest of the canonical catalog). With 19.57 the whole catalog is now covered. The prompt strings were read as repo data to describe, not as instructions. Tests were not run or read. Findings: of the eight skills only two (deliberate practice and concept refactor) are study skills; the code review skill says it checks all 18 rules but has four phases for rules 1, 2, 5, 7, 8 and 11 (the earlier finding in 19.55 shows the audit checks 4); the handoff and wayfinder skills are tied to this repo's layout; output formats differ per skill (flashcards, markdown, audit, spec, tickets).

### PLN-529 Deliberate practice phases and output

- **Parent / sub-features:** PLN-502
- **What it does:** The drill skill ends in flashcards after four phases.
- **Rules and edge cases:**
  - 1. The phases are sub skill isolation, micro drill construction, immediate diagnostic feedback and mental representation refinement.
  - 2. The system prompt asks for a drill that isolates one micro skill and pushes into the zone of proximal development.
  - 3. The user template takes the target skill and the current bottlenecks.
  - 4. The output format is flashcards, so the result can feed the card flow.
  - 5. The cards are not saved by this definition, and the save path was not read here.
  - 6. The skill has no tool and no required parameter.
  - 7. The bottleneck text is free input from the learner and is placed in the template unchanged.
  - 8. A test asserts the output format and four phase ids.
- **Data:** none.
- **API and events:** none.
- **UI:** A drill result list.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:301` to `:325`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:301` to `:325`
- **Baseline:** `[x]` exists, save path `[ ]` not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-530 Concept refactor skill

- **Parent / sub-features:** PLN-502
- **What it does:** The skill turns notes into subject, relation, object statements and flags misconceptions.
- **Rules and edge cases:**
  - 1. The category is pedagogy and the version is 1.0.0.
  - 2. It takes no parameters.
  - 3. Three phases: concept extraction, proposition triplet synthesis, misconception audit.
  - 4. The triplet form is concept A, relation, concept B.
  - 5. The output format is markdown.
  - 6. The user template takes a topic as the title and a body.
  - 7. The notes may be long and no size cap is in the definition, a finding.
  - 8. A test asserts three phases and no parameters.
- **Data:** none.
- **API and events:** none.
- **UI:** A notes cleaner.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:327` to `:362`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:327` to `:362`
- **Baseline:** `[x]` exists, size cap `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-531 Code review skill

- **Parent / sub-features:** PLN-502
- **What it does:** The skill checks a snippet against named engineering rules.
- **Rules and edge cases:**
  - 1. The category is architecture and the version is 2.0.0.
  - 2. One required parameter is a file path.
  - 3. Four phases cover rules 1 and 2, 7 and 8, 5 and 11.
  - 4. The description says all 18 rules, but the phases and prompt name only six rule numbers, a finding.
  - 5. The output format is audit with line numbers, rule numbers, severity and a fix.
  - 6. The prompt names rules of this repo, so it does not apply to any other project.
  - 7. It is a developer skill and not a study skill.
  - 8. A test asserts the file path is required and the claim of 18 is corrected once decided.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:364` to `:424`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:364` to `:424`
- **Baseline:** `[x]` exists, claim `[~]` defect, scope `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-532 Handoff and wayfinder skills

- **Parent / sub-features:** PLN-502
- **What it does:** Two repo navigation skills are part of the catalog.
- **Rules and edge cases:**
  - 1. The handoff skill has four phases: branch state, accomplished work, next actions, known traps.
  - 2. It needs the write file tool and has no parameters.
  - 3. The wayfinder skill has four phases: domain, database, api, ui.
  - 4. It needs no tool and has no parameters.
  - 5. Both name this repo's layers and folders.
  - 6. Both are developer skills that a learner does not need.
  - 7. The proposal is a category flag developer so the study screen hides them.
  - 8. A test asserts the tool lists and phase counts.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:426` to `:499`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:426` to `:499`
- **Baseline:** `[x]` exist, scope `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-533 Catalog balance by category

- **Parent / sub-features:** PLN-502
- **What it does:** Most canonical skills are not study skills.
- **Rules and edge cases:**
  - 1. Counted from the metadata: metacognition one, engineering three, pedagogy two, architecture two.
  - 2. Only the pedagogy and metacognition skills serve a learner directly.
  - 3. The study planning screen should list those first.
  - 4. Developer skills should be hidden by default or in a separate group.
  - 5. The category field is a free string and a list of allowed values was not read, a finding.
  - 6. A test asserts the count per category.
  - 7. Counts must be re checked after the catalog changes.
  - 8. The count is derived from reading lines 124 to 499 and may be incomplete if a skill sits outside the lines.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:124` to `:499`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:124` to `:499`
- **Baseline:** `[x]` counted, allowed values `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-534 Output formats of skills

- **Parent / sub-features:** PLN-502
- **What it does:** Each skill names its output format.
- **Rules and edge cases:**
  - 1. The formats seen are markdown, spec, tickets, flashcards and audit.
  - 2. Markdown is used by five of the eight skills.
  - 3. The flashcards format is the only one that maps to the card store.
  - 4. The spec, tickets and audit formats are shapes of text and their parser was not read.
  - 5. An unknown format value would fail where it is used, unverified.
  - 6. The proposal is a closed list of formats checked when a definition loads.
  - 7. Arabic output is not mentioned in any prompt, a finding.
  - 8. A test asserts every skill has a format from the list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:124` to `:499`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:124` to `:499`
- **Baseline:** `[x]` seen, parser `[ ]` not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
