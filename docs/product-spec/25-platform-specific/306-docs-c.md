# Platform Spec Entries - Docs C

Platform-specific entries for the platform-specific lane. Batch 176, file 3 of 3: test infrastructure, AI providers, the headless server doc, error handling, and the remote-leagues threat model. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1886 Test infra doc contract

What it does: docs/TEST_INFRA.md - the E2E testing infrastructure spec (147 lines). Opaque-box, requirement-driven strategy verifying all external surfaces without coupling tests to internals: REST API routes (Next.js App Router handlers invoked directly via Web Standard Request/Response contracts), the terminal CLI (subprocess execution verifying output formats, ASCII panels and exit codes), and the MCP server.

Repo placement: `docs/TEST_INFRA.md`.

Rules:

- Opaque-box: tests couple to external surfaces, never internals.
- Every external surface (API, CLI, MCP) has a named verification strategy.

Acceptance:

- [x] Opaque-box multi-surface test strategy

Baseline: Implemented. Test infra doc shipped.

Dependencies: the e2e tier DISC-1366 family (the implementation of this strategy).

Notes: The doc is the strategy; tests/e2e is the execution. This entry records the former.

### PLAT-1887 AI providers doc contract

What it does: docs/ai-providers.md - plug in ANY provider, or none (199 lines). Nothing in the app requires AI: none is the default provider, every AI surface then shows its manual alternative, and every AI prompt works through the prompt transport (copy-paste into any chatbot) with no provider configured. With a provider: a built-in, your own HTTP service, or a custom provider registered in code.

Repo placement: `docs/ai-providers.md`.

Rules:

- none is the default; every AI surface has a manual alternative.
- The prompt transport works with zero configuration.
- Three provider paths: built-in, own HTTP service, code-registered custom.

Acceptance:

- [x] No-AI-required provider model with prompt transport

Baseline: Implemented. AI providers doc shipped.

Dependencies: DISC-1192 AI network seam contract; the ai-adapters package.

Notes: "Nothing requires AI" is a product rule, and the doc is where it is stated.

### PLAT-1888 API server doc contract

What it does: docs/api-server.md - the headless REST server (apps/server) doc (263 lines): a standalone server exposing the same brain as the web app and MCP server - packages/core (FSRS-6 engine, session builder, stats helpers) and packages/db (drizzle/SQLite plus the canonical review service) - over Node 24+ native node:http. No web framework: the router is about 40 lines on top of http.createServer.

Repo placement: `docs/api-server.md`.

Rules:

- Same brain as web and MCP; framework-free node:http.
- The router is about 40 lines.

Acceptance:

- [x] Headless server doc with recorded topology

Baseline: Implemented. API server doc shipped.

Dependencies: apps/server entries (the server itself); DISC-1380 cross-host parity.

Notes: "Same brain" is the one-definition-every-host pattern stated as doc.

### PLAT-1889 Error handling doc contract

What it does: docs/error-handling.md - one voice for every failure (60 lines). Users see honest, specific, actionable failures - never stack traces, never ad-hoc per-page strings. One pure taxonomy decides the copy; the UI layers only decide WHERE it renders. Dependency-safe layers.

Repo placement: `docs/error-handling.md`.

Rules:

- One pure taxonomy owns failure copy.
- UI layers decide placement only.
- No stack traces, no per-page strings.

Acceptance:

- [x] Single-taxonomy error copy model

Baseline: Implemented. Error handling doc shipped.

Dependencies: DISC-1287 useApiError hook contract (the taxonomy's UI binding).

Notes: The doc is why the hook exists: one voice, decided once, rendered everywhere.

### PLAT-1890 Leagues remote threat model doc contract

What it does: docs/leagues-remote-threat-model.md (130 lines). Status recorded: inactive groundwork. Remote leagues are local/friendly PRACTICE - Elo is frozen, points are "local activity scoring", and nothing claims a competitive-ready or verified-skill ranking. The worker routes to the league room only when LEAGUES_ENABLED is exactly "true", and the web API only when LH_REMOTE_LEAGUES === '1'. Both ship unset.

Repo placement: `docs/leagues-remote-threat-model.md`.

Rules:

- Practice framing only; no competitive ranking claims.
- Two independent gates, both shipping unset: LEAGUES_ENABLED === "true" and LH_REMOTE_LEAGUES === '1'.

Acceptance:

- [x] Threat model with recorded gates and practice framing

Baseline: Implemented. Leagues remote threat model doc shipped.

Dependencies: DISC-1322 league invites; PLAT-1871 leagues gate spec (the executable half).

Notes: The exact-string gates are the kind of detail the threat model exists to pin.

---

_Batch 176, file 3 of 3. Entries PLAT-1886 through PLAT-1890. Sources: docs heads (TEST_INFRA.md, ai-providers.md, api-server.md, error-handling.md, leagues-remote-threat-model.md), 2026-11-29._
