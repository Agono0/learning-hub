# Platform: decks, elaboration, embeddings, focus root

Grounded in `apps/web/src/server/handlers/{decks,decks/doctor,elaborative-interrogation,embeddings/search,focus}/route.ts` (read this session).

### PLAT-1555 Decks route contract

- **What it does:** decks/route.ts (32 lines) lists decks with card and due counts, and creates decks.
- **Repo placement:** `apps/web/src/server/handlers/decks/route.ts`.
- **Rules:**
  - Create validates a trimmed non-empty name; listing reads `getDeckSummaries` for the counts.
- **Acceptance:**
  - [ ] Summaries include card and due counts.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/decks/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` deck repos.
- **Notes:** Deck detail lives in the earlier decks/[id] entry (DISC-957's cohort).

### PLAT-1556 Deck doctor route contract

- **What it does:** decks/doctor/route.ts (207 lines) is the Deck Doctor: diagnostic inspection and mechanical one-click fixes.
- **Repo placement:** `apps/web/src/server/handlers/decks/doctor/route.ts`.
- **Rules:**
  - GET diagnoses a deck (linter findings, leeches, health score) via core `diagnoseDeck`; POST applies mechanical actions atomically in one transaction and never touches FSRS, mastery, or XP (the header's numbered rule citations are recorded descriptively).
- **Acceptance:**
  - [ ] Fixes apply in one transaction.
  - [ ] No grading state changes here.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/decks/doctor/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` deck diagnosis.
- **Notes:** Mechanical fixes only, the recorded boundary.

### PLAT-1557 Elaborative interrogation route contract

- **What it does:** elaborative-interrogation/route.ts (99 lines) is the runtime-neutral elaborative interrogation handler.
- **Repo placement:** `apps/web/src/server/handlers/elaborative-interrogation/route.ts`.
- **Rules:**
  - Stateless by design: the client keeps its facts and per-fact state in local storage and sends them with each call, so the same handler runs on Node and in the native webview worker with no schema change; all logic lives in core.
- **Acceptance:**
  - [ ] The handler holds no per-user state.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/elaborative-interrogation/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` elaborative interrogation.
- **Notes:** The bank sub-route was specced in PLAT-1465's cohort.

### PLAT-1558 Embeddings search route contract

- **What it does:** embeddings/search/route.ts (37 lines) is vector cosine similarity search across card embeddings.
- **Repo placement:** `apps/web/src/server/handlers/embeddings/search/route.ts`.
- **Rules:**
  - Body takes a queryVector array and topK (int 1-50, default 5); search delegates to `searchCardEmbeddingsCosine`.
- **Acceptance:**
  - [ ] topK clamps to 50.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/embeddings/search/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` embeddings repos.
- **Notes:** Index side is PLAT-1465's cohort.

### PLAT-1559 Focus sessions route contract

- **What it does:** focus/route.ts (45 lines) returns recent focus sessions newest first plus the currently running one.
- **Repo placement:** `apps/web/src/server/handlers/focus/route.ts`.
- **Rules:**
  - Reads the focusSessions table with `getOpenFocusSession` for the live one.
- **Acceptance:**
  - [ ] The running session is reported separately.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/focus/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` focus repos.
- **Notes:** Focus [id] detail is PLAT-1465's cohort.
