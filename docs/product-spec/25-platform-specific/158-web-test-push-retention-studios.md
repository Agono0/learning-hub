# Web test contracts: push API, retention planner, representational fluency, retrieval forgetting, reciprocal teaching

Grounded in `apps/web/tests/{push-api,retention-planner-api,retention-planner-settings-db,representational-fluency-integration,retrieval-forgetting-integration,rt-studio-integration}.test.ts` (read this session).

### PLAT-1204 Push API suite contract

- **What it does:** tests/push-api.test.ts (93 lines) pins the push handler: GET VAPID key availability, POST subscription registration, and DELETE unregistration, against an isolated temp database.
- **Repo placement:** `apps/web/tests/push-api.test.ts` over `src/server/handlers/push/route` and `@learning-hub/db`.
- **Rules:**
  - GET reports VAPID key availability without exposing the private key.
  - POST registers a push subscription; DELETE removes it.
  - Subscriptions persist in the isolated temp database.
- **Acceptance:**
  - [ ] Register then unregister round-trips cleanly.
- **Baseline:** [x] Implemented: `apps/web/tests/push-api.test.ts` shipped.
- **Dependencies:** PLAT-1188, PLAT-983.
- **Notes:** VAPID availability is a capability report, not a key leak; only the public side ever leaves the server.

### PLAT-1205 Retention planner API suite contract

- **What it does:** tests/retention-planner-api.test.ts (63 lines) pins the retention planner handler over mocked data loading: the core fixtures flow through GET and POST untouched.
- **Repo placement:** `apps/web/tests/retention-planner-api.test.ts` over `src/server/handlers/retention-planner/route`, with `@learning-hub/db`'s loadRetentionPlannerData mocked to the core test fixtures (`makeCards`, `makeInput` from packages/core/tests/retention-planner-fixtures).
- **Rules:**
  - The mock loads 120 synthetic cards with cardsTruncated false.
  - GET returns the planner output for the loaded collection; POST runs the planning action.
  - The mock spreads the actual module so unrelated exports survive.
- **Acceptance:**
  - [ ] Planner output derives from the pinned 120-card fixture.
- **Baseline:** [x] Implemented: `apps/web/tests/retention-planner-api.test.ts` shipped.
- **Dependencies:** DISC-330, PLAT-983.
- **Notes:** Mocking at the loader boundary keeps the handler honest while the planning math itself stays pinned in core.

### PLAT-1206 Retention planner settings DB suite contract

- **What it does:** tests/retention-planner-settings-db.test.ts (181 lines) pins the retention planner against the real settings handler and an isolated temp database: actual PUT semantics, the staleness fingerprint, and the guarded apply/restore sequence.
- **Repo placement:** `apps/web/tests/retention-planner-settings-db.test.ts` over `src/server/handlers/{settings,retention-planner}/route` and `@learning-hub/db`.
- **Rules:**
  - Settings PUT is partial, clamped, and validated against the real handler.
  - The staleness fingerprint comes from the real data loader, not a mock.
  - The apply/restore sequence the UI runs is guarded: a stale setting, a rejected partial-failure update, and an intervening change each pin their outcome.
  - Everything runs against the isolated temp database, never the user's collection.
- **Acceptance:**
  - [ ] Stale and conflicting updates are detected and rejected, never silently applied.
- **Baseline:** [x] Implemented: `apps/web/tests/retention-planner-settings-db.test.ts` shipped.
- **Dependencies:** PLAT-1205, PLAT-1142.
- **Notes:** Same conflict doctrine as review undo (PLAT-1142): scheduler settings are high-blast-radius, so staleness is a hard stop.

### PLAT-1207 Representational fluency suite contract

- **What it does:** tests/representational-fluency-integration.test.ts (121 lines) pins the Multi-Representational Fluency Studio: coherence score, coordination gap, fluency index, HUD and studio renders, and the page.
- **Repo placement:** `apps/web/tests/representational-fluency-integration.test.ts` over `@learning-hub/core/representation` (`CALIBRATED_REPRESENTATIONAL_PROBLEMS`, `CANONICAL_MODALITY_CATALOG`, `calculateCrossModalCoherenceScore`, `calculateRepresentationalCoordinationGap`, `calculateRepresentationalFluencyIndex`), the HUD, studio, and `app/representations/page`.
- **Rules:**
  - The three core metrics compute over the calibrated problems and modality catalog.
  - The HUD renders the metrics SSR; the studio and page render SSR-safe.
- **Acceptance:**
  - [ ] Metric fixtures match their pinned values.
- **Baseline:** [x] Implemented: `apps/web/tests/representational-fluency-integration.test.ts` shipped.
- **Dependencies:** PLAT-1201, DISC-338.
- **Notes:** Fluency is cross-modal: the coordination gap measures whether a learner can move between representations, not just use one.

### PLAT-1208 Retrieval forgetting integration suite contract

- **What it does:** tests/retrieval-forgetting-integration.test.ts (199 lines) pins the retrieval-induced forgetting guard through every surface: web handler, page, nav entry, MCP tools, and CLI command, against one temp SQLite database.
- **Repo placement:** `apps/web/tests/retrieval-forgetting-integration.test.ts` over `src/server/handlers/retrieval-forgetting/route`, `app/retrieval-forgetting/page`, `mcp/src/tools/retrieval-forgetting`, and `cli/src/commands/retrieval-forgetting`.
- **Rules:**
  - One feature, four surfaces: handler, page (SSR), MCP tools, and CLI all expose the same guard.
  - All surfaces run against the same isolated temp database.
  - The nav entry registers the page.
- **Acceptance:**
  - [ ] All four surfaces agree on the same guard state.
- **Baseline:** [x] Implemented: `apps/web/tests/retrieval-forgetting-integration.test.ts` shipped.
- **Dependencies:** PLAT-1201, DISC-662.
- **Notes:** Retrieval-induced forgetting is the interference cousin (DISC-662): practicing some facts suppresses related unpracticed ones, so the guard watches for it.

### PLAT-1209 RT studio integration suite contract

- **What it does:** tests/rt-studio-integration.test.ts (180 lines) pins the Reciprocal Teaching and Dialogic Questioning Studio: canonical passages, session evaluation, HUD and studio renders, the page, nav registration, and the handler.
- **Repo placement:** `apps/web/tests/rt-studio-integration.test.ts` over `@learning-hub/core/reciprocal-teaching` (`CANONICAL_TEXT_PASSAGES`, `evaluateReciprocalSession`), the HUD, studio, `app/reciprocal-teaching/page`, and `src/server/handlers/reciprocal-teaching/route`.
- **Rules:**
  - Canonical text passages drive the session; `evaluateReciprocalSession` scores the four strategies.
  - The HUD and studio render SSR-safe; the page registers in ALL_NAV_ITEMS.
  - GET and POST round-trip passage and session traffic.
- **Acceptance:**
  - [ ] Session evaluation covers the four reciprocal-teaching strategies.
- **Baseline:** [x] Implemented: `apps/web/tests/rt-studio-integration.test.ts` shipped.
- **Dependencies:** PLAT-1201, DISC-620.
- **Notes:** Reciprocal teaching's four moves (question, summarize, clarify, predict) are the scored rubric; a session missing one scores accordingly.
