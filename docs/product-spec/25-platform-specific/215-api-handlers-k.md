# Platform: API handlers K (insights, interference, journal ai, knowledge space, leagues remote)

Grounded in `apps/web/src/server/handlers/{insights/route.ts,interference/route.ts,journal/ai/route.ts,knowledge-space/route.ts,leagues/remote/route.ts}` (read this session).

### PLAT-1485 Insights route contract

- **What it does:** insights/route.ts (76 lines) is `GET /api/insights`: cross-metric learning correlations over the last 60 days.
- **Repo placement:** `apps/web/src/server/handlers/insights/route.ts`.
- **Rules:**
  - Sleep, exercise, mood, and focus join against daily review outcomes; all rows already exist (physio_log, journal_entries, focus_sessions, v_daily_reviews) and the handler only aligns them by day, handing the pure math to `computeLearningInsights` in core.
  - The window is fixed at 60 days.
- **Acceptance:**
  - [ ] Insights derive only from existing rows, day-aligned.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/insights/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` insights; `@/lib/db`.
- **Notes:** Client side is the insights section (PLAT-1405); its caveats mirror this route's alignment-only rule.

### PLAT-1486 Interference route contract

- **What it does:** interference/route.ts (113 lines) is `/api/interference`: lookalike cards that compete at recall.
- **Repo placement:** `apps/web/src/server/handlers/interference/route.ts`.
- **Rules:**
  - GET with deckId and windowDays returns the audit, report, drill totals, and the learner's decisions; POST actions: confirm, dismiss, clear (a pair), drill (build a discrimination drill), drill-log, order (spread a queue).
  - Cards, schedules, and reviews are never changed here, per the header.
  - Domain errors surface as `InterferenceLimitError` and `InterferenceValidationError`.
- **Acceptance:**
  - [ ] No mutation path touches cards, schedules, or reviews.
  - [ ] Drill builds come from the pair audit.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/interference/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` interference repos.
- **Notes:** Read-mostly like context variability (PLAT-1468).

### PLAT-1487 Journal AI route contract

- **What it does:** journal/ai/route.ts (116 lines) is `/api/journal/ai`: the stored AI insight for a journal day.
- **Repo placement:** `apps/web/src/server/handlers/journal/ai/route.ts`.
- **Rules:**
  - GET returns the stored insight for a date (default today in the query timezone) and never calls the provider, so it is instant and offline-friendly.
  - Generation goes through the db-backed AI client (`getAISettingsFromDb`, `getActiveAIClientFromDb`), errors map through `aiErrorResponse`, and results persist via `setJournalAiInsight`.
- **Acceptance:**
  - [ ] GET never triggers a provider call.
  - [ ] Generated insights persist per date.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/journal/ai/route.ts` shipped.
- **Dependencies:** `@/lib/ai`; `@learning-hub/db` journal repo.
- **Notes:** The read-vs-generate split keeps reads free.

### PLAT-1488 Knowledge space route contract

- **What it does:** knowledge-space/route.ts (190 lines) is the runtime-neutral handler for the knowledge space theory studio: GET lists canonical benchmark spaces (algebra, DSA); POST runs adaptive Markovian assessment, fringe calculations, FSRS-6 deck generation, and well-graded learning-space auditing.
- **Repo placement:** `apps/web/src/server/handlers/knowledge-space/route.ts`.
- **Rules:**
  - Compute delegates to core: `getCanonicalKnowledgeSpaces`, `initializeMarkovianSession`, with zod at the boundary.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] Assessment sessions initialize through the core Markovian engine.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/knowledge-space/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/knowledge-space` (spaces in PLAT-1451).
- **Notes:** Canonical spaces are specced in PLAT-1451.

### PLAT-1489 Leagues remote route contract

- **What it does:** leagues/remote/route.ts (198 lines) is `/api/leagues/remote`: signed mutations against a remote league authority.
- **Repo placement:** `apps/web/src/server/handlers/leagues/remote/route.ts`.
- **Rules:**
  - Inactive groundwork: unless `LH_REMOTE_LEAGUES` is exactly "1", every call answers 503 and nothing is signed or sent; the local leagues route stays local, friendly practice, and enabling is the owner's decision, per the header.
  - When enabled: the route signs a mutation with the device identity key (the private key never leaves the local database), takes the next sequence number atomically, sends the envelope to the linked worker, and records the authority's verdict; the authority, not this route, decides whether the mutation counts.
- **Acceptance:**
  - [ ] With the flag unset, every call is a 503 with no side effects.
  - [ ] Sequence numbers allocate atomically.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/leagues/remote/route.ts` shipped.
- **Dependencies:** signed league envelope (PLAT-1454); device identity key.
- **Notes:** Panel side is DISC-929; both enforce the same gate.
