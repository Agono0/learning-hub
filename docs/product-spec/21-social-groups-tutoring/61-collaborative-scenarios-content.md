# 21.61 Collaborative scenarios content

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/collaborative/content.ts` lines 140 to 388 (end of the second scenario, the climate, gene drive and quantum scenarios). Lines 1 to 139 are covered in 21.45. Tests were not run and the engine was not read in this entry. Findings: perspective evidence has no source links; peers have realistic names and titles that need a simulated label; the design leans toward the middle path; many figures are unsourced and marked [unverified].

### SOC-2626 Scenario: climate geoengineering

- **Parent / sub-features:** SOC-307
- **What it does:** The climate geoengineering scenario is one of five fixed dilemmas for the collaborative studio.
- **Rules and edge cases:**
  - 1. The scenario id is collab-climate-geoengineering, the domain is earth and climate science and the difficulty is intermediate.
  - 2. It holds two competing perspectives: aerosol injection and direct air capture.
  - 3. The one invariant is a staged peak shaving bridge that uses a small aerosol shield only as a temporary measure while capture scales.
  - 4. Three guided stems are tagged comprehension, connection and strategic, and ask about monsoon change, termination shock and a down ramp trigger.
  - 5. The simulated peer is a named atmospheric physicist with a precautionary equity style who wants solar radiation management banned.
  - 6. Facts such as the 0.5 degree Pinatubo cooling, the two hemisphere profile and the ice sheet timing are authored text and are marked [unverified] in this lane.
  - 7. Each perspective has an advocate, core premise, primary evidence and vulnerability, and the evidence line is not linked to a source, a finding.
  - 8. A test asserts two perspectives, one invariant, three stems and one peer per scenario.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:169` to `:241`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:169` to `:241`
- **Baseline:** `[x]` exists, sources `[ ]`.
- **Arabic and RTL:** Scenarios are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2627 Scenario: gene drive

- **Parent / sub-features:** SOC-307
- **What it does:** The gene drive scenario is one of five fixed dilemmas for the collaborative studio.
- **Rules and edge cases:**
  - 1. The scenario id is collab-crispr-gene-drive, the domain is bioethics and population genetics and the difficulty is intermediate.
  - 2. It holds two competing perspectives: a CRISPR homing gene drive and Wolbachia or sterile male release.
  - 3. The one invariant is a daisy chain self limiting drive that uses split parts so the drive dies out.
  - 4. Three guided stems ask about resistance alleles, sovereign consent and balancing speed with containment.
  - 5. The simulated peer is a named epidemiologist and bioethicist with a sovereignty style who opposes standard drives.
  - 6. Facts such as the 600,000 malaria deaths, the 77 percent dengue drop and the ten generation fade are authored text and are marked [unverified] in this lane.
  - 7. Each perspective has an advocate, core premise, primary evidence and vulnerability, and the evidence line is not linked to a source, a finding.
  - 8. A test asserts two perspectives, one invariant, three stems and one peer per scenario.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:242` to `:314`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:242` to `:314`
- **Baseline:** `[x]` exists, balance review `[ ]`.
- **Arabic and RTL:** Scenarios are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2628 Scenario: quantum hardware

- **Parent / sub-features:** SOC-307
- **What it does:** The quantum hardware scenario is one of five fixed dilemmas for the collaborative studio.
- **Rules and edge cases:**
  - 1. The scenario id is collab-quantum-decoherence, the domain is quantum information science and the difficulty is advanced.
  - 2. It holds two competing perspectives: Majorana topological qubits and transmon surface codes.
  - 3. The one invariant is a mixed stack where protected data qubits feed a surface code to cut the overhead.
  - 4. Three guided stems ask about non local storage, the cooling budget at ten millikelvin and a fidelity threshold.
  - 5. The simulated peer is a named qubit architect with an empirical engineering style who calls topological work a distraction.
  - 6. Facts such as the thousand qubit overhead, the named processors and the retracted conductance peaks are authored text and are marked [unverified] in this lane.
  - 7. Each perspective has an advocate, core premise, primary evidence and vulnerability, and the evidence line is not linked to a source, a finding.
  - 8. A test asserts two perspectives, one invariant, three stems and one peer per scenario.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:315` to `:388`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:315` to `:388`
- **Baseline:** `[x]` exists, sources `[ ]`.
- **Arabic and RTL:** Scenarios are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2629 Simulated peers are fictional personas

- **Parent / sub-features:** SOC-307
- **What it does:** The named challenger in each scenario is a made up character and must read that way.
- **Rules and edge cases:**
  - 1. Each scenario has a peer with a name, a title, a role of challenger, a stance, an epistemic style, an opening argument and two counter arguments.
  - 2. The names carry titles such as Dr and a field, which can look like real experts, a finding.
  - 3. The screen must label the peer as simulated every time its text shows, a proposal.
  - 4. The peer text must not be quoted as the view of a real person or group.
  - 5. The peer styles are formal safety, precautionary equity, bioethical sovereignty and empirical engineering.
  - 6. The peer opens with a strong stance, so a learner is asked to disagree, which is the design goal.
  - 7. The stance text is data and the app does not run it.
  - 8. A test asserts every shown peer line has the simulated label.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:150` to `:168`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:150` to `:168`
- **Baseline:** `[x]` content exists, label `[ ]`.
- **Arabic and RTL:** Scenarios are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2630 Contested topic handling in scenarios

- **Parent / sub-features:** SOC-307
- **What it does:** The climate and gene drive scenarios hold contested public topics and need a neutral frame.
- **Rules and edge cases:**
  - 1. Each side is shown with its best evidence and its vulnerability so no side is a strawman.
  - 2. The peer opens against the middle path, and the invariant is a middle path, so the design leans toward a compromise, a finding.
  - 3. The app must not tell a learner which side to hold.
  - 4. No score ranks a learner on which side they chose.
  - 5. Policy and safety claims are authored and carry no source links, which blocks a learner from checking them, a finding.
  - 6. A source field per perspective is a proposal.
  - 7. The text carries no money figure for any person; cost figures in perspectives stay as authored claims.
  - 8. A test asserts a neutral banner and that no score field depends on the chosen side.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/collaborative/content.ts`:`:169` to `:314`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/collaborative/content.ts`:`:169` to `:314`
- **Baseline:** `[x]` content exists, neutral frame `[ ]`, sources `[ ]`.
- **Arabic and RTL:** Scenarios are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.
