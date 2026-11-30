# Device sync: API handlers N (successive relearning, productive failure, prototype exemplar, push, quests)

Grounded in `apps/web/src/server/handlers/{practice/successive-relearning/route.ts,productive-failure/route.ts,prototype-exemplar/route.ts,push/route.ts,quests/route.ts}` (read this session).

### DISC-981 Successive relearning route contract

- **What it does:** practice/successive-relearning/route.ts (146 lines) is the runtime-neutral handler for the successive relearning and Ebbinghaus savings studio: GET fetches or initializes a relearning plan; POST processes trials, advances waves, and generates audits.
- **Repo placement:** `apps/web/src/server/handlers/practice/successive-relearning/route.ts`.
- **Rules:**
  - Compute delegates to core: `CALIBRATED_SUCCESSIVE_SUITES`, `advancePlanToNextSession`, with zod at the boundary.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] GET initializes a plan when none exists.
  - [ ] Trials advance the plan wave by wave.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/practice/successive-relearning/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` successive relearning engine.
- **Notes:** Server side of the studio in PLAT-1438.

### DISC-982 Productive failure route contract

- **What it does:** productive-failure/route.ts (137 lines) is the runtime-neutral handler for the productive failure and canonical consolidation studio: GET retrieves canonical multidisciplinary scenarios; POST evaluates student representations, computes the PF metrics (PFI, GDI, ISS, CIG, ATS), or generates calibrated FSRS-6 decks.
- **Repo placement:** `apps/web/src/server/handlers/productive-failure/route.ts`.
- **Rules:**
  - Zod at the boundary; compute in core.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] Representation submissions evaluate into the five PF indices.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/productive-failure/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` productive failure engine.
- **Notes:** Metric abbreviations come from the header.

### DISC-983 Prototype exemplar route contract

- **What it does:** prototype-exemplar/route.ts (194 lines) is the runtime-neutral handler for the prototype and exemplar categorization studio.
- **Repo placement:** `apps/web/src/server/handlers/prototype-exemplar/route.ts`.
- **Rules:**
  - Zod-discriminated actions: `evaluate` returns full session telemetry (TSC, CTS, MCD, CRI, plus model comparison); `plan` returns the most model-diagnostic trial sequence for a category set, and with session history attached also returns the multi-day study schedule (expanding retrieval plus interleaving).
  - The header cites Rosch 1975, Posner and Keele 1968/1970, Medin and Schaffer 1978, Nosofsky 1986, Ashby and Gott 1988, and Landauer and Bjork 1978 with Kang 2016 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] The plan action returns the diagnostic trial sequence.
  - [ ] With history, the multi-day schedule attaches.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/prototype-exemplar/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` categorization engine.
- **Notes:** Server side of the studio in PLAT-1437.

### DISC-984 Push route contract

- **What it does:** push/route.ts (43 lines) is `/api/push`: web-push plumbing for the reminder engine.
- **Repo placement:** `apps/web/src/server/handlers/push/route.ts`.
- **Rules:**
  - GET returns the VAPID public key from the environment, or null when unset (the Settings panel then explains how to enable push, matching PLAT-1402).
  - POST stores or refreshes this browser's subscription (endpoint plus keys); DELETE with an endpoint query removes a subscription, both through `@learning-hub/db`.
- **Acceptance:**
  - [ ] With no VAPID key configured, GET returns null.
  - [ ] Subscriptions save, refresh, and delete by endpoint.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/push/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` push subscriptions; VAPID env vars.
- **Notes:** Client side is the push settings panel (PLAT-1402).

### DISC-985 Quests route contract

- **What it does:** quests/route.ts (55 lines) is `GET /api/quests?tzOffset=N`: today's quests with live progress from real data.
- **Repo placement:** `apps/web/src/server/handlers/quests/route.ts`.
- **Rules:**
  - GET returns date, items, allDone, and completed from `getOrCreateDailyQuests` in `@learning-hub/db`; completions go through `completeQuestItem` with eventBus emission and plugins ensured loaded.
- **Acceptance:**
  - [ ] Quests derive progress from real rows, not client claims.
  - [ ] Completing an item emits its event.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/quests/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` quests repo; core eventBus; `@/lib/plugins`.
- **Notes:** Surfaced in the dashboard payload (PLAT-1472).
