# Web test-encoded contracts: bounded fetch and inbound limits

Grounded in `apps/web/tests/{bounded-fetch,bounded-fetch-address-classes,backup-body-limit,cards-limit}.test.ts` (headers and bodies read this session).

### PLAT-1030 Bounded outbound fetch contract

- **What it does:** tests/bounded-fetch.test.ts (282 lines) pins the server-side bounded outbound fetch used by the calendar-import and reading-ingest handlers: scheme checks, private destinations, redirects, byte cap, and timeout.
- **Repo placement:** `apps/web/tests/bounded-fetch.test.ts` over `src/server/bounded-fetch.ts`.
- **Rules:**
  - `assertAllowedUrl` admits only http/https URLs to public destinations; anything else throws `BoundedFetchError`.
  - `boundedFetchText` enforces a byte cap with stream cancellation: the read stops at the cap, never buffering the rest.
  - Redirect handling is bounded too; a redirect to a disallowed destination fails like a direct one.
  - Every call has a timeout; a hanging endpoint cannot pin a handler.
  - Tests run on synthetic stubs only (`setPinnedFetch`), no network; the three handlers that use it (calendar import, reading ingest) are covered through the same seam.
- **Acceptance:**
  - [ ] A non-http(s) URL is refused before any fetch.
  - [ ] An over-cap body cancels the stream at the cap.
  - [ ] A redirect to a private destination is refused.
- **Baseline:** [x] Implemented: `apps/web/tests/bounded-fetch.test.ts` shipped.
- **Dependencies:** PLAT-938, DISC-457, PLAT-1001.
- **Notes:** The pinned-fetch seam is what makes SSRF policy testable; handlers accept the seam so tests never need the network.

### PLAT-1031 Private address class coverage

- **What it does:** tests/bounded-fetch-address-classes.test.ts pins that IPv4 addresses embedded or aliased in IPv6 forms are refused like their plain forms, both as URL hosts and as resolved DNS answers.
- **Repo placement:** `apps/web/tests/bounded-fetch-address-classes.test.ts`.
- **Rules:**
  - Refused classes include IPv4-compatible loopback (`::7f00:1`, dotted `::127.0.0.1`), IPv4-compatible metadata (`::a9fe:a9fe`), and IPv4-translated loopback (`::ffff:0:7f00:1`), among others in the table.
  - The check applies at two layers: `assertAllowedUrl` on the URL host, and `isPrivateAddress` on every DNS answer the pinned fetch resolves, so DNS cannot smuggle a private address past the URL check.
  - Public neighbours of each refused form must stay allowed; the table asserts both directions so the filter does not over-block.
  - The suite is table-driven with no network and no timing; adding an address class is adding a row.
- **Acceptance:**
  - [ ] Every refused class fails at both the URL and DNS layers.
  - [ ] Every listed public neighbour passes.
  - [ ] A DNS answer of `::ffff:0:7f00:1` behind a public hostname is refused.
- **Baseline:** [x] Implemented: `apps/web/tests/bounded-fetch-address-classes.test.ts` shipped.
- **Dependencies:** PLAT-1030.
- **Notes:** Address-aliasing is the classic SSRF bypass; the two-layer check (URL and resolved answer) is what closes it.

### PLAT-1032 Backup inbound body limit

- **What it does:** tests/backup-body-limit.test.ts (226 lines) pins the inbound body limit for POST /api/backup: the limit counts bytes that actually arrive, so a missing or false Content-Length does not bypass it.
- **Repo placement:** `apps/web/tests/backup-body-limit.test.ts`.
- **Rules:**
  - The limit counts streamed arrival bytes, not the declared header; a missing or false Content-Length cannot bypass it.
  - Synthetic bodies only: small limits for most cases, plus one real-limit case that streams generated chunks and is cancelled at the cap.
  - An over-limit upload is rejected before restore logic runs; a partial backup never reaches `restoreAll`.
  - The rejection is a clean envelope error (PLAT-984), not a connection reset.
  - The cap decision happens during streaming, so peak memory stays bounded by the cap (PLAT-1001 doctrine on the web side).
- **Acceptance:**
  - [ ] A body with no Content-Length over the cap is rejected.
  - [ ] A body with a false small Content-Length over the cap is rejected.
  - [ ] The stream cancels at the cap rather than reading to completion.
- **Baseline:** [x] Implemented: `apps/web/tests/backup-body-limit.test.ts` shipped.
- **Dependencies:** PLAT-1001, DISC-451, PLAT-984.
- **Notes:** Counting arrival bytes is the only honest limit; header trust would make the cap advisory.

### PLAT-1033 Cards list limit cap

- **What it does:** tests/cards-limit.test.ts pins that GET /api/cards caps its `limit` query parameter at 500, and that negative or non-numeric values cannot widen it.
- **Repo placement:** `apps/web/tests/cards-limit.test.ts`.
- **Rules:**
  - The cap is 500 per request; larger values clamp to 500.
  - Negative values cannot widen the query: SQLite treats LIMIT -1 as unlimited, so the handler must never pass a raw limit through (PLAT-978 doctrine, verified at the route).
  - Non-numeric values fall back to the default rather than binding NaN.
  - The test runs the real handler against a temp database (`LEARNING_HUB_DB` pointed at a throwaway file), so the cap is verified at the SQL boundary, not assumed.
- **Acceptance:**
  - [ ] `?limit=100000` returns at most 500 rows.
  - [ ] `?limit=-1` returns the default-bounded set, not the whole table.
  - [ ] `?limit=abc` returns the default-bounded set.
- **Baseline:** [x] Implemented: `apps/web/tests/cards-limit.test.ts` shipped.
- **Dependencies:** PLAT-978, DISC-368.
- **Notes:** This is the route-level proof of the defense the strict param readers encode; both layers are pinned.
