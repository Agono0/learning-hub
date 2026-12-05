# Platform Spec Entries - Server B

**Status:** reachable - `apps/web/src/lib/api.ts` exists and the import graph reaches it; `apps/web/tests/api-helpers.test.ts` imports it; not driven in a browser.

Platform-specific entries for the platform-specific lane. Batch 160, file 3 of 3: server HTTP helpers, push, composition root, and the route-module split pattern. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1775 Server routes composition contract

What it does: REST routes composition root. The file records the TD-11 split descriptively: the former 3,300-line monolith lives in ./routes/<area>.ts modules (same handlers, same validation, same table order); this file keeps the public surface (`dispatch`, `routes`, `prototypeExemplarRouteJson`) stable for apps/server/src/index.ts and the cross-host parity tests.

Repo placement: `apps/server/src/routes.ts` (15 lines).

Rules:

- Composition root only; route areas live in ./routes/<area>.ts.
- Public surface (`dispatch`, `routes`, `prototypeExemplarRouteJson`) stays stable for index.ts and parity tests.
- Split preserves handlers, validation and table order exactly.

Acceptance:

- [x] Stable composition surface over area modules
- [x] TD-11 split recorded descriptively

Baseline: Implemented. Routes composition shipped.

Dependencies: server entry PLAT-1770; the area route modules PLAT-1777 family.

Notes: Surface stability is for the parity tests: the split must not move any route.

### PLAT-1776 Server http helpers contract

What it does: Server HTTP helpers - zod body/query parsing and the error envelope shared with the web app (`{ error, detail? }` plus 400/404/500 mapping). A minimal copy of apps/web/src/lib/api.ts semantics (ApiError / CardNotFoundError -> 404 / ValidationError -> 400 / everything else -> sanitized 500), adapted to node:http primitives and deliberately NOT imported from the web app.

Repo placement: `apps/server/src/http.ts` (125 lines).

Rules:

- Error envelope shape `{ error, detail? }` shared with the web app.
- Mapping: CardNotFoundError -> 404, ValidationError -> 400, everything else -> sanitized 500.
- Deliberately a local copy adapted to node:http, not a web import.

Acceptance:

- [x] Zod parsing with the shared error envelope
- [x] Recorded status mapping
- [x] No cross-app import

Baseline: Implemented. Server HTTP helpers shipped.

Dependencies: web api helpers PLAT-1705 (semantics source).

Notes: Copy-not-import is deliberate: the headless server must not drag Next.js dependencies in.

### PLAT-1777 Server route area modules contract

What it does: The route area modules produced by the TD-11 split. Each file's header records the same split note: same handlers, same zod validation, same Route[] table pattern; composition lives in ./index.ts. Recorded areas and sizes: advanced.ts (1,259 lines), cognitive.ts (940), review.ts (214), system.ts (64), shared.ts (16), plus the remaining area files (curriculum, embodied-learning, feedback, focus, goals, habits, ideas, implementation-intentions, interleaving, leagues, notes, planning, share-channels, studios, tasks) under the same pattern.

Repo placement: `apps/server/src/routes/*.ts` (21 area files).

Rules:

- Every area module preserves the monolith's handlers, validation and Route[] table pattern.
- Zod validation at each route boundary.
- Composition stays in ./index.ts (routes.ts).

Acceptance:

- [x] Area modules under one recorded split pattern
- [x] Zod at route boundaries
- [x] Route table order preserved from the monolith

Baseline: Implemented. Route area modules shipped.

Dependencies: routes composition PLAT-1775; the repos behind each area (specced in the repos vein).

Notes: This entry covers the split pattern once; individual areas inherit the web handler entries already specced in the API vein (batches 119-135).

### PLAT-1778 Server push contract

What it does: Web-push delivery (headless server): sends reminder payloads to every stored browser subscription via the `web-push` library. Configuration by env: `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` - a VAPID pair generated once (`npx web-push generate-vapid-keys`); the public key is also what the web client subscribes with.

Repo placement: `apps/server/src/push.ts` (78 lines).

Rules:

- Delivery via the web-push library to every stored subscription.
- VAPID pair from env; public key shared with the subscribing client.

Acceptance:

- [x] web-push delivery to stored subscriptions
- [x] VAPID env configuration recorded

Baseline: Implemented. Server push shipped.

Dependencies: reminders repo DISC-1179 (payload source); digest PLAT-1772 (a caller).

Notes: The same public key on server and client is the VAPID handshake.

### PLAT-1779 Server system routes contract

What it does: System routes for the headless server - the small system surface (liveness and DB path resolution via `resolveDbPath` from @learning-hub/db) under the TD-11 split pattern.

Repo placement: `apps/server/src/routes/system.ts` (64 lines).

Rules:

- DB path resolution via `resolveDbPath` from the db package.
- Same split pattern as the other area modules.

Acceptance:

- [x] System routes with `resolveDbPath` integration

Baseline: Implemented. Server system routes shipped.

Dependencies: server entry PLAT-1770 (/health consumer); packages/db.

Notes: /health's resolved DB path answer comes from this module.

---

_Batch 160, file 3 of 3. Entries PLAT-1775 through PLAT-1779. Sources: apps/server/src heads (routes.ts, http.ts, push.ts, routes/advanced.ts, routes/cognitive.ts, routes/review.ts, routes/shared.ts, routes/system.ts), 2026-11-29._
