# 21.62 Peer instruction suites and metrics

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/peer-instruction/content.ts` lines 16 to 640 (five suites; stems, options and peers read in part through line search and key lines) and `packages/core/src/peer-instruction/conceptest-engine.ts` lines 180 to 345 (metrics). The studio screen is covered in 18.73 and the room part in 21.03. Tests were not run. Findings: the correct option sits in the same slot in every suite; the class vote splits are fixed authored numbers; the class percent defaults follow one person; the convergence ratio is a fixed constant; the negative gain uses another divisor; many facts are unsourced and marked [unverified].

### SOC-2631 ConcepTest corpus shape

- **Parent / sub-features:** SOC-307
- **What it does:** A fixed list holds five ConcepTest suites that follow one schema.
- **Rules and edge cases:**
  - 1. The list holds five suites: thermal expansion, circuits, floating ice, natural selection and the liquidity trap.
  - 2. Each suite has a title, domain, premise, canonical invariant, instructor explanation, a question one with options, a vote split, two simulated peers, a transfer question with options, a structure map, a surface difference and seed cards.
  - 3. Each suite has three seed cards, one each of the depths concept test, peer dissonance and isomorphic transfer.
  - 4. In all five suites the correct question one option is opt-b and the correct transfer option is opt-q2-a, a finding.
  - 5. In all five the most common wrong vote is the first option at 44 to 52 percent and the correct one gets 35 to 38 percent.
  - 6. The peer names are first names with a role in brackets and are fictional.
  - 7. Peers must be shown as simulated every time, a proposal.
  - 8. A test asserts the five ids and the shuffle of options before display, a proposal.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/peer-instruction/content.ts`:`:16` to `:640`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/peer-instruction/content.ts`:`:16` to `:640`
- **Baseline:** `[x]` exists, shuffle `[ ]`.
- **Arabic and RTL:** Questions are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2632 ConcepTest suite: thermal expansion

- **Parent / sub-features:** SOC-307
- **What it does:** The thermal expansion suite is one of five fixed ConcepTest suites.
- **Rules and edge cases:**
  - 1. The suite id is ct-thermal-expansion-plate and the domain is classical mechanics and thermodynamics.
  - 2. Question one asks: what happens to the diameter of a hole in a brass plate that is heated.
  - 3. The stated class vote split is 52 percent first option, 38 percent correct and 10 percent third, and these are fixed authored numbers and not data from any class, a finding.
  - 4. The correct Q1 option is opt-b, the same slot as in every other suite, so the position can be learned, a finding.
  - 5. Two simulated peers argue opposing models: Alex who says the hole shrinks and Taylor who says it zooms.
  - 6. The transfer question moves the same idea to a new setting: a heated thermometer capillary
  - 7. Facts such as the 150 degree figure and the isotropic claim are authored text and are marked [unverified] in this lane.
  - 8. A test asserts one correct option per question, two peers, the vote sum and three seed cards.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/peer-instruction/content.ts`:`:20` to `:145`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/peer-instruction/content.ts`:`:20` to `:145`
- **Baseline:** `[x]` exists, option order `[ ]`.
- **Arabic and RTL:** Questions are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2633 ConcepTest suite: DC circuits

- **Parent / sub-features:** SOC-307
- **What it does:** The DC circuits suite is one of five fixed ConcepTest suites.
- **Rules and edge cases:**
  - 1. The suite id is ct-dc-circuits-bulbs and the domain is electromagnetism and circuits.
  - 2. Question one asks: what happens to bulb brightness when a third bulb is added in parallel with one of two.
  - 3. The stated class vote split is 44 percent first option, 36 percent correct and 20 percent third, and these are fixed authored numbers and not data from any class, a finding.
  - 4. The correct Q1 option is opt-b, the same slot as in every other suite, so the position can be learned, a finding.
  - 5. Two simulated peers argue opposing models: Jordan who says shared battery current and Morgan who says equivalent resistance.
  - 6. The transfer question moves the same idea to a new setting: a kitchen circuit with a kettle and a microwave
  - 7. Facts such as the brightness answers and the 120 volt case are authored text and are marked [unverified] in this lane.
  - 8. A test asserts one correct option per question, two peers, the vote sum and three seed cards.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/peer-instruction/content.ts`:`:146` to `:270`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/peer-instruction/content.ts`:`:146` to `:270`
- **Baseline:** `[x]` exists, option order `[ ]`.
- **Arabic and RTL:** Questions are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2634 ConcepTest suite: floating ice

- **Parent / sub-features:** SOC-307
- **What it does:** The floating ice suite is one of five fixed ConcepTest suites.
- **Rules and edge cases:**
  - 1. The suite id is ct-archimedes-floating-ice and the domain is fluid mechanics and hydrostatics.
  - 2. Question one asks: what happens to the water level when a floating ice cube melts in a full glass.
  - 3. The stated class vote split is 48 percent first option, 35 percent correct and 17 percent third, and these are fixed authored numbers and not data from any class, a finding.
  - 4. The correct Q1 option is opt-b, the same slot as in every other suite, so the position can be learned, a finding.
  - 5. Two simulated peers argue opposing models: Sam who says it overflows and Casey who says mass invariance.
  - 6. The transfer question moves the same idea to a new setting: Arctic sea ice against Greenland land ice
  - 7. Facts such as the water level answer and the climate claim are authored text and are marked [unverified] in this lane.
  - 8. A test asserts one correct option per question, two peers, the vote sum and three seed cards.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/peer-instruction/content.ts`:`:271` to `:394`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/peer-instruction/content.ts`:`:271` to `:394`
- **Baseline:** `[x]` exists, option order `[ ]`.
- **Arabic and RTL:** Questions are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2635 ConcepTest suite: natural selection

- **Parent / sub-features:** SOC-307
- **What it does:** The natural selection suite is one of five fixed ConcepTest suites.
- **Rules and edge cases:**
  - 1. The suite id is ct-darwinian-natural-selection and the domain is genetics and population biology.
  - 2. Question one asks: how a bacterial culture became resistant to a low dose drug.
  - 3. The stated class vote split is 46 percent first option, 38 percent correct and 16 percent third, and these are fixed authored numbers and not data from any class, a finding.
  - 4. The correct Q1 option is opt-b, the same slot as in every other suite, so the position can be learned, a finding.
  - 5. Two simulated peers argue opposing models: Riley who says purposeful adaptation and Quinn who says existing variance.
  - 6. The transfer question moves the same idea to a new setting: a cancer that relapses after a targeted drug, with a clinical setting
  - 7. Facts such as the resistance mechanism and the cancer case, which is teaching text and no medical advice are authored text and are marked [unverified] in this lane.
  - 8. A test asserts one correct option per question, two peers, the vote sum and three seed cards.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/peer-instruction/content.ts`:`:395` to `:516`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/peer-instruction/content.ts`:`:395` to `:516`
- **Baseline:** `[x]` exists, option order `[ ]`.
- **Arabic and RTL:** Questions are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2636 ConcepTest suite: liquidity trap

- **Parent / sub-features:** SOC-307
- **What it does:** The liquidity trap suite is one of five fixed ConcepTest suites.
- **Rules and edge cases:**
  - 1. The suite id is ct-monetary-liquidity-trap and the domain is macroeconomics and financial systems.
  - 2. Question one asks: what a doubled monetary base does at a zero interest rate.
  - 3. The stated class vote split is 49 percent first option, 37 percent correct and 14 percent third, and these are fixed authored numbers and not data from any class, a finding.
  - 4. The correct Q1 option is opt-b, the same slot as in every other suite, so the position can be learned, a finding.
  - 5. Two simulated peers argue opposing models: Devon who says mechanical inflation and Cameron who says velocity collapse.
  - 6. The transfer question moves the same idea to a new setting: a proof of stake network that doubles staking rewards
  - 7. Facts such as the monetary claims and the crypto case, which is teaching text and no financial advice are authored text and are marked [unverified] in this lane.
  - 8. A test asserts one correct option per question, two peers, the vote sum and three seed cards.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/peer-instruction/content.ts`:`:517` to `:640`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/peer-instruction/content.ts`:`:517` to `:640`
- **Baseline:** `[x]` exists, option order `[ ]`.
- **Arabic and RTL:** Questions are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.

### SOC-2637 PI metrics computation

- **Parent / sub-features:** SOC-307
- **What it does:** The engine turns a session into a gain, a polarization number and a verification flag.
- **Rules and edge cases:**
  - 1. The class percent before and after come from optional inputs, and without them default to 65 or 35 by the learner's own first answer and 82 or 45 by the revote, so the class numbers move with one person, a finding.
  - 2. The gain is post minus pre over 100 minus pre, rounded to two places; a drop uses the pre value as the divisor instead, so the scale differs, a finding.
  - 3. The polarization index is the entropy of the stated vote split over the log of the option count, rounded.
  - 4. The convergence ratio is a fixed 0.5 with no discussion and 0.9 or 0.4 by the revote result, a made up constant, a finding.
  - 5. The transfer score is 100 or 25 and the calibration delta is the revote signed confidence minus the first signed confidence.
  - 6. The window action is re explain below 30, discussion from 30 to 70 and proceed above 70.
  - 7. The band cuts are 0.25, 0.45 and 0.70, and the verification flag is true when the learner went from wrong to right or got the transfer right.
  - 8. A test asserts the defaults, the negative gain branch and each band edge.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/peer-instruction/conceptest-engine.ts`:`:180` to `:280`
- **Dependencies:** SOC-307
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a data check against the file.
- **Sources:** `packages/core/src/peer-instruction/conceptest-engine.ts`:`:180` to `:280`
- **Baseline:** `[x]` exists, defaults `[ ]`, constants `[ ]`.
- **Arabic and RTL:** Questions are English science text; an Arabic set is a proposal, and the layout mirrors for RTL.
