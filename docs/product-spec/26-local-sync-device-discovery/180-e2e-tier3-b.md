# E2E test contracts: tier 3 combinations B

Grounded in `tests/e2e/tier3-combinations/{palace3d-crud,readiness-surfaces,remote-league-lifecycle,study-session-surfaces,workload-rebalance}.test.ts` (read this session).

### DISC-784 E2E palace 3D CRUD contract

- **What it does:** tests/e2e/tier3-combinations/palace3d-crud.test.ts (94 lines) pins memory palace containers and 3D spatial scene synthesis with locus coordinates.
- **Repo placement:** `tests/e2e/tier3-combinations/palace3d-crud.test.ts` over `app/api/palace/route` and `app/api/spatial/palace-3d/route`.
- **Rules:**
  - A palace with rooms creates through the palace route.
  - The palace-3d route synthesizes a 3D scene with locus coordinates from the container.
- **Acceptance:**
  - [ ] A created palace synthesizes its scene with coordinates.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/palace3d-crud.test.ts` shipped.
- **Dependencies:** DISC-727.
- **Notes:** The 3D scene is derived from the container, so the route pair pins that derivation end to end.

### DISC-785 E2E readiness surfaces contract

- **What it does:** tests/e2e/tier3-combinations/readiness-surfaces.test.ts (181 lines) pins readiness across web, CLI, and MCP over shared exam and review data.
- **Repo placement:** `tests/e2e/tier3-combinations/readiness-surfaces.test.ts` via callRoute, runCli, and McpTestClient with examDates, decks, and cards.
- **Rules:**
  - The readiness answer agrees across all three surfaces on the same database.
  - Exam dates and cards seed once and serve every surface.
- **Acceptance:**
  - [ ] Readiness results match across surfaces.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/readiness-surfaces.test.ts` shipped.
- **Dependencies:** DISC-691, DISC-782.
- **Notes:** Readiness is a number people act on; a per-surface disagreement would be a product bug, not a rounding choice.

### DISC-786 E2E remote league lifecycle contract

- **What it does:** tests/e2e/tier3-combinations/remote-league-lifecycle.test.ts (244 lines) pins the signed remote league lifecycle end to end: the web route signs with the stored device key and flushes its queue over a wired fetch boundary.
- **Repo placement:** `tests/e2e/tier3-combinations/remote-league-lifecycle.test.ts` with the worker's ambient types and an isolated temp database.
- **Rules:**
  - The web route signs, queues, and flushes; the room verifies and applies.
  - The fetch boundary is wired in the test so the real serialization path runs.
- **Acceptance:**
  - [ ] The full lifecycle completes: sign, flush, verify, apply, read back.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/remote-league-lifecycle.test.ts` shipped.
- **Dependencies:** DISC-779, DISC-684.
- **Notes:** DISC-779 covers the CLI leg; this covers the web leg; the room sees the same envelopes either way.

### DISC-787 E2E study session surfaces contract

- **What it does:** tests/e2e/tier3-combinations/study-session-surfaces.test.ts (233 lines) pins study sessions across web, CLI, and MCP: preview and review over shared data.
- **Repo placement:** `tests/e2e/tier3-combinations/study-session-surfaces.test.ts` via callRoute (study-session/preview, review), runCli, and McpTestClient.
- **Rules:**
  - Session preview and the review flow work across all three surfaces.
  - revlog writes from any surface are visible to the others.
- **Acceptance:**
  - [ ] A session run on one surface reads correctly on another.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/study-session-surfaces.test.ts` shipped.
- **Dependencies:** DISC-743, DISC-785.
- **Notes:** The session is the daily unit of the product; this is its cross-host contract.

### DISC-788 E2E workload rebalance contract

- **What it does:** tests/e2e/tier3-combinations/workload-rebalance.test.ts (96 lines) pins workload rebalancing, backlog catch-up, and the due-only invariant through the API.
- **Repo placement:** `tests/e2e/tier3-combinations/workload-rebalance.test.ts` over `app/api/workload/route` with pinned initial stability 12.5 and difficulty 4.2 fixtures.
- **Rules:**
  - Rebalancing shifts only due dates (the invariant PLAT-1230 names as the repo's Rule 7).
  - Stability and difficulty survive a rebalance unchanged.
- **Acceptance:**
  - [ ] Post-rebalance cards keep their pinned stability and difficulty.
- **Baseline:** [x] Implemented: `tests/e2e/tier3-combinations/workload-rebalance.test.ts` shipped.
- **Dependencies:** PLAT-1230, PLAT-1231.
- **Notes:** The fixture values make the invariant checkable: any drift in 12.5 or 4.2 is a failure, not a recalculation.
