# Web test-encoded contracts: cross-studio suites, EI surfaces, focus proof, free recall

Grounded in `apps/web/tests/{cognitive-studios-integration,context-variability-integration,elaborative-interrogation-agent-surface,elaborative-interrogation-bank,elaborative-interrogation-integration,focus-max-proof,free-recall-integration}.test.ts` (read this session).

### PLAT-1085 Cognitive studios cross-suite contract

- **What it does:** tests/cognitive-studios-integration.test.ts (212 lines) drives the interactive cognitive studios through their API handlers in one suite: generation, feynman, interleaving, metacognition, and dual-coding.
- **Repo placement:** `apps/web/tests/cognitive-studios-integration.test.ts` over the cognitive route handlers.
- **Rules:**
  - Generation produces a 4-tier ladder for a given concept; the tier structure is pinned.
  - Each studio's POST validates and returns its documented payload; cross-suite consistency means the same envelope and error behavior everywhere (PLAT-984).
  - The suite imports the real route handlers, so it exercises production wiring, not fixtures.
  - It complements the per-endpoint suites (PLAT-1063) with cross-studio flows.
- **Acceptance:**
  - [ ] The generation ladder has exactly four tiers.
  - [ ] Every covered POST answers the shared envelope.
- **Baseline:** [x] Implemented: `apps/web/tests/cognitive-studios-integration.test.ts` shipped.
- **Dependencies:** PLAT-1063, PLAT-984.
- **Notes:** Cross-suite tests catch the inconsistencies per-endpoint suites cannot see, like two studios grading the same answer differently.

### PLAT-1086 Context variability web integration contract

- **What it does:** tests/context-variability-integration.test.ts (140 lines) drives context variability through its web handler, page, nav entry, MCP tools, and CLI command against one temp SQLite database.
- **Repo placement:** `apps/web/tests/context-variability-integration.test.ts`.
- **Rules:**
  - All five surfaces (handler, page, nav, MCP, CLI) run against one temp database; they see the same state because they share the db layer (DISC-500).
  - The page renders the feature and the nav entry exists; unwired features fail here.
  - MCP tools and the CLI command exercise the same repos as the handler; no parallel logic.
  - The temp database keeps the suite hermetic.
- **Acceptance:**
  - [ ] A goal added through the handler is visible to the CLI command.
  - [ ] Page and nav wiring exist.
- **Baseline:** [x] Implemented: `apps/web/tests/context-variability-integration.test.ts` shipped.
- **Dependencies:** DISC-500, PLAT-994.
- **Notes:** One database across five surfaces is the integration proof of the shared-core doctrine at the feature level.

### PLAT-1087 Elaborative interrogation surface suites contract

- **What it does:** three suites pin the EI surfaces: agent-surface (154 lines, MCP tools and ei CLI), bank (111 lines, persistent bank route), and integration (94 lines, handler, page, nav).
- **Repo placement:** `apps/web/tests/elaborative-interrogation-{agent-surface,bank,integration}.test.ts`.
- **Rules:**
  - Agent surface: the MCP tools and `ei` CLI command call the same pure core functions as the web handler; the suite checks wiring, validation, and output shape without running the MCP stdio server or the CLI entrypoint.
  - Bank: the persistent bank route serves facts, attempts, and the queue against a temp SQLite database, matching the repo contract (DISC-505).
  - Integration: handler, page, and nav entry are wired; the feature is reachable.
  - All three suites together cover every host of the EI feature.
- **Acceptance:**
  - [ ] MCP tool output shape matches the web handler's.
  - [ ] Bank route state matches repo state.
  - [ ] Page and nav exist.
- **Baseline:** [x] Implemented: the three suites shipped under `apps/web/tests/`.
- **Dependencies:** DISC-505, PLAT-994.
- **Notes:** Testing the wiring without booting stdio keeps the suite fast while still proving the hosts share one engine.

### PLAT-1088 Focus max signed proof contract

- **What it does:** tests/focus-max-proof.test.ts (99 lines) pins GET /api/focus/max: the signed proof endpoint the extension's web fallback consumes.
- **Repo placement:** `apps/web/tests/focus-max-proof.test.ts` over the focus max route.
- **Rules:**
  - The endpoint issues a signed proof of an active max-focus session for the browser extension's fallback path.
  - The suite uses an isolated temp database and synthetic nonces only; the bridge token is whatever the temp database generates and is never printed or asserted as a literal.
  - Proofs verify against the device's key; a forged proof fails.
  - The endpoint refuses when no max session is active.
- **Acceptance:**
  - [ ] A proof issued for an active session verifies.
  - [ ] No proof is issued without an active session.
  - [ ] No secret material appears in test output.
- **Baseline:** [x] Implemented: `apps/web/tests/focus-max-proof.test.ts` shipped.
- **Dependencies:** DISC-511, PLAT-1067 (signed-envelope doctrine).
- **Notes:** The no-literal-token rule keeps the test suite itself from becoming a secret leak.

### PLAT-1089 Free recall integration contract

- **What it does:** tests/free-recall-integration.test.ts (59 lines) pins the free-recall flow: a fixed source text and POST-driven evaluation of the learner's recall.
- **Repo placement:** `apps/web/tests/free-recall-integration.test.ts` over the free-recall handler.
- **Rules:**
  - The fixture text (a photosynthesis paragraph) is fixed in the suite, so evaluation expectations are stable.
  - POST bodies carry the recall attempt; evaluation scores coverage of the source's key content through the core engine.
  - Invalid bodies are 400 envelopes (PLAT-984).
  - Scoring is deterministic for the same attempt against the same text.
- **Acceptance:**
  - [ ] A full-coverage attempt scores higher than a partial one.
  - [ ] A garbage body is a 400.
  - [ ] The same attempt scores identically twice.
- **Baseline:** [x] Implemented: `apps/web/tests/free-recall-integration.test.ts` shipped.
- **Dependencies:** PLAT-984, DISC-338.
- **Notes:** A fixed text fixture makes the scoring regression-sensitive: any engine change shows up as a changed expectation.
