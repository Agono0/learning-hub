# E2E test contracts: tier 1 MCP tools and headless server routes

Grounded in `tests/e2e/tier1-features/{mcp-stdout-clean,mcp-tools,server-cognitive-routes,server-goals-routes,server-guard}.test.ts` (read this session).

### DISC-759 E2E MCP stdout cleanliness contract

- **What it does:** tests/e2e/tier1-features/mcp-stdout-clean.test.ts (51 lines) pins that the MCP stdio server emits only JSON-RPC frames on stdout: plugin status lines must never reach stdout.
- **Repo placement:** `tests/e2e/tier1-features/mcp-stdout-clean.test.ts`, spawning the real `apps/mcp/src/index.ts` under tsx against a temp database.
- **Rules:**
  - The first bytes on stdout are a JSON-RPC frame, always.
  - Any plugin or startup logging goes to stderr, never stdout.
- **Acceptance:**
  - [ ] Spawned server stdout parses as JSON-RPC from byte zero.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/mcp-stdout-clean.test.ts` shipped.
- **Dependencies:** DISC-758.
- **Notes:** One stray console.log breaks every MCP client; this suite exists because that failure is silent and total.

### DISC-760 E2E MCP tools execution contract

- **What it does:** tests/e2e/tier1-features/mcp-tools.test.ts (551 lines) drives the MCP server tools end to end over a live client connection.
- **Repo placement:** `tests/e2e/tier1-features/mcp-tools.test.ts` via McpTestClient with IdeaRow and NoteRow assertions.
- **Rules:**
  - The client starts against the active database and calls the real tool surface.
  - Notes and ideas created through tools read back with their row shapes.
- **Acceptance:**
  - [ ] The pinned tool calls succeed over the live connection.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/mcp-tools.test.ts` shipped.
- **Dependencies:** DISC-759, DISC-745.
- **Notes:** At 551 lines this is the deepest agent-surface suite; it is the contract an AI assistant actually experiences.

### DISC-761 E2E server cognitive routes contract

- **What it does:** tests/e2e/tier1-features/server-cognitive-routes.test.ts (371 lines) pins the headless server's cognitive routes over a real node:http server.
- **Repo placement:** `tests/e2e/tier1-features/server-cognitive-routes.test.ts` over `apps/server/src/routes` (dispatch) on an ephemeral port.
- **Rules:**
  - The server binds a random port and serves the cognitive route family through dispatch.
  - Responses match the same core contracts the web routes implement (TD-02, DISC-745).
- **Acceptance:**
  - [ ] The pinned cognitive endpoints respond correctly over http.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/server-cognitive-routes.test.ts` shipped.
- **Dependencies:** PLAT-1249, DISC-745.
- **Notes:** Cognitive routes on the headless server are why scripts can run pedagogy without a browser.

### DISC-762 E2E server goals routes contract

- **What it does:** tests/e2e/tier1-features/server-goals-routes.test.ts (122 lines) pins the headless WOOP goals routes against the web handler on the same database.
- **Repo placement:** `tests/e2e/tier1-features/server-goals-routes.test.ts` over `apps/server/src/routes` dispatch plus `app/api/goals/route`, with MAX_IF_THEN_CHARS from core.
- **Rules:**
  - The headless routes and the web handler operate on the same database.
  - MAX_IF_THEN_CHARS bounds implementation-intention text at the shared core constant.
- **Acceptance:**
  - [ ] Goals round-trip through the headless server.
  - [ ] Over-long if-then text rejects at the pinned bound.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/server-goals-routes.test.ts` shipped.
- **Dependencies:** DISC-761, DISC-712.
- **Notes:** The suite deliberately mixes headless routes with the web handler to prove they share one database and one set of rules.

### DISC-763 E2E server guard contract

- **What it does:** tests/e2e/tier1-features/server-guard.test.ts (359 lines) pins the headless server's origin and bearer guard end to end.
- **Repo placement:** `tests/e2e/tier1-features/server-guard.test.ts` over `apps/server/src/routes` dispatch and the guard module (checkRequest, isJsonContentType, isLoopbackBind, readGuardConfig, withGuard, GuardConfig, GuardRequest).
- **Rules:**
  - Guard decisions are tested through real http requests against a live server, not only as pure functions.
  - Loopback binds, JSON content types, and config reading each pin.
- **Acceptance:**
  - [ ] Disallowed origins refuse over the wire; allowed local calls pass.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/server-guard.test.ts` shipped.
- **Dependencies:** PLAT-1250.
- **Notes:** PLAT-1250 pins the guard's logic; this suite pins that the logic actually holds on a listening socket.
