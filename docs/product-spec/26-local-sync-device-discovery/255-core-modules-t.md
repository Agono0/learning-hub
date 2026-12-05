# Device & Sync Spec Entries - Core Modules T

**Status:** reachable - `packages/core/src/skills/index.ts` exists and the import graph reaches it; `packages/core/tests/socratic-ladder.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 145, file 2 of 3: five core modules, S range continued. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1146

What it does: Skills barrel. Re-exports the skills engine from `skills-engine`.

Repo placement: `packages/core/src/skills/index.ts` (1-line barrel).

Rules:

- Barrel exports `skills-engine`.

Acceptance:

- [x] `skills/index.ts` re-exports `skills-engine`

Baseline: Implemented. Skills engine shipped in packages/core.

Dependencies: weakness-diagnosis and knowledge-space modules consume skill tagging (knowledge-space DISC-1119 covers the map side).

Notes: Thin barrel entry; engine internals live in `skills-engine.ts`.

### DISC-1147

What it does: Socratic Escalation Ladder (the header cites Chi 2009 and VanLehn 2011, recorded descriptively). A 4-rung pedagogical scaffolding sequence for oral and conversational retrieval practice: Rung 1 Nudge (re-orient attention without leaking cues); Rung 2 Structural/Phonemic Hint (first letter, syllable, word shape); Rung 3 Partial Worked Example / Cloze (masked completion); Rung 4 Full Solution with Re-derivation, unlocked ONLY after at least one attempt.

Repo placement: `packages/core/src/socratic-ladder.ts` (116 lines).

Rules:

- Four rungs in escalating order: Nudge, Structural/Phonemic Hint, Partial Worked Example / Cloze, Full Solution with Re-derivation.
- Rung 1 must not leak cues - it re-orients attention only.
- Rung 4 unlocks only after the learner has made at least one attempt.
- Applied to oral and conversational retrieval practice.

Acceptance:

- [x] Four rungs defined in the documented order
- [x] Rung 1 re-orients without leaking cues
- [x] Rung 4 requires at least one prior attempt before unlocking
- [x] Research citations recorded descriptively in the header

Baseline: Implemented. Socratic escalation ladder shipped in packages/core.

Dependencies: retrieval practice PLAT-1592 (the practice this scaffolds); study-buddy conversational surface DISC-870.

Notes: The attempt-gate on rung 4 is the integrity rule: full solutions never arrive before the learner has tried.

### DISC-1148

What it does: Study-session barrel. Re-exports the session model and session selection logic (`model`, `select`).

Repo placement: `packages/core/src/study-session/index.ts` (2-line barrel).

Rules:

- Barrel exports model and select.

Acceptance:

- [x] `study-session/index.ts` re-exports model and select

Baseline: Implemented. Study-session module shipped in packages/core.

Dependencies: consumed by session-fatigue DISC-1143 and the study-session route DISC-822.

Notes: Thin barrel entry; model and select internals live in their files.

### DISC-1149

What it does: 3D Spatial Memory Palace and WebXR engine core domain. Implements 3D spatial loci positioning with coordinate math and room archetypes (the header cites Simonides 477 BC and Dresler 2017, recorded descriptively); 3D spatial audio gain and stereo panning calculations for WebXR / Web Audio; and procedural spatial layout generators for three archetypes: Classical Villa, Modern Gallery and Cyber Sanctum.

Repo placement: `packages/core/src/spatial/index.ts` (254 lines).

Rules:

- Types come from `./types` (`EnvironmentArchetype`, `SpatialLocus`, `SpatialVector3`) and are re-exported.
- Loci positioning is 3D with explicit coordinate math over `SpatialVector3`.
- Spatial audio computes gain and stereo panning for WebXR / Web Audio.
- Procedural layout generators exist for exactly three archetypes: Classical Villa, Modern Gallery, Cyber Sanctum.

Acceptance:

- [x] 3D loci positioning with coordinate math and room archetypes
- [x] Spatial audio gain and stereo panning calculations for WebXR / Web Audio
- [x] Procedural generators for Classical Villa, Modern Gallery and Cyber Sanctum
- [x] Types (`EnvironmentArchetype`, `SpatialLocus`, `SpatialVector3`) re-exported from the barrel

Baseline: Implemented. Spatial memory-palace engine shipped in packages/core.

Dependencies: memory-palace core DISC-1049 (the 2D/loci sibling); spatial surfaces in the web app consume the generators.

Notes: The three-archetype bound keeps procedural generation tractable; new archetypes are additive entries in the archetype union.

### DISC-1150

What it does: SRL barrel - self-regulated learning. Re-exports the self-regulated-learning engine.

Repo placement: `packages/core/src/srl/index.ts` (1-line barrel).

Rules:

- Barrel exports `self-regulated-learning-engine`.

Acceptance:

- [x] `srl/index.ts` re-exports `self-regulated-learning-engine`

Baseline: Implemented. Self-regulated-learning engine shipped in packages/core.

Dependencies: metacognition DISC-1130 and study-coach surfaces consume SRL state.

Notes: Thin barrel entry; engine internals live in `self-regulated-learning-engine.ts`.

---

_Batch 145, file 2 of 3. Entries DISC-1146 through DISC-1150. Sources: packages/core/src heads (skills/, socratic-ladder.ts, study-session/, spatial/, srl/), 2026-11-29._
