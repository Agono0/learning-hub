# 21.45 Collaborative scenario corpus

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/collaborative/content.ts` (388 lines): lines 1 to 140 were read in full and the ids, domains, difficulty, question stem categories and peer names of the other four scenarios were read by search, not the full text. The engine (`collaborative-engine.ts`) was not read and tests were not run. Findings: the content is data for a simulated challenger, not a real peer; peer names carry titles such as Dr. for invented people; every stem list has a comprehension, connection and strategic stem; the content has no Arabic text; scientific claims were not checked, so each scenario needs an expert review before release.

### SOC-2527 Scenario corpus

- **Parent / sub-features:** SOC-307
- **What it does:** A fixed library of five discussion scenarios feeds the simulated discussion studio.
- **Rules and edge cases:**
  - 1. The five scenarios are synaptic tagging, edge consensus, climate geoengineering, a gene drive and quantum decoherence.
  - 2. Each has an id with the prefix collab, a title, a domain, a difficulty and a central dilemma.
  - 3. Two scenarios are intermediate and three are advanced.
  - 4. Content lives apart from the engine so data changes do not touch the algorithm.
  - 5. The list is a code constant, so a new scenario needs a release.
  - 6. Types are imported type-only from the engine.
  - 7. No scenario is tied to a deck, a course or a user.
  - 8. A test asserts five unique ids and that each has the parts below.
- **Data:** five scenarios in code.
- **API and events:** none.
- **UI:** A scenario picker with difficulty.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:1` to `:22`, `:96` to `:102` and the ids by search
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:1` to `:22`, `:96` to `:102` and the ids by search
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2528 Competing perspectives

- **Parent / sub-features:** SOC-307
- **What it does:** Each scenario sets two or more views, each with its weakness.
- **Rules and edge cases:**
  - 1. A perspective has an id, a label, an advocate role, a core premise, primary evidence and a vulnerability.
  - 2. The first scenario has two and the second has two, as read.
  - 3. The advocate is a role name and not a person.
  - 4. Evidence is a one line claim, with no source link, a finding.
  - 5. The vulnerability is the other side's best attack.
  - 6. Premise text holds inline math in dollar marks in one scenario, which needs a renderer check.
  - 7. Text is English only.
  - 8. A test asserts every perspective has all six parts and a non empty vulnerability.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:24` to `:47` and `:103` to `:126`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:24` to `:47` and `:103` to `:126`
- **Baseline:** `[x]` exists, sources `[ ]`, math display `[ ]`.
- **Arabic and RTL:** Content needs Arabic text; formulas keep left to right inside right to left text.

### SOC-2529 Synthesis invariants

- **Parent / sub-features:** SOC-307
- **What it does:** An invariant is a reconciling idea that both sides can hold.
- **Rules and edge cases:**
  - 1. An invariant has an id, a name and a reconciliation text.
  - 2. The first scenario lists two, tagging and capture and a sliding threshold.
  - 3. The second lists one, a dual path of quorum and merge types.
  - 4. The invariant is the target of the learners' joint answer.
  - 5. It is shown only after the joint answer, a proposal, as the file does not say.
  - 6. The reconciliation is the answer key and must not leak early.
  - 7. An invariant has no check list of required terms, a gap for grading.
  - 8. A test asserts at least one invariant per scenario.
- **Data:** none.
- **API and events:** none.
- **UI:** A reveal after the learners submit.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:48` to `:61` and `:127` to `:134`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:48` to `:61` and `:127` to `:134`
- **Baseline:** `[x]` exists, grading terms `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2530 Question stems from King

- **Parent / sub-features:** SOC-307
- **What it does:** Guided stems prompt questions of three kinds.
- **Rules and edge cases:**
  - 1. The kinds are comprehension, connection and strategic.
  - 2. Each scenario has one stem of each kind, five of each in total.
  - 3. A stem has an id, a category, the stem text and a purpose.
  - 4. Stems end with a gap marker made of three dots for the learner to fill.
  - 5. The connection stem points at the partner's concern.
  - 6. Stems are shown as starters, never as required text.
  - 7. The purpose line is for the author and need not show to learners.
  - 8. A test asserts three categories per scenario.
- **Data:** none.
- **API and events:** none.
- **UI:** A stem chip that inserts the starter.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:62` to `:81` and `:135` to `:155`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:62` to `:81` and `:135` to `:155`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Stems need Arabic text with the dots kept at the sentence end.

### SOC-2531 Simulated challenger profile

- **Parent / sub-features:** SOC-307
- **What it does:** One scripted challenger per scenario argues a fixed stance.
- **Rules and edge cases:**
  - 1. A profile has a name with a field title, a role of challenger, a stance, a style, an opening argument and counter arguments.
  - 2. The names are Elena Vance, Devon Patel, Tariq Al-Mansoor, Chidi Okafor and Liam Thorne.
  - 3. The people are invented and the titles are part of the persona, so the screen must say it is a simulated peer.
  - 4. Styles are named values such as rigorous mechanistic and formal safety oriented.
  - 5. The first scenario holds two counter arguments, read in full.
  - 6. The challenger is scripted data and not a live person or a model call, as far as this file shows.
  - 7. A challenger never appears in a rank, a friend list or a group member list.
  - 8. A test asserts every profile is flagged as simulated in the UI.
- **Data:** none.
- **API and events:** none.
- **UI:** A badge reading simulated peer.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:82` to `:94`, `:155` to `:168` and the names by search
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:82` to `:94`, `:155` to `:168` and the names by search
- **Baseline:** `[x]` data exists, simulated label `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### SOC-2532 Scenario review before release

- **Parent / sub-features:** SOC-307
- **What it does:** Each scenario needs a named expert reading before it is shown.
- **Rules and edge cases:**
  - 1. Claims on neuroscience, climate, gene drives and quantum devices were not checked in this spec.
  - 2. A scenario has a review status of draft, reviewed or withdrawn, a proposal.
  - 3. Only reviewed scenarios show in the picker.
  - 4. A reviewer name and date are stored with the status.
  - 5. A withdrawn scenario stays readable in past sessions.
  - 6. The review is a manual step and uses no paid service.
  - 7. The repo holds no review record today, a finding from the search of this file.
  - 8. A test asserts a draft scenario is hidden.
- **Data:** a review status per scenario, a proposal.
- **API and events:** none.
- **UI:** A hidden state in the picker.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:1` to `:22`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:1` to `:22`
- **Baseline:** `[ ]` proposal.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
