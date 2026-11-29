# Web test-encoded contracts: interference integration, CER, circadian, coherence-audio-sleep, feedback studios

Grounded in `apps/web/tests/{interference-integration,cer-studio-integration,circadian-alertness-studio-integration,coherence-audio-sleep-integration,feedback-studio-integration}.test.ts` (read this session).

### PLAT-1100 Interference web integration contract

- **What it does:** tests/interference-integration.test.ts (156 lines) drives interference through its web handler, page, nav entry, MCP tools, and CLI command against one temp SQLite database.
- **Repo placement:** `apps/web/tests/interference-integration.test.ts`.
- **Rules:**
  - All five surfaces share one temp database; state created through any surface is visible to the others (shared-repo doctrine, PLAT-1086 pattern).
  - Page renders and nav registration exist; the feature is reachable.
  - MCP tools and the CLI exercise the same repos as the handler (DISC-507).
  - Daily drill caps apply identically on every surface, because the cap lives in the repo.
- **Acceptance:**
  - [ ] A pair created via the handler is visible via the CLI.
  - [ ] The daily cap fires identically across surfaces.
- **Baseline:** [x] Implemented: `apps/web/tests/interference-integration.test.ts` shipped.
- **Dependencies:** DISC-507, PLAT-1086.
- **Notes:** Cap enforcement at the repo layer is what makes cross-surface consistency automatic.

### PLAT-1101 CER studio contract

- **What it does:** tests/cer-studio-integration.test.ts (169 lines) pins the Claim-Evidence-Reasoning and Epistemic Argumentation studio over `CANONICAL_SCIENTIFIC_DEBATES`.
- **Repo placement:** `apps/web/tests/cer-studio-integration.test.ts` over the CER surfaces.
- **Rules:**
  - Debates come from the canonical set in core; scoring an argument runs through the core engine.
  - HUD, studio, and page render via SSR; the claim-evidence-reasoning structure displayed is the engine's parse, not a client guess.
  - Handler validation rejects malformed argument submissions with 400 envelopes.
  - The canonical debates are fixed so scores are comparable across sessions.
- **Acceptance:**
  - [ ] A canonical debate renders and scores.
  - [ ] A malformed submission is a 400.
- **Baseline:** [x] Implemented: `apps/web/tests/cer-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, PLAT-1083 (epistemic sibling).
- **Notes:** CER and ENA share the argumentation core; both surfaces are pinned so they cannot drift apart.

### PLAT-1102 Circadian alertness studio contract

- **What it does:** tests/circadian-alertness-studio-integration.test.ts (81 lines) pins the circadian alertness studio over the core simulation functions.
- **Repo placement:** `apps/web/tests/circadian-alertness-studio-integration.test.ts`.
- **Rules:**
  - The studio drives `simulateCircadianAlertness`, `simulateCaffeineDecay`, and `getBinauralFrequencies` from core, parameterized by the typed `Chronotype`.
  - Simulations are deterministic: the same chronotype and inputs yield the same curves.
  - Caffeine decay modeling follows the engine's half-life parameters; the UI passes them through, never re-derives them.
  - Binaural frequency suggestions come from the engine's table; the studio displays, not computes.
- **Acceptance:**
  - [ ] Identical inputs give identical alertness curves.
  - [ ] Frequency suggestions match the engine table.
- **Baseline:** [x] Implemented: `apps/web/tests/circadian-alertness-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987; coherence/audio surfaces.
- **Cross-references:** Test-side pair of PLAT-1389 (canonical implementation entry).
- **Notes:** Simulation studios are only useful if repeatable; determinism is the pinned property.

### PLAT-1103 Coherence, audio commute and sleep TMR surfaces contract

- **What it does:** tests/coherence-audio-sleep-integration.test.ts (135 lines) pins the breathing coherence studio and its sibling audio surfaces, including the initial 0.1 Hz resonance protocol.
- **Repo placement:** `apps/web/tests/coherence-audio-sleep-integration.test.ts`.
- **Rules:**
  - BreathingCoherenceStudio renders with the initial 0.1 Hz resonance breathing protocol; the default rate is pinned.
  - The audio commute and sleep TMR surfaces render from their engine state; the commute route's failure semantics follow PLAT-1084.
  - SSR rendering covers all three surfaces; no client-only first paint.
  - Protocol parameters (rates, durations) come from core, not component constants.
- **Acceptance:**
  - [ ] The studio's initial protocol is 0.1 Hz.
  - [ ] All three surfaces render via SSR.
- **Baseline:** [x] Implemented: `apps/web/tests/coherence-audio-sleep-integration.test.ts` shipped.
- **Dependencies:** PLAT-1084, DISC-540 (TMR cues).
- **Notes:** Resonance breathing at 0.1 Hz is the evidence-based default; pinning it keeps a redesign from silently changing the physiology.

### PLAT-1104 Feedback literacy studio contract

- **What it does:** tests/feedback-studio-integration.test.ts (201 lines) pins the Feedback Literacy and Formative Assessment studio: SSR rendering of HUD, studio and page, navigation registration, and handler route behavior.
- **Repo placement:** `apps/web/tests/feedback-studio-integration.test.ts` over the feedback surfaces.
- **Rules:**
  - HUD, studio, and page each render via SSR from core structures.
  - Nav registration is asserted; the studio is reachable.
  - The handler validates submissions and routes evaluation through the core engine.
  - Formative assessment output wording comes from the engine; the UI does not rephrase scores.
- **Acceptance:**
  - [ ] All three components render.
  - [ ] Nav contains the studio.
  - [ ] Handler round trip matches engine output.
- **Baseline:** [x] Implemented: `apps/web/tests/feedback-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-504 (delayed feedback sibling).
- **Notes:** Feedback wording is pedagogically load-bearing; engine-owned wording keeps it consistent everywhere.
