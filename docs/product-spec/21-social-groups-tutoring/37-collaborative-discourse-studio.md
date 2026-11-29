# 21.37 Collaborative discourse studio with a simulated peer

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/collaborative/collaborative-engine.ts` (header, schemas and `evaluateCollaborativeDiscourse` lines 176 to about 300 read) and `content.ts` (388 lines, header and 5 scenario ids counted by grep): a four phase script (initial position, dialogue turns, joint synthesis, individual transfer answer) between the learner and a simulated peer profile, with no second human; scenario corpora are content in `content.ts`; speech acts are transactive critique, extension, synthesis, justification or non transactive; roles proposer, questioner, synthesizer, challenger; King question stems in three categories; evaluation gives TDI (weights 100 synthesis, 85 critique, 80 extension, 70 justification, 20 non transactive, averaged over learner turns, with an English phrase list that upgrades an untagged turn), EED (English causal connective hits up to 60 plus synthesis length up to 40, 25 words for full), SCR (25 each for an initial position of 25 or more characters, 2 or more learner turns, a synthesis of 40 or more characters and a transfer answer of 30 or more characters) and CEI 0.40 TDI plus 0.35 EED plus 0.25 SCR with four maturity bands. All scores are text heuristics over English phrases and are for the learner only.

### SOC-2479 A practice dialogue with a simulated peer

- **Parent / sub-features:** SOC-2401 area 21.
- **What it does:** The studio is a solo practice script with a simulated peer, and says so.
- **Rules and edge cases:**
  - 1. 1. The script has four phases: initial position, dialogue turns, joint synthesis and an individual transfer answer.
  - 2. 2. The peer is a simulated profile with a name, role, stance, style and counter arguments.
  - 3. 3. The screen says the peer is simulated and not a person.
  - 4. 4. No other learner sees the dialogue.
  - 5. 5. Nothing is sent to a server, per the product's offline rule.
  - 6. 6. The learner can stop at any phase and keep the draft.
  - 7. 7. A scenario has a central dilemma, competing perspectives and invariants for synthesis.
  - 8. 8. A test runs a scenario and asserts the four phases and the simulated label.
- **Data:** a local draft per scenario.
- **API and events:** none.
- **UI:** a four step flow with a simulated peer label.
- **Repo placement:** `packages/core/src/collaborative/collaborative-engine.ts:90` and `:103`.
- **Dependencies:** SOC-2401.
- **Acceptance:**
  - [ ] The peer is labelled simulated.
  - [ ] Nothing leaves the device.
- **Test plan:** a phase test; a label test; a no-network test.
- **Sources:** `packages/core/src/collaborative/collaborative-engine.ts:1` to `:20` and `:80` to `:110`.
- **Baseline:** `[x]` the engine exists, the screen is `[unverified]`.
- **Arabic and RTL:** The flow mirrors, and scenario text is English in code.

### SOC-2480 Speech acts and weights

- **Parent / sub-features:** SOC-2479.
- **What it does:** Each learner turn is one speech act with a fixed weight toward the discourse index.
- **Rules and edge cases:**
  - 1. 1. Acts are critique, extension, synthesis, justification and non transactive.
  - 2. 2. Weights are 85, 80, 100, 70 and 20.
  - 3. 3. The index is the weighted average over learner turns, capped at 100 and rounded.
  - 4. 4. With no learner turns the divisor is 1.
  - 5. 5. A turn tagged non transactive that uses a listed English phrase is upgraded: however or contrary gives critique, reconcile or integrate gives synthesis, else extension.
  - 6. 6. Tagged acts are kept as tagged.
  - 7. 7. The phrase list is English, so Arabic turns are never upgraded, a finding.
  - 8. 8. A test with two synthesis turns and one non transactive turn asserts round((100 plus 100 plus 20) over 3), which is 73.
- **Data:** none.
- **API and events:** none.
- **UI:** a per-turn act chip.
- **Repo placement:** `packages/core/src/collaborative/collaborative-engine.ts:176` to `:230`.
- **Dependencies:** SOC-2479.
- **Acceptance:**
  - [ ] Weights are exact.
  - [ ] Tagged acts are kept.
- **Test plan:** a 73 test; an upgrade test; an Arabic test.
- **Sources:** `packages/core/src/collaborative/collaborative-engine.ts:160` to `:230`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Arabic turns need a phrase list, a gap.

### SOC-2481 Elaboration depth from connectives

- **Parent / sub-features:** SOC-2479.
- **What it does:** Elaboration depth counts causal words and the length of the synthesis.
- **Rules and edge cases:**
  - 1. 1. Eighteen English connectives and stems are searched in all learner text.
  - 2. 2. Each connective found counts once, however often it appears.
  - 3. 3. The causal part is hits over 4 times 60, capped at 60.
  - 4. 4. The synthesis part is words over 25 times 40, capped at 40.
  - 5. 5. The depth is the sum, capped at 100 and rounded.
  - 6. 6. A learner can raise it by adding listed words, so it is a heuristic and not a measure of reasoning.
  - 7. 7. The screen says so.
  - 8. 8. A test with 4 connectives and a 25 word synthesis asserts 100, and none asserts a value from length only.
- **Data:** none.
- **API and events:** none.
- **UI:** a score with a note on its limits.
- **Repo placement:** `packages/core/src/collaborative/collaborative-engine.ts:244` to `:278`.
- **Dependencies:** SOC-2479.
- **Acceptance:**
  - [ ] The formula is exact.
  - [ ] The limit is stated.
- **Test plan:** a 100 test; a length-only test; a repeated-word test.
- **Sources:** `packages/core/src/collaborative/collaborative-engine.ts:232` to `:276`.
- **Baseline:** `[x]` exists, the note `[ ]`.
- **Arabic and RTL:** The connective list is English, so Arabic text scores low, a gap.

### SOC-2482 Script compliance

- **Parent / sub-features:** SOC-2479.
- **What it does:** Compliance checks that each of the four phases has a minimum of content.
- **Rules and edge cases:**
  - 1. 1. An initial position of 25 or more characters adds 25.
  - 2. 2. Two or more learner turns add 25.
  - 3. 3. A synthesis of 40 or more characters adds 25.
  - 4. 4. A transfer answer of 30 or more characters adds 25.
  - 5. 5. The total is 0 to 100.
  - 6. 6. Length is a proxy and is stated as one.
  - 7. 7. A missing phase is named in plain words.
  - 8. 8. A test with all four phases at the minimum asserts 100, and one phase short asserts 75.
- **Data:** none.
- **API and events:** none.
- **UI:** a four-part checklist.
- **Repo placement:** `packages/core/src/collaborative/collaborative-engine.ts:285` to `:300`.
- **Dependencies:** SOC-2479.
- **Acceptance:**
  - [ ] The minimums are exact.
  - [ ] A missing phase is named.
- **Test plan:** a 100 test; a 75 test; a message test.
- **Sources:** `packages/core/src/collaborative/collaborative-engine.ts:279` to `:295`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Character counts treat Arabic letters as one each.

### SOC-2483 A composite and four bands, for the learner only

- **Parent / sub-features:** SOC-2479.
- **What it does:** A composite index and a maturity band are shown to the learner alone.
- **Rules and edge cases:**
  - 1. 1. The composite is 0.40 times the discourse index plus 0.35 times the elaboration depth plus 0.25 times compliance.
  - 2. 2. Bands are parallel individualist, cumulative agreer, transactive critic and dialectical synthesizer.
  - 3. 3. Band cut points are in code and are `[unverified]` here since they were not opened.
  - 4. 4. The band is shown as a practice note and never as a rank.
  - 5. 5. No band is shown to other learners, a tutor, or in a recap unless the learner adds it.
  - 6. 6. The composite is not a grade and moves no coins.
  - 7. 7. Strengths and vulnerabilities are lists of plain sentences.
  - 8. 8. A test asserts the composite for 80, 60 and 100 is 80.0 times 0.40 plus 60 times 0.35 plus 100 times 0.25, which is 78.
- **Data:** none.
- **API and events:** none.
- **UI:** a band note with strengths.
- **Repo placement:** `packages/core/src/collaborative/collaborative-engine.ts:112` and `:176`.
- **Dependencies:** SOC-2479.
- **Acceptance:**
  - [ ] The composite is exact.
  - [ ] Bands are private.
- **Test plan:** a 78 test; a private test; a no-coins test.
- **Sources:** `packages/core/src/collaborative/collaborative-engine.ts:5` to `:20` and `:112` to `:129`.
- **Baseline:** `[x]` exists, cut points `[unverified]`.
- **Arabic and RTL:** Band names are bilingual, `proposal`.

### SOC-2484 Peer turns and a review deck

- **Parent / sub-features:** SOC-2479.
- **What it does:** The simulated peer replies by rule, and the dialogue can become review cards.
- **Rules and edge cases:**
  - 1. 1. `generateCollaborativePeerTurn` makes the peer's next turn from its profile and counter arguments.
  - 2. 2. It is rule based and needs no model or paid service.
  - 3. 3. `generateCollaborativeFSRSDeck` makes cards of four types: transactive warrant, counter rebuttal, joint invariant and far transfer.
  - 4. 4. Cards go into the learner's own deck only when the learner confirms.
  - 5. 5. Cards hold the learner's own text.
  - 6. 6. The deck is local.
  - 7. 7. A card has front, back and an id.
  - 8. 8. A test builds a deck and asserts the four card types and ids.
- **Data:** review cards on confirm.
- **API and events:** none.
- **UI:** an add-to-deck confirm.
- **Repo placement:** `packages/core/src/collaborative/collaborative-engine.ts:378` and `:411`.
- **Dependencies:** SOC-2479.
- **Acceptance:**
  - [ ] No paid service is used.
  - [ ] Cards need confirmation.
- **Test plan:** a peer-turn test; a deck test; a confirm test.
- **Sources:** `packages/core/src/collaborative/collaborative-engine.ts:131` to `:150` and `:378` to `:411`.
- **Baseline:** `[x]` the functions exist, the confirm `[ ]`.
- **Arabic and RTL:** Peer text is English in code, an Arabic corpus is a gap.
