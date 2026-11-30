# Platform Spec Entries - UI Suite B

Platform-specific entries for the platform-specific lane. Batch 174, file 2 of 3: targeted visual checks, console diagnosis, host guard and the narrow-studio gate. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1866 Visual import warning spec contract

What it does: Actual-route visual check for the partial-import warning on /backup (real next dev, real Chromium, the real page and file input). The POST /api/import response is mocked as a partial result (3 cards imported, 2 rejected, 2 unsupported note types) because producing a genuinely partial import through the UI is impractical.

Repo placement: `apps/web/tests/ui/visual-import-warning.spec.ts`.

Rules:

- Real page and file input; only the import response is mocked.
- Fixture is a specific partial result: 3 imported, 2 rejected, 2 unsupported.

Acceptance:

- [x] Partial-import warning rendered against the recorded fixture

Baseline: Implemented. Visual import warning spec shipped.

Dependencies: import summary PLAT-1718 (the warning surface).

Notes: Mock-scope discipline: mock the one response that is impractical to produce, keep everything else real.

### PLAT-1867 Visual online guest labels spec contract

What it does: Actual-route visual check of the worker-attested guest/verified labels on /online (real next dev, real Chromium, real page and components). Mocked fixtures: GET /api/online/identity, POST /api/online/rooms, GET /api/online/library and the room WebSocket.

Repo placement: `apps/web/tests/ui/visual-online-guest-labels.spec.ts`.

Rules:

- Identity, rooms, library and the socket are mocked; the page and components are real.

Acceptance:

- [x] Guest/verified label rendering against mocked room fixtures

Baseline: Implemented. Visual online guest labels spec shipped.

Dependencies: online rooms tests DISC-1345 (the API-level pins).

Notes: The labels are worker-attested, so the fixture carries the attestation shape, not a client guess.

### PLAT-1868 Console diagnose spec contract

What it does: Console diagnosis with a fresh page per route over a target list (/contrasting, /skills, and a nested target), writing results under VISUAL_OUT (default visual-out).

Repo placement: `apps/web/tests/ui/console-diagnose.spec.ts`.

Rules:

- Fresh page per route: console state never leaks between targets.
- Output directory overridable via VISUAL_OUT.

Acceptance:

- [x] Per-route isolated console capture

Baseline: Implemented. Console diagnose spec shipped.

Dependencies: route triage PLAT-1863 (the broader survey this complements).

Notes: A diagnostic, not a gate: it exists to make console noise inspectable per route.

### PLAT-1869 Host guard browser spec contract

What it does: Real Next runtime check of apps/web/proxy.ts (the Host/Origin guard) against the same next dev server the browser smoke uses. Raw node:http so the Host header can be set exactly. Synthetic and local only: every request goes to 127.0.0.1 on the smoke port, nothing leaves the machine. The server starts with LEARNING_HUB_ALLOWED_HOSTS=lan-test.invalid.

Repo placement: `apps/web/tests/ui/host-guard.spec.ts`.

Rules:

- Raw node:http for exact Host control.
- Loopback only; nothing leaves the machine.
- Guard config via LEARNING_HUB_ALLOWED_HOSTS.

Acceptance:

- [x] Exact-Host guard verification on a live server

Baseline: Implemented. Host guard browser spec shipped.

Dependencies: DISC-1364 Proxy host guard contract (the code under test).

Notes: The guard is verified end-to-end here, not just unit-tested at the host-guard lib.

### PLAT-1870 Studios narrow spec contract

What it does: Learning-science studio pages at 390px (real fixtures, no external network). The route survey found these pages scrolling horizontally on a phone; this spec captures the worst ones and FAILS if the document is wider than the viewport.

Repo placement: `apps/web/tests/ui/studios-narrow.spec.ts`.

Rules:

- 390px viewport; horizontal overflow is a hard failure.

Acceptance:

- [x] Hard no-overflow gate for the worst studio pages

Baseline: Implemented. Studios narrow spec shipped.

Dependencies: PLAT-1863 route triage (how the worst pages were found).

Notes: Triage finds, this gate keeps: the two specs are one feedback loop.

---

_Batch 174, file 2 of 3. Entries PLAT-1866 through PLAT-1870. Sources: apps/web/tests/ui heads (visual-import-warning, visual-online-guest-labels, console-diagnose, host-guard, studios-narrow), 2026-11-29._
