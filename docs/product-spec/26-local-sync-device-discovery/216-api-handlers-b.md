# Device sync: API handlers B (apprenticeship, arena, argumentation, audio digest, calendar ics)

**Status:** reachable - `apps/web/src/server/handlers/apprenticeship/route.ts` exists and the import graph reaches it; `apps/web/tests/audio-routes-principal.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{apprenticeship/apprenticeship/route.ts,arena/arena/route.ts,argumentation/argumentation/route.ts,audio/digest/route.ts,calendar/calendar/route.ts}` (read this session).

### DISC-951 Apprenticeship route contract

- **What it does:** apprenticeship/route.ts (211 lines) is the runtime-neutral handler for the cognitive apprenticeship studio.
- **Repo placement:** `apps/web/src/server/handlers/apprenticeship/route.ts`.
- **Rules:**
  - Zod-discriminated actions: `metrics` computes the full apprenticeship telemetry (tacit extraction rate, fading index, LPP participation level, per-stage readiness) by the core engine's own primitives from the learner's externally-held session state, because the studio keeps state in React rather than a session instance; `deck` synthesizes FSRS-6 tacit-heuristic flashcards.
  - The header cites Collins, Brown and Newman 1989, Lave and Wenger 1991, and VanLehn 1999 with Chi 2000 as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] The metrics action returns telemetry computed from posted state.
  - [ ] The deck action returns synthesized cards.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/apprenticeship/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` apprenticeship engine.
- **Notes:** Server side of the studio in PLAT-1414.

### DISC-952 Arena route contract

- **What it does:** arena/route.ts (580 lines) is `/api/arena`: the 3D Review Arena's server side.
- **Repo placement:** `apps/web/src/server/handlers/arena/route.ts`.
- **Rules:**
  - GET builds an arena queue from real due cards via the same `buildSession` engine the review pipeline uses (weak-first priority, FSRS untouched), then issues a server-owned run (an `arena_sessions` row) binding that exact queue, guardian, and boss flag to a fresh runId; the arena is a presentation layer over review and never changes what is due.
  - POST settles a finished run: the runId must reference a server-issued run owned by the caller's owner context (single-tenant local app: default; UUID possession alone is not authorization, per the header); every graded card must belong to the run's server-side queue snapshot at most once, with invented or repeated cards rejected with 400.
  - Settlement is claimed atomically (open to settling with a fencing token); concurrent duplicates serialize so exactly one commits.
- **Acceptance:**
  - [ ] A graded card outside the queue snapshot is rejected 400.
  - [ ] Concurrent settlements of one run commit exactly once.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/arena/route.ts` shipped.
- **Dependencies:** review session engine; `arena_sessions` repo.
- **Notes:** Settlement integrity rules are stated in the header; client side is DISC-892 and DISC-907.

### DISC-953 Argumentation route contract

- **What it does:** argumentation/route.ts (94 lines) is the runtime-neutral handler for the CER argumentation studio: GET retrieves canonical scientific debate cases; POST evaluates argument submissions (CER, TAP levels, ERS), generates Socratic counter-arguments, and exports calibrated FSRS-6 review decks.
- **Repo placement:** `apps/web/src/server/handlers/argumentation/route.ts`.
- **Rules:**
  - Compute delegates to core: `CANONICAL_SCIENTIFIC_DEBATES`, `evaluateCERArgument`, `generateAdversarialCounterArgument`, with zod validation at the boundary.
  - The header cites the repo's Rule 2 and Rule 5, recorded descriptively.
- **Acceptance:**
  - [ ] GET returns the canonical debates; POST evaluates and can export.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/argumentation/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/argumentation`.
- **Notes:** Display side is DISC-895.

### DISC-954 Audio digest route contract

- **What it does:** audio/digest/route.ts (22 lines) is `GET /api/audio/digest`: generates hands-free audio commute narration scripts from due cards.
- **Repo placement:** `apps/web/src/server/handlers/audio/digest/route.ts`.
- **Rules:**
  - Query params: optional deckId, limit (default 20, max 100), and minutes (default 10, range 1-60), parsed through the shared query-param helpers.
  - Cards come from `getDueCardsForAudio` in `@learning-hub/db`; the script builds through `generateAudioDigestScript` from `@learning-hub/core/audio`.
- **Acceptance:**
  - [ ] The script honors the minutes parameter within its 1-60 range.
  - [ ] deckId scopes the due-card selection.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/audio/digest/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; `@learning-hub/core/audio`; `@/lib/query-params`.
- **Notes:** Client side is the audio commute studio (PLAT-1449).

### DISC-955 Calendar ICS route contract

- **What it does:** calendar/route.ts (90 lines) is `GET /api/calendar.ics`: a live, subscribable calendar feed of upcoming exam dates, weekly study-plan blocks (next 30 days), and the review due forecast (next 7 days).
- **Repo placement:** `apps/web/src/server/handlers/calendar/route.ts`.
- **Rules:**
  - Events build as `IcsEvent` and serialize through `toICS` from `@learning-hub/core`; any phone or PC calendar app can subscribe.
  - Sources: examDates and the saved study plan from `@learning-hub/db`, plus the card due forecast; day keys are UTC ISO date prefixes.
- **Acceptance:**
  - [ ] The feed parses as valid ICS in a standard calendar app.
  - [ ] Study-plan blocks cover 30 days and the due forecast 7 days.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/calendar/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` ICS; `@learning-hub/db`.
- **Notes:** Subscribable means poll-based; there is no push.
