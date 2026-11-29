# Web test contracts: onboarding SP step, permission center, PF/PI studios, prototype-exemplar API

Grounded in `apps/web/tests/{onboarding-sp-step,permission-center,pf-studio-integration,pi-studio-integration,prototype-exemplar-studio-integration}.test.ts` (read this session).

### PLAT-1199 Onboarding SP step suite contract

- **What it does:** tests/onboarding-sp-step.test.ts (54 lines) pins the onboarding SP first-run step (S3-40): SSR of the optional project and task capture with honest placeholders, create gated on content, and the parsed preview helper.
- **Repo placement:** `apps/web/tests/onboarding-sp-step.test.ts` over `src/components/onboarding/SpFirstRunStep` (`SpFirstRunStep`, `parsedSpTask`).
- **Rules:**
  - The step renders SSR-safe with pending queries; placeholders are honest about being optional.
  - Create is gated on actual content: an empty capture cannot submit.
  - `parsedSpTask` parses the capture preview; the create wire path mirrors the AddTaskBar contract (PLAT-1156).
  - The wizard splice (step 5 of 5, arithmetic navigation) is pinned by the wizard's own integration surface.
- **Acceptance:**
  - [ ] Empty captures render no create affordance.
- **Baseline:** [x] Implemented: `apps/web/tests/onboarding-sp-step.test.ts` shipped.
- **Dependencies:** PLAT-1156, PLAT-987.
- **Notes:** Optional means optional: the step must never read as required setup.

### PLAT-1200 Permission center suite contract

- **What it does:** tests/permission-center.test.ts (99 lines) pins the Permission Center: the runtime adapter's pure surface in a node environment, snapshot hardening, and the wiring contract between catalog, hooks, and components.
- **Repo placement:** `apps/web/tests/permission-center.test.ts` over `@learning-hub/core/permissions` (`PERMISSION_CATALOG`, `PERMISSION_IDS`, `emptySnapshot`, `nextPermissionToAsk`, `permissionReadiness`, `PermissionSnapshot`) and the runtime adapter (`currentPlatform`, `detectPermissions`, `getPermissionPrefs`, `isAndroid`, `recordPermissionDecision`).
- **Rules:**
  - The catalog and PERMISSION_IDS agree; `emptySnapshot` is the hardened default before any detection runs.
  - `nextPermissionToAsk` picks the next ask from a snapshot; `permissionReadiness` reports readiness.
  - The adapter surface runs in node (no window): platform detection and prefs reads fail safe.
  - `recordPermissionDecision` persists decisions through the adapter.
- **Acceptance:**
  - [ ] Empty snapshots yield a defined next-ask or a clean done state.
  - [ ] The adapter never throws in a windowless environment.
- **Baseline:** [x] Implemented: `apps/web/tests/permission-center.test.ts` shipped.
- **Dependencies:** DISC-639, PLAT-987.
- **Notes:** Same fail-safe posture as device-local stores: unknown platform means unknown permissions, never a crash.

### PLAT-1201 PF studio integration suite contract

- **What it does:** tests/pf-studio-integration.test.ts (158 lines) pins the Productive Failure and Canonical Consolidation Studio: HUD and studio SSR renders, the page, nav registration, and the handler.
- **Repo placement:** `apps/web/tests/pf-studio-integration.test.ts` over `@learning-hub/core/productive-failure` (`calculatePFMetrics`, `getCanonicalPFScenarios`), `src/ui/ProductiveFailureHUD`, `src/components/ProductiveFailureStudio`, `app/productive-failure/page`, and `src/server/handlers/productive-failure/route`.
- **Rules:**
  - The HUD renders SSR from metrics computed over a canonical scenario's exemplar student representations.
  - The studio and page render SSR-safe; the page is registered in ALL_NAV_ITEMS.
  - The GET and POST handlers round-trip scenario and evaluation traffic.
- **Acceptance:**
  - [ ] HUD metrics derive from the canonical scenario fixture.
  - [ ] The page resolves in the nav registry.
- **Baseline:** [x] Implemented: `apps/web/tests/pf-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1191, PLAT-987.
- **Notes:** The studio integration pattern is uniform across suites: core metrics, HUD render, page render, nav registration, handler round-trip.

### PLAT-1202 PI studio integration suite contract

- **What it does:** tests/pi-studio-integration.test.ts (141 lines) pins the Peer Instruction and Interactive ConcepTest Studio: HUD and studio SSR renders, the page, nav registration, and the handler.
- **Repo placement:** `apps/web/tests/pi-studio-integration.test.ts` over `@learning-hub/core/peer-instruction` (`calculatePIMetrics`, `getCanonicalConcepTestSuites`), `src/ui/PeerInstructionHUD`, `src/components/PeerInstructionStudio`, `app/peer-instruction/page`, and `src/server/handlers/peer-instruction/route`.
- **Rules:**
  - Canonical ConcepTest suites drive the metrics the HUD renders.
  - The studio and page render SSR-safe; the page is registered in ALL_NAV_ITEMS.
  - The GET and POST handlers round-trip suite and vote traffic.
- **Acceptance:**
  - [ ] The vote round-trip reflects in recomputed metrics.
- **Baseline:** [x] Implemented: `apps/web/tests/pi-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1201, DISC-604.
- **Notes:** Peer instruction's value is the vote-discuss-revote loop; the handler contract pins both vote rounds, not just the final answer.

### PLAT-1203 Prototype exemplar studio suite contract

- **What it does:** tests/prototype-exemplar-studio-integration.test.ts (274 lines) pins the Prototype and Exemplar Categorization API: GET listing, and POST actions evaluate, plan, and deck, with invalid payloads failing 400.
- **Repo placement:** `apps/web/tests/prototype-exemplar-studio-integration.test.ts` over `src/server/handlers/prototype-exemplar/route` and the core categorization sets (`BIRD_TYPICALITY_SET`, `RULE_BOUNDARY_SET`, `CANONICAL_CATEGORIZATION_SETS`).
- **Rules:**
  - GET returns all 5 canonical category sets.
  - POST with action evaluate computes TSC/CTS/MCD/CRI metrics, the maturity band, model comparison, and divergent items.
  - POST with action plan returns the model-discriminating trial sequence.
  - POST with action deck synthesizes the FSRS deck.
  - Bad actions, out-of-scale ratings, and unknown categories each fail 400.
- **Acceptance:**
  - [ ] All four actions and all three 400 paths pin.
- **Baseline:** [x] Implemented: `apps/web/tests/prototype-exemplar-studio-integration.test.ts` shipped.
- **Dependencies:** DISC-593, DISC-611, PLAT-983.
- **Notes:** The plan action is the interesting one: it picks the trial that best separates prototype from exemplar models of the learner.
