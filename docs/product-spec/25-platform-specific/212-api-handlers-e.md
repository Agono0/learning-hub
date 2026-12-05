# Platform: API handlers E (curiosity, curriculum courses, dashboard, deck by id, deliberate)

**Status:** reachable - `apps/web/src/server/handlers/curiosity/route.ts` exists and the import graph reaches it; `apps/web/tests/curiosity-route-hardening.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{curiosity/route.ts,curriculum/courses/route.ts,dashboard/route.ts,decks/[id]/route.ts,deliberate/route.ts}` (read this session).

### PLAT-1470 Curiosity route contract

- **What it does:** curiosity/route.ts (193 lines) is the runtime-neutral handler for the epistemic curiosity and information gap studio.
- **Repo placement:** `apps/web/src/server/handlers/curiosity/route.ts`.
- **Rules:**
  - Zod-discriminated actions; `metrics` returns the live telemetry for an in-progress session: epistemic tension, memory facilitation multiplier (capped at 1.85x), gap salience, and drive status.
  - The perceived-knowledge level is the caller's input (the studio derives it from clue coverage, HUD simulation, or post-resolution closure); the tension curve and multiplier are the engine's, per the header.
  - The header cites Loewenstein 1994, Berlyne 1960 and 1966, and Kang et al. 2009 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Metrics reflect caller-supplied knowledge level through the engine curve.
  - [ ] The facilitation multiplier never exceeds its 1.85x cap.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curiosity/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/curiosity`.
- **Notes:** Server side of the studio in PLAT-1417.

### PLAT-1471 Curriculum courses route contract

- **What it does:** curriculum/courses/route.ts (5 lines) is `GET /api/curriculum/courses`: the course catalog with progress and continue links.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/courses/route.ts`.
- **Rules:**
  - One line of logic: return `listCourses()` from `@learning-hub/db` as JSON.
- **Acceptance:**
  - [ ] GET returns the catalog with progress fields.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/courses/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` course repo.
- **Notes:** Authoring-side review is DISC-931..933.

### PLAT-1472 Dashboard route contract

- **What it does:** dashboard/route.ts (249 lines) is `GET /api/dashboard`: the payload the Today page renders.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`.
- **Rules:**
  - Payload: due-card count, streak, XP totals, daily quote and quest, the fresh-start flag, and the Zeigarnik open loops (unfinished lessons and upcoming exams; the header cites Zeigarnik 1927, recorded descriptively).
  - Extracted verbatim from the former server component's `getDashboard()` so the page could become a client component fetching this route, per the header.
  - Reads courses, examDates, focusSessions, due counts, and the open focus session through `@learning-hub/db` and drizzle.
- **Acceptance:**
  - [ ] One GET returns the whole Today payload.
  - [ ] Open loops include unfinished lessons and upcoming exams.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/dashboard/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`.
- **Notes:** Client side is the dashboard widget family (DISC-901..905).

### PLAT-1473 Deck by id route contract

- **What it does:** decks/[id]/route.ts (78 lines) is `/api/decks/[id]`: rename/edit or delete a deck, with delete cascading its cards.
- **Repo placement:** `apps/web/src/server/handlers/decks/[id]/route.ts`.
- **Rules:**
  - PATCH validates with a zod schema and accepts FSRS weights through `fsrsWeightsSchema` from core.
  - DELETE runs in `withTransaction` and records a deletion tombstone via `computeRecordNaturalKey` and `recordDeletionTombstone` so sync can propagate the removal.
- **Acceptance:**
  - [ ] Deleting a deck cascades its cards in one transaction.
  - [ ] A deletion leaves a tombstone.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/decks/[id]/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; core fsrs weights schema.
- **Notes:** Tombstoning ties into the sync protocol family in this folder.

### PLAT-1474 Deliberate route contract

- **What it does:** deliberate/route.ts (164 lines) is the runtime-neutral handler for the deliberate practice studio.
- **Repo placement:** `apps/web/src/server/handlers/deliberate/route.ts`.
- **Rules:**
  - Zod-discriminated actions mirror exactly the engine operations the studio performs; `zpd` returns the ZPD frontier state from the recent attempt window plus current tier.
  - The header states the Deliberate Effort Index formula D = FocusedReps x (1 + 0.45 x DeficitTargetingRate) x (1 + 0.35 x ImpasseRepairRate), the 65-85% success sweet spot for the deliberate zone, and VanLehn's 4-class bug taxonomy (misconception, procedural lapse, boundary oversight, attentional slip), all as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] The zpd action returns frontier state from the attempt window.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/deliberate/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/deliberate`.
- **Notes:** Server side of the studio in PLAT-1415; HUD in PLAT-1430.
