# 14.7 Public API, keys and access control

**Status:** reachable - `apps/web/src/lib/telemetry.ts` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Header: repo read at branch head `9fac79ef` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the HTTP API as a product surface: versions, keys and scopes, rate limits, pagination, error shape, idempotency, the generated description and deprecation. The webhook and event stream are in `06-webhooks-and-events.md`; the CLI and MCP surfaces that share the same contract are in `08-cli-mcp-and-plugin-surface.md`.

Read in the tree before writing:

- `apps/server/src/routes/` composes the headless server: `index.ts` concatenates area route tables (`systemRoutes`, `reviewRoutes`, `interleavingRoutes`, `cognitiveRoutes`, `advancedRoutes`, `studiosRoutes`, `curriculumRoutes`, `ideasRoutes`, `focusRoutes`, `habitsRoutes`, `notesRoutes`, `embodiedLearningRoutes`, `implementationIntentionRoutes`, `leaguesRoutes`, `feedbackRoutes`, `shareChannelRoutes`, `tasksRoutes`, `planningRoutes`, `goalsRoutes`) and dispatches over `node:http` with `jsonError` and `sendError` from `../http`.
- `apps/web/app/api/` holds the web route tree, one folder per area (about 100 folders), and `apps/web/src/server/handlers/` holds the matching handlers.
- `apps/web/src/lib/telemetry.ts` and `apps/worker/src/telemetry.ts` reference an API key, but for telemetry ingestion, not for a product API.
- `packages/core/src/ai/settings.ts` holds `aiApiKey` on the settings row, which is a provider key, not a workspace API key.
- No API key table, no scope table and no rate limit store exists in `packages/db/src/schema.ts`. Rate limiting exists in the worker for league and telemetry paths only.

### PAPI-001 One versioned surface behind web, CLI and MCP

- **Parent / sub-features:** root of 14.7. Children PAPI-002 (keys), PAPI-003 (scopes), PAPI-005 (errors). Related API-001.
- **What it does:** The same request semantics serve the web app, the CLI and the MCP tools. A breaking change ships as a new version, and old versions keep working for a stated period.
- **Rules and edge cases:**
  - 1. The route tables in `apps/server/src/routes/` are the reference composition; the web route tree and the MCP tools call the same handler functions rather than re-implementing them.
  - 2. A version is a path prefix and a schema set, not a flag; `/api/v1/...` and a later `/api/v2/...` can serve different shapes at once.
  - 3. A breaking change is one of: a removed field, a renamed field, a changed type, a changed status code, or a changed default that alters behavior. Anything else is compatible.
  - 4. A compatible change ships in the current version and is recorded in the changelog.
  - 5. The old version stays for a stated period (`proposal`: 12 months) from the announcement, with a deprecation header on every response.
  - 6. The CLI and MCP tools declare which version they speak, so a stale client is visible in the request log.
  - 7. A request that omits the version uses the current one, and the response states the version it used.
  - 8. Handlers stay pure of transport details, which the existing split already does: `Route` tables plus a dispatcher.
  - 9. The parity requirement is testable: for a sample of endpoints, the web route, the CLI command and the MCP tool must produce the same body for the same input.
  - 10. A new area added to the server must be added to the parity sample, or the test fails on the count.
- **Data:** no table; the version is a routing concern.
- **API and events:** the whole surface; `GET /api/version` returns the current version and the supported list (`new`).
- **UI:** a developer page listing the versions, the changelog and the parity sample.
- **Repo placement:** `apps/server/src/routes/index.ts` (exists), handler modules under `apps/web/src/server/handlers/` (exist), CLI `apps/cli/src/commands/` (exists), MCP `apps/mcp/src/tools/` (exists), tests (`new` for the parity sample).
- **Dependencies:** API-001, API-008, PAPI-005.
- **Acceptance:**
  - [ ] A removed field is refused by the breaking-change test and requires a new version.
  - [ ] An old version returns a deprecation header.
  - [ ] A request without a version states the version used in the response.
  - [ ] The parity sample covers every area in the server route table.
  - [ ] A new area without a parity case fails the test.
- **Test plan:** a schema diff test that classifies changes; a header test; a parity test per area; a version resolution test.
- **Sources:** our design; the route composition and dispatcher were read in the tree. API versioning in `../research/notion-inventory-05-api.md` is a comparison only.
- **Baseline:** `[~]` the server, web handlers, CLI and MCP exist; there is no version prefix and no parity test.
- **Arabic and RTL:** API responses carry text in the caller's requested language where a message is user-facing; identifiers and field names are ASCII and never translated.

### PAPI-002 Keys are per workspace, scoped and revocable

- **Parent / sub-features:** PAPI-001. Children PAPI-002.1 (creation), PAPI-002.2 (storage), PAPI-002.3 (revocation), PAPI-002.4 (last use).
- **What it does:** A workspace issues API keys, each with a scope set, and can revoke one without affecting the others. A key is shown once and stored hashed.
- **Rules and edge cases:**
  - 1. A key belongs to one workspace and one principal; the principal decides the maximum permission the key can have.
  - 2. The key value is generated with a random source, shown once at creation, and stored as a hash with a short prefix for lookup.
  - 3. A read route never returns the key value, only its prefix and its label.
  - 4. Revocation takes effect on the next request; there is no cache longer than the request.
  - 5. A key records `last_used_at` and the last used route, so an unused key can be spotted.
  - 6. A key has an optional expiry date, and an expired key is refused with a stated code.
  - 7. A key is refused when its owning principal is removed from the workspace, even before the key is deleted.
  - 8. A key cannot be used to create another key; key creation requires an interactive session.
  - 9. A leaked key is rotated by creating a new one and revoking the old, and the UI offers both in one action.
  - 10. Every key-authenticated write is audited with the key prefix, never the key value.
- **Data:** `api_keys(id, workspace_id, principal_id, label, prefix, hash, scopes JSON, expires_at, last_used_at, last_used_route, created_at, revoked_at)` (`new`), migration number placeholder.
- **API and events:** `POST /api/keys`, `GET /api/keys`, `DELETE /api/keys/:id` (`new`). Events `api-key.created`, `api-key.revoked`.
- **UI:** a keys screen with label, prefix, scope summary, last use and a revoke action, and a create sheet that shows the key once.
- **Repo placement:** core `packages/core/src/api/keys.ts` (`new`), repo `packages/db/src/repos/api-keys.ts` (`new`), handler (`new`), page `apps/web/app/settings/api/page.tsx` (`new`), tests (`new`).
- **Dependencies:** PAPI-001, PRM-002 roles, PRM-040 audit.
- **Acceptance:**
  - [ ] The key value is returned once and never again, proven across every read route.
  - [ ] A revoked key fails on the next request.
  - [ ] An expired key is refused with its code.
  - [ ] A key of a removed principal is refused.
  - [ ] An audit entry names the key prefix only.
- **Test plan:** a leak test over read routes; a revocation test; an expiry test; a principal removal test.
- **Sources:** our design; the telemetry API key in `apps/web/src/lib/telemetry.ts` was read and is a different mechanism, noted here so it is not mistaken for a workspace key.
- **Baseline:** `[ ]` no workspace API key exists.
- **Arabic and RTL:** The keys screen mirrors; the prefix and the key are Latin and left to right, and the label is user text.

### PAPI-003 Scopes are least privilege and stated on every call

- **Parent / sub-features:** PAPI-002. Children PAPI-003.1 (scope set), PAPI-003.2 (enforcement), PAPI-003.3 (scope change).
- **What it does:** A key carries a small set of scopes, each naming a resource and an action, and a request outside the scopes is refused with a code that names the missing scope.
- **Rules and edge cases:**
  - 1. Scopes are `resource:action` strings, for example `page:read`, `row:write`, `deck:write`, `event:read`, and the set is fixed per version.
  - 2. The effective permission of a request is the intersection of the key's scopes and the principal's role (PRM-003), so a broad key on a low role grants nothing extra.
  - 3. A write scope implies the matching read scope for the same resource, and the UI says so.
  - 4. A request that needs two scopes needs both, and the refusal names the one that was missing first.
  - 5. Admin-only scopes (member management, key management, export) are not available to API keys in the first release, because a key cannot be given the ability to mint more authority.
  - 6. Widening a key's scopes requires an interactive session, not the key itself.
  - 7. Narrowing takes effect on the next request.
  - 8. A scope removed in a new API version is a breaking change and follows PAPI-001 rule 3.
  - 9. Every refusal is logged with the key prefix and the required scope, so a caller can self-diagnose.
  - 10. The scope list is served with its descriptions and is the same list the create sheet shows, so the two cannot drift.
- **Data:** `api_keys.scopes JSON` (`new`); the scope catalog in core.
- **API and events:** `GET /api/keys/scopes` (`new`). Events `api-key.scope.refused` (audit only).
- **UI:** a scope picker grouped by resource with plain-word descriptions.
- **Repo placement:** core `packages/core/src/api/scopes.ts` (`new`), middleware in the handler layer (`new`), tests (`new`).
- **Dependencies:** PAPI-002, PRM-003, PRM-005.
- **Acceptance:**
  - [ ] A key with read only cannot write, proven per write route in the sample.
  - [ ] A broad key on a viewer role grants no write.
  - [ ] A refusal names the missing scope.
  - [ ] Admin scopes are unavailable to keys.
  - [ ] The served scope list equals the create sheet's list.
- **Test plan:** a scope matrix test over the sample routes; a role intersection test; a refusal message test; a catalog parity test.
- **Sources:** our design; the capability model in area 11 was read in `packages/core/src/permissions/index.ts` and the roles entries.
- **Baseline:** `[ ]` no scopes exist.
- **Arabic and RTL:** Scope descriptions are translated; the scope strings stay Latin.

### PAPI-004 Rate limits with a retry hint on every response

- **Parent / sub-features:** PAPI-001. Children PAPI-004.1 (limits), PAPI-004.2 (headers), PAPI-004.3 (at the limit).
- **What it does:** Requests are limited per key and per workspace, and every response states the limit, what is left and when it resets, so a client can slow down before it fails.
- **Rules and edge cases:**
  - 1. Limits are set per key and per workspace, with the stricter one applying.
  - 2. Every response carries the limit, the remaining count and the reset time, including successful ones and including the refusal.
  - 3. A refusal returns 429 with a retry hint in seconds, and the hint matches the reset header.
  - 4. Read and write limits are separate, so a read-heavy client does not block its own writes.
  - 5. The numbers are ours and are `proposal` until measured on our own infrastructure; no competitor number is adopted.
  - 6. A client that ignores the retry hint and hammers is limited for a longer window, and the response says the window grew.
  - 7. The limiter is per process and per store; with more than one server the shared store is the source of truth, and a per-process fallback is documented as approximate.
  - 8. An authenticated request with no key (a session) has its own limit, so a script cannot use a browser session to escape key limits.
  - 9. The usage endpoint reports the same numbers the headers carry.
  - 10. A limit change is a config change with an audit entry, not a code deploy, so a customer can be given headroom without a release.
- **Data:** a `proposal` rate counter store keyed by key id and window; the existing worker rate limit path is the reference for the shape.
- **API and events:** `GET /api/usage` (`new`). Events `api.rate.limited` (audit).
- **UI:** a usage page with the current window and the reset time.
- **Repo placement:** core `packages/core/src/api/limits.ts` (`new`), middleware (`new`), tests (`new`).
- **Dependencies:** PAPI-002, PAPI-003, API-004, API-020.
- **Acceptance:**
  - [ ] Every response carries the three headers, proven on success and on refusal.
  - [ ] A 429's retry hint equals the reset header.
  - [ ] Read and write limits are independent.
  - [ ] A session request is limited separately from a key request.
  - [ ] The usage endpoint matches the headers.
- **Test plan:** header presence tests; a refusal test with a fixed clock; a read versus write test; a session isolation test.
- **Sources:** our design; the worker's existing rate limit code was read and is used as the shape reference. The IETF style limit header idea in `../research/gap4-forms-publishing-apis.md` section 7 is credited as an idea input.
- **Baseline:** `[~]` the worker limits league and telemetry paths; no product API limiter exists.
- **Arabic and RTL:** No direction-specific behavior; the usage page text is translated.

### PAPI-005 Errors a client can act on

- **Parent / sub-features:** PAPI-001. Children PAPI-005.1 (shape), PAPI-005.2 (codes), PAPI-005.3 (no leaks).
- **What it does:** Every failure returns a stable machine code, a short human message, and the field or scope involved, and never a stack trace or an internal path.
- **Rules and edge cases:**
  - 1. The body shape is `{ code, message, field?, scope?, requestId }`, and the same shape is used by the web handlers through `jsonError` and `sendError`.
  - 2. Codes are stable strings in a published list; a code is never reused for a different meaning.
  - 3. The message is short and safe to show a person; the developer detail goes in the log, keyed by `requestId`.
  - 4. A validation failure names the field path, not the value.
  - 5. A permission failure returns 403 with the missing scope or capability, and a missing authentication returns 401 with no detail about which key was tried.
  - 6. A not-found response is identical for a missing object and an object the caller cannot read, so a probe learns nothing (PUB-022 for pages, same rule here).
  - 7. A server error returns a code and the request id only, never an exception message.
  - 8. The request id is also returned in a header, so a user can quote it in support without copying a body.
  - 9. A form submission error (FFM-003) uses the same shape with a per-field map in `field`.
  - 10. A deprecated field in a request returns a warning list in the response, not an error, so a client can migrate at its own pace.
- **Data:** no table; the code list lives in core and in the docs.
- **API and events:** all routes. No events.
- **UI:** the docs page with the code list and an example per code.
- **Repo placement:** `apps/server/src/http.ts` (exists, `jsonError`, `sendError`), core `packages/core/src/api/errors.ts` (`new`), tests (`new`).
- **Dependencies:** PAPI-001, API-005, PUB-022.
- **Acceptance:**
  - [ ] Every code in the list has an example and a route that produces it in a test.
  - [ ] A server error contains no exception text.
  - [ ] A not-found and a forbidden read are indistinguishable for a missing object.
  - [ ] The request id appears in the body and the header.
  - [ ] A deprecated request field returns a warning, not an error.
- **Test plan:** a code coverage test over the route sample; a leak test on 500 responses; an indistinguishability test; a header test.
- **Sources:** our design; the existing `jsonError` and `sendError` helpers were read in `apps/server/src/http.ts`.
- **Baseline:** `[~]` the error helpers exist; there is no published code list and no request id.
- **Arabic and RTL:** Messages are returned in the requested language where one is asked for; codes and field paths stay ASCII.

### PAPI-006 Cursors, page sizes and stable ordering

- **Parent / sub-features:** PAPI-001. Children PAPI-006.1 (cursor), PAPI-006.2 (size), PAPI-006.3 (ordering).
- **What it does:** Every list endpoint paginates with an opaque cursor and a bounded page size, and the order is stable so a page boundary cannot duplicate or skip a row.
- **Rules and edge cases:**
  - 1. The cursor encodes the sort key and the last row's identity, and is opaque to the client.
  - 2. The default page size is small and the maximum is bounded (`proposal`: 50 default, 200 maximum), and a request above the maximum is clamped with a warning.
  - 3. The sort order is stated per endpoint and is stable: a tie breaks by row id, never by an unstable column.
  - 4. A row inserted during paging does not appear in an earlier page and does appear in a later one, and the docs say so.
  - 5. A deleted row is simply absent; the cursor remains valid.
  - 6. The existing `rowLimit` cap of 10,000 applies to internal reads, not to the API default, which is lower (API-003).
  - 7. An invalid or tampered cursor returns a stated code and no page, never a silently restarted listing.
  - 8. The response carries a `nextCursor` only when more rows exist, and its absence is the end signal.
  - 9. A count is available only through a separate, bounded endpoint, because counting on every page is expensive.
  - 10. Every list endpoint in the sample is tested for cursor stability with an insert and a delete between pages.
- **Data:** no table.
- **API and events:** all list endpoints. No events.
- **UI:** the docs page with a paging example and the stability caveat.
- **Repo placement:** core `packages/core/src/api/pagination.ts` (`new`), handlers (`[~]`), tests (`new`).
- **Dependencies:** PAPI-001, API-003, PAPI-005.
- **Acceptance:**
  - [ ] A page size above the maximum is clamped and warned.
  - [ ] A tampered cursor is refused with a code.
  - [ ] Paging with an insert between pages neither duplicates nor skips.
  - [ ] `nextCursor` is absent on the last page.
  - [ ] Tie breaking is by id in every sampled endpoint.
- **Test plan:** paging tests with inserts and deletes; a cursor tamper test; a tie-break test.
- **Sources:** our design; the `rowLimit` cap was read in the existing API entry.
- **Baseline:** `[~]` handlers paginate in places; there is no shared cursor contract.
- **Arabic and RTL:** No direction-specific behavior beyond message translation.

### PAPI-007 Idempotency for writes

- **Parent / sub-features:** PAPI-001. Children PAPI-007.1 (key), PAPI-007.2 (window), PAPI-007.3 (conflict).
- **What it does:** A write can be retried safely by sending an idempotency key, and the retry returns the first result instead of writing twice.
- **Rules and edge cases:**
  - 1. The key is a client-supplied header, and the same rule as form submissions applies: the same key with the same body returns the first result (FRS-004).
  - 2. The window is 24 hours (`proposal`), and a key past the window is treated as new.
  - 3. The same key with a different body returns a conflict with a stated code.
  - 4. Keys are scoped per key id and route, so two routes can use the same value without colliding.
  - 5. The stored record holds the response body and status, so a retry returns the same body and not a recomputed one.
  - 6. The record is pruned with the same job that prunes the event stream (WHK-005).
  - 7. A write without a key is not idempotent and the docs say so per endpoint.
  - 8. The first request's in-flight state is handled: a second request with the same key while the first is running waits or returns a stated 409 rather than running twice.
  - 9. Batch writes accept one key for the whole batch, and a partial failure is recorded so a retry does not double-apply the successful part.
  - 10. The idempotency record never stores a secret-looking field; it stores the response as returned.
- **Data:** `idempotency_keys(key_hash, route, response_status, response_body, created_at)` (`new`).
- **API and events:** all write routes in the sample. Events none.
- **UI:** the docs page with a retry example.
- **Repo placement:** core `packages/core/src/api/idempotency.ts` (`new`), middleware (`new`), tests (`new`).
- **Dependencies:** PAPI-001, FRS-004, PAPI-005.
- **Acceptance:**
  - [ ] A retry with the same key returns the stored body and status.
  - [ ] A different body with the same key returns a conflict.
  - [ ] A key past the window is treated as new.
  - [ ] A concurrent second request does not run the write twice.
  - [ ] Records are pruned.
- **Test plan:** retry test; conflict test; window test with a fixed clock; concurrency test.
- **Sources:** our design; the form submission rule is the same pattern, applied here to the API.
- **Baseline:** `[ ]` no idempotency exists.
- **Arabic and RTL:** No direction-specific behavior.

### PAPI-008 A generated API description

- **Parent / sub-features:** PAPI-001. Children PAPI-008.1 (source), PAPI-008.2 (drift), PAPI-008.3 (examples).
- **What it does:** The API description is generated from the same schemas the handlers validate with, so the docs cannot drift from the code.
- **Rules and edge cases:**
  - 1. The description is generated at build time from the request and response schemas, not hand-written.
  - 2. A handler without a schema fails the build, so a route cannot ship undocumented.
  - 3. The generated description is published as a static file and served at a stable route.
  - 4. Examples in the description are generated from the schema and marked as examples; a hand-written example is allowed only with a fixture test.
  - 5. The description carries the version, so v1 and v2 are separate documents.
  - 6. A breaking change in the description is caught by the same classifier that guards versions (PAPI-001 rule 3).
  - 7. The description includes the scope each route needs, so a client can build a key with the right scopes.
  - 8. The description is diffed in CI and the diff is attached to the pull request that changed it.
  - 9. A route marked deprecated in code appears deprecated in the description with the sunset date.
  - 10. Tooling for the description is not a paid dependency; a generator we can run locally is required.
- **Data:** no table.
- **API and events:** `GET /api/openapi.json` (`new`).
- **UI:** the developer page links the description and the changelog.
- **Repo placement:** build script `scripts/gen-openapi.ts` (`new`), schemas in core, tests (`new`).
- **Dependencies:** PAPI-001, PAPI-003, API-008.
- **Acceptance:**
  - [ ] A handler without a schema fails the build.
  - [ ] The served description equals the generated file.
  - [ ] The description states the scope per route.
  - [ ] A deprecated route carries its sunset date.
  - [ ] The generator runs offline.
- **Test plan:** a build failure test; a served-versus-generated parity test; a scope presence test; an offline run test.
- **Sources:** our design; API-008 states the requirement and marks the tooling unverified, which this entry keeps.
- **Baseline:** `[ ]` no generated description exists.
- **Arabic and RTL:** The description is English technical text; no product surface is affected.
