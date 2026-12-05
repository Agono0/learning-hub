# Local Sync Spec Entries - Test Suite C

Local-sync and device-discovery entries for the local-sync lane. Batch 171, file 3 of 3: search, remote leagues, readiness, host parity and elaborative test groups, closing the test-suite vein. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1346 Search tests contract

What it does: The search-* test group (3 files): natural-language search API, search palette, and unified tasks search.

Repo placement: `apps/web/tests/search-*.test.ts` (3 files).

Rules:

- Unified tasks search is pinned against the NL API and the palette separately.

Acceptance:

- [x] NL API, palette and unified-search pins

Baseline: Implemented. Search tests shipped.

Dependencies: search vein entries; tasks routes DISC-1276 family.

Notes: Unified search spanning tasks is the cross-domain case, so it rates its own file.

### DISC-1347 Remote leagues tests contract

What it does: The remote-* test group (3 files): remote leagues actions, remote leagues panel, remote roster.

Repo placement: `apps/web/tests/remote-*.test.ts` (3 files).

Rules:

- Actions, panel and roster each pinned for the remote-league groundwork.

Acceptance:

- [x] Three-surface remote league coverage

Baseline: Implemented. Remote leagues tests shipped.

Dependencies: league invites DISC-1322 (the privacy model under test); league-remote family (gated modules).

Notes: The groundwork ships tested even while gated: activation flips flags, not code.

### DISC-1348 Readiness tests contract

What it does: The readiness-* test group (3 files): readiness API, CLI args, components.

Repo placement: `apps/web/tests/readiness-*.test.ts` (3 files).

Rules:

- API, CLI parity and component rendering each pinned.

Acceptance:

- [x] Three-layer readiness coverage

Baseline: Implemented. Readiness tests shipped.

Dependencies: DISC-1326 readiness aggregate (the math under test).

Notes: Same three-layer pattern as study sessions: API, CLI, components.

### DISC-1349 Host parity tests contract

What it does: The host-* test group (3 files): host guard, host parity for advanced cognitive routes, host parity for prototype-exemplar. These pin that the runtime-neutral handlers behave identically across hosts (Next server, hub worker, headless).

Repo placement: `apps/web/tests/host-*.test.ts` (3 files).

Rules:

- Parity is pinned per route family across hosts.
- The host guard has its own pin.

Acceptance:

- [x] Cross-host parity pins for the cognitive route families

Baseline: Implemented. Host parity tests shipped.

Dependencies: PLAT-1791 hub handlers registry (the worker host); DISC-1291 pinned Node fetch (server-side networking).

Notes: Parity tests are the teeth behind the one-definition-every-host pattern.

### DISC-1350 Elaborative interrogation tests contract

What it does: The elaborative-interrogation-* test group (3 files): agent surface, bank, integration. Together with the two-count and singleton groups (workload, ui, smoke, retention, request, query, pinned-fetch, knowledge, import, exam, dual, device, design, course, code-runner and the rest of the 236-file suite), this closes the test-suite vein: every apps/web/tests area is now spec-covered.

Repo placement: `apps/web/tests/elaborative-interrogation-*.test.ts` (3 files).

Rules:

- Agent surface, question bank and integration each pinned.

Acceptance:

- [x] Three-file elaborative coverage
- [x] Test-suite vein closed (236 files across the recorded groups)

Baseline: Implemented. Elaborative interrogation tests shipped.

Dependencies: elaborative interrogation vein entries (the feature under test).

Notes: The remaining two-count and singleton test files follow the same one-pin-per-surface pattern as the groups specced in this batch.

---

_Batch 171, file 3 of 3. Entries DISC-1346 through DISC-1350. Sources: apps/web/tests file inventory, 2026-11-29._
