# Platform: API handlers F (dialectic arena, distractions, dual process, elaborative interrogation bank, embeddings index)

**Status:** reachable - `apps/web/src/server/handlers/dialectic/arena/route.ts` exists and the import graph reaches it; `apps/web/tests/dual-process-route.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/server/handlers/{dialectic/arena/route.ts,distractions/route.ts,dual-process/route.ts,elaborative-interrogation/bank/route.ts,embeddings/index/route.ts}` (read this session).

### PLAT-1475 Dialectic arena route contract

- **What it does:** dialectic/arena/route.ts (205 lines) is `/api/dialectic/arena`: multi-agent dialectical courtroom debate with fallacy grading.
- **Repo placement:** `apps/web/src/server/handlers/dialectic/arena/route.ts`.
- **Rules:**
  - Manual mode by design (works with AI provider none): debates come from the built-in `DEBATE_CASE_LIBRARY` whose fallacies are planted per turn, so every grade is exact and offline.
  - GET with an id returns one stored debate plus case metadata; without an id, recent debates plus the case library summary.
  - POST actions: `start_case` stores a new debate from a library case; `create_debate` stores a custom transcript validated turn by turn; `evaluate_fallacy` grades a flag on one turn against that turn's stored planted fallacies (the client never sends the answer key); `submit_verdict` rule-scores the closing ruling, stored with XP for the first verdict per debate only, atomically; `protege_explain` returns the rule-based reaction.
- **Acceptance:**
  - [ ] Fallacy grading never trusts a client-sent answer key.
  - [ ] Only the first verdict per debate awards XP.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/dialectic/arena/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` dialectic engine and case library.
- **Notes:** The planted-fallacy design keeps grading exact offline.

### PLAT-1476 Distractions route contract

- **What it does:** distractions/route.ts (31 lines) is `/api/distractions`: the apps and sites the user declared war on.
- **Repo placement:** `apps/web/src/server/handlers/distractions/route.ts`.
- **Rules:**
  - GET lists distraction apps through `@learning-hub/db`; POST validates name (trimmed, minimum 2 chars) and optional kind (app, website, or habit) before `createDistractionApp`; deletion through `deleteDistractionApp`.
- **Acceptance:**
  - [ ] A name under 2 chars is rejected.
  - [ ] Kind defaults sanely when omitted.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/distractions/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` distractions repo.
- **Notes:** Feeds the focus tooling family (PLAT-1409..1411).

### PLAT-1477 Dual process route contract

- **What it does:** dual-process/route.ts (236 lines) is the runtime-neutral handler for the dual-process diagnostic and cognitive forcing studio.
- **Repo placement:** `apps/web/src/server/handlers/dual-process/route.ts`.
- **Rules:**
  - Zod-discriminated actions; `evaluate` returns the full session telemetry the studio's live HUD shows: cognitive decoupling score, bias vulnerability score, reflective mind index, override and accuracy flags, and the Stanovich reflective tier, all derived from the raw session state with scenario lookup happening server-side so the caller never needs the corpus.
  - The header cites Kahneman 2011, Stanovich 2009 and 2011, and Croskerry 2002 and 2003 (cognitive forcing functions against premature closure, anchoring, search satisficing, confirmation bias) as the repo's framework notes, recorded descriptively.
- **Acceptance:**
  - [ ] Evaluation derives from raw state with server-side scenario lookup.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/dual-process/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` dual-process engine.
- **Notes:** Studio side was covered in the dual-process family entries.

### PLAT-1478 Elaborative interrogation bank route contract

- **What it does:** elaborative-interrogation/bank/route.ts (156 lines) is `/api/elaborative-interrogation/bank`: the persistent fact bank, adaptive state, and attempt log.
- **Repo placement:** `apps/web/src/server/handlers/elaborative-interrogation/bank/route.ts`.
- **Rules:**
  - Backed by the db repos (`addEiFactIfNew`, `archiveEiFact`, `getEiQueue`, `listEiAttempts`, `listEiCalibrationPoints`, `listEiFacts`, `listEiStates`) with `EiBankFullError` surfacing capacity limits.
  - The stateless sibling route stays available for clients that keep their own state; grading and scheduling are the same core functions on both routes, per the header.
- **Acceptance:**
  - [ ] Bank-full conditions raise the typed error.
  - [ ] Grading matches the stateless route for the same input.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/elaborative-interrogation/bank/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` EI repos; core EI engine.
- **Notes:** Two-route design keeps stateless clients supported.

### PLAT-1479 Embeddings index route contract

- **What it does:** embeddings/index/route.ts (69 lines) is `/api/embeddings/index`: status, pending texts, store, and related-content for the omniverse embeddings table (migration 019).
- **Repo placement:** `apps/web/src/server/handlers/embeddings/index/route.ts`.
- **Rules:**
  - The client computes vectors on-device (MiniLM via transformers.js) and posts them here; the server never runs a model, per the header.
  - Store and query go through `@learning-hub/db`: `EMBEDDING_KINDS`, `findRelatedEmbeddings`, `getEmbeddingStatus`, `getPendingEmbeddingTexts`, `upsertEmbeddings`.
- **Acceptance:**
  - [ ] Posted vectors persist through `upsertEmbeddings`.
  - [ ] Related-content queries return from stored vectors only.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/embeddings/index/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` embeddings repo (migration 019, DISC-863 series).
- **Notes:** Client side is the semantic index panel (DISC-921); on-device inference is the privacy rule.
