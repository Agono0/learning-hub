# Device sync: core modules J (feedback studio, Feynman, flexibility, flow, focus lock)

Grounded in `packages/core/src/{feedback-studio/index.ts,feynman/index.ts,flexibility/index.ts,flow/index.ts,focus-lock/index.ts}` (read this session).

### DISC-1111 Feedback studio domain contract

- **What it does:** `packages/core/src/feedback-studio/` is the feedback literacy and formative assessment studio domain.
- **Repo placement:** `packages/core/src/feedback-studio/`.
- **Rules:**
  - Engine first, then content bank; both pure and zod-validated per the barrel header; exports include CANONICAL_FEEDBACK_SCENARIOS, FEEDBACK_CUE_LEXICON, SHUTE_GUIDELINES, and misconception tags.
- **Acceptance:**
  - [ ] Engine and bank stay pure.
- **Baseline:** [x] Implemented: `packages/core/src/feedback-studio/` shipped.
- **Dependencies:** zod.
- **Notes:** Serves the feedback studio in PLAT-1465's cohort.

### DISC-1112 Feynman engine contract

- **What it does:** `packages/core/src/feynman/index.ts` (459 lines) is the Feynman teach-back simplification and Socratic reflection engine.
- **Repo placement:** `packages/core/src/feynman/`.
- **Rules:**
  - The header grounds it in Rozenblit and Keil 2002 (illusion of explanatory depth), Kincaid et al. 1975 (readability formulas), Lakoff and Johnson 1980 (metaphors), and Chi et al. 1989 (self-explanations), all recorded descriptively.
- **Acceptance:**
  - [ ] Readability and depth metrics both compute.
- **Baseline:** [x] Implemented: `packages/core/src/feynman/` shipped.
- **Dependencies:** zod.
- **Notes:** Engine behind PLAT-1542 and DISC-1021.

### DISC-1113 Flexibility engine contract

- **What it does:** `packages/core/src/flexibility/` is the cognitive flexibility and multi-perspective shifting domain.
- **Repo placement:** `packages/core/src/flexibility/`.
- **Rules:**
  - The index re-exports `cognitive-flexibility-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/flexibility/` shipped.
- **Dependencies:** None.
- **Notes:** Perspective shifting is the recorded capability.

### DISC-1114 Flow engine contract

- **What it does:** `packages/core/src/flow/index.ts` (130 lines) is the flow state and ultradian rhythm engine.
- **Repo placement:** `packages/core/src/flow/`.
- **Rules:**
  - The header grounds it in Csikszentmihalyi 1990 (the flow channel balances challenge and skill) and Kleitman 1982 (the basic rest-activity cycle: roughly 90-minute ultradian peaks followed by 15-20 minute restorative phases), recorded descriptively.
- **Acceptance:**
  - [ ] Phases follow the recorded ultradian timing.
- **Baseline:** [x] Implemented: `packages/core/src/flow/` shipped.
- **Dependencies:** zod.
- **Notes:** Engine behind PLAT-1543.

### DISC-1115 Focus lock domain contract

- **What it does:** `packages/core/src/focus-lock/index.ts` (349 lines) is the Max Focus Mode domain logic, pure and runtime-neutral.
- **Repo placement:** `packages/core/src/focus-lock/`.
- **Rules:**
  - Implements precommitment and friction contracts (the header cites Ariely and Wertenbroch 2002, Wood and Rünger 2016, and Leroy 2009 on attention residue, recorded descriptively) to shield deep work sessions; imports the pin vault schema and the COOLDOWN_SECONDS constant.
- **Acceptance:**
  - [ ] The cooldown constant comes from the session module.
- **Baseline:** [x] Implemented: `packages/core/src/focus-lock/` shipped.
- **Dependencies:** zod.
- **Notes:** Core half of PLAT-1563 through PLAT-1566.
