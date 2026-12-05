# Platform UI: web components M (command palette, push settings, spatial cognition studio, model inquiry studio, insights section)

Grounded in `apps/web/src/components/{CommandPalette,PushSettingsPanel,SpatialCognitionStudio,ModelInquiryStudio,InsightsSection}.tsx` (read this session).

### PLAT-1401 Command palette contract

- **What it does:** CommandPalette.tsx (381 lines) is the Cmd+K / Ctrl+K command palette for page jumps, quick actions, and full-text search.
- **Repo placement:** `apps/web/src/components/CommandPalette.tsx`.
- **Rules:**
  - Full-text search runs across all 17 knowledge surfaces through `/api/search` (FTS5), with an honest no-results state and the engine mode surfaced per group.
  - Recent searches are device-local, capped at 5 and clearable, and are loaded only after mount so SSR never reads localStorage.
  - The palette is built on cmdk, sources navigation entries from `NAV`, and is mounted once in the AppShell.
  - Search hit kinds are labelled through `SEARCH_KIND_LABELS`.
- **Acceptance:**
  - [ ] Cmd+K / Ctrl+K opens the palette from any page inside the AppShell.
  - [ ] A query with no matches shows the honest no-results state, and a submitted search is remembered in the device-local recents (max 5).
- **Baseline:** [x] Implemented: `apps/web/src/components/CommandPalette.tsx` shipped.
- **Dependencies:** `/api/search` route; `@/lib/recent-searches`; `@/lib/search-kinds`; apiGet transport seam (PLAT-1375).
- **Notes:** Recents live in `getRecentSearches` / `rememberSearch` / `clearRecentSearches`.

### PLAT-1402 Push settings panel contract

- **What it does:** PushSettingsPanel.tsx (83 lines) subscribes this browser to web-push reminders delivered by the headless server.
- **Repo placement:** `apps/web/src/components/PushSettingsPanel.tsx`.
- **Rules:**
  - Push delivery requires VAPID keys configured on the server; the panel reads the public key from `GET /api/push` and treats a null key as the not-configured state.
  - States are calm and honest: unsupported, not configured, and enabled are each shown as-is.
  - Subscription uses `isPushSupported`, `isPushSubscribed`, and `subscribeToPush` from `@/platform/pwa`, and enabling throws when the installation has no VAPID public key.
  - The panel is wrapped in the shared `PermissionGate` from `@/ui`.
- **Acceptance:**
  - [ ] With no VAPID key configured, the panel shows the not-configured state and never attempts a subscription.
  - [ ] With push unsupported by the browser, the panel shows the unsupported state.
- **Baseline:** [x] Implemented: `apps/web/src/components/PushSettingsPanel.tsx` shipped.
- **Dependencies:** `/api/push` route; `@/platform/pwa`; apiGet/apiSend transport seam (PLAT-1375).
- **Notes:** Server-side VAPID configuration is an installation concern, not a client default.

### PLAT-1403 Spatial cognition studio contract

- **What it does:** SpatialCognitionStudio.tsx (1027 lines) is the interactive 3D model-checking and kinematic simulation studio with an FSRS-6 spatial retention deck.
- **Repo placement:** `apps/web/src/components/SpatialCognitionStudio.tsx`.
- **Rules:**
  - All computation lives in `@learning-hub/core/spatial`: `calculateMentalRotationVelocity`, `calculateSpatialVisualizationMetrics`, `generateShepardMetzlerTrial`, `generateFSRSSpatialDeck`, `generateVoxelFaces`, `solveKinematicChain`, plus the `CANONICAL_SHEPARD_METZLER_SHAPES` and `MULTIDISCIPLINARY_SPATIAL_SCENARIOS` catalogs.
  - Display goes through `SpatialCognitionHUD` from `@/ui`, following the HUD family pattern: core computes, UI displays (PLAT-1375).
  - The header cites Shepard and Metzler 1971 (mental rotation), Hegarty 2004 (mechanical reasoning by mental simulation), and Tversky 1993 and 2005 (spatial schemas) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] A generated Shepard-Metzler trial renders and scores a rotation attempt.
  - [ ] The studio can export a generated FSRS-6 spatial deck.
- **Baseline:** [x] Implemented: `apps/web/src/components/SpatialCognitionStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/spatial`; `SpatialCognitionHUD` (PLAT-1375).
- **Cross-references:** PLAT-1216 pins the test file.
- **Notes:** Typed across `FSRSSpatialFlashcard`, `KinematicChainState`, `PolycubeShape`, `RotationEuler`, and `RotationPerformanceAttempt` from core.

### PLAT-1404 Model inquiry studio contract

- **What it does:** ModelInquiryStudio.tsx (822 lines) is the gedanken-experiment studio for perturbing and stress-testing mental models.
- **Repo placement:** `apps/web/src/components/ModelInquiryStudio.tsx`.
- **Rules:**
  - The session walks four phases in order: `initial_model`, `extreme_perturbation`, `simulative_animation`, `bridging_synthesis`.
  - All computation lives in `@learning-hub/core/model-inquiry`: `GEDANKEN_SCENARIOS`, `getGedankenScenario`, `perturbExtremeCase`, `simulateMentalAnimation`, `evaluateInquirySession`, and `generateModelInquiryFsrsDeck`.
  - Display goes through `ModelInquiryHUD` from `@/ui`, following the HUD family pattern (PLAT-1375).
  - A session can be evaluated and exported as a generated FSRS deck.
- **Acceptance:**
  - [ ] The studio advances through all four phases for a selected scenario.
  - [ ] `evaluateInquirySession` scores a completed session and the FSRS deck export succeeds.
- **Baseline:** [x] Implemented: `apps/web/src/components/ModelInquiryStudio.tsx` shipped.
- **Dependencies:** `@learning-hub/core/model-inquiry`; `ModelInquiryHUD` (PLAT-1375).
- **Cross-references:** PLAT-1211 pins the test file.
- **Notes:** Phase 1 ships with a seeded intuition note about heavy objects and gravitational mass.

### PLAT-1405 Insights section contract

- **What it does:** InsightsSection.tsx (105 lines) shows honest cross-metric correlations from the user's own logs: sleep, exercise, and mood against retention and focus.
- **Repo placement:** `apps/web/src/components/InsightsSection.tsx`.
- **Rules:**
  - Data comes from `GET /api/insights` with a 5-minute staleTime.
  - Each insight carries `r` (correlation, nullable), `n` (sample size), a `direction` of positive, negative, or none, a `statement`, and a `caveat`.
  - Small samples are labelled as such, and the copy never presents correlation as causation.
  - The response also reports `daysWithRetention` so the section can frame coverage honestly.
- **Acceptance:**
  - [ ] Insights render with their sample size and caveat visible.
  - [ ] A null correlation renders as direction none, not as a positive or negative claim.
- **Baseline:** [x] Implemented: `apps/web/src/components/InsightsSection.tsx` shipped.
- **Dependencies:** `/api/insights` route; apiGet transport seam (PLAT-1375).
- **Notes:** Tone styling maps positive, negative, and none to distinct muted treatments.
