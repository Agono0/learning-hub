# E2E test contracts: tier 1 integrity and headless routes

Grounded in `tests/e2e/tier1-features/{db-integrity,server-planning-routes,server-tasks-routes,server-webhooks-redirect,share-channels-host}.test.ts` (read this session).

### DISC-764 E2E database integrity contract

- **What it does:** tests/e2e/tier1-features/db-integrity.test.ts (101 lines) pins database integrity and schema pragmas against the live SQLite file.
- **Repo placement:** `tests/e2e/tier1-features/db-integrity.test.ts` via better-sqlite3 on LEARNING_HUB_DB.
- **Rules:**
  - The database configures foreign keys and WAL mode; both pragmas assert on the real file.
  - Integrity checks run against the actual database the app uses.
- **Acceptance:**
  - [ ] journal_mode is WAL and foreign_keys is on.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/db-integrity.test.ts` shipped.
- **Dependencies:** PLAT-1269, PLAT-1265.
- **Notes:** Pragmas are easy to lose in a driver change; this suite checks the file, not the code that set them.

### DISC-765 E2E server planning routes contract

- **What it does:** tests/e2e/tier1-features/server-planning-routes.test.ts (168 lines) pins the headless planning routes: readiness, exam-prep, and study-session preview over a live server.
- **Repo placement:** `tests/e2e/tier1-features/server-planning-routes.test.ts` over `apps/server/src/routes` dispatch plus the web readiness, exam-prep, and study-session/preview routes, with db decks and cards.
- **Rules:**
  - Planning endpoints serve through the headless dispatcher against real deck and card data.
  - Web handlers and headless routes share the same database.
- **Acceptance:**
  - [ ] The three planning endpoints respond correctly over http.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/server-planning-routes.test.ts` shipped.
- **Dependencies:** DISC-761, DISC-691.
- **Notes:** Planning is read-heavy; pinning it on the headless server is what makes scripting a study plan possible.

### DISC-766 E2E server tasks routes behind guard contract

- **What it does:** tests/e2e/tier1-features/server-tasks-routes.test.ts (172 lines) pins the headless tasks routes served through the same guard as every other route, proving they are not reachable around it.
- **Repo placement:** `tests/e2e/tier1-features/server-tasks-routes.test.ts` over `apps/server/src/routes` dispatch with withGuard and GuardConfig (the header notes the guard dependency from the repo's own http-hardening branch).
- **Rules:**
  - Socket tests run behind a token: tasks routes refuse unauthenticated requests like every other route.
  - The guard is applied by the dispatcher, not re-implemented per route.
- **Acceptance:**
  - [ ] Unauthenticated tasks requests refuse; authenticated ones succeed.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/server-tasks-routes.test.ts` shipped.
- **Dependencies:** DISC-763, PLAT-1156.
- **Notes:** "Not reachable around the guard" is the actual property; per-route auth would drift.

### DISC-767 E2E webhooks redirect policy contract

- **What it does:** tests/e2e/tier1-features/server-webhooks-redirect.test.ts (252 lines) pins webhook delivery policy: spec parsing, JSON posting, digest posting, and the no-redirect rule.
- **Repo placement:** `tests/e2e/tier1-features/server-webhooks-redirect.test.ts` over `apps/server/src/webhooks` (dispatchWebhook, parseWebhookSpec, postDigestSummary, postJson, WebhookTarget).
- **Rules:**
  - Redirects are not followed: a 3xx logs as non-delivery with status and Location host only.
  - parseWebhookSpec validates the eventName=url env format.
  - Delivery failures never propagate to the engine (PLAT-1252).
- **Acceptance:**
  - [ ] A redirect response records non-delivery and does not follow.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/server-webhooks-redirect.test.ts` shipped.
- **Dependencies:** PLAT-1252.
- **Notes:** Not following redirects is deliberate: a redirect target is an unconfigured endpoint, and the Location host is all that gets logged.

### DISC-768 E2E share-channels host parity contract

- **What it does:** tests/e2e/tier1-features/share-channels-host.test.ts (468 lines) is the share-channels HOST + PROPOSALS parity suite: local channel hosting and the proposal flow through the headless server.
- **Repo placement:** `tests/e2e/tier1-features/share-channels-host.test.ts` over `apps/server/src/routes` dispatch with core createChannel and ChannelManifest, using the isolated test-db helper.
- **Rules:**
  - A channel hosts locally and serves its manifest over http.
  - Proposals flow through the same routes a remote subscriber would use.
  - The suite uses an isolated database context per run.
- **Acceptance:**
  - [ ] Host and proposal flows complete over the headless server.
- **Baseline:** [x] Implemented: `tests/e2e/tier1-features/share-channels-host.test.ts` shipped.
- **Dependencies:** DISC-738, DISC-756.
- **Notes:** At 468 lines this is the deepest share-channels suite; hosting is a server feature, not a web-page feature.
