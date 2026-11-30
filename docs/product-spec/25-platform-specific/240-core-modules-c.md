# Platform: core modules C (arena engine, argumentation, audio, blueprint, boss)

Grounded in `packages/core/src/{arena/index.ts,argumentation/index.ts,audio/index.ts,blueprint/index.ts,boss/index.ts}` (read this session).

### PLAT-1610 Arena engine contract

- **What it does:** `packages/core/src/arena/index.ts` (714 lines) is the Review Arena engine: a game-feedback layer over spaced retrieval practice.
- **Repo placement:** `packages/core/src/arena/`.
- **Rules:**
  - The learning mechanism stays the testing effect: every arena challenge is a real review card and grading still flows through the real SRS scheduler unchanged; the engine never touches scheduling: it maps the self-graded outcome onto strike/guard combat feedback; all math is pure and integer-based with no Math.random and no Date, so it is deterministic.
- **Acceptance:**
  - [ ] The engine never writes scheduling state.
  - [ ] Combat math is deterministic.
- **Baseline:** [x] Implemented: `packages/core/src/arena/` shipped.
- **Dependencies:** None.
- **Notes:** The honor-system boundary carries into DISC-1027.

### PLAT-1611 Argumentation engine contract

- **What it does:** `packages/core/src/argumentation/` is the argumentation domain, barreling the CER (claim-evidence-reasoning) engine.
- **Repo placement:** `packages/core/src/argumentation/`.
- **Rules:**
  - The one-line `argumentation.ts` shim re-exports the directory, whose index re-exports `cer-engine`.
- **Acceptance:**
  - [ ] The CER engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/argumentation/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the argumentation studio in PLAT-1465's cohort.

### PLAT-1612 Audio domain contract

- **What it does:** `packages/core/src/audio/index.ts` (281 lines) is the audio and voice spaced repetition core domain.
- **Repo placement:** `packages/core/src/audio/`.
- **Rules:**
  - Implements speech grading with phonetic and Levenshtein fuzzy matching, audio digest script generation for hands-free listening, and schemas; speech engines validate against the enum (webspeech, openai, gemini, and siblings).
- **Acceptance:**
  - [ ] Speech engines validate against the enum.
- **Baseline:** [x] Implemented: `packages/core/src/audio/` shipped.
- **Dependencies:** zod.
- **Notes:** Backs DISC-1029 and DISC-1030.

### PLAT-1613 Blueprint domain contract

- **What it does:** `packages/core/src/blueprint/` is the study blueprint system: declarative study methods, a pure runtime, and a plugin bridge.
- **Repo placement:** `packages/core/src/blueprint/`.
- **Rules:**
  - The barrel exports schema, validate, runtime, plugin, library, samples, messages, history, storage, and directory modules; methods are declarative and the runtime pure.
- **Acceptance:**
  - [ ] Methods validate before running.
- **Baseline:** [x] Implemented: `packages/core/src/blueprint/` shipped.
- **Dependencies:** None beyond core.
- **Notes:** Declarative methods keep study protocols inspectable.

### PLAT-1614 Boss battle engine contract

- **What it does:** `packages/core/src/boss/index.ts` (129 lines) is the solo boss battle engine, pure domain logic.
- **Repo placement:** `packages/core/src/boss/`.
- **Rules:**
  - Derives combat progress, hits, criticals, and damage directly from review log events, connecting spaced repetition performance to boss battles with no extra grind.
- **Acceptance:**
  - [ ] All combat state derives from the review log.
- **Baseline:** [x] Implemented: `packages/core/src/boss/` shipped.
- **Dependencies:** zod.
- **Notes:** Derivation-only, like the arena history in DISC-1025.
