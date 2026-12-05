# Web test-encoded contracts: host parity suites, leagues remote, exam prep, FSRS optimize

Grounded in `apps/web/tests/{host-parity-advanced-cognitive,host-parity-prototype-exemplar,knowledge-space-host-parity,leagues-remote-api,exam-prep-api,fsrs-optimize-api}.test.ts` (read this session).

### PLAT-1064 Advanced cognitive host parity contract

- **What it does:** tests/host-parity-advanced-cognitive.test.ts (2180 lines) verifies 100 percent host parity for the advanced cognitive engines across MCP tools, CLI commands, and headless REST routes.
- **Repo placement:** `apps/web/tests/host-parity-advanced-cognitive.test.ts` over apps/mcp, apps/cli, and apps/server advanced-learning surfaces.
- **Rules:**
  - The three hosts (MCP tools, CLI commands, headless REST) must return identical engine outputs for the same inputs; the engines are pure, so parity is exact.
  - Covered engine families include successive relearning, cyclical self-regulated learning, and epistemic network analysis, each grounded in its published learning-science basis cited in the suite.
  - A host-specific fork or envelope drift fails the suite.
  - The suite is the largest parity suite because the advanced engines have the widest parameter surfaces.
- **Acceptance:**
  - [ ] The same scenario yields the same output on all three hosts.
  - [ ] A changed engine output changes expectations on all hosts at once.
- **Baseline:** [x] Implemented: `apps/web/tests/host-parity-advanced-cognitive.test.ts` shipped.
- **Dependencies:** PLAT-994, PLAT-1041.
- **Notes:** One engine, every host: the parity suites are the enforcement arm of the shared-core architecture (PLAT-982 doctrine).

### PLAT-1065 Prototype-exemplar host parity contract

- **What it does:** tests/host-parity-prototype-exemplar.test.ts (330 lines) verifies the four hosts agree on the same engine outputs for canonical categorization scenarios.
- **Repo placement:** `apps/web/tests/host-parity-prototype-exemplar.test.ts` over the web handler, MCP tool, CLI command, and REST routes.
- **Rules:**
  - The comparison anchor is the pure core engine itself: every host response must deep-equal `evaluateCategorizationSession(...)` byte-for-byte.
  - The engines are deterministic, so JSON.stringify equality is exact; there is no tolerance band.
  - The CLI is exercised via its `--json` output, so machine parity covers the human-facing host too.
  - Canonical scenarios are fixed fixtures; a host passing on some scenarios but not others fails.
- **Acceptance:**
  - [ ] Each host's response JSON-stringifies equal to the engine's.
  - [ ] CLI `--json` output matches the other hosts.
- **Baseline:** [x] Implemented: `apps/web/tests/host-parity-prototype-exemplar.test.ts` shipped.
- **Dependencies:** PLAT-1041, DISC-520.
- **Notes:** Byte-for-byte parity against the engine, not host-against-host, keeps one source of truth in the comparison.

### PLAT-1066 Knowledge space host parity contract

- **What it does:** tests/knowledge-space-host-parity.test.ts (305 lines) verifies identical mathematical outcomes for Knowledge Space Theory across CLI, MCP, and headless REST.
- **Repo placement:** `apps/web/tests/knowledge-space-host-parity.test.ts` over the kst surfaces in the three hosts.
- **Rules:**
  - KST outcomes (state assessment, fringe computation) must be mathematically identical across hosts; the suite is grounded in the Doignon and Falmagne knowledge-spaces literature it cites.
  - The FSRS-6 scheduler reference is part of the grounded basis; scheduling math agrees with the FSRS surfaces (PLAT-1069).
  - Identical capabilities: a KST operation unavailable on one host is a parity failure, not a feature gap.
- **Acceptance:**
  - [ ] The same assessment input yields the same KST state on all three hosts.
  - [ ] Every KST operation exists on all three hosts.
- **Baseline:** [x] Implemented: `apps/web/tests/knowledge-space-host-parity.test.ts` shipped.
- **Dependencies:** PLAT-1064, DISC-338.
- **Notes:** Mathematical parity is stronger than shape parity: identical numbers, not just identical fields.

### PLAT-1067 Leagues remote API contract

- **What it does:** tests/leagues-remote-api.test.ts (474 lines) drives /api/leagues/remote against an isolated temp database with the remote authority faked at the fetch boundary.
- **Repo placement:** `apps/web/tests/leagues-remote-api.test.ts` over the leagues remote route.
- **Rules:**
  - The remote authority is faked at the fetch boundary, but every envelope is verified with the real core verifier: a passing test proves the stored device key signs in exactly the format the worker's LeagueRoom checks.
  - The signing format is the contract; a key or format drift fails verification, not just comparison.
  - The isolated database (`LEARNING_HUB_DB` temp file) keeps league state hermetic.
  - Error envelopes from the remote side surface honestly (PLAT-984); a failed verification is never retried into acceptance.
- **Acceptance:**
  - [ ] Locally signed envelopes pass the real verifier.
  - [ ] A tampered envelope fails verification at the boundary.
  - [ ] No network beyond the fetch seam.
- **Baseline:** [x] Implemented: `apps/web/tests/leagues-remote-api.test.ts` shipped.
- **Dependencies:** DISC-472 (league remote sync), PLAT-984.
- **Notes:** Verifying with the real verifier against a fake authority is the strongest offline test shape: the crypto is real, the network is not.

### PLAT-1068 Exam prep API contract

- **What it does:** tests/exam-prep-api.test.ts (146 lines) pins the exam-prep API: a read-only day-by-day plan toward an exam date.
- **Repo placement:** `apps/web/tests/exam-prep-api.test.ts` over the exam-prep route.
- **Rules:**
  - The endpoint is read-only: it writes nothing, and the suite asserts that.
  - The plan honors validation, rest days, and daily caps; labels and assumptions ride the response so the UI can show them.
  - The no-review baseline is separated from the plan: the user can see what happens without the plan.
  - The CLI argument parser (`parseExamPrepArgs`) applies the same defaults as the API (date, perDay 30, target 0.85, minGain 0.01, maxReviewsPerCard 3), pinned in tests/exam-prep-cli-args.test.ts so the hosts cannot drift on defaults.
- **Acceptance:**
  - [ ] Planning writes nothing to the database.
  - [ ] Rest days and caps appear in the day-by-day plan.
  - [ ] CLI and API defaults match.
- **Baseline:** [x] Implemented: `apps/web/tests/exam-prep-api.test.ts` and `exam-prep-cli-args.test.ts` shipped.
- **Dependencies:** DISC-522, DISC-523.
- **Notes:** Read-only planning is a trust property: asking "what would it take" never changes anything.

### PLAT-1069 FSRS optimize API contract

- **What it does:** tests/fsrs-optimize-api.test.ts (75 lines) pins the FSRS optimizer route (F-16): GET status and weights, POST optimization, parameter setting, and default reset.
- **Repo placement:** `apps/web/tests/fsrs-optimize-api.test.ts` over the fsrs-optimize route.
- **Rules:**
  - GET returns the FSRS-6 status and current weights.
  - POST runs optimization against the review history and persists the resulting parameters.
  - Individual parameter setting is validated; out-of-range weights are rejected.
  - Default reset restores the FSRS-6 defaults; a user can always get back to baseline.
  - All of it runs against the isolated temp database (F-16 pattern).
- **Acceptance:**
  - [ ] Optimization changes weights only through POST.
  - [ ] A bad weight is rejected.
  - [ ] Reset returns weights to the FSRS-6 defaults.
- **Baseline:** [x] Implemented: `apps/web/tests/fsrs-optimize-api.test.ts` shipped.
- **Dependencies:** DISC-330 (FSRS repo); PLAT-1066.
- **Notes:** Optimized weights are user data; the reset path is the undo that makes experimenting safe.
