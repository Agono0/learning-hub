# 19.55 Skills engine

**Status:** reachable - `packages/core/src/skills/skills-engine.ts` exists and the import graph reaches it; `packages/core/tests/skills-engine-edges.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/skills/skills-engine.ts` (911 lines): the schemas at lines 1 to 123 and the functions at lines 500 to 911 were read; the canonical skills catalog at lines 124 to 499 was not read beyond the header comment. Tests were not run and no caller was read. Findings: the run is a canned simulation, not an analysis; scores are fixed numbers except one; an unknown skill name silently runs grill-me; the audit checks 4 rules but its text says all 18; the interpolator builds a regular expression from a key without escaping; render and parse do not round trip. This engine reads as a developer workflow tool, so each entry says what a learner-facing use would need, and the owner should decide whether it belongs in the product.

### PLN-510 Skill definition schema

- **Parent / sub-features:** PLN-502
- **What it does:** A skill has metadata, parameters, prompts, phases and an output format.
- **Rules and edge cases:**
  - 1. Metadata holds a name of lowercase letters, digits and hyphens, a title, a description, a category, an author, a version, tags and required tools.
  - 2. Categories are engineering, pedagogy, metacognition, review and architecture.
  - 3. Output formats are markdown, json, tickets, spec, flashcards and audit.
  - 4. A parameter has a name, a type of string, number, boolean or array, a description and a required flag that defaults to true.
  - 5. A phase has an id, a name and a description.
  - 6. Author defaults to Learning HUB Engineering and version to 1.0.0.
  - 7. Required tools are names only, and nothing here checks that they exist.
  - 8. A test asserts a name with a capital letter is refused.
- **Data:** skill definitions in code.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:24` to `:79`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:24` to `:79`
- **Baseline:** `[x]` exists. Learner relevance `[ ]` to decide.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-511 Result shape and scores

- **Parent / sub-features:** PLN-502
- **What it does:** A run returns text, two scores and optional artifacts.
- **Rules and edge cases:**
  - 1. The result holds the skill name, a timestamp, the raw output, a clarity index and a rigor score, both 0 to 100.
  - 2. It holds resolved ambiguities and surfaced assumptions as text lists.
  - 3. It may hold tickets, rule violations and generated cards.
  - 4. It may suggest a next skill.
  - 5. The timestamp comes from the clock inside the function, so the result is not pure, a finding.
  - 6. Tickets hold an id, title, priority P0 to P2, category, description, files, acceptance list and a test recipe.
  - 7. The scores are not described as a grade of the learner.
  - 8. A test asserts the shape for each skill.
- **Data:** a result object.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:81` to `:122`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:81` to `:122`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-512 Skill file parse

- **Parent / sub-features:** PLN-502
- **What it does:** A SKILL.md text with a frontmatter block becomes a skill definition.
- **Rules and edge cases:**
  - 1. The text must start with three hyphens or the parse throws.
  - 2. The text is split on every three hyphens, so a hyphen run inside a value splits early, a finding, though the body join restores later parts.
  - 3. Fewer than three parts throws an incomplete frontmatter error.
  - 4. Each line is split at the first colon, and true, false, numbers and bracket lists are converted.
  - 5. Missing fields take the defaults custom-skill, Custom Skill, an empty description, engineering and Custom.
  - 6. The parse fills no parameters or phases, and sets the prompt to the body and the template to a single input slot.
  - 7. An invalid category or name throws from the schema, with the schema's own message.
  - 8. A test asserts a title with a colon inside, and a list value with quotes.
- **Data:** none.
- **API and events:** none.
- **UI:** An import skill action, a proposal.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:504` to `:566`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:504` to `:566`
- **Baseline:** `[x]` exists, separators `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-513 Skill file render

- **Parent / sub-features:** PLN-502
- **What it does:** A skill definition is written back to the file format.
- **Rules and edge cases:**
  - 1. The output has a frontmatter block, a title heading, the prompt and a fenced prompt template.
  - 2. Tags and tools are written as quoted lists.
  - 3. Only the description escapes a single quote, by doubling it.
  - 4. A title or author with a single quote breaks the quoting, a finding.
  - 5. The parser does not undo doubled quotes, so a description with a quote changes on a round trip, a finding.
  - 6. Parameters, phases and output format are not written, so a round trip loses them.
  - 7. The template block is not read back by the parser.
  - 8. A test asserts parse of render keeps the name, tags and prompt, and records what else is lost.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:568` to `:598`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:568` to `:598`
- **Baseline:** `[x]` exists, round trip `[ ]` defects.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-514 Rule audit of code

- **Parent / sub-features:** PLN-502
- **What it does:** A local check flags four rule breaches in pasted code.
- **Rules and edge cases:**
  - 1. The audit reads lines of code and a file path with no network.
  - 2. Rule 1 flags a raw fetch call in UI paths, unless the line has the api helper names or two slashes, so a URL line can hide a breach, a finding.
  - 3. Rule 2 flags a static node or sqlite import in handler paths.
  - 4. Rule 7 flags a card update that sets stability or difficulty outside the review service path.
  - 5. Rule 11 flags the unsafe inner HTML prop in any path.
  - 6. Each violation holds a rule id, name, severity, line, message and remedy.
  - 7. The check is a line match, so multi line code can slip past, a finding.
  - 8. A test asserts one case per rule and the URL line gap.
- **Data:** none.
- **API and events:** the audit input schema takes code and an optional file path.
- **UI:** A paste box with a list of findings.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:600` to `:694`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:600` to `:694`
- **Baseline:** `[x]` four rules exist, other fourteen `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-515 Audit claims versus checks

- **Parent / sub-features:** PLN-502
- **What it does:** The review skill says it checked all 18 rules but checks four.
- **Rules and edge cases:**
  - 1. The report text says zero violations means code obeys all 18 hard constraints.
  - 2. Only rules 1, 2, 7 and 11 are tested in the code.
  - 3. The result also says it audited against all 18 rules.
  - 4. With no violation the rigor score is 100, otherwise 65.
  - 5. The message overstates the check, a finding to correct by text or by adding rules.
  - 6. The rule names come from a file named in the code, which was not read.
  - 7. The review is no proof of safety and the screen must not say so.
  - 8. A test asserts the success text names the number of rules actually checked.
- **Data:** none.
- **API and events:** none.
- **UI:** A report heading that names the rules checked.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:856` to `:882`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:856` to `:882`
- **Baseline:** `[~]` text overstates, fix `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-516 Prompt interpolation

- **Parent / sub-features:** PLN-502
- **What it does:** Template slots are filled from a variables map.
- **Rules and edge cases:**
  - 1. A slot is two braces around a key with optional spaces.
  - 2. Each key in the map is turned into a pattern without escaping, so a key with pattern characters can change the match, a finding.
  - 3. A string value is inserted as is and other values are written as indented JSON.
  - 4. A replacement text with a dollar sign pair can be read as a special pattern, a finding.
  - 5. A slot with no key in the map stays in the text.
  - 6. The function is pure.
  - 7. Keys come from code and the input parameters, and user text must never be a key.
  - 8. A test asserts a key with a dot and a value holding a dollar sign and an ampersand.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:698` to `:714`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:698` to `:714`
- **Baseline:** `[x]` exists, escaping `[ ]` defects.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### PLN-517 Skill run simulation

- **Parent / sub-features:** PLN-502
- **What it does:** A run returns a canned report per skill and not a model answer.
- **Rules and edge cases:**
  - 1. An unknown skill name runs the grill-me skill with no notice, a finding.
  - 2. The grill-me report sets clarity from 60 plus five for every 50 characters of context, capped at 95, and fixes rigor at 88.
  - 3. The spec, tickets and practice skills return fixed text, scores and artifacts built from the topic.
  - 4. The ticket skill builds three tickets with file paths from a slug of the topic, and a topic with no letters makes an empty slug.
  - 5. The practice skill makes two cards with a fixed back text.
  - 6. Other skills return one line naming the skill and topic.
  - 7. The text states assumptions that nothing in the input supports, such as offline storage, so a screen must label the output as a sample, a finding.
  - 8. A test asserts the clarity cap at 95 and the unknown skill fall back.
- **Data:** none.
- **API and events:** route input schemas for run, audit and catalog query at lines 905 to 911.
- **UI:** A run panel with a sample label.
- **Repo placement:** `packages/core/src/skills/skills-engine.ts`:`:716` to `:911`
- **Dependencies:** PLN-502
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/skills/skills-engine.ts`:`:716` to `:911`
- **Baseline:** `[x]` simulation exists, honest labelling `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
