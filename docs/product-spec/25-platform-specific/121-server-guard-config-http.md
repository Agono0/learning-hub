# Headless server: guard, config, HTTP helpers, surface and route composition

Grounded in `apps/server/src/{guard,config,http,index,routes}.ts` (headers and bodies read this session).

### PLAT-1021 Server origin and bearer guard

- **What it does:** apps/server/src/guard.ts is the browser-origin and bearer-token guard for the headless REST server, which has no login.
- **Repo placement:** `apps/server/src/guard.ts`.
- **Rules:**
  - The threat model is written down: a web page can POST to a local server with a CORS "simple" request (no preflight, for example text/plain), and a DNS-rebinding page can re-point its own hostname at 127.0.0.1 and read data; browsers always send the real Host and, on cross-origin writes, an Origin, so refusing names and origins the server does not serve closes both routes.
  - The guard mirrors the web host guard (PLAT-955) but is a separate pure module, because apps/server stays Next-free.
  - What it is NOT: a request with no Origin (curl, a script, a local program) passes the origin checks; only the optional bearer token authenticates non-browser clients, and Origin is never proof of identity, since any client can send any value.
  - Off loopback, no token means no service: widening the listen host without a token is refused by policy, not just discouraged.
  - The guard is pure functions, unit-tested directly and wired in by `createRequestHandler`.
- **Acceptance:**
  - [ ] A cross-origin POST with an unserved Origin is refused even though it needs no preflight.
  - [ ] A request with a rebinding-style Host is refused.
  - [ ] A tokenless client on a non-loopback bind gets no service.
- **Baseline:** [x] Implemented: `apps/server/src/guard.ts` shipped.
- **Dependencies:** PLAT-955, PLAT-1022.
- **Notes:** The explicit "what this is NOT" section is the contract's edge: origin checks are a browser defense, never authentication.

### PLAT-1022 Server runtime configuration

- **What it does:** apps/server/src/config.ts resolves the headless server's runtime configuration from documented sources in priority order.
- **Repo placement:** `apps/server/src/config.ts`.
- **Rules:**
  - Port comes from `LEARNING_HUB_PORT`, default 3300.
  - Host resolves in order: `--host` CLI flag, then `LEARNING_HUB_HOST`, then `127.0.0.1`; localhost-only is the default because there is no auth, and widening to 0.0.0.0 is an explicit act.
  - The database path resolves through packages/db (`resolveDbPath`): `LEARNING_HUB_DB` first, then the repo data dir; the server never invents its own path logic.
  - Configuration parses through zod; an invalid value fails at startup with a clear message, not midway through a request.
- **Acceptance:**
  - [ ] Defaults bind to 127.0.0.1:3300.
  - [ ] The CLI flag beats the env var, which beats the default.
  - [ ] An invalid port fails startup, not the first request.
- **Baseline:** [x] Implemented: `apps/server/src/config.ts` shipped.
- **Dependencies:** DISC-371, PLAT-1021.
- **Notes:** The localhost default plus the guard together are the server's security posture; config documents them in one place.

### PLAT-1023 Server HTTP helpers and envelope

- **What it does:** apps/server/src/http.ts provides zod body/query parsing and the shared error envelope over node:http primitives.
- **Repo placement:** `apps/server/src/http.ts`.
- **Rules:**
  - The error envelope matches the web app exactly: `{ error, detail? }` with 400/404/500 mapping (ApiError/CardNotFoundError to 404, ValidationError to 400, everything else to a sanitized 500).
  - The semantics are a deliberate minimal copy of apps/web's lib/api.ts, adapted to node:http and NOT imported, because apps/server stays Next-free; the copy is documented, not accidental duplication.
  - JSON bodies cap at 1 MiB (`MAX_BODY_BYTES`), documented as generous for review batches.
  - A sanitized 500 never leaks internals: the client gets the envelope shape, not a stack.
  - Body and query parsing is zod-first; a failed parse is a 400, not a handler exception.
- **Acceptance:**
  - [ ] The same failure produces byte-identical envelope shapes on web and headless server.
  - [ ] A 2 MiB body is rejected before parsing.
  - [ ] An unexpected throw returns a sanitized 500 with no internals.
- **Baseline:** [x] Implemented: `apps/server/src/http.ts` shipped.
- **Dependencies:** PLAT-984, DISC-473.
- **Notes:** Cross-host envelope identity is what lets one client library talk to every host.

### PLAT-1024 Headless server surface

- **What it does:** apps/server/src/index.ts exposes the same brain as the web app and MCP server (packages/core plus packages/db) over plain JSON REST, on Node 22+ native http with no web framework.
- **Repo placement:** `apps/server/src/index.ts`.
- **Rules:**
  - No framework: native http keeps the dependency surface at zero and the behavior auditable.
  - The documented route set covers health (liveness plus resolved DB path), decks with counts, card browsing with deck/due/limit filters, single and atomic batch review through `executeReview`/`executeBatchReview`, today tallies, stats with the 30-day forecast, and the loaded plugin list.
  - Review endpoints call the one canonical path; the server adds no grading logic of its own.
  - Configuration follows PLAT-1022, webhooks follow PLAT-1029, and every route passes the guard (PLAT-1021).
  - The batch review endpoint is atomic: partial grading is impossible over REST too.
- **Acceptance:**
  - [ ] `/health` reports the resolved database path.
  - [ ] A batch review either commits fully or not at all.
  - [ ] The server starts with no dependencies beyond the repo packages and Node builtins.
- **Baseline:** [x] Implemented: `apps/server/src/index.ts` shipped.
- **Dependencies:** PLAT-1021, PLAT-1022, PLAT-1023, DISC-473.
- **Notes:** Framework-free is a supply-chain decision: the headless server is meant to run unattended for years.

### PLAT-1025 Routes composition root

- **What it does:** apps/server/src/routes.ts is the composition root for the REST routes after the TD-11 split of the former 3,300-line monolith into ./routes/<area>.ts modules.
- **Repo placement:** `apps/server/src/routes.ts`.
- **Rules:**
  - The split preserved behavior: same handlers, same validation, same table order; TD-11 moved code, it did not change it.
  - This file keeps the public surface (`dispatch`, `routes`, `prototypeExemplarRouteJson`) stable for index.ts and the cross-host parity tests.
  - The file must stay a pure re-export: resolving `./routes` from index.ts binds to THIS file (routes.ts wins over routes/index.ts under bundler module resolution), so any handler logic added here instead of the area modules would silently shadow the split.
  - The purity is guarded by apps/web/tests/headless-composition.test.ts; adding logic here fails that guard.
  - Area modules own their handlers; the composition root owns only wiring.
- **Acceptance:**
  - [ ] routes.ts contains re-exports only.
  - [ ] The headless-composition test passes (the shadowing guard).
  - [ ] A route handled in an area module is unreachable from logic in this file.
- **Baseline:** [x] Implemented: `apps/server/src/routes.ts` shipped.
- **Dependencies:** PLAT-1024.
- **Notes:** The module-resolution subtlety (routes.ts shadowing routes/index.ts) is exactly the kind of accident the guard test exists to catch.
