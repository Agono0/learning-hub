# Core test contracts: sentence mining, share collections, skills engine, sleep architecture, socratic ladder

Grounded in `packages/core/tests/{sentence-mining,share-channels-collections,skills-engine,sleep-architecture,socratic-ladder}.test.ts` (read this session).

### DISC-737 Sentence mining contract

- **What it does:** tests/sentence-mining.test.ts (47 lines) pins sentence mining: sentence splitting, load-bearing word detection, and cloze candidates.
- **Repo placement:** `packages/core/tests/sentence-mining.test.ts` over `src/sentence-mining` (clozeCandidates, loadBearingWord, splitSentences).
- **Rules:**
  - splitSentences splits on sentence boundaries and keeps content: the pinned fixture keeps 'Dr. Hill said so!' intact despite the abbreviation.
  - Newlines and empty input behave as pinned.
  - loadBearingWord and clozeCandidates pick clozable words from a sentence.
- **Acceptance:**
  - [ ] The abbreviation fixture splits into exactly its three pinned sentences.
- **Baseline:** [x] Implemented: `packages/core/tests/sentence-mining.test.ts` shipped.
- **Dependencies:** DISC-593.
- **Notes:** The Dr. abbreviation case is the classic sentence-splitter bug; it is pinned first.

### DISC-738 Share-channels collections contract

- **What it does:** tests/share-channels-collections.test.ts (84 lines) pins channel collections: create, upsert and remove channels in a collection, subscription planning, and schema validation.
- **Repo placement:** `packages/core/tests/share-channels-collections.test.ts` over `src/share-channels` (createChannel, createCollection, planCollectionSubscription, removeCollectionChannel, upsertCollectionChannel, ChannelCollectionSchema).
- **Rules:**
  - Collections group channels; ChannelCollectionSchema validates them.
  - upsert and remove mutate membership idempotently.
  - planCollectionSubscription derives the subscription plan for a collection.
- **Acceptance:**
  - [ ] Upsert then remove returns the collection to its prior state.
- **Baseline:** [x] Implemented: `packages/core/tests/share-channels-collections.test.ts` shipped.
- **Dependencies:** PLAT-1220, DISC-593.
- **Notes:** Collections are how a subscriber follows a curriculum rather than individual channels.

### DISC-739 Skills engine contract

- **What it does:** tests/skills-engine.test.ts (184 lines) pins the skills engine: canonical skills, markdown parse and render, prompt interpolation, simulation, and the AGENTS-rules audit.
- **Repo placement:** `packages/core/tests/skills-engine.test.ts` over `src/skills` (CANONICAL_SKILLS, auditCodeAgainstAgentsRules, executeSkillSimulation, interpolateSkillPrompt, parseSkillMarkdown, renderSkillMarkdown, skillDefinitionSchema).
- **Rules:**
  - CANONICAL_SKILLS validates against skillDefinitionSchema.
  - parseSkillMarkdown and renderSkillMarkdown round-trip skill definitions.
  - interpolateSkillPrompt fills prompt templates; executeSkillSimulation runs the simulation.
  - auditCodeAgainstAgentsRules checks code against the repo's own AGENTS rules, recorded here as a descriptive fact about the repo.
- **Acceptance:**
  - [ ] Every canonical skill round-trips through parse and render.
- **Baseline:** [x] Implemented: `packages/core/tests/skills-engine.test.ts` shipped.
- **Dependencies:** PLAT-1214.
- **Notes:** This engine backs the web skills studio (PLAT-1214): same catalog, same simulation.

### DISC-740 Sleep architecture contract

- **What it does:** tests/sleep-architecture.test.ts (350 lines) pins the sleep architecture layer: hypnogram building, tonight planning, cue envelopes, frequency and harmonic derivation, and acoustic auditing.
- **Repo placement:** `packages/core/tests/sleep-architecture.test.ts` over `src/tmr/neuro-acoustic` (DEFAULT_NEURO_ACOUSTIC_PROFILE) and the architecture module (DEFAULT_TONIGHT_OPTIONS, auditNightAcoustics, buildHypnogram, buildTonightPlan, cueEnvelopeCurve, deriveBaseFrequency, deriveHarmonicType).
- **Rules:**
  - buildHypnogram models the night's stages; buildTonightPlan schedules cues into it under DEFAULT_TONIGHT_OPTIONS.
  - cueEnvelopeCurve shapes each cue; deriveBaseFrequency and deriveHarmonicType pick the acoustics.
  - auditNightAcoustics evaluates a night against DEFAULT_NEURO_ACOUSTIC_PROFILE.
- **Acceptance:**
  - [ ] Tonight plans place cues only in their pinned windows.
- **Baseline:** [x] Implemented: `packages/core/tests/sleep-architecture.test.ts` shipped.
- **Dependencies:** DISC-721, DISC-722.
- **Notes:** This is the planning layer above the TMR primitives: windows and gain (DISC-721) become an actual night schedule here.

### DISC-741 Socratic ladder contract

- **What it does:** tests/socratic-ladder.test.ts (82 lines) pins the Socratic escalation ladder: answer-cloze building and turn evaluation over a card context.
- **Repo placement:** `packages/core/tests/socratic-ladder.test.ts` over `src/socratic-ladder` (buildAnswerCloze, evaluateSocraticTurn, SocraticCardContext).
- **Rules:**
  - The SocraticCardContext carries the topic and card data (Cell Biology fixture).
  - buildAnswerCloze derives a cloze from the answer; evaluateSocraticTurn scores the learner's turn.
- **Acceptance:**
  - [ ] Turn evaluation matches pinned scores on the fixture context.
- **Baseline:** [x] Implemented: `packages/core/tests/socratic-ladder.test.ts` shipped.
- **Dependencies:** PLAT-1215, DISC-330.
- **Notes:** The ladder escalates hint depth rather than revealing the answer; the cloze builder is the first rung.
