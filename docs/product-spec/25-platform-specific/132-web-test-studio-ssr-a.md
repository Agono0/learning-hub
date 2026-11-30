# Web test-encoded contracts: SSR studio surfaces (CAT, analogy, anchored, apprenticeship, coherence HUD)

Grounded in `apps/web/tests/{adaptive-exam-studio-integration,analogy-studio-integration,anchored-studio-integration,apprenticeship-studio-integration,cardiac-coherence-hud}.test.ts` (read this session).

### PLAT-1075 Adaptive exam studio contract

- **What it does:** tests/adaptive-exam-studio-integration.test.ts (70 lines) pins the Computerized Adaptive Testing and IRT surfaces: AdaptiveExamHUD and AdaptiveExamStudio render from calibrated item banks.
- **Repo placement:** `apps/web/tests/adaptive-exam-studio-integration.test.ts` over `src/ui/AdaptiveExamHUD.tsx` and `src/components/AdaptiveExamStudio.tsx`.
- **Rules:**
  - The HUD renders latent ability theta, percentile rank, and the SEM precision meter from props, via SSR (`renderToString`).
  - Items come from `CALIBRATED_QUESTION_BANKS` in `@learning-hub/core/practice`; the studio never invents items client-side.
  - SSR must not crash on a valid item; the suite renders with a real bank item.
  - The precision meter reflects SEM: lower SEM renders as higher precision.
- **Acceptance:**
  - [ ] The HUD SSR output includes theta, percentile, and SEM.
  - [ ] The studio renders with a calibrated bank item.
- **Baseline:** [x] Implemented: `apps/web/tests/adaptive-exam-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987 (SSR discipline), DISC-522 (readiness).
- **Notes:** IRT surfaces expose real psychometrics; the HUD is pinned so the numbers shown are the engine's numbers.

### PLAT-1076 Analogy studio contract

- **What it does:** tests/analogy-studio-integration.test.ts (60 lines) pins the Analogical Transfer and Schema Induction studio: HUD and Studio SSR from calibrated analogical suites.
- **Repo placement:** `apps/web/tests/analogy-studio-integration.test.ts` over `src/ui/AnalogicalTransferHUD.tsx` and `src/components/AnalogicalTransferStudio.tsx`.
- **Rules:**
  - The HUD renders the Gentner Systematicity score and the transfer forecast from props.
  - Suites come from `CALIBRATED_ANALOGICAL_SUITES` in the core structure-mapping engine; scoring is core-side.
  - SSR renders without crashing on calibrated data.
  - The studio wires the engine's evaluation, not a local reimplementation.
- **Acceptance:**
  - [ ] HUD output includes the systematicity score and forecast.
  - [ ] Studio renders a calibrated suite.
- **Baseline:** [x] Implemented: `apps/web/tests/analogy-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987.
- **Notes:** Calibrated suites keep the studio's difficulty honest; ad-hoc analogies would make scores incomparable across sessions.

### PLAT-1077 Anchored instruction studio contract

- **What it does:** tests/anchored-studio-integration.test.ts (184 lines) pins the Anchored Instruction and Situated Problem-Solving studio: engine, HUD, Studio, and page.
- **Repo placement:** `apps/web/tests/anchored-studio-integration.test.ts` over the anchored surfaces and `app/anchored/page.tsx`.
- **Rules:**
  - Cases come from `CANONICAL_MACROCONTEXT_CASES` in `@learning-hub/core/anchored`; evaluation runs through `evaluateAnchoredSolution` with a typed `LearnerSolutionSubmission`.
  - HUD, Studio, and the page all render via SSR; the page wires the studio, not a parallel implementation.
  - Submissions validate before evaluation; malformed submissions fail at the boundary.
  - Evaluation output feeds the HUD's displayed scores directly.
- **Acceptance:**
  - [ ] A canonical case renders through the page.
  - [ ] A submission evaluates through the core engine.
  - [ ] A malformed submission is rejected.
- **Baseline:** [x] Implemented: `apps/web/tests/anchored-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, PLAT-983.
- **Cross-references:** Test-side pair of PLAT-1419 (canonical implementation entry).
- **Notes:** Page-level coverage matters: wiring bugs live between the studio and the route, not inside either.

### PLAT-1078 Cognitive apprenticeship studio contract

- **What it does:** tests/apprenticeship-studio-integration.test.ts (80 lines) pins the Cognitive Apprenticeship and Expert Modeling studio, including its navigation registration.
- **Repo placement:** `apps/web/tests/apprenticeship-studio-integration.test.ts` over the apprenticeship surfaces, `app/apprenticeship/page.tsx`, and `src/components/nav.ts`.
- **Rules:**
  - Sessions come from `CALIBRATED_APPRENTICESHIP_SUITES` and the `CognitiveApprenticeshipSession` type in `@learning-hub/core/apprenticeship`.
  - HUD, Studio, and page render via SSR.
  - The studio is registered in `ALL_NAV_ITEMS`; an unregistered studio is unreachable and fails this suite.
  - The page wires the studio component, keeping one implementation.
- **Acceptance:**
  - [ ] The studio appears in the nav registry.
  - [ ] Page, studio, and HUD render from calibrated data.
- **Baseline:** [x] Implemented: `apps/web/tests/apprenticeship-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1077 (page-wiring doctrine), PLAT-987.
- **Cross-references:** Test-side pair of PLAT-1414 (canonical implementation entry).
- **Notes:** Nav registration is pinned because an unlinked feature is a dead feature, however good its engine.

### PLAT-1079 Cardiac coherence HUD contract

- **What it does:** tests/cardiac-coherence-hud.test.ts (80 lines) pins the CardiacCoherenceHUD: it renders resting metrics from inter-beat intervals without crashing.
- **Repo placement:** `apps/web/tests/cardiac-coherence-hud.test.ts` over `src/ui/CardiacCoherenceHUD.tsx`.
- **Rules:**
  - The HUD computes its display from `interBeatIntervals` props; the suite feeds a realistic series (800ms neighborhood) and asserts the render.
  - Default resting metrics render when no session data exists; an empty or minimal input never crashes.
  - SSR via `renderToString`; no browser APIs are touched at render.
  - Metrics shown are derived from the intervals, not stored props that could disagree.
- **Acceptance:**
  - [ ] A realistic interval series renders.
  - [ ] Default resting state renders.
  - [ ] SSR output contains the derived metrics.
- **Baseline:** [x] Implemented: `apps/web/tests/cardiac-coherence-hud.test.ts` shipped.
- **Dependencies:** PLAT-987; physio surfaces (DISC-518).
- **Notes:** Derived-at-render keeps the HUD honest when the underlying physio data updates mid-session.
