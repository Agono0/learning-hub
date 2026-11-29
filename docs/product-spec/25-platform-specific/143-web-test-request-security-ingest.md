# Web test-encoded contracts: request size, query params, route safety, pinned fetch, bounded ingest

Grounded in `apps/web/tests/{request-size-policy,request-size-large-bodies,security-headers,query-param-hardening,query-params,route-safety,pinned-fetch-e2e,pinned-fetch-node,reading-html-too-large,youtube-bounded}.test.ts` (read this session).

### PLAT-1130 Request size policy contract

- **What it does:** tests/request-size-policy.test.ts (144 lines) pins the web API body-size policy: every JSON body goes through readJson, which refuses anything over DEFAULT_JSON_BODY_BYTES with a 413 before parsing.
- **Repo placement:** `apps/web/tests/request-size-policy.test.ts`.
- **Rules:**
  - The default cap refuses over-limit bodies with 413 before parsing, not after.
  - Routes that legitimately take more must say so with an explicit `maxBytes`; the test pins the exception list so a new exception is a visible, reviewed change.
  - Only byte counts are asserted: no wall-clock or memory assertions, so the suite never flakes.
  - `request-size-large-bodies.test.ts` (83 lines) adds the sibling rule: an excepted route accepts its largest schema-valid body (never a 413), and a field one unit over the schema max fails validation (400), not the byte cap.
- **Acceptance:**
  - [ ] An over-default body is 413 pre-parse.
  - [ ] The exception list is exactly the pinned set.
  - [ ] An excepted route's largest valid body passes.
- **Baseline:** [x] Implemented: `apps/web/tests/request-size-policy.test.ts` and `request-size-large-bodies.test.ts` shipped.
- **Dependencies:** PLAT-1032 (backup body limit), PLAT-983.
- **Notes:** Pinning the exception list makes "this route takes huge bodies" a diff someone must write on purpose.

### PLAT-1131 Security headers contract

- **What it does:** tests/security-headers.test.ts (23 lines) pins the catch-all security headers from next.config: anti-sniffing, anti-framing, and referrer policy on every route.
- **Repo placement:** `apps/web/tests/security-headers.test.ts` over `next.config`.
- **Rules:**
  - The catch-all rule (`source: '/:path*'`) must exist; every route inherits it.
  - `X-Content-Type-Options: nosniff`, the anti-framing header, and the referrer policy are pinned to their exact values.
  - The test reads the config's headers function directly, so a config edit that drops a header fails immediately.
  - Header values are exact matches, not presence checks.
- **Acceptance:**
  - [ ] The catch-all rule exists with all three headers.
  - [ ] A dropped or weakened header fails the suite.
- **Baseline:** [x] Implemented: `apps/web/tests/security-headers.test.ts` shipped.
- **Dependencies:** PLAT-1043 (host guard sibling).
- **Notes:** Security headers are silent infrastructure; the only way to notice one disappearing is a test like this.

### PLAT-1132 Query param strictness contract

- **What it does:** tests/query-params.test.ts (99 lines) pins the strict query readers, and query-param-hardening.test.ts (109 lines) pins them at the route level.
- **Repo placement:** `apps/web/tests/query-params.test.ts` and `query-param-hardening.test.ts`.
- **Rules:**
  - The readers (`parseIntStrict`, `queryId`, `queryIdList`, `queryInt`, `queryLimit`, `calendarDay`, `isCalendarDay`) parse strictly: fractional, negative, NaN, or garbage values never pass as valid.
  - Route level: a negative, NaN, or fractional `limit` must not widen a page (SQLite LIMIT -1 is unlimited), and ids must be positive integers.
  - The route suite runs handlers against a temp database, so clamping is verified at the SQL boundary.
  - `calendarDay` and `isCalendarDay` pin the day-string shape used across calendar routes.
- **Acceptance:**
  - [ ] `limit=-1` cannot widen a route's page.
  - [ ] A fractional id is rejected.
  - [ ] A valid day string parses; a near-miss does not.
- **Baseline:** [x] Implemented: `apps/web/tests/query-params.test.ts` and `query-param-hardening.test.ts` shipped.
- **Dependencies:** PLAT-1044 (row limit), PLAT-1033.
- **Notes:** This is the third layer of the same LIMIT -1 defense: helper, route, and db each pin it independently.

### PLAT-1133 Route safety and smoke contract

- **What it does:** tests/route-safety.test.ts (185 lines) scans UI code for transport calls that must start with /api/, and routes-smoke.test.ts (1834 lines) is the end-to-end smoke net for hardened routes.
- **Repo placement:** `apps/web/tests/{route-safety,routes-smoke}.test.ts`.
- **Rules:**
  - Route safety: every transport call (`apiGet`, `apiSend`, `apiUpload`, `apiStream`, `apiDownload`, `hubFetch`) in `app/` and `src/` starts strictly with `/api/`, preventing relative-path 404s like `world/state` resolving against the origin root.
  - Smoke: driven against an isolated temp database, covering the audit items end-to-end: malformed JSON bodies are 400, the quests double-XP race is guarded (UPDATE pays once), settings clamps hold, and streak dedupe via updateStreakInTx works across habits, focus, and streaks.
  - The smoke suite is the broad net under the per-route suites; it runs the real handlers.
  - No dev data is touched: the temp database is created empty and schema-built.
- **Acceptance:**
  - [ ] A transport call without the /api/ prefix fails the scan.
  - [ ] The double-XP race pays exactly once.
  - [ ] Streak updates dedupe across domains.
- **Baseline:** [x] Implemented: `apps/web/tests/route-safety.test.ts` and `routes-smoke.test.ts` shipped.
- **Dependencies:** PLAT-1045, PLAT-1040.
- **Notes:** The 1834-line smoke suite is where cross-route invariants (races, clamps, dedupe) get their end-to-end proof.

### PLAT-1134 Pinned fetch end-to-end contract

- **What it does:** tests/pinned-fetch-e2e.test.ts (274 lines) and pinned-fetch-node.test.ts (187 lines) pin the connect-time pinning adapter with no external network.
- **Repo placement:** `apps/web/tests/pinned-fetch-{e2e,node}.test.ts`.
- **Rules:**
  - Resolution is always an injected stub (no DNS); sockets open only to an ephemeral loopback listener inside the test process: no external connection, account, or service.
  - A TLS listener with a certificate generated at test time (openssl, synthetic, thrown away) exercises the certificate and SNI checks, because certificate validation cannot be exercised without a TLS peer.
  - Connect-time pinning means the socket connects to the validated address, not a re-resolved one; DNS rebinding between validation and connect is closed.
  - Node-level: a loopback test server stands in for the "public" host with a stubbed resolver mapping a made-up name to it.
- **Acceptance:**
  - [ ] A pinned connection reaches only the validated address.
  - [ ] Certificate and SNI checks run against the synthetic TLS peer.
  - [ ] No test touches external network.
- **Baseline:** [x] Implemented: `apps/web/tests/pinned-fetch-{e2e,node}.test.ts` shipped.
- **Dependencies:** PLAT-1030, PLAT-1031, DISC-543.
- **Notes:** Rebinding resistance is the difference between checking an address and connecting to it; these suites prove the socket goes where the check said.

### PLAT-1135 Bounded ingest routes contract

- **What it does:** tests/reading-html-too-large.test.ts (98 lines) and youtube-bounded.test.ts (124 lines) pin the reading and YouTube ingest paths: bounded fetches, no extra trust for embedded URLs, and honest failures.
- **Repo placement:** `apps/web/tests/{reading-html-too-large,youtube-bounded}.test.ts`.
- **Rules:**
  - Reading ingest refuses over-limit HTML pages honestly; the size refusal surfaces as a clean error, never a partial source.
  - YouTube ingest: both fetches (page and captions) are bounded and pinned; the caption URL extracted from the page gets no extra trust, and failures produce fixed generic text (no internal detail leaks).
  - Both suites use synthetic fetchers and mock the db createSource seam; no network, no real pages.
  - The db write happens only after successful bounded retrieval; a failed fetch writes nothing.
- **Acceptance:**
  - [ ] An over-limit page is refused without a db write.
  - [ ] A hostile caption URL is treated as untrusted input.
  - [ ] Failure text is fixed and generic.
- **Baseline:** [x] Implemented: `apps/web/tests/{reading-html-too-large,youtube-bounded}.test.ts` shipped.
- **Dependencies:** PLAT-1134, PLAT-1030, DISC-524.
- **Notes:** "The URL from the page gets no extra trust" is the second-hop SSRF rule; fetched content is attacker-controlled input.
