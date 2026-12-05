# Platform: API handlers Q (settings, share export, share channels, skills, social duels)

**Status:** reachable - `apps/web/src/server/handlers/settings/route.ts` exists and the import graph reaches it; `apps/web/tests/share-channels-manifest-route.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{settings/route.ts,share/export/route.ts,share-channels/route.ts,skills/route.ts,social/duels/route.ts}` (read this session).

### PLAT-1500 Settings route contract

- **What it does:** settings/route.ts (220 lines) is `/api/settings`: GET/PUT user settings and a POST test action.
- **Repo placement:** `apps/web/src/server/handlers/settings/route.ts`.
- **Rules:**
  - Settings cover AI provider, model, baseUrl, apiKey, headers, desiredRetention, sessionMinutes, and theme; the learner profile validates against `learnerProfileSchema` and FSRS weights against `fsrsWeightsSchema`.
  - `POST { action: 'test' }` pings the model with a tiny generateText; registered providers come from `@learning-hub/ai-adapters` via `@/lib/ai`, so custom-endpoint works end-to-end including the Test button.
- **Acceptance:**
  - [ ] The provider list matches the adapter registry.
  - [ ] The test action reports failures honestly.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/settings/route.ts` shipped.
- **Dependencies:** `@learning-hub/ai-adapters`; `@learning-hub/db` userSettings.
- **Notes:** Retention changes from the planner land here (DISC-913).

### PLAT-1501 Share export route contract

- **What it does:** share/export/route.ts (58 lines) is `/api/share/export`: exports a deck or course into an lh-share/v1 envelope.
- **Repo placement:** `apps/web/src/server/handlers/share/export/route.ts`.
- **Rules:**
  - Bodies validate: type deck or course, a positive-integer id, and an optional author; envelopes build through `createShareEnvelope` and `encodeShareString` from `@learning-hub/core/share`, with course content via `exportCurriculum`.
- **Acceptance:**
  - [ ] Both types produce a valid lh-share/v1 envelope string.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/share/export/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/share`; `@learning-hub/db`.
- **Notes:** v1 envelopes; the v2 channel protocol is DISC-930.

### PLAT-1502 Share channels route contract

- **What it does:** share-channels/route.ts (346 lines) is `/api/share-channels`, a runtime-neutral Request-to-Response handler.
- **Repo placement:** `apps/web/src/server/handlers/share-channels/route.ts`.
- **Rules:**
  - Runs on Node (app/api shim) and inside the native webview worker (hub registry): no static node imports (lint-enforced), every body zod-validated, logic kept in core, per the header.
  - The channel engine is pure: persistence of manifests, subscriptions, and local copies lives client-side (the manual-mode guarantee) until a sync transport lands; the handler exposes engine steps over HTTP.
  - Outbound fetches go through `@/server/bounded-fetch` (the pinned-fetch discipline, DISC-940).
- **Acceptance:**
  - [ ] Engine steps execute identically on web and worker hosts.
  - [ ] Outbound fetches use the bounded path.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/share-channels/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/share-channels`; `@/server/bounded-fetch`.
- **Notes:** Panel side is DISC-930 and DISC-923.

### PLAT-1503 Skills route contract

- **What it does:** skills/route.ts (77 lines) is the runtime-neutral handler for the agent-skills surface: GET lists all available canonical skills and metadata; POST executes skill simulation, AGENTS.md rule audits, or SKILL.md rendering.
- **Repo placement:** `apps/web/src/server/handlers/skills/route.ts`.
- **Rules:**
  - Compute delegates to core: `CANONICAL_SKILLS` and `auditCodeAgainstAgentsRules`, with zod at the boundary; the route audits code against the repo's own AGENTS.md rules, recorded descriptively as the route's function, not as instructions to us.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] GET returns the canonical skill catalog.
  - [ ] The audit action runs against submitted code.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/skills/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` skills engine.
- **Notes:** The route's AGENTS.md audit is a product feature, specced descriptively.

### PLAT-1504 Social duels route contract

- **What it does:** social/duels/route.ts (60 lines) is `/api/social/duels`: 1v1 rapid-recall duel matchmaking and results.
- **Repo placement:** `apps/web/src/server/handlers/social/duels/route.ts`.
- **Rules:**
  - Results validate with zod: both aliases, optional winnerAlias, non-negative integer scores, and current Elos defaulting to 1200; new ratings compute through `calculateElo` from `@learning-hub/core/guilds` and persist through `recordDuelResult`, with recent duels via `listRecentDuels`.
- **Acceptance:**
  - [ ] Elo updates compute server-side from posted current ratings.
  - [ ] Scores validate as non-negative integers.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/social/duels/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/guilds`; `@learning-hub/db`.
- **Notes:** Local, friendly practice per the leagues scoping (DISC-929).
