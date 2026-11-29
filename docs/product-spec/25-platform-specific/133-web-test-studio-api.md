# Web test-encoded contracts: API-driven studios (causal, collaborative, CPS, epistemic, commute)

Grounded in `apps/web/tests/{causal-studio-integration,collaborative-studio-integration,complex-problem-solving-studio-integration,epistemic-studio-integration,commute-partial-failure}.test.ts` (read this session).

### PLAT-1080 Causal studio API contract

- **What it does:** tests/causal-studio-integration.test.ts (117 lines) pins the Structural Causal and Counterfactual studio: GET /api/causal returns an initialized structural causal model with diagnostics and a default baseline.
- **Repo placement:** `apps/web/tests/causal-studio-integration.test.ts` over the causal route.
- **Rules:**
  - GET returns 200 with the envelope carrying the initialized SCM, its diagnostics, and a default baseline; the fields are pinned, not sampled.
  - The model initializes deterministically; two GETs return the same baseline.
  - Counterfactual evaluation goes through the core engine; the route adds no math of its own.
  - Invalid POST bodies are 400 envelopes (PLAT-984).
- **Acceptance:**
  - [ ] GET includes model, diagnostics, and baseline.
  - [ ] Repeated GETs agree.
  - [ ] Bad POST input is a 400.
- **Baseline:** [x] Implemented: `apps/web/tests/causal-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-984, DISC-338.
- **Notes:** A default baseline in the response lets the studio render meaningfully before the user configures anything.

### PLAT-1081 Collaborative studio API contract

- **What it does:** tests/collaborative-studio-integration.test.ts (165 lines) pins the Collaborative Scripts and Transactive Discourse endpoint: scenario listing, evaluation metrics, partner turns, and deck creation.
- **Repo placement:** `apps/web/tests/collaborative-studio-integration.test.ts` over the collaborative route.
- **Rules:**
  - GET returns all 5 canonical scenarios.
  - POST with action 'evaluate' computes the discourse metrics: TDI, EED, SCR, CEI, and a maturity rating.
  - POST with action 'partner' generates an automated Socratic peer turn.
  - POST with action 'deck' creates a calibrated FSRS-6 deck from the session.
  - An invalid payload is handled gracefully with a 400, never a 500.
- **Acceptance:**
  - [ ] All four POST actions behave as documented.
  - [ ] The scenario list has exactly the canonical five.
  - [ ] Garbage input is a 400.
- **Baseline:** [x] Implemented: `apps/web/tests/collaborative-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-984, DISC-330 (FSRS-6 decks).
- **Notes:** The deck action is the loop-closer: discourse sessions become reviewable cards, so the studio feeds the scheduler.

### PLAT-1082 Complex problem solving studio contract

- **What it does:** tests/complex-problem-solving-studio-integration.test.ts (141 lines) pins the CPS and Micro-World studio: GET lists all 5 canonical scenarios or a single scenario by id.
- **Repo placement:** `apps/web/tests/complex-problem-solving-studio-integration.test.ts` over the complex-problem-solving route.
- **Rules:**
  - GET without an id returns all 5 canonical Micro-World scenarios; GET with an id returns that one.
  - An unknown id is a 404, not an empty 200.
  - Scenario state transitions run through the core Micro-World engine; the route is a thin adapter.
  - The envelope shape (PLAT-984) carries the scenario payload.
- **Acceptance:**
  - [ ] List returns five scenarios.
  - [ ] Single-id fetch returns the right scenario.
  - [ ] Unknown id is a 404.
- **Baseline:** [x] Implemented: `apps/web/tests/complex-problem-solving-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-984, DISC-338.
- **Cross-references:** Test-side pair of PLAT-1413 (canonical implementation entry).
- **Notes:** Micro-worlds are stateful simulations; keeping the state machine in core is what makes the CLI and MCP versions agree.

### PLAT-1083 Epistemic studio API contract

- **What it does:** tests/epistemic-studio-integration.test.ts (105 lines) pins the Epistemic Network Analysis studio: GET /api/epistemic returns an initialized model and the standard codes.
- **Repo placement:** `apps/web/tests/epistemic-studio-integration.test.ts` over the epistemic route.
- **Rules:**
  - GET returns 200 with the initialized ENA model and the standard code set; the codes are the pinned vocabulary the analysis uses.
  - Model initialization is deterministic; the initial state is documented and stable.
  - Analysis POSTs run through the core ENA engine (parity with the advanced cognitive parity suite, PLAT-1064).
  - Invalid input is a 400 envelope.
- **Acceptance:**
  - [ ] GET includes model and standard codes.
  - [ ] Analysis output matches the core engine.
- **Baseline:** [x] Implemented: `apps/web/tests/epistemic-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1064, PLAT-984.
- **Notes:** ENA's codes are a research vocabulary; pinning them keeps exports comparable with published analyses.

### PLAT-1084 Commute partial failure contract

- **What it does:** tests/commute-partial-failure.test.ts (75 lines) pins POST /api/audio/circadian/commute: once reviews are committed, a failure in follow-up bookkeeping must not surface as a 500.
- **Repo placement:** `apps/web/tests/commute-partial-failure.test.ts` over the commute route.
- **Rules:**
  - Reviews commit first; only then does follow-up bookkeeping run (session log, TMR cue minting).
  - If bookkeeping throws (the suite forces `mintTmrCues` to throw), the response is still success for the committed reviews: the client must never see a failure that would make it offer retry and grade the same cards twice.
  - The suite uses an isolated temp database; the failure is injected at the db module seam.
  - The failed bookkeeping is logged for later reconciliation, not lost.
- **Acceptance:**
  - [ ] A bookkeeping failure after commit returns success.
  - [ ] The committed reviews stay committed.
  - [ ] No double-grading path exists.
- **Baseline:** [x] Implemented: `apps/web/tests/commute-partial-failure.test.ts` shipped.
- **Dependencies:** PLAT-1040 (exactly-once grading doctrine), DISC-540 (TMR cues).
- **Notes:** This is the distributed-systems cardinal sin, double application via client retry, designed out and pinned by test.
