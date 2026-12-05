# Web test contracts: sync API and tasks route safety

Grounded in `apps/web/tests/{sync-api,tasks-agent-surface,tasks-parent-scope,tasks-readonly-routes-safety}.test.ts` (read this session).

### PLAT-1235 Sync API handler contract

- **What it does:** tests/sync-api.test.ts (114 lines) pins the Sync API handlers: GET sync status and roster, PUT credential configuration with secret masking, and POST sync actions (the suite header names the repo's own ticket F-16 as its context).
- **Repo placement:** `apps/web/tests/sync-api.test.ts` over the sync route handlers, isolated temp SQLite database, no network.
- **Rules:**
  - GET returns sync status and the roster.
  - PUT stores credential configuration and masks secrets in responses.
  - POST performs sync actions through the handler surface (PLAT-1159).
- **Acceptance:**
  - [ ] Stored secrets never appear in any response body.
- **Baseline:** [x] Implemented: `apps/web/tests/sync-api.test.ts` shipped.
- **Dependencies:** PLAT-1159, LSYN-001.
- **Notes:** Secret masking is pinned at the handler layer, not left to the UI to remember.

### PLAT-1236 Tasks agent surface contract

- **What it does:** tests/tasks-agent-surface.test.ts (223 lines) pins the tasks MCP tools and the tasks CLI command: both call the shared repos/tasks functions, covering writes, input validation, and error paths.
- **Repo placement:** `apps/web/tests/tasks-agent-surface.test.ts` over `apps/mcp/src/tools/tasks.ts` and `apps/cli/src/commands/tasks.ts` with the shared tasks repo and drizzle.
- **Rules:**
  - MCP tools and the CLI share the repos/tasks functions, so behavior matches across agent surfaces.
  - Writes, validation, and error paths are covered; the suite explicitly does not claim parity with the whole /api/tasks* surface.
  - It does not run the MCP stdio server or the CLI entrypoint; handlers are driven directly.
- **Acceptance:**
  - [ ] Invalid input produces the pinned error paths from both surfaces.
- **Baseline:** [x] Implemented: `apps/web/tests/tasks-agent-surface.test.ts` shipped.
- **Dependencies:** PLAT-1156, PLAT-1159.
- **Notes:** The no-parity disclaimer is part of the contract: agent surfaces cover the repo functions, and full API parity is asserted elsewhere.

### PLAT-1237 Tasks parent-scope regression contract

- **What it does:** tests/tasks-parent-scope.test.ts (54 lines) pins the parentId=any regression: six task pages request /api/tasks?parentId=any, which the list schema used to reject, producing an unwrapped 500.
- **Repo placement:** `apps/web/tests/tasks-parent-scope.test.ts` over the tasks list route, isolated temp SQLite, no network.
- **Rules:**
  - `any` is now an alias of `all` in the parentId scope.
  - An invalid scope returns a JSON 400, never a framework 500.
  - The regression was originally found by the visual smoke error capture on /tasks (the suite's own header note).
- **Acceptance:**
  - [ ] parentId=any returns the same list as all.
  - [ ] A nonsense scope returns 400.
- **Baseline:** [x] Implemented: `apps/web/tests/tasks-parent-scope.test.ts` shipped.
- **Dependencies:** PLAT-1156.
- **Notes:** Small suite, sharp point: an enum gap in a query schema should be a client-visible 400, not a server crash.

### PLAT-1238 Tasks readonly routes safety contract

- **What it does:** tests/tasks-readonly-routes-safety.test.ts (122 lines) pins that the tasks read routes wrap handlers and validate dates: bad queries and impossible dates can no longer crash as 500s.
- **Repo placement:** `apps/web/tests/tasks-readonly-routes-safety.test.ts` over the tasks read routes with `withRoute`, isolated temp SQLite.
- **Rules:**
  - Read routes go through withRoute; a readQuery ApiError becomes the JSON 400 contract, not a framework 500.
  - Dates must be real calendar days: a regex-valid but impossible date such as 2026-99-99 is rejected instead of throwing a RangeError in toISOString.
  - The suite pins the historical failure modes in its header as the repo's own record.
- **Acceptance:**
  - [ ] An impossible date returns 400.
  - [ ] A bad query param returns the JSON error contract.
- **Baseline:** [x] Implemented: `apps/web/tests/tasks-readonly-routes-safety.test.ts` shipped.
- **Dependencies:** PLAT-1237, PLAT-1159.
- **Notes:** Regex validation checks shape, not existence; the calendar-day check closes the gap between the two.
