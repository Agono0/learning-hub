# Web test contracts: workload, worked-example, ZPD studios and updates settings

Grounded in `apps/web/tests/{workload-api,workload-studio-integration,worked-example-studio-integration,zpd-studio-integration,updates-settings}.test.ts` (read this session).

### PLAT-1230 Workload API contract

- **What it does:** tests/workload-api.test.ts (122 lines) pins the Workload Balancer API: review-load forecasting (GET and POST), load balancing over fuzz windows, backlog recovery, and the rule that only due dates shift.
- **Repo placement:** `apps/web/tests/workload-api.test.ts` over the workload handlers, isolated temp SQLite, no network.
- **Rules:**
  - Forecasting works over GET and POST with the same results.
  - Balancing shifts only due dates; every other card field is preserved (the suite names this Rule 7, the repo's own convention).
  - Backlog recovery spreads overdue work without exceeding caps.
- **Acceptance:**
  - [ ] Fuzzed balancing windows shift due dates only.
- **Baseline:** [x] Implemented: `apps/web/tests/workload-api.test.ts` shipped.
- **Dependencies:** PLAT-1159, DISC-330.
- **Notes:** The due-only rule is what makes rebalancing safe: content, stability, and history never move.

### PLAT-1231 Workload studio contract

- **What it does:** tests/workload-studio-integration.test.ts (128 lines) pins the Workload Balancer Studio: 14-to-90-day review forecasting, easy-days scheduling, and backlog recovery over the core functions.
- **Repo placement:** `apps/web/tests/workload-studio-integration.test.ts` over the workload core (balanceWorkload, catchUpBacklog, forecastWorkload, workloadBalanceSchema, WorkloadCardItem).
- **Rules:**
  - forecastWorkload projects 14 to 90 days; workloadBalanceSchema validates balance inputs.
  - catchUpBacklog recovers overdue queues within the pinned caps.
  - The studio renders the forecast from the same core functions the API uses (PLAT-1230).
- **Acceptance:**
  - [ ] Forecasts and balances match pinned values on the fixture card sets.
- **Baseline:** [x] Implemented: `apps/web/tests/workload-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1230, DISC-330.
- **Cross-references:** Test-side pair of PLAT-1385 (canonical implementation entry).
- **Notes:** Easy days are a first-class output: the balancer can schedule rest, not just work.

### PLAT-1232 Worked-example studio contract

- **What it does:** tests/worked-example-studio-integration.test.ts (83 lines) pins the Cognitive Load & Worked-Example Scaffolding web surfaces: FadedScaffoldingHUD and the studio over the core load calculator.
- **Repo placement:** `apps/web/tests/worked-example-studio-integration.test.ts` over `src/ui/FadedScaffoldingHUD`, `src/components/WorkedExampleStudio`, and `@learning-hub/core/scaffolding` (calculateCognitiveLoad).
- **Rules:**
  - calculateCognitiveLoad takes element interactivity, stage, learner expertise, and subgoal-label flags; the pinned fixture scores a stage-2 novice with subgoal labels.
  - HUD and studio render via SSR (PLAT-987) from core output only.
- **Acceptance:**
  - [ ] The pinned load input produces the expected scaffolding level in the render.
- **Baseline:** [x] Implemented: `apps/web/tests/worked-example-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Notes:** Fading is load-driven: the same score that picks a worked example decides when to withdraw it.

### PLAT-1233 ZPD studio contract

- **What it does:** tests/zpd-studio-integration.test.ts (138 lines) pins the Dynamic Assessment & Zone of Proximal Development Studio: metrics, HUD, studio, page render, and nav registration.
- **Repo placement:** `apps/web/tests/zpd-studio-integration.test.ts` over `@learning-hub/core/dynamic-assessment` (calculateZpdMetrics), `src/ui/DynamicAssessmentHUD`, `src/components/DynamicAssessmentStudio`, `app/zpd/page`, and `src/components/nav` (ALL_NAV_ITEMS).
- **Rules:**
  - calculateZpdMetrics drives the HUD and studio renders.
  - The zpd page renders under SSR discipline (PLAT-987).
  - The studio is registered in ALL_NAV_ITEMS so it is reachable from the app shell.
- **Acceptance:**
  - [ ] Nav contains the zpd entry; page and HUD render from pinned metrics.
- **Baseline:** [x] Implemented: `apps/web/tests/zpd-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-987, DISC-338.
- **Notes:** Nav registration is pinned in the same suite as rendering, so a page cannot silently become unreachable.

### PLAT-1234 Updates settings contract

- **What it does:** tests/updates-settings.test.ts (132 lines) pins Settings > Updates: SSR-safe section render, the device-local settings store, and the Play-store channel gate.
- **Repo placement:** `apps/web/tests/updates-settings.test.ts` over the UpdatesSettingsSection component and `@/lib/updates` (the suite header names the repo's own ticket O1-14 as its context).
- **Rules:**
  - The section renders with renderToString and no browser APIs at render time; storage and platform reads are effect-only (PLAT-987).
  - The settings store pins defaults, round-trip, corrupted-JSON fallback, and node-env safety.
  - With LH_UPDATE_CHANNEL=play baked in, the section renders a read-only callout with disabled controls.
- **Acceptance:**
  - [ ] Corrupted stored JSON falls back to defaults.
  - [ ] The play channel renders read-only.
- **Baseline:** [x] Implemented: `apps/web/tests/updates-settings.test.ts` shipped.
- **Dependencies:** PLAT-1221, PLAT-987.
- **Notes:** The Play gate is a store-policy requirement: a sideloaded update path must not appear in a Play-distributed build.
