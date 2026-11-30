# Web test-encoded contracts: server guardrails and error boundaries

Grounded in `apps/web/tests/{host-guard,db-row-limit,malformed-input-routes,error-handling,identity-key-isolation-api}.test.ts` (read this session).

### PLAT-1043 Host guard contract

- **What it does:** tests/host-guard.test.ts (209 lines) pins the server host guard: request checking, secret-route classification, host parsing, and guard config reading.
- **Repo placement:** `apps/web/tests/host-guard.test.ts` over `src/lib/host-guard.ts`.
- **Rules:**
  - `checkRequest` admits only requests whose host and origin pass the configured allowlists (`allowedHosts`, `allowedOrigins`, `extensionIds`); anything else is refused before routing.
  - `isSecretRoute` classifies the routes that must never be reachable off the loopback surface; classification is exhaustive, not a prefix guess.
  - `parseHost` normalizes the Host header (case, port) so comparison cannot be bypassed by formatting tricks.
  - `readGuardConfig` builds the effective config with safe defaults: an absent config means deny-by-default posture, not open.
  - The guard runs ahead of every handler; a route cannot opt out by forgetting to call it.
- **Acceptance:**
  - [ ] A request with a non-allowlisted Host is refused.
  - [ ] A secret route over a non-loopback host is refused even when the host is otherwise allowed.
  - [ ] Host strings differing only in case or trailing port parse equal.
- **Baseline:** [x] Implemented: `apps/web/tests/host-guard.test.ts` shipped.
- **Dependencies:** PLAT-938 (loopback doctrine), PLAT-1030.
- **Notes:** This is the web-side sibling of the headless server guard (PLAT-982); both are pinned by their own suites.

### PLAT-1044 Row limit guard contract

- **What it does:** tests/db-row-limit.test.ts (47 lines) pins `rowLimit` from packages/db/src/limits: repository list functions must never turn an unvalidated limit into a full-table read.
- **Repo placement:** `apps/web/tests/db-row-limit.test.ts` over `packages/db/src/limits.ts`.
- **Rules:**
  - SQLite treats LIMIT -1 (and a NULL-bound NaN) as unlimited; `rowLimit` exists so no caller can reach that behavior through input.
  - Valid values pass through floored; invalid, negative, or non-numeric values clamp to the default rather than binding raw.
  - `MAX_ROW_LIMIT` caps the upper end; no caller can request more than the cap.
  - The test runs against a real temp database so the clamping is verified at the SQL boundary.
- **Acceptance:**
  - [ ] `rowLimit(-1)` does not produce an unlimited query.
  - [ ] `rowLimit(NaN)` returns the default.
  - [ ] A value above `MAX_ROW_LIMIT` clamps to the cap.
- **Baseline:** [x] Implemented: `apps/web/tests/db-row-limit.test.ts` shipped.
- **Dependencies:** PLAT-1033 (route-level limit cap), PLAT-978.
- **Cross-references:** Test-side pair of PLAT-1267 (canonical implementation entry); DISC-1090 is a duplicate implementation entry.
- **Notes:** Two layers pin the same rule: the db helper and the route caps; the db helper is the last line.

### PLAT-1045 Malformed input sweep contract

- **What it does:** tests/malformed-input-routes.test.ts (103 lines) sweeps every API handler with garbage bodies, queries, and ids: malformed input must produce a 4xx (or a normal 200), never a 500 or an uncaught throw.
- **Repo placement:** `apps/web/tests/malformed-input-routes.test.ts`.
- **Rules:**
  - The sweep runs each handler against a real temp database with deliberately broken input: invalid JSON bodies, wrong-typed fields, nonsense ids, hostile query strings.
  - The allowed outcomes are a 4xx envelope error or a legitimate 200; a 500 or an uncaught throw fails the suite.
  - New handlers join the sweep when added; the suite enumerates routes rather than sampling them.
  - Garbage input must never mutate state: the sweep asserts rejects leave the database unchanged.
- **Acceptance:**
  - [ ] No handler returns 500 on a garbage body.
  - [ ] No handler throws uncaught on a hostile query string.
  - [ ] Rejected requests leave the database untouched.
- **Baseline:** [x] Implemented: `apps/web/tests/malformed-input-routes.test.ts` shipped.
- **Dependencies:** PLAT-984 (envelope), PLAT-983 (zod boundary).
- **Notes:** A sweep beats a sample: the bug it catches is always in the route nobody remembered to harden.

### PLAT-1046 Error boundary and retry wiring contract

- **What it does:** tests/error-handling.test.ts (61 lines) pins the error-classification and retry wiring shared by web and core: `classifyError`, `shouldRetry`, `appError`, and the retry timing constants.
- **Repo placement:** `apps/web/tests/error-handling.test.ts` over `@learning-hub/core/errors` and `src/lib/use-api-error.ts`.
- **Rules:**
  - `classifyError` buckets errors into the app's error classes; `classifyRequestError` does the web-side mapping for fetch failures.
  - `shouldRetry` returns true only for transient classes; permanent errors never retry.
  - Retry timing is bounded: `RETRY_BASE_MS` and `RETRY_CAP_MS` bound the backoff, so retries neither hammer nor stall forever.
  - `appError` builds the typed error the envelope layer serializes (PLAT-984).
  - The suite is node-environment, pure parts only; no DOM or network needed.
- **Acceptance:**
  - [ ] A network-failure classification retries; a validation classification does not.
  - [ ] Backoff never exceeds the cap.
  - [ ] Core and web classifications agree on shared classes.
- **Baseline:** [x] Implemented: `apps/web/tests/error-handling.test.ts` shipped.
- **Dependencies:** PLAT-984.
- **Notes:** Bounded backoff with class-based retry is what keeps a flaky network from becoming either a freeze or a flood.

### PLAT-1047 Identity key isolation contract

- **What it does:** tests/identity-key-isolation-api.test.ts (76 lines) pins that the device private key never leaves the device through the backup download or the public identity GET.
- **Repo placement:** `apps/web/tests/identity-key-isolation-api.test.ts`.
- **Rules:**
  - The suite plants a synthetic marker as the private key material and asserts the marker appears in neither the backup download nor the identity GET response; no real key is made or read.
  - The backup is whole-database (PLAT-1001 family) yet must still exclude private key material; exclusion is enforced, not incidental.
  - The public identity GET returns the public identity only; the private half is never serializable through it.
  - A regression that starts serializing the key field fails immediately on the marker assertion.
- **Acceptance:**
  - [ ] The backup bytes never contain the marker.
  - [ ] The identity GET never contains the marker.
  - [ ] The public identity fields still read correctly.
- **Baseline:** [x] Implemented: `apps/web/tests/identity-key-isolation-api.test.ts` shipped.
- **Dependencies:** DISC-454 (identity isolation), PLAT-1032.
- **Notes:** Marker-based testing proves the exclusion without ever handling real key material in a test.
