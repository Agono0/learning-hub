# Platform Spec Entries - UI Suite A

Platform-specific entries for the platform-specific lane. Batch 174, file 1 of 3: the Playwright browser suite - harness, smoke, route survey, motion evidence, visual redesign. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1861 UI test server harness contract

What it does: Ephemeral server wrapper for the Playwright smoke suite (npm run test:ui). Never touches the developer database: it checkpoints data/learning-hub.db, copies it to an isolated data/test-dbs/ui-smoke-<ts>.db clone (same isolation strategy as tests/e2e/helpers/test-db.ts; the name carries port and pid so parallel shards on one machine never collide), seeds a tiny UI fixture deck directly into the clone, then boots next dev on port 3100 with LEARNING_HUB_DB pointed at the clone. The clone is deleted on exit.

Repo placement: `apps/web/tests/ui/setup/with-test-server.mjs` (145 lines).

Rules:

- Checkpoint-copy-isolate: the dev database is never touched.
- Clone names carry timestamp, port and pid; shards never collide.
- Clone deleted on exit.

Acceptance:

- [x] Isolated clone-per-run server harness

Baseline: Implemented. UI test server harness shipped.

Dependencies: DISC-1365 Test runner configs contract (the shard model); LEARNING_HUB_DB override family.

Notes: Every browser spec in this suite inherits its isolation from this one file.

### PLAT-1862 Browser smoke spec contract

What it does: Critical-path browser smoke (the header cites the M19 hardening basket, recorded descriptively). One spec, ordered by the single-worker config: dashboard, review session, course lesson, backup export, backup restore. Runs against next dev on the isolated DB clone seeded with a fixture deck.

Repo placement: `apps/web/tests/ui/smoke.spec.ts` (100 lines).

Rules:

- Five-step critical path in fixed order, single worker.
- Backup export AND restore are both on the critical path.

Acceptance:

- [x] Ordered five-step critical path

Baseline: Implemented. Browser smoke spec shipped.

Dependencies: PLAT-1861 (the harness); the dashboard/review/lesson/backup routes.

Notes: Restore on the critical path is deliberate: an export that cannot come back is not a backup.

### PLAT-1863 Route triage spec contract

What it does: Route inventory, not a pass/fail gate per route. Visits EVERY static app/**/page.tsx route once (real fixtures, no external network) at 390px and records per route: HTTP status of the document, console/page errors, whether an h1 rendered, and horizontal overflow. The JSON is uploaded with the screenshots so "not covered" splits into "ran clean", "ran with problems" and "never ran". The only hard assertion is that the survey itself completed.

Repo placement: `apps/web/tests/ui/route-triage.spec.ts` (126 lines).

Rules:

- Every static page route visited at 390px.
- Records status, console errors, h1 presence, horizontal overflow.
- Hard assertion only on survey completion; findings are data.

Acceptance:

- [x] Full-route inventory with recorded per-route facts

Baseline: Implemented. Route triage spec shipped.

Dependencies: the app routes (the survey population); studios-narrow PLAT-1870 (a failure mode it found).

Notes: Inventory over gating: the survey turns "unknown unknowns" into a sortable list.

### PLAT-1864 Motion evidence spec contract

What it does: Motion and loading-state evidence on the real app (next dev/next start, seeded fixture DB). Skeleton frames: the REAL handlers with dashboard responses artificially held back, so the loading state stays on screen long enough to capture (delayed-response evidence, not an error). Entrance frames: PNGs of Today at fixed offsets after content attaches, for normal motion and for prefers-reduced-motion.

Repo placement: `apps/web/tests/ui/motion-evidence.spec.ts` (219 lines).

Rules:

- Loading states captured via delayed real handlers, never mocked errors.
- Entrance captured at fixed offsets, both motion modes.

Acceptance:

- [x] Delayed-response skeleton evidence
- [x] Dual-motion-mode entrance frames

Baseline: Implemented. Motion evidence spec shipped.

Dependencies: the motion law entries (what the evidence proves); PLAT-1796 family.

Notes: Evidence, not assertion: the frames let a human verify the motion law held.

### PLAT-1865 Visual redesign spec contract

What it does: Actual-route screenshots of the redesign (real next dev, real Chromium, real pages on the seeded fixture DB; no API mocks). Matrix: dark and light at desktop (1280x800), dark at narrow (390x844, plus a max-scroll shot per route to prove the last control clears the bottom nav), and dark with prefers-reduced-motion on Today. Files land in visual-out/ and upload as the visual-screenshots CI artifact. Pass/fail only asserts the page rendered.

Repo placement: `apps/web/tests/ui/visual-redesign.spec.ts` (348 lines).

Rules:

- Real pages, no API mocks.
- Matrix: two themes at desktop, narrow dark with max-scroll, reduced-motion Today.
- Max-scroll shot proves the last control clears the bottom nav.

Acceptance:

- [x] Four-condition screenshot matrix with nav-clearance proof

Baseline: Implemented. Visual redesign spec shipped.

Dependencies: PLAT-1861 (the fixture DB); AppShell PLAT-1857 (the bottom nav under test).

Notes: The max-scroll rule exists because bottom navs eat last controls on phones.

---

_Batch 174, file 1 of 3. Entries PLAT-1861 through PLAT-1865. Sources: apps/web/tests/ui heads (setup/with-test-server.mjs, smoke.spec.ts, route-triage.spec.ts, motion-evidence.spec.ts, visual-redesign.spec.ts), 2026-11-29._
