# Platform contracts: permissions hooks and studio handlers

**Status:** reachable - `apps/web/src/lib/use-permissions.ts` exists and the import graph reaches it; `apps/web/tests/conceptual-change-route.test.ts` imports it; not driven in a browser.

Grounded in `apps/web/src/lib/use-permissions.ts` and `apps/web/src/server/handlers/{tasks-attachments,conceptual-change,knowledge-space,productive-failure}/route.ts` (read this session).

### PLAT-1296 Permissions hooks contract

- **What it does:** apps/web/src/lib/use-permissions.ts (114 lines) provides React hooks over the platform permission adapter.
- **Repo placement:** `apps/web/src/lib/use-permissions.ts` over `src/platform/permissions.ts` and `@learning-hub/core/permissions`, bound to react-query and localStorage.
- **Rules:**
  - All ask/ask-not decision logic is pure code in core's permissions module (unit-tested there); the hooks only bind it.
  - Client-only module ('use client'); decisions never live in the hook layer.
- **Acceptance:**
  - [ ] Hook state reflects the core decision functions' outputs.
- **Baseline:** [x] Implemented: `apps/web/src/lib/use-permissions.ts` shipped.
- **Dependencies:** PLAT-982, PLAT-987.
- **Notes:** The binding-only rule is what keeps permission policy testable in core and consistent across every component that asks.

### PLAT-1297 Tasks attachments handler contract

- **What it does:** apps/web/src/server/handlers/tasks-attachments/[id]/route.ts (17 lines) handles one task attachment: DELETE /api/tasks-attachments/[id] (the header cites the repo's own S3-21/S3-37 tickets).
- **Repo placement:** `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts` over withRoute, deleteTaskAttachment from db, and the tasks _shared routeId helper.
- **Rules:**
  - An invalid id returns a JSON 400, not a crash.
  - Deletion goes through the db repo function; the handler stays thin.
- **Acceptance:**
  - [ ] A malformed id returns 400; a valid id deletes.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/tasks-attachments/[id]/route.ts` shipped.
- **Dependencies:** PLAT-1156, PLAT-1238.
- **Notes:** Seventeen lines with the full contract: withRoute wrapper, id validation, repo call. The small handlers are where the pattern shows cleanest.

### PLAT-1298 Conceptual change handler contract

- **What it does:** apps/web/src/server/handlers/conceptual-change/route.ts (184 lines) is the runtime-neutral API handler for the Conceptual Change & Ontological Category Shift Studio.
- **Repo placement:** `apps/web/src/server/handlers/conceptual-change/route.ts` over the core ontological-shift engine (DISC-694).
- **Rules:**
  - Runtime-neutral: no node:* imports, so the same handler serves web and headless hosts.
  - Zod validation at the boundary (the header names the repo's own AGENTS.md Rules 2 and 5 as its conventions, recorded here as descriptive facts).
  - The header cites the learning-science frameworks (Chi, Vosniadou, diSessa) as the repo's own grounding notes.
- **Acceptance:**
  - [ ] GET and POST follow the ok-envelope contract with engine-computed results.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/conceptual-change/route.ts` shipped.
- **Dependencies:** DISC-694, PLAT-1159.
- **Notes:** Runtime-neutrality is the property that lets the headless server mount the same handler (PLAT-1249).

### PLAT-1299 Knowledge space handler contract

- **What it does:** apps/web/src/server/handlers/knowledge-space/route.ts (190 lines) is the runtime-neutral handler for the Knowledge Space Theory & Adaptive Prerequisite Graph Studio.
- **Repo placement:** `apps/web/src/server/handlers/knowledge-space/route.ts` over the core KST engine (DISC-665 family).
- **Rules:**
  - GET lists canonical benchmark knowledge spaces (Algebra, DSA).
  - POST runs adaptive Markovian assessment, fringe calculations, FSRS-6 deck generation, and well-graded learning space auditing.
  - Runtime-neutral with zod at the boundary (the header's own Rules 2 and 5 note).
- **Acceptance:**
  - [ ] The benchmark spaces list and the assessment POST both follow their pinned contracts.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/knowledge-space/route.ts` shipped.
- **Dependencies:** DISC-665, PLAT-1298.
- **Notes:** The fringe calculation is the adaptive part: what the learner is ready to learn next comes from the assessment state, not a fixed order.

### PLAT-1300 Productive failure handler contract

- **What it does:** apps/web/src/server/handlers/productive-failure/route.ts (137 lines) is the runtime-neutral handler for the Productive Failure & Canonical Consolidation Studio.
- **Repo placement:** `apps/web/src/server/handlers/productive-failure/route.ts` over the core pf-engine (DISC-735).
- **Rules:**
  - GET retrieves canonical multidisciplinary scenarios.
  - POST evaluates student representations and computes the PF metrics (PFI, GDI, ISS, CIG, ATS) or generates calibrated FSRS-6 decks.
  - Runtime-neutral with zero node:* imports and zod at the boundary (the header's own note).
- **Acceptance:**
  - [ ] The five PF metrics return in the POST response.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/productive-failure/route.ts` shipped.
- **Dependencies:** DISC-735, PLAT-1298.
- **Notes:** The five-metric set is pinned in the handler, so the studio UI and the engine cannot drift apart on what a session produces.
