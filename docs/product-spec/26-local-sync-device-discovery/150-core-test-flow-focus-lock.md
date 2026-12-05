# Core test contracts: Feynman comprehensive, flow state, friction gate, focus lock proofs and domains

Grounded in `packages/core/tests/{feynman-socratic-comprehensive,flow,focus,focus-fallback-proof,focus-lock}.test.ts` (read this session).

### DISC-630 Feynman socratic comprehensive contract

- **What it does:** tests/feynman-socratic-comprehensive.test.ts (142 lines) pins the Feynman engine exhaustively at its index import path: syllable heuristics including edge cases, word and sentence extraction, readability, jargon, causal markers, and the diagnostic schema.
- **Repo placement:** `packages/core/tests/feynman-socratic-comprehensive.test.ts` over `src/feynman/index.js`.
- **Rules:**
  - Syllable estimation pins additional words (the 1, neuroplasticity at least 5, algorithm 3, understanding 4) and edge cases: empty string 0, single letter 1, non-alpha 0.
  - `extractWords` and `countSentences` pin their tokenization fixtures.
  - Readability, jargon extraction, and causal markers match the base suite's semantics (DISC-629) at the deeper import path.
  - `evaluateFeynmanExplanation` and `feynmanDiagnosticReportSchema` pin the full report shape.
- **Acceptance:**
  - [ ] Edge-case syllable counts hold (empty, single letter, digits).
- **Baseline:** [x] Implemented: `packages/core/tests/feynman-socratic-comprehensive.test.ts` shipped.
- **Dependencies:** DISC-629.
- **Notes:** Like the dualcoding pair (DISC-618, DISC-619), the two Feynman suites pin both import paths of the same module.

### DISC-631 Flow state engine contract

- **What it does:** tests/flow.test.ts (66 lines) pins the flow state and ultradian rhythm engine: zone classification, suggested actions, ultradian phases, and remaining focus minutes.
- **Repo placement:** `packages/core/tests/flow.test.ts` over `src/flow`.
- **Rules:**
  - Balanced accuracy and pacing (0.85 accuracy, latency near expected, 30 minutes in, strain 3) classifies as zone flow with action continue, ultradian phase peak_focus, 60 remaining focus minutes, and a flow score at least 85.
  - Dropped accuracy (0.55) with spiked latency and high strain classifies into the anxiety zone.
  - Every evaluation validates against `flowStateEvaluationSchema`.
- **Acceptance:**
  - [ ] The balanced fixture returns its exact zone, action, phase, and remaining minutes.
  - [ ] The anxiety fixture flips the zone.
- **Baseline:** [x] Implemented: `packages/core/tests/flow.test.ts` shipped.
- **Dependencies:** DISC-610, DISC-338.
- **Notes:** Ultradian phase derives from elapsed focus minutes; remaining time is a planning hint, not a hard cutoff.

### DISC-632 Focus friction gate contract

- **What it does:** tests/focus.test.ts (255 lines) pins the friction gate state machine: countdown, breath pacing, reflection, leak counting, pomodoro presets, time-visibility finishing, and the phone protocol checklist.
- **Repo placement:** `packages/core/tests/focus.test.ts` over `src/focus` (`createFrictionGate`, `tickGate`, `GateError`, `POMODORO_PRESETS`, `phoneProtocolChecklist`, `computeLeakCount`, `finishTimeVisibility`).
- **Rules:**
  - The gate is a pure state machine driven by actions; the suite's runToReflection helper advances through begin_countdown, COUNTDOWN_SECONDS ticks, and BREATHS_REQUIRED times BREATH_CYCLE_SECONDS breath ticks.
  - Triggers are pinned: break_focus, relapse, distraction.
  - Invalid transitions throw GateError rather than corrupting state.
  - `computeLeakCount`, `finishTimeVisibility`, POMODORO_PRESETS, and `phoneProtocolChecklist` pin their fixtures.
- **Acceptance:**
  - [ ] The full countdown plus breaths path reaches reflection.
  - [ ] Out-of-order actions raise GateError.
- **Baseline:** [x] Implemented: `packages/core/tests/focus.test.ts` shipped.
- **Dependencies:** DISC-631.
- **Notes:** The friction gate is the anti-doomscroll mechanism: delay plus breathing plus reflection before the distracting thing opens.

### DISC-633 Focus fallback proof contract

- **What it does:** tests/focus-fallback-proof.test.ts (199 lines) pins the signed lock-proof fallback: canonical proof strings, nonce validation, domain normalization, signing, and verification with explicit failure reasons.
- **Repo placement:** `packages/core/tests/focus-fallback-proof.test.ts` over `src/focus-lock` (`canonicalProofString`, `isValidNonce`, `normalizeProofDomains`, `signLockProof`, `verifyLockProof`, `MAX_LOCK_HORIZON_MS`).
- **Rules:**
  - Fixtures use a synthetic pairing token explicitly marked not-a-real-secret and a fixed NOW (2026-11-26) so signatures are deterministic.
  - `canonicalProofString` orders domains (a.example before b.example in the fixture) so equivalent locks sign identically.
  - `signLockProof` and `verifyLockProof` round-trip; verification returns explicit reasons (the suite's reason helper maps every failure to its reason string).
  - Lock horizon is bounded by MAX_LOCK_HORIZON_MS; endsAt and hardCapAt pin at 30 minutes and 4 hours in the fixture.
  - `isValidNonce` and `normalizeProofDomains` pin their fixtures.
- **Acceptance:**
  - [ ] Tampered or malformed proofs fail with their pinned reasons.
  - [ ] Domain ordering is canonical regardless of input order.
- **Baseline:** [x] Implemented: `packages/core/tests/focus-fallback-proof.test.ts` shipped.
- **Dependencies:** DISC-632, DISC-454.
- **Notes:** The proof fallback lets a paired device vouch for a lock when the primary channel is unavailable; determinism via fixed clocks keeps signatures verifiable in CI.

### DISC-634 Focus lock domain logic contract

- **What it does:** tests/focus-lock.test.ts (103 lines) pins focus-lock domain logic: domain normalization, exact-host and subdomain-boundary matching, local allowances, app allowlists, DNR rule building, and the exit gate.
- **Repo placement:** `packages/core/tests/focus-lock.test.ts` over `src/focus-lock` (`normalizeDomain`, `isDomainAllowed`, `isAppAllowed`, `normalizeExeName`, `buildDnrRules`, `exitGate`, `DEFAULT_ALLOWED_DOMAINS`, `SYSTEM_ALLOWED_APPS`).
- **Rules:**
  - `normalizeDomain` lowercases and strips scheme, port, path, and hash (https://www.YouTube.COM/watch yields youtube.com); empty input yields empty.
  - `isDomainAllowed` matches exact hosts and subdomains but not lookalikes: m.youtube.com and en.wikipedia.org pass, notyoutube.com and fake-wikipedia.org fail.
  - localhost and 127.0.0.1 are always allowed.
  - `isAppAllowed` and `normalizeExeName` pin system-app matching; `buildDnrRules` emits the declarative-net-request rules; `exitGate` pins its fixture.
- **Acceptance:**
  - [ ] Subdomain-boundary matching rejects the lookalike fixtures.
  - [ ] Local addresses stay allowed.
- **Baseline:** [x] Implemented: `packages/core/tests/focus-lock.test.ts` shipped.
- **Dependencies:** DISC-633, PLAT-1031.
- **Notes:** Suffix matching without the boundary check is the classic allowlist bug (notyoutube.com); the suite pins the boundary explicitly.
