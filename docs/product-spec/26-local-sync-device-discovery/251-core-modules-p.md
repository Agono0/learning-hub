# Device sync: core modules P (language, leagues, learner profile, media, metacognition)

**Status:** reachable - `packages/core/src/language.ts` exists and the import graph reaches it; `packages/core/tests/language.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{language.ts,leagues/index.ts,learner-profile/index.ts,media.ts,metacognition/index.ts}` (read this session).

### DISC-1126 Language utilities contract

- **What it does:** `packages/core/src/language.ts` (90 lines) is language learning utilities: i+1 comprehensible-input checking, grammar card building, and digit chunking for number practice.
- **Repo placement:** `packages/core/src/language.ts`.
- **Rules:**
  - The i+1 check passes when a sentence introduces at most one unknown word (the header's Krashen note, recorded descriptively); pure module, safe for client bundles.
- **Acceptance:**
  - [ ] The one-unknown-word rule holds.
- **Baseline:** [x] Implemented: `packages/core/src/language.ts` shipped.
- **Dependencies:** `./types`.
- **Notes:** Complements the exposure ledger in PLAT-1629.

### DISC-1127 Leagues domain contract

- **What it does:** `packages/core/src/leagues/` is the leagues domain.
- **Repo placement:** `packages/core/src/leagues/`.
- **Rules:**
  - The barrel exports engine, duels, tournaments, transfer, headtohead, achievements, signed-schemas, signed, authority, plausibility, and sync-queue modules.
- **Acceptance:**
  - [ ] All eleven modules export through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/leagues/` shipped.
- **Dependencies:** None.
- **Notes:** Signed envelopes and plausibility checks protect remote competition.

### DISC-1128 Learner profile contract

- **What it does:** `packages/core/src/learner-profile/index.ts` (611 lines) is the readiness engine: presets or 8 plain questions become a trait vector and archetype, then concrete app knobs.
- **Repo placement:** `packages/core/src/learner-profile/`.
- **Rules:**
  - Presets include ADHD-Friendly, Exam Sprint, Night Owl; `deriveProfile` scores answers, `applyProfile` turns the profile into knobs (session length, desired retention, quest dose, workload easy-days, chronotype inputs); stored on user_settings.learner_profile (migration 030, described as-is), and every knob stays user-editable: the profile recommends, the learner decides.
- **Acceptance:**
  - [ ] Profile changes never lock settings.
- **Baseline:** [x] Implemented: `packages/core/src/learner-profile/` shipped.
- **Dependencies:** None.
- **Notes:** Recommend-not-decide is the recorded rule.

### DISC-1129 Media generation contract

- **What it does:** `packages/core/src/media.ts` (98 lines) is AI media generation: a two-host podcast dialogue from a lesson summary and a FAQ/briefing study guide from any source.
- **Repo placement:** `packages/core/src/media.ts`.
- **Rules:**
  - Uses the AIClient port; degrades gracefully when AI is unconfigured.
- **Acceptance:**
  - [ ] Unconfigured AI degrades, never crashes.
- **Baseline:** [x] Implemented: `packages/core/src/media.ts` shipped.
- **Dependencies:** `./ai` port.
- **Notes:** Feeds the podcast kind in PLAT-1518.

### DISC-1130 Metacognition engine contract

- **What it does:** `packages/core/src/metacognition/index.ts` (163 lines) is the metacognitive calibration and fluency-illusion diagnostic engine.
- **Repo placement:** `packages/core/src/metacognition/`.
- **Rules:**
  - Implements Brier 1950's probability verification metric, Koriat and Bjork 2005's illusions of competence framework, and Bjork and Bjork 2011's desirable difficulties protocol per the header (recorded descriptively); reads RevlogTrialRow inputs from the correction crucible.
- **Acceptance:**
  - [ ] Calibration and bias both compute.
- **Baseline:** [x] Implemented: `packages/core/src/metacognition/` shipped.
- **Dependencies:** zod; `./correction-crucible` types.
- **Notes:** Engine behind PLAT-1549.
