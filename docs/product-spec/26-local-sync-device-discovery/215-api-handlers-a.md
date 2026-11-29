# Device sync: API handlers A (achievements, ai chat, analytics, anchored, anki connect)

Grounded in `apps/web/src/server/handlers/{achievements/achievements/route.ts,ai/chat/route.ts,analytics/analytics/route.ts,anchored/anchored/route.ts,anki/connect/route.ts}` (read this session).

### DISC-946 Achievements route contract

- **What it does:** achievements/route.ts (15 lines) serves `GET /api/achievements`: the catalog with a live unlock check from real aggregates.
- **Repo placement:** `apps/web/src/server/handlers/achievements/achievements/route.ts`.
- **Rules:**
  - `evaluateAndUnlockAchievements` from `@learning-hub/db` returns catalog, stats, and newlyUnlocked in one pass.
  - For each newly unlocked key, the route emits `achievement.unlocked` on the core eventBus after the write, so listeners (plugins, sounds) see fact-after-write.
- **Acceptance:**
  - [ ] The response carries catalog, stats, and newlyUnlocked.
  - [ ] Each new unlock emits exactly one event.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/achievements/achievements/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; core eventBus; `@/lib/api` withRoute.
- **Notes:** Unlock evaluation lives in the db layer, not the route.

### DISC-947 AI chat route contract

- **What it does:** ai/chat/route.ts (234 lines) is `POST /api/ai/chat`: the streaming Socratic tutor and Feynman student chat.
- **Repo placement:** `apps/web/src/server/handlers/ai/chat/route.ts`.
- **Rules:**
  - Body: optional sessionId, kind tutor or feynman, optional contextType and contextId, and messages.
  - RAG: the top-10 note snippets matching the student's last message are injected into the system prompt; sessions persist into chat_sessions and hintsUsed increments when the student asks for a hint.
  - Provider-agnostic: streams through the AIClient port's optional `streamChat`; non-streaming providers fall back to a single generateText chunk. No AI SDK import here; the SDK lives in `@learning-hub/ai-adapters`, imported once via `@/lib/ai`.
  - History contract: the client sends its full transcript every send, but the server persists only the suffix the session row lacks (`messages.slice(priorMessages.length)`), because appending the whole transcript duplicated it O(n^2), per the header.
- **Acceptance:**
  - [ ] Repeated sends persist only new messages.
  - [ ] A non-streaming provider still returns a complete reply.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/ai/chat/route.ts` shipped.
- **Dependencies:** `@learning-hub/ai-adapters` via `@/lib/ai`; chat_sessions repo.
- **Notes:** The suffix-persistence rule is the key integrity rule.

### DISC-948 Analytics route contract

- **What it does:** analytics/route.ts (181 lines) is `GET /api/analytics?tzOffset=N`: every chart dataset in one call, computed from real rows.
- **Repo placement:** `apps/web/src/server/handlers/analytics/analytics/route.ts`.
- **Rules:**
  - Reads cards, focusSessions, and revlog through drizzle and computes all datasets through core: `calibrationByCard`, `calibrationCurve`, `computeCalibrationMetrics`, `focusLeakTrend`, `forecastHistogram`, `heatmapData`, `hourOfDayAccuracy`, `learningScore`, and `timeOfDayPerformance`.
  - Timezone handling comes from `tzOffsetFromQuery`.
- **Acceptance:**
  - [ ] One GET returns every chart dataset.
  - [ ] Datasets derive from real revlog and session rows.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/analytics/analytics/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; `@learning-hub/core` analytics; `@/lib/api`.
- **Notes:** Consumed by the analytics glimpse widget (DISC-904) and the analytics page.

### DISC-949 Anchored route contract

- **What it does:** anchored/route.ts (97 lines) is the runtime-neutral handler for anchored instruction: GET retrieves canonical macrocontext cases; POST evaluates situated problem-solving solutions (EIER, SGAI, CPR, IKRS), runs sensitivity simulations, and exports calibrated FSRS decks.
- **Repo placement:** `apps/web/src/server/handlers/anchored/anchored/route.ts`.
- **Rules:**
  - Compute delegates to `@learning-hub/core/anchored`: `CANONICAL_MACROCONTEXT_CASES`, `evaluateAnchoredSolution`, `simulateAnchoredSensitivity`, `generateAnchoredFSRSDeck`, with zod validation at the boundary.
  - The header cites the repo's Rule 2 (runtime-neutral, zero node imports) and Rule 5 (zod at boundaries), recorded descriptively.
- **Acceptance:**
  - [ ] GET returns the canonical cases; POST validates and evaluates.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/anchored/anchored/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/anchored`; `@/lib/api`.
- **Notes:** Server side of the studio in PLAT-1419.

### DISC-950 Anki connect route contract

- **What it does:** anki/connect/route.ts (57 lines) is `/api/anki/connect`: the AnkiConnect loopback sync and card-mapping endpoint.
- **Repo placement:** `apps/web/src/server/handlers/anki/connect/route.ts`.
- **Rules:**
  - Actions are a zod enum: test_connection, sync_card, list_mappings; syncMode defaults to live_loopback, with apkg_export and mirror_readonly as alternatives.
  - Requests build through `buildAnkiVersionRequest` from `@learning-hub/core/anki-connect`; mappings persist through `listAnkiMappings` and `upsertAnkiMapping` in `@learning-hub/db`.
  - GET returns up to 50 mappings.
- **Acceptance:**
  - [ ] Each action validates against the zod schema.
  - [ ] Mappings round-trip through the db layer.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/anki/connect/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/anki-connect`; `@learning-hub/db`.
- **Notes:** Import-side anki handling is covered in the DISC-837..838 series.
