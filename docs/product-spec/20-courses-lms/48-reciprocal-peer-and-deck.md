# 20.48 Reciprocal peer turn and deck

**Status:** reachable - `packages/core/src/reciprocal-teaching/reciprocal-engine.ts` exists and the import graph reaches it; `packages/core/tests/reciprocal-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `packages/core/src/reciprocal-teaching/reciprocal-engine.ts` lines 596 to 733 (peer turn builder and deck generator), read in full. The scoring part of this file is covered in 20.47. Passages in `content.ts` were not read and tests were not run. Findings: the peer turn is a fixed template and always labelled interactive; empty stem, misconception or prediction lists fell through to an undefined read and now fall back to a plain question; deck card ids repeat for every session of one passage; initial stability depends on how well the talk scored, not on how well the learner remembers; the cards use only the first misconception and the first prediction; the scheduler hand off was not read.

### LMS-377 Peer role choice

- **Parent / sub-features:** LMS-074
- **What it does:** The simulated peer picks the role that follows the learner's role.
- **Rules and edge cases:**
  - 1. A preferred role, when given, wins.
  - 2. Otherwise the peer answers a questioner with a clarifier, a clarifier with a summarizer, a summarizer with a predictor and a predictor with a questioner.
  - 3. With no user turn the peer is a clarifier.
  - 4. The last user turn is found by walking the history from the end.
  - 5. The cycle is fixed, so a learner who repeats one role meets the same reply role each time, a finding.
  - 6. The function reads no clock and no random value, so it is repeatable.
  - 7. The peer is a script and not a person or a model call, and the screen says so through `SIMULATED_PEER_LABEL` and `simulatedPeerNotice()`.
  - 8. A test asserts the four mappings and the empty history case.
- **Data:** none, a pure function.
- **API and events:** none.
- **UI:** A badge reading simulated peer.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:596` to `:628`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [x] The rule is exact.
  - [x] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:596` to `:628`
- **Baseline:** `[x]` exists, simulated label `[x]`: `SIMULATED_PEER_LABEL` and `simulatedPeerNotice()` in `reciprocal-engine.ts`, with the badge left to the screen.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-378 Peer reply text

- **Parent / sub-features:** LMS-074
- **What it does:** Each role has one fixed reply template filled from the passage.
- **Rules and edge cases:**
  - 1. The questioner reply asks the first questioner stem, or the first stem if none has that role.
  - 2. The clarifier reply quotes the first 45 characters of the learner's last text and names the first misconception.
  - 3. With no learner text the clarifier reply names the misconception and the factual mechanism.
  - 4. The summarizer reply states the core thesis and the key mechanisms.
  - 5. The predictor reply asks the first prediction prompt and asks for the falsification case.
  - 6. A passage with no stems, misconceptions or predictions makes the function throw, a finding.
  - 7. The reply carries the stem id for the questioner only and a level of interactive for every role, so the level is not measured, a finding.
  - 8. A test asserts each role's reply holds the passage text and a passage with empty lists is refused before the call.
- **Data:** none.
- **API and events:** none.
- **UI:** A reply bubble with the simulated label.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:600` to `:636`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:600` to `:636`
- **Baseline:** `[x]` exists, empty lists `[~]` defect.
- **Arabic and RTL:** Reply templates are English; the quoted learner text keeps its own direction.

### LMS-379 Deck calibration from the discussion score

- **Parent / sub-features:** LMS-074
- **What it does:** Starting stability and difficulty for the cards depend on the combined score.
- **Rules and edge cases:**
  - 1. Base stability is 1.8 plus 3.2 times the score over 100, so 1.8 to 5.0 days.
  - 2. Base difficulty is 7.5 minus 4.0 times the score over 100, so 3.5 to 7.5.
  - 3. A better discussion therefore gives longer first intervals.
  - 4. The score measures wording of the talk and not memory of the text, a finding to decide on.
  - 5. Values are rounded to one place per card.
  - 6. The scheduler's real model and the meaning of these two numbers were not read, so the claim of a specific model version is unverified.
  - 7. A proposal starts all cards at the scheduler default and uses the score only to pick which cards to make.
  - 8. A test asserts the two ends of the range.
- **Data:** calibrated card values.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:642` to `:657`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:642` to `:657`
- **Baseline:** `[x]` exists, design `[~]` to decide.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### LMS-380 Four deck cards

- **Parent / sub-features:** LMS-074
- **What it does:** One card per role is made from the passage and the talk.
- **Rules and edge cases:**
  - 1. The questioner card shows the learner's first questioner text, or the stem, and answers with the thesis and the first mechanism.
  - 2. The clarifier card shows the first misconception and answers with the clarification and the evidence.
  - 3. The summarizer card asks for the thesis and answers with the thesis and the numbered mechanisms.
  - 4. The predictor card shows the first prediction prompt and answers with the expected mechanism and the falsification case.
  - 5. Stability is scaled by 1.1, 1, 1.2 and 0.9 and difficulty is shifted by 0, 0.8, minus 0.5 and 1.2 across the four cards.
  - 6. Only the first misconception and first prediction are used, so a passage with more leaves them out, a finding.
  - 7. A learner's own text goes on a card front unchanged, so it is private to the learner and must not be shared with a deck.
  - 8. A test asserts four cards, their roles and the front text.
- **Data:** four cards per run.
- **API and events:** none.
- **UI:** A review card preview before saving.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:659` to `:724`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:659` to `:724`
- **Baseline:** `[x]` exists, more misconceptions `[ ]`.
- **Arabic and RTL:** Card text uses Markdown bold and English labels; Arabic needs its own labels.

### LMS-381 Deck identity and saving

- **Parent / sub-features:** LMS-074
- **What it does:** Card ids repeat across sessions, so saving needs a rule.
- **Rules and edge cases:**
  - 1. A card id joins the word card, the passage id and the role.
  - 2. Two sessions on one passage make the same four ids, a finding.
  - 3. The deck holds the passage id, title, time and the score at the time.
  - 4. The time comes from the clock inside the function.
  - 5. The deck is not saved by this function.
  - 6. A save must either replace the earlier cards, skip them or add the session id to the id, a decision for the owner.
  - 7. A learner must see what will be added before the cards are saved.
  - 8. A test asserts two runs give the same ids today and the chosen rule once decided.
- **Data:** a deck object, not stored here.
- **API and events:** none.
- **UI:** An add to deck confirmation.
- **Repo placement:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:662` to `:732`
- **Dependencies:** LMS-074
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `packages/core/src/reciprocal-teaching/reciprocal-engine.ts`:`:662` to `:732`
- **Baseline:** `[x]` ids exist, save rule `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
