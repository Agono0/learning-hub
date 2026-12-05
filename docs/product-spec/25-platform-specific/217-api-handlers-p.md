# Platform: API handlers P (retention planner, retrieval forgetting, attempt image, scaffolding, nl search)

Grounded in `apps/web/src/server/handlers/{retention-planner/route.ts,retrieval-forgetting/route.ts,review/attempt-image/route.ts,scaffolding/route.ts,search/nl/route.ts}` (read this session).

### PLAT-1495 Retention planner route contract

- **What it does:** retention-planner/route.ts (73 lines) is `/api/retention-planner`: read-only scenario modeling over the learner's Review-state cards.
- **Repo placement:** `apps/web/src/server/handlers/retention-planner/route.ts`.
- **Rules:**
  - POST runs one modeled scenario and writes nothing; applying a retention goes through the existing settings and deck endpoints from the UI, per the header (matches the apply panel, DISC-913).
  - Bounded by core constants: budget minutes, grid points, horizon days, retention, scheduler calls, and simulated cards all carry MIN/MAX caps.
- **Acceptance:**
  - [ ] A scenario run writes no rows.
  - [ ] Out-of-cap inputs are rejected.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/retention-planner/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` planner engine and caps.
- **Notes:** Client side is DISC-916..917.

### PLAT-1496 Retrieval forgetting route contract

- **What it does:** retrieval-forgetting/route.ts (90 lines) is `/api/retrieval-forgetting`: the retrieval-induced forgetting guard.
- **Repo placement:** `apps/web/src/server/handlers/retrieval-forgetting/route.ts`.
- **Rules:**
  - GET runs a read-only audit over cards and recent reviews; POST saves an audit summary, dismisses or restores a card, or plans a balanced session.
  - Cards, schedules, and reviews are never changed here, per the header.
  - Domain errors surface as `RifLimitError`; balanced sessions plan through `planBalancedSession`.
- **Acceptance:**
  - [ ] The audit never mutates scheduling state.
  - [ ] Dismissed cards can be restored.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/retrieval-forgetting/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` RIF repos.
- **Notes:** Sibling guard of the interference route (PLAT-1486).

### PLAT-1497 Attempt image route contract

- **What it does:** review/attempt-image/route.ts (42 lines) is `/api/review/attempt-image`: an append-only audit of handwritten and sketch card attempts.
- **Repo placement:** `apps/web/src/server/handlers/review/attempt-image/route.ts`.
- **Rules:**
  - imageData is capped at 8M characters of base64 PNG data URL, with the JSON body cap at that plus 4KB; the header records this as a hardening-added product limit, recorded descriptively.
  - Rows write through `logCardAttemptImage` and read latest through `getLatestCardAttemptImage` in `@learning-hub/db`; append-only.
- **Acceptance:**
  - [ ] Payloads over the cap are rejected before parsing.
  - [ ] Attempts only ever insert.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/review/attempt-image/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` attempt images.
- **Notes:** Append-only like the reminder click ledger (DISC-990).

### PLAT-1498 Scaffolding route contract

- **What it does:** scaffolding/route.ts (323 lines) is the runtime-neutral handler for the worked-example fading and cognitive load scaffolding studio.
- **Repo placement:** `apps/web/src/server/handlers/scaffolding/route.ts`.
- **Rules:**
  - The studio's stateful engine (`WorkedExampleSession`) runs server-side; the route mediates session state.
  - The header cites Sweller 1988 and 2010 with Paas and van Merrienboer 1994 and Cowan 2001, Renkl and Atkinson 2003 and 2004 (4-stage example-problem fading), Chi et al. 1989 (self-explanation scoring), Grosse and Renkl 2007 (erroneous-example diagnosis), Kalyuga et al. 2003 (expertise reversal), and the FSRS v5 export bridge, all as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Session state advances only through the server-side engine.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/scaffolding/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` scaffolding engine.
- **Notes:** One of the few stateful server-side studio engines.

### PLAT-1499 Natural language search route contract

- **What it does:** search/nl/route.ts (97 lines) is `POST /api/search/nl`: natural-language search over the whole library.
- **Repo placement:** `apps/web/src/server/handlers/search/nl/route.ts`.
- **Rules:**
  - The AI never answers the question; it only plans the search (1-4 keyword queries plus which collections to search), and the plan executes against the local FTS index (`searchAll`), so results are always the user's own data and work identically without any provider (manual mode uses the raw question), per the header.
  - Planning uses `NL_SEARCH_SYSTEM`, `nlSearchPlanSchema`, and `nlSearchPrompt` from core, with the AI client through `requireAI` and errors through `aiErrorResponse`.
  - Result kinds come from `SEARCH_KINDS` in `@learning-hub/db`.
- **Acceptance:**
  - [ ] With no provider, the raw question runs as the query.
  - [ ] Results come only from the local index.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/search/nl/route.ts` shipped.
- **Dependencies:** `@/lib/ai`; `@learning-hub/db` search; core NL plan.
- **Notes:** Complements the command palette search (PLAT-1401).
