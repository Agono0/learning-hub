# Platform contracts: headless REST server and worker telemetry

Grounded in `apps/server/src/{index.ts,guard.ts,config.ts,digest.ts,push.ts,webhooks.ts,http.ts}` and `apps/worker/src/telemetry.ts` (read this session).

### PLAT-1249 Headless server surface contract

- **What it does:** apps/server/src/index.ts (91 lines) is the headless REST server: Node 22+ native http, no web framework, exposing the same core+db brain as the web app and MCP server over plain JSON REST.
- **Repo placement:** `apps/server/src/index.ts` plus `apps/server/src/routes/` (21 route modules: review, tasks, goals, habits, focus, notes, ideas, planning, curriculum, cognitive, studios, share-channels, leagues, system, and more).
- **Rules:**
  - Endpoints include GET /health, GET /decks with counts, GET /cards with filters, POST /review, and POST /review/batch (atomic via executeBatchReview).
  - The server reuses packages/core and packages/db directly; no Next.js dependency.
- **Acceptance:**
  - [ ] The pinned endpoint list responds over native http.
- **Baseline:** [x] Implemented: `apps/server/src/index.ts` shipped.
- **Dependencies:** PLAT-994, PLAT-982.
- **Notes:** Same brain, third host: the headless server exists so scripts and other machines can drive the engine without the web app.

### PLAT-1250 Server origin guard contract

- **What it does:** apps/server/src/guard.ts (257 lines) is the browser-origin and bearer-token guard for the login-free local server.
- **Repo placement:** `apps/server/src/guard.ts`, mirroring apps/web/src/lib/host-guard.ts as a separate pure module so apps/server stays Next-free.
- **Rules:**
  - A web page can POST to a local server with a CORS simple request, and DNS rebinding can re-point a hostname at 127.0.0.1; refusing Host names and Origins the server does not serve closes both routes.
  - A request with no Origin (curl, scripts, local programs) passes the origin check; the bearer token is the other factor.
  - The module is pure: decisions in, no framework types.
- **Acceptance:**
  - [ ] Disallowed Host and Origin combinations refuse.
- **Baseline:** [x] Implemented: `apps/server/src/guard.ts` shipped.
- **Dependencies:** PLAT-1249, LSYN-001.
- **Notes:** The guard is the answer to "a local server with no login is still reachable from every tab in the browser."

### PLAT-1251 Server config contract

- **What it does:** apps/server/src/config.ts (65 lines) pins runtime configuration sources and their priority order.
- **Repo placement:** `apps/server/src/config.ts` (zod-validated).
- **Rules:**
  - Port: LEARNING_HUB_PORT env, default 3300.
  - Host: --host CLI flag, then LEARNING_HUB_HOST env, then 127.0.0.1; localhost-only by default because there is no auth, and widening is an explicit flag.
  - Db: resolved by packages/db resolveDbPath: LEARNING_HUB_DB env, then the repo data dir.
- **Acceptance:**
  - [ ] Each source wins in its pinned priority order.
- **Baseline:** [x] Implemented: `apps/server/src/config.ts` shipped.
- **Dependencies:** PLAT-1250.
- **Cross-references:** Duplicate of PLAT-1771 (canonical) for the same subject.
- **Notes:** The default is safe (localhost) and the dangerous choice (0.0.0.0) requires the operator to say it out loud.

### PLAT-1252 Digest, push, and webhooks contract

- **What it does:** apps/server/src/digest.ts (65 lines), push.ts (78 lines), and webhooks.ts (249 lines) pin outbound notification paths: weekly digest, web-push delivery, and event webhooks.
- **Repo placement:** `apps/server/src/{digest,push,webhooks}.ts` over `@learning-hub/db` (getDb) and the core event bus.
- **Rules:**
  - The digest is a one-shot job (cron or Task Scheduler) that builds a weekly summary and POSTs it to every URL in LEARNING_HUB_WEBHOOKS, plus web-push when VAPID keys are configured.
  - Web-push uses VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT env; the public key is also served to the web Settings panel.
  - Webhook delivery is best-effort: global fetch with a 3-second AbortSignal timeout, failures logged and never fatal; redirects are not followed and a 3xx is logged as non-delivery.
  - Event names validate against the HubEventMap catalog.
- **Acceptance:**
  - [ ] A failing webhook never blocks the learning engine.
  - [ ] Unknown event names refuse subscription.
- **Baseline:** [x] Implemented: `apps/server/src/{digest,push,webhooks}.ts` shipped.
- **Dependencies:** PLAT-1249.
- **Notes:** "The learning engine never waits on a webhook" is the file's own framing; notification is a side effect, never a dependency.

### PLAT-1253 Worker crash telemetry contract

- **What it does:** apps/worker/src/telemetry.ts (630 lines) is the crash telemetry proxy to GitHub Issues: it receives automated crash reports, sanitizes secrets and paths, fingerprints crashes, rate-limits per IP, and creates or comments on issues.
- **Repo placement:** `apps/worker/src/telemetry.ts` (zod crash-report schema) over `./body` (readBytesCapped).
- **Rules:**
  - Reports validate against a zod schema and read through the capped body reader (PLAT-1248).
  - Sensitive tokens and paths are sanitized before anything leaves.
  - A deterministic crash fingerprint dedupes reports into issue comments instead of new issues.
  - Per-IP rate limits bound abuse.
- **Acceptance:**
  - [ ] A repeat crash comments on the existing issue.
  - [ ] Sanitization removes pinned secret and path patterns.
- **Baseline:** [x] Implemented: `apps/worker/src/telemetry.ts` shipped.
- **Dependencies:** PLAT-1248.
- **Notes:** The fingerprint is what keeps a crash loop from opening a thousand issues; dedupe happens before creation.
